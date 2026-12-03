'use strict';
// Testes do download de cores do RetroArch (retentativas, cancelamento, host, extração).
// Usa o código compilado em dist/ e uma sessão HTTP falsa; não acessa a rede nem o perfil do usuário.
// Rodar: npm run build && node --test tools/test/retroarch.test.js

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'ludrix-test-'));
process.env.LUDRIX_DATA = DATA;

// o módulo emulation.js importa o Electron; aqui basta um stub mínimo
const realLoad = Module._load;
Module._load = function (request, ...rest) {
  if (request === 'electron') return { app: { getAppPath: () => ROOT, getPath: () => DATA, isPackaged: false, getVersion: () => '0.0.0', on() { } }, shell: {}, dialog: {}, ipcMain: { handle() { }, on() { } } };
  return realLoad.call(this, request, ...rest);
};

const { EmulationManager } = require(path.join(ROOT, 'dist', 'main', 'emulation.js'));
const AdmZip = require(path.join(ROOT, 'node_modules', 'adm-zip'));
const CORE_EXT = process.platform === 'win32' ? 'dll' : 'so';

function zipWith(name, data = Buffer.from('core-binary')) {
  const z = new AdmZip();
  z.addFile(name, data);
  return z.toBuffer();
}

function fakeResponse(status, body = Buffer.alloc(0), headers = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (k) => headers[k.toLowerCase()] ?? null },
    arrayBuffer: async () => body,
    body: { cancel: async () => { } },
  };
}

function makeManager(responder) {
  const calls = [];
  const session = {
    request: async (url, opts) => {
      calls.push({ url, opts });
      return responder(calls.length, url, opts);
    },
  };
  const store = { lib: () => ({}), patchLib: () => { }, config: {}, removeLib() { } };
  const em = new EmulationManager(store, session, {});
  return { em, calls };
}

const CORE = 'snes9x';

test('recusa endereço de buildbot que não seja HTTPS oficial', () => {
  const { em } = makeManager(() => fakeResponse(200));
  assert.throws(() => em.coreUrl('http://buildbot.libretro.com/{core}.zip', CORE), /recusado/);
  assert.throws(() => em.coreUrl('https://evil.example/{core}.zip', CORE), /recusado/);
  assert.throws(() => em.coreUrl('https://buildbot.libretro.com/{core}.zip', '../etc'), /nome de core inválido/);
  assert.match(em.coreUrl('https://buildbot.libretro.com/{core}.zip', CORE), /snes9x\.zip$/);
});

test('repete após 503 e termina com sucesso', async () => {
  const good = zipWith(`${CORE}_libretro.${CORE_EXT}`);
  const { em, calls } = makeManager((n) => (n < 3 ? fakeResponse(503) : fakeResponse(200, good)));
  const data = await em.downloadCoreArchive(CORE);
  assert.equal(calls.length, 3);
  assert.ok(Buffer.isBuffer(data) && data.length > 0);
});

test('404 não é repetido', async () => {
  const { em, calls } = makeManager(() => fakeResponse(404));
  await assert.rejects(em.downloadCoreArchive(CORE), /não encontrado/);
  assert.equal(calls.length, 1);
});

test('esgota 4 tentativas em erro persistente e informa quantas', async () => {
  const { em, calls } = makeManager(() => fakeResponse(503));
  await assert.rejects(em.downloadCoreArchive(CORE), /após 4 tentativas/);
  assert.equal(calls.length, 4);
});

test('cancelamento interrompe a espera entre tentativas', async () => {
  let cancelled = false;
  const cancel = { get aborted() { return cancelled; }, check() { if (cancelled) throw new Error('Cancelado'); } };
  const { em, calls } = makeManager(() => { cancelled = true; return fakeResponse(503); });
  const t0 = Date.now();
  await assert.rejects(em.downloadCoreArchive(CORE, cancel), /Cancelado/);
  assert.equal(calls.length, 1);
  assert.ok(Date.now() - t0 < 3000, 'deveria parar logo, não esperar o backoff inteiro');
});

test('resposta que não é ZIP é recusada', async () => {
  const { em } = makeManager(() => fakeResponse(200, Buffer.from('<html>erro</html>')));
  await assert.rejects(em.downloadCoreArchive(CORE), /não parece ser um ZIP/);
});

test('extrai o core certo e recusa ZIP sem o core', () => {
  const { em } = makeManager(() => fakeResponse(200));
  const dir = fs.mkdtempSync(path.join(DATA, 'cores-'));
  const target = em.extractCoreArchive(zipWith(`${CORE}_libretro.${CORE_EXT}`), dir, CORE);
  assert.ok(fs.existsSync(target));
  assert.equal(fs.readFileSync(target, 'utf8'), 'core-binary');
  assert.throws(() => em.extractCoreArchive(zipWith('outro_libretro.so'), dir, CORE), /não contém/);
  assert.equal(fs.readdirSync(dir).filter((f) => f.startsWith('.ludrix-')).length, 0, 'pasta temporária removida');
});

test('ensureCore devolve erro em vez de lançar', async () => {
  const { em } = makeManager(() => fakeResponse(404));
  const r = await em.ensureCore(CORE);
  assert.equal(r.path, null);
  assert.match(r.error, /não encontrado/);
  const bad = await em.ensureCore('../x');
  assert.equal(bad.path, null);
});

test('ensureCore propaga cancelamento em vez de virar erro de emulador ausente', async () => {
  const { CancelledError } = require(path.join(ROOT, 'dist', 'main', 'jobs.js'));
  let cancelled = false;
  const cancel = { get aborted() { return cancelled; }, check() { if (cancelled) throw new CancelledError(); } };
  const { em, calls } = makeManager(() => { cancelled = true; return fakeResponse(503); });
  await assert.rejects(em.ensureCore(CORE, cancel), (e) => e instanceof CancelledError || e.name === 'CancelledError');
  assert.equal(calls.length, 1);
});
