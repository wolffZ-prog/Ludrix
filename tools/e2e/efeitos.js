#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..', '..');
const PORT = Number(process.env.LUDRIX_E2E_PORT || 9335);
const SHOTS = process.env.LUDRIX_E2E_SHOTS || path.join(os.tmpdir(), 'ludrix-e2e-shots');
const failures = [];
const passes = [];
const check = (name, ok, detail = '') => { (ok ? passes : failures).push(name + (detail ? ` (${detail})` : '')); console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${!ok && detail ? ` — ${detail}` : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitCdp(timeoutMs = 90000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) return; } catch { }
    await sleep(500);
  }
  throw new Error('o app não abriu a porta de depuração a tempo');
}

const fxState = (page) => page.evaluate(() => {
  const d = (id) => { const el = document.getElementById(id); return el ? getComputedStyle(el).display : 'ausente'; };
  return {
    scan: d('fxscan'), scanOn: document.body.classList.contains('fx-scan'),
    grain: d('fxgrain'), grainLevel: document.getElementById('fxgrain')?.dataset.level || '',
    focus: document.body.classList.contains('focus-strong'),
    cr: document.body.style.getPropertyValue('--cr'),
    cc: document.body.style.getPropertyValue('--cc'),
    gpct: document.body.style.getPropertyValue('--gpct'),
    builtinIcons: document.querySelectorAll('#fx i').length, fxIcons: document.body.classList.contains('fx-icons'),
    speed: document.documentElement.dataset.speed || '',
    cascade: document.documentElement.dataset.cascade || '',
    press: document.documentElement.dataset.press || '',
    screens: document.documentElement.dataset.screens || '',
  };
});

