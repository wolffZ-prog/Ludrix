#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.env.LUDRIX_BUILD_OUT || path.join(ROOT, 'release'));
const PUBLIC_KEY = '0271846c4fa9e6b47bd2b2fc89dd282e30531abe9ce1b8d522b44836761a1131';
const SIG_NAME = 'signature.sig';
const SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');
const errors = [];
const warnings = [];
const ok = (text) => console.log('  ok   ' + text);
const bad = (text) => { errors.push(text); console.log('  FAIL ' + text); };
const warn = (text) => { warnings.push(text); console.log('  aviso ' + text); };
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const json = (buf, label) => {
  try { return JSON.parse(Buffer.from(buf).toString('utf8').replace(/^\uFEFF/, '')); }
  catch (e) { throw new Error(`${label}: JSON inválido (${e.message})`); }
};
const versionTag = (info) => `${info.version}${Number(info.rev || 0) ? `-hf${Number(info.rev)}` : ''}`;

function validateSource() {
  let info, pkg, lock, shim;
  try { info = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8')); }
  catch (e) { bad(`version.json: ${e.message}`); return null; }
  try { pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')); }
  catch (e) { bad(`package.json: ${e.message}`); }
  try { lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8')); }
  catch (e) { bad(`package-lock.json: ${e.message}`); }
  try { shim = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'runtime-shim', 'package.json'), 'utf8')); }
  catch (e) { bad(`tools/runtime-shim/package.json: ${e.message}`); }

  if (!/^\d+\.\d+\.\d+$/.test(String(info.version || ''))) bad('version.json: versão deve ser X.Y.Z');
  const date = String(info.date || '');
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00.000Z`) : null;
  if (!parsedDate || !Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) bad('version.json: data inválida (use uma data real AAAA-MM-DD)');
  if (!['full', 'hotfix'].includes(info.release)) bad('version.json: release deve ser full ou hotfix');
  if (Number(info.rev || 0) < 0 || !Number.isInteger(Number(info.rev || 0))) bad('version.json: rev inválido');
  for (const [label, value] of [['package.json', pkg && pkg.version], ['package-lock.json', lock && lock.version], ['package-lock.json packages[""]', lock && lock.packages && lock.packages[''] && lock.packages[''].version], ['runtime-shim', shim && shim.version]]) {
    if (String(value || '') !== String(info.version || '')) bad(`${label}: versão ${value || '(ausente)'} não coincide com ${info.version || '(ausente)'}`);
  }
  const rcPath = path.join(ROOT, 'tools', 'native', 'launcher.rc');
  if (fs.existsSync(rcPath)) {
    const rc = fs.readFileSync(rcPath, 'utf8');
    for (const field of ['FileVersion', 'ProductVersion'])
      if (!new RegExp(`VALUE\\s+"${field}"\\s*,\\s*"${String(info.version).replace(/\./g, '\\.')}"`).test(rc)) bad(`launcher.rc: ${field} não coincide com ${info.version}`);
  }
  const changelogPath = path.join(ROOT, 'CHANGELOG.md');
  if (!fs.existsSync(changelogPath)) bad('CHANGELOG.md ausente');
  else {
    const changelog = fs.readFileSync(changelogPath, 'utf8');
    const headings = changelog.split(/\r?\n/).filter(line => /^##\s+/.test(line));
    const currentHeading = headings.find(line => new RegExp(`^##\\s+${String(info.version).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s|$)`).test(line));
    if (!currentHeading) bad(`CHANGELOG.md: falta a seção ${info.version}`);
    else {
      const firstVersion = /^##\s+(\S+)/.exec(headings[0] || '')?.[1] || '';
      if (firstVersion !== String(info.version)) bad(`CHANGELOG.md: ${info.version} precisa ser a seção de versão mais recente`);
      if (!currentHeading.includes(date)) bad(`CHANGELOG.md: a data da seção ${info.version} precisa coincidir com version.json (${date})`);
    }
  }
  if (!errors.length) ok(`metadados sincronizados em ${info.version}${Number(info.rev || 0) ? `-hf${info.rev}` : ''}`);
  return info;
}