async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ludrix-e2e-data-'));
  fs.writeFileSync(path.join(dataDir, 'config.json'), JSON.stringify({ welcome_done: true, face: 'arquivo', animations: 'full' }));
  cp.execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', path.join(ROOT, 'tsconfig.json')], { cwd: ROOT, stdio: 'inherit' });
  const electron = require('electron');
  const args = [...(process.platform === 'linux' ? ['--no-sandbox'] : []), `--remote-debugging-port=${PORT}`, '.'];
  const env = { ...process.env, LUDRIX_DATA: dataDir };
  const app = cp.spawn(electron, args, { cwd: ROOT, env, stdio: 'ignore', detached: process.platform !== 'win32' });
  const killApp = () => { try { process.platform === 'win32' ? cp.spawnSync('taskkill', ['/pid', String(app.pid), '/t', '/f']) : process.kill(-app.pid, 'SIGTERM'); } catch { } };
  let browser;
  try {
    await waitCdp();
    browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`);
    const page = browser.contexts().flatMap((c) => c.pages()).find((p) => p.url().includes('127.0.0.1')) || await new Promise((r) => setTimeout(r, 1000)).then(() => browser.contexts()[0].pages()[0]);
    const consoleErrors = [];
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
    page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
    await page.waitForFunction(() => typeof setCfg === 'function' && typeof S === 'object' && !!S.config, null, { timeout: 60000 });
    await sleep(1000);

    await page.evaluate(() => setCfg({ fx_scanlines: true }));
    await sleep(200);
    let s = await fxState(page);
    check('linhas de varredura ligam a camada', s.scanOn && s.scan === 'block', `${s.scan}`);
    await page.screenshot({ path: path.join(SHOTS, 'efeito-varredura.png') });
    await page.evaluate(() => setCfg({ fx_scanlines: false }));
    await sleep(150);
    s = await fxState(page);
    check('linhas de varredura desligam', !s.scanOn && s.scan === 'none', `${s.scan}`);

    await page.evaluate(() => setCfg({ fx_grain: 2 }));
    await sleep(150);
    s = await fxState(page);
    check('grão forte mostra a camada de ruído', s.grain === 'block' && s.grainLevel === '2', `${s.grain}/${s.grainLevel}`);
    await page.evaluate(() => setCfg({ fx_grain: 0 }));
    await sleep(150);
    s = await fxState(page);
    check('grão desligado esconde a camada', s.grain === 'none', s.grain);

    await page.evaluate(() => setCfg({ focus_ring: 'forte' }));
    await sleep(120);
    s = await fxState(page);
    check('anel de foco forte liga a classe', s.focus, '');
    await page.evaluate(() => setCfg({ focus_ring: 'padrao' }));
    await sleep(120);
    s = await fxState(page);
    check('anel de foco padrão desliga a classe', !s.focus);

    await page.evaluate(() => setCfg({ card_radius: 'reto' }));
    await sleep(120);
    s = await fxState(page);
    check('cantos retos definem o raio dos cartões', s.cr === '3px' && s.cc === '2px', `${s.cr}/${s.cc}`);
    await page.evaluate(() => setCfg({ card_radius: 'redondo' }));
    await sleep(120);
    s = await fxState(page);
    check('cantos redondos aumentam o raio', s.cr === '16px' && s.cc === '12px', `${s.cr}/${s.cc}`);
    await page.evaluate(() => setCfg({ card_radius: 'padrao' }));
    await sleep(120);
    s = await fxState(page);
    check('cantos padrão devolvem o raio da face', s.cr === '' && s.cc === '', `${s.cr}/${s.cc}`);

    await page.evaluate(() => setCfg({ glass_alpha: 20 }));
    await sleep(120);
    const gLow = await fxState(page);
    await page.evaluate(() => setCfg({ glass_alpha: 60 }));
    await sleep(120);
    const gHigh = await fxState(page);
    check('vidro Baixo e Alto mudam a opacidade dos painéis', gLow.gpct !== gHigh.gpct && gLow.gpct !== '' && gHigh.gpct !== '', `${gLow.gpct} vs ${gHigh.gpct}`);
    await page.evaluate(() => setCfg({ glass_alpha: 34 }));
    await sleep(120);
    s = await fxState(page);
    check('vidro padrão mantém 40% de fundo', s.gpct === '40%', s.gpct);

    await page.evaluate(() => setCfg({ animations: 'full' }));
    await sleep(200);
    s = await fxState(page);
    check('sem ícones embutidos: nada flutua sem ícones próprios', s.builtinIcons === 0 && !s.fxIcons, `${s.builtinIcons} ícones`);

    await page.evaluate(() => setCfg({ anim_speed: 'lenta' }));
    await sleep(120);
    const slow = await fxState(page);
    await page.evaluate(() => setCfg({ anim_speed: 'rapida' }));
    await sleep(120);
    const fast = await fxState(page);
    check('velocidade das animações muda o atributo', slow.speed !== fast.speed && slow.speed !== '', `${slow.speed} / ${fast.speed}`);
    await page.evaluate(() => setCfg({ anim_speed: 'normal', anim_cascade: false, anim_press: false, anim_screens: false }));
    await sleep(120);
    s = await fxState(page);
    check('cascata, clique e transição desligam os atributos', s.cascade !== 'on' && s.press !== 'on' && s.screens !== 'on', `${s.cascade}/${s.press}/${s.screens}`);
    await page.evaluate(() => setCfg({ anim_cascade: true, anim_press: true, anim_screens: true }));
    await sleep(120);

    await page.evaluate(() => { S.view = 'settings'; S.tab = S.tab || {}; S.tab.settings = 'appearance'; renderSettings(); });
    await sleep(500);
    const html = await page.evaluate(() => document.body.innerText);
    check('Configurações › Aparência não tem mais Vinheta, Ícones flutuantes nem efeito de mouse', !html.includes('Vinheta') && !html.includes('Ícones flutuantes') && !html.includes('Ao passar o mouse nos cartões'));
    check('Configurações não tem mais o interruptor duplicado de inclinação', !html.includes('Cartões inclinam com o mouse'));
    await page.screenshot({ path: path.join(SHOTS, 'efeitos-ajustes.png') });

    check('sem erros de console', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
  } finally {
    if (browser) await browser.close().catch(() => { });
    killApp();
    await sleep(800);
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
  console.log(`\n${passes.length} ok, ${failures.length} falha(s). Capturas: ${SHOTS}`);
  if (failures.length) process.exitCode = 1;
}

main().catch((e) => { console.error('ERRO:', e.message); process.exitCode = 1; });