function safeEntryName(name) {
  if (typeof name !== 'string' || !name || name.includes('\\') || name.startsWith('/') || /^[a-z]:/i.test(name)) return false;
  const clean = name.endsWith('/') ? name.slice(0, -1) : name;
  if (!clean) return false;
  return clean.split('/').every(part => part && part !== '.' && part !== '..');
}

function openZip(file, label) {
  let AdmZip;
  try { AdmZip = require(path.join(ROOT, 'node_modules', 'adm-zip')); }
  catch { throw new Error('adm-zip ausente — rode npm ci antes de validar pacotes'); }
  const st = fs.statSync(file);
  if (st.size < 22 || st.size > 4 * 1024 ** 3) throw new Error(`${label}: tamanho de ZIP fora dos limites (${st.size} bytes)`);
  const zip = new AdmZip(file);
  const entries = zip.getEntries();
  if (!entries.length || entries.length > 100_000) throw new Error(`${label}: contagem de entradas ZIP inválida (${entries.length})`);
  const map = new Map();
  let total = 0;
  for (const entry of entries) {
    const name = String(entry.entryName || '');
    if (!safeEntryName(name)) throw new Error(`${label}: caminho ZIP inseguro: ${JSON.stringify(name)}`);
    if (entry.isDirectory) continue;
    if (map.has(name)) throw new Error(`${label}: entrada ZIP duplicada: ${name}`);
    const size = Number(entry.header && entry.header.size || 0);
    if (size < 0 || size > 2 * 1024 ** 3 || total + size > 4 * 1024 ** 3) throw new Error(`${label}: tamanho descompactado fora do limite`);
    const mode = Number(entry.header && entry.header.attr || 0) >>> 16;
    if ((mode & 0xf000) === 0xa000) throw new Error(`${label}: link simbólico recusado: ${name}`);
    total += size;
    map.set(name, entry);
  }
  return { zip, map, total };
}

function verifyZipSignature(zip, map, label) {
  const sigEntry = map.get(SIG_NAME);
  if (!sigEntry) throw new Error(`${label}: assinatura Ed25519 ausente`);
  const hex = zip.readAsText(sigEntry, 'utf8').trim().replace(/^"|"$/g, '');
  if (!/^[0-9a-f]{128}$/i.test(hex)) throw new Error(`${label}: assinatura Ed25519 malformada`);
  const entries = zip.getEntries().map(e => e.entryName).sort();
  const digest = crypto.createHash('sha256');
  for (const name of entries) {
    if (name === SIG_NAME || name.endsWith('/')) continue;
    digest.update(Buffer.from(name, 'utf8'));
    digest.update(Buffer.from([0]));
    digest.update(crypto.createHash('sha256').update(zip.readFile(name) || Buffer.alloc(0)).digest());
  }
  const rawKey = Buffer.from(PUBLIC_KEY, 'hex');
  const key = crypto.createPublicKey({ key: Buffer.concat([SPKI_PREFIX, rawKey]), format: 'der', type: 'spki' });
  const okSignature = crypto.verify(null, digest.digest(), key, Buffer.from(hex, 'hex'));
  if (!okSignature) throw new Error(`${label}: assinatura Ed25519 não confere com a chave pública do projeto`);
}

function zipRead(zip, name, label) {
  const buf = zip.readFile(name);
  if (!buf) throw new Error(`${label}: falta ${name}`);
  return buf;
}
function checkVersionJson(zip, entryName, expected, label) {
  const data = json(zipRead(zip, entryName, label), `${label}/${entryName}`);
  if (String(data.version || '') !== String(expected)) throw new Error(`${label}: ${entryName} aponta para ${data.version || '(sem versão)'}, esperado ${expected}`);
}
function checkPackageJson(zip, entryName, expected, label) {
  const data = json(zipRead(zip, entryName, label), `${label}/${entryName}`);
  if (String(data.version || '') !== String(expected)) throw new Error(`${label}: ${entryName} aponta para ${data.version || '(sem versão)'}, esperado ${expected}`);
}

function validateLxup(file, kind, info) {
  const label = path.basename(file);
  const { zip, map } = openZip(file, label);
  verifyZipSignature(zip, map, label);
  const manifest = json(zipRead(zip, 'manifest.json', label), `${label}/manifest.json`);
  if (manifest.kind !== kind) throw new Error(`${label}: manifest.kind=${manifest.kind}, esperado ${kind}`);
  if (String(manifest.version) !== String(info.version) || Number(manifest.rev || 0) !== Number(info.rev || 0)) throw new Error(`${label}: versão do manifest não coincide com version.json`);
  if (!Array.isArray(manifest.dirs) || !manifest.dirs.includes('app')) throw new Error(`${label}: manifest.dirs precisa incluir app`);
  if (kind === 'full' && !manifest.dirs.includes('runtime')) throw new Error(`${label}: manifest full precisa incluir runtime`);
  if (kind === 'patch' && manifest.dirs.includes('runtime')) throw new Error(`${label}: patch não pode declarar runtime`);
  if (kind === 'patch' && !manifest.min_version) throw new Error(`${label}: patch sem min_version`);

  const names = [...map.keys()];
  const allowed = name => name === 'manifest.json' || name === SIG_NAME || name.startsWith('app/') || (kind === 'full' && (name.startsWith('runtime/') || name === 'Ludrix.exe' || name === 'LudrixConsole.exe'));
  const outside = names.filter(name => !allowed(name));
  if (outside.length) throw new Error(`${label}: arquivos fora da estrutura ${kind}: ${outside.slice(0, 4).join(', ')}`);
  for (const required of ['app/main/boot.js', 'app/package.json', 'app/version.json', 'app/integrity.json'])
    if (!map.has(required)) throw new Error(`${label}: falta ${required}`);
  checkPackageJson(zip, 'app/package.json', info.version, label);
  checkVersionJson(zip, 'app/version.json', info.version, label);
  const integrity = json(zipRead(zip, 'app/integrity.json', label), `${label}/app/integrity.json`);
  if (String(integrity.version || '') !== String(info.version) || !integrity.files || typeof integrity.files !== 'object') throw new Error(`${label}: integrity.json inválido ou de outra versão`);

  if (kind === 'full') {
    for (const required of ['runtime/Ludrix.exe', 'runtime/resources/app/main.js', 'runtime/resources/app/package.json', 'Ludrix.exe', 'LudrixConsole.exe'])
      if (!map.has(required)) throw new Error(`${label}: falta ${required}`);
    checkPackageJson(zip, 'runtime/resources/app/package.json', info.version, label);
    for (const exe of ['Ludrix.exe', 'LudrixConsole.exe']) {
      const data = zipRead(zip, exe, label);
      if (data.length < 4096 || data[0] !== 0x4d || data[1] !== 0x5a) throw new Error(`${label}: ${exe} não parece ser um executável Windows válido`);
    }
  }
  if (!manifest.files || typeof manifest.files !== 'object' || Array.isArray(manifest.files)) throw new Error(`${label}: manifest.files inválido`);
  if (kind === 'full' && !['Ludrix.exe', 'LudrixConsole.exe'].every(n => Object.prototype.hasOwnProperty.call(manifest.files, n))) throw new Error(`${label}: hashes dos executáveis ausentes no manifest`);
  for (const [name, expectedHash] of Object.entries(manifest.files)) {
    if (!/^[0-9a-f]{64}$/i.test(String(expectedHash))) throw new Error(`${label}: hash malformado para ${name}`);
    const data = zipRead(zip, name, label);
    if (sha256(data) !== String(expectedHash).toLowerCase()) throw new Error(`${label}: hash divergente para ${name}`);
  }
  return { size: fs.statSync(file).size, sha256: sha256(fs.readFileSync(file)) };
}

function validatePortable(file, info) {
  const label = path.basename(file), { zip, map } = openZip(file, label);
  const expectedRoot = `Ludrix/`;
  const outside = [...map.keys()].filter(name => !name.startsWith(expectedRoot));
  if (outside.length) throw new Error(`${label}: conteúdo fora de Ludrix/: ${outside.slice(0, 4).join(', ')}`);
  for (const required of ['Ludrix/app/version.json', 'Ludrix/app/package.json', 'Ludrix/app/main/boot.js', 'Ludrix/app/integrity.json', 'Ludrix/runtime/Ludrix.exe', 'Ludrix/runtime/resources/app/main.js', 'Ludrix/runtime/resources/app/package.json', 'Ludrix/Ludrix.exe', 'Ludrix/LudrixConsole.exe'])
    if (!map.has(required)) throw new Error(`${label}: falta ${required}`);
  checkVersionJson(zip, 'Ludrix/app/version.json', info.version, label);
  checkPackageJson(zip, 'Ludrix/app/package.json', info.version, label);
  checkPackageJson(zip, 'Ludrix/runtime/resources/app/package.json', info.version, label);
  const sig = map.has(SIG_NAME);
  if (sig) verifyZipSignature(zip, map, label);
  else ok(`${label}: ZIP portátil sem assinatura (como definido pelo build)`);
}

function validateSetup(file, tag) {
  const label = path.basename(file);
  const st = fs.statSync(file);
  if (st.size < 1024 * 1024) throw new Error(`${label}: instalador pequeno demais (${st.size} bytes)`);
  const fd = fs.openSync(file, 'r');
  try {
    const head = Buffer.alloc(64);
    fs.readSync(fd, head, 0, head.length, 0);
    if (head[0] !== 0x4d || head[1] !== 0x5a) throw new Error(`${label}: não é um executável Windows (MZ ausente)`);
    const offset = head.readUInt32LE(0x3c);
    if (offset < 64 || offset + 6 > st.size) throw new Error(`${label}: cabeçalho PE inválido`);
    const pe = Buffer.alloc(6);
    fs.readSync(fd, pe, 0, pe.length, offset);
    if (pe.toString('ascii', 0, 4) !== 'PE\0\0') throw new Error(`${label}: assinatura PE ausente`);
    const machine = pe.readUInt16LE(4);
    if (![0x014c, 0x8664, 0xaa64].includes(machine)) throw new Error(`${label}: arquitetura PE desconhecida (0x${machine.toString(16)})`);
  } finally { fs.closeSync(fd); }
  ok(`${label}: instalador PE íntegro (${Math.round(st.size / 1024 / 1024)} MB; nome x64)`);
}

function validateFeed(file, info, dir) {
  const label = path.basename(file);
  const feed = json(fs.readFileSync(file), label);
  if (!feed.latest || !Array.isArray(feed.all)) throw new Error(`${label}: campos latest/all ausentes`);
  const tag = versionTag(info);
  const current = feed.all.filter(item => item && String(item.version || '') === String(info.version) && Number(item.rev || 0) === Number(info.rev || 0));
  const requiredKinds = info.release === 'hotfix' ? ['patch'] : ['patch', 'full'];
  for (const kind of requiredKinds) {
    const items = current.filter(item => item.kind === kind);
    if (items.length !== 1) throw new Error(`${label}: esperado exatamente um pacote ${kind} para ${tag}; encontrado(s) ${items.length}`);
    const item = items[0];
    if (!/^[0-9a-f]{64}$/i.test(String(item.sha256 || '')) || !Number.isSafeInteger(Number(item.size)) || Number(item.size) < 1) throw new Error(`${label}: hash ou tamanho inválido no item ${kind}`);
    let url;
    try { url = new URL(item.url); } catch { throw new Error(`${label}: URL inválida no item ${kind}`); }
    if (url.protocol !== 'https:') throw new Error(`${label}: URL do pacote ${kind} não usa HTTPS`);
    const fileName = decodeURIComponent(url.pathname.split('/').pop() || '');
    const expectedName = `ludrix-${tag}-${kind}.lxup`;
    if (fileName !== expectedName) throw new Error(`${label}: URL do item ${kind} aponta para ${fileName}, esperado ${expectedName}`);
    const local = path.join(dir, expectedName);
    if (!fs.existsSync(local)) throw new Error(`${label}: arquivo local ausente: ${expectedName}`);
    const st = fs.statSync(local);
    if (Number(item.size) !== st.size || String(item.sha256).toLowerCase() !== sha256(fs.readFileSync(local))) throw new Error(`${label}: hash/tamanho do feed não confere para ${expectedName}`);
    validateLxup(local, kind, info);
    ok(`${expectedName}: assinatura, manifest, hashes internos e feed conferem`);
  }
  const latest = feed.latest;
  if (String(latest.version || '') !== String(info.version) || Number(latest.rev || 0) !== Number(info.rev || 0)) throw new Error(`${label}: latest não aponta para a versão atual`);
  if (latest.kind !== (requiredKinds.includes('patch') ? 'patch' : requiredKinds[0])) throw new Error(`${label}: latest não prioriza patch para a versão atual`);
  const duplicates = new Set();
  for (const item of feed.all) {
    if (!item || typeof item !== 'object') throw new Error(`${label}: item inválido em all`);
    const key = `${item.version}|${Number(item.rev || 0)}|${item.kind}`;
    if (duplicates.has(key)) throw new Error(`${label}: item duplicado no feed: ${key}`);
    duplicates.add(key);
    if (!['patch', 'full'].includes(item.kind) || !/^\d+\.\d+\.\d+$/.test(String(item.version || ''))) throw new Error(`${label}: tipo ou versão inválida no feed (${key})`);
  }
  ok(`${label}: feed local validado (${current.length} pacote(s) da versão atual)`);
}

function validateSourceZip(file, info) {
  const label = path.basename(file), { zip, map } = openZip(file, label);
  for (const required of ['Ludrix-src/version.json', 'Ludrix-src/package.json', 'Ludrix-src/CHANGELOG.md', 'Ludrix-src/tools/validate-release.js'])
    if (!map.has(required)) throw new Error(`${label}: falta ${required}`);
  checkVersionJson(zip, 'Ludrix-src/version.json', info.version, label);
  checkPackageJson(zip, 'Ludrix-src/package.json', info.version, label);
  if (map.has(SIG_NAME)) verifyZipSignature(zip, map, label);
  else warn(`${label}: sem assinatura (permitido para o código-fonte)`);
  ok(`${label}: estrutura de código-fonte validada`);
}

function main() {
  console.log('Validador de release LudrixHub');
  const info = validateSource();
  if (!info) return finish();
  if (process.argv.includes('--source-only')) return finish();
  let dir = OUT;
  const arg = process.argv.slice(2).find(value => value && !value.startsWith('--'));
  if (arg) dir = path.resolve(arg);
  else dir = path.join(OUT, versionTag(info));
  const allowMissingSetup = process.argv.includes('--allow-missing-setup');
  console.log(`\nPacotes em: ${dir}`);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) { bad(`pasta de release não encontrada: ${dir}`); return finish(); }
  const tag = versionTag(info);
  const portable = path.join(dir, `Ludrix-${tag}.zip`);
  const setup = path.join(dir, `LudrixHub-Setup-${tag}-x64.exe`);
  const feed = path.join(dir, 'ludrix-updates.json');
  const source = path.join(dir, `Ludrix-${tag}-src.zip`);
  if (fs.existsSync(portable)) {
    try { validatePortable(portable, info); ok(path.basename(portable) + ': ZIP portátil íntegro'); }
    catch (e) { bad(e.message); }
  } else bad(`ZIP portátil ausente: ${path.basename(portable)}`);
  if (fs.existsSync(feed)) {
    try { validateFeed(feed, info, dir); }
    catch (e) { bad(e.message); }
  } else bad('ludrix-updates.json ausente');
  if (fs.existsSync(setup)) {
    try { validateSetup(setup, tag); }
    catch (e) { bad(e.message); }
  } else if (allowMissingSetup) warn(`setup ausente: ${path.basename(setup)} (permitido por --allow-missing-setup)`);
  else bad(`setup x64 ausente: ${path.basename(setup)}`);
  if (fs.existsSync(source)) {
    try { validateSourceZip(source, info); }
    catch (e) { bad(e.message); }
  } else warn(`código-fonte opcional ausente: ${path.basename(source)}`);
  finish();
}

function finish() {
  console.log(`\n${errors.length ? `${errors.length} erro(s)` : 'Validação concluída'}${warnings.length ? ` · ${warnings.length} aviso(s)` : ''}`);
  process.exitCode = errors.length ? 1 : 0;
}

if (require.main === module) main();
module.exports = { validateSource, validateLxup, validatePortable, validateFeed, validateSetup };
