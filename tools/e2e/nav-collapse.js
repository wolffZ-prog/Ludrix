#!/usr/bin/env node
'use strict';
// Teste do menu esquerdo recolhível no app real (Electron + Chrome DevTools).
// Usa um diretório de dados temporário (LUDRIX_DATA), então não toca no perfil do usuário.
// Linux sem tela: rodar com xvfb-run (ou DISPLAY já definido).

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..', '..');
const PORT = Number(process.env.LUDRIX_E2E_PORT || 9334);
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

const metrics = (page) => page.evaluate(() => {
  const rail = document.querySelector('#rail');
  const label = document.querySelector('#rail .rb[data-view="home"] span');
  const main = document.querySelector('#view');
  return {
    railW: Math.round(rail?.getBoundingClientRect().width || 0),
    mainW: Math.round(main?.getBoundingClientRect().width || 0),
    labelOpacity: label ? getComputedStyle(label).opacity : '',
    open: document.body.classList.contains('nav-open'),
    collapsible: document.body.classList.contains('nav-collapse'),
    layout: document.body.dataset.layout || '',
    nav: document.body.dataset.nav || '',
    railZ: Number(getComputedStyle(rail).zIndex) || 0,
  };
});

async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ludrix-e2e-data-'));
  fs.writeFileSync(path.join(dataDir, 'config.json'), JSON.stringify({ welcome_done: true, nav_layout: 'side', nav_collapse: false }));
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

    await page.evaluate(() => setCfg({ nav_layout: 'side', nav_collapse: true }));
    await page.mouse.move(900, 520);
    await sleep(700);
    const closed = await metrics(page);
    check('layout com menu à esquerda ativo', closed.nav === "side", JSON.stringify(closed));
    check('menu recolhido mostra só ícones', closed.railW > 0 && closed.railW < 100, `${closed.railW}px`);
    check('rótulos dos itens ocultos quando recolhido', closed.labelOpacity === '0', `opacidade ${closed.labelOpacity}`);
    await page.screenshot({ path: path.join(SHOTS, 'nav-collapsed.png') });

    await page.hover('#rail .rb[data-view="home"]');
    await sleep(600);
    const open = await metrics(page);
    check('passar o mouse não empurra: a barra continua só com ícones', open.railW < 100, `${open.railW}px`);
    check('rótulos aparecem quando expandido', open.labelOpacity === '1', `opacidade ${open.labelOpacity}`);
    check('biblioteca não se mexe quando o nome aparece por cima', Math.abs(open.mainW - closed.mainW) <= 2, `${closed.mainW}px → ${open.mainW}px`);
    check('nome por cima fica acima do conteúdo', open.railZ >= 100, `z-index ${open.railZ}`);
    await page.screenshot({ path: path.join(SHOTS, 'nav-open.png') });

    await page.mouse.move(900, 520);
    await sleep(600);
    const back = await metrics(page);
    check('tirar o mouse recolhe o menu', back.railW < 100, `${back.railW}px`);
    check('biblioteca volta à largura normal', Math.abs(back.mainW - closed.mainW) <= 2, `${closed.mainW}px / ${back.mainW}px`);

    await page.evaluate(() => setCfg({ nav_collapse: false }));
    await sleep(600);
    await page.mouse.move(900, 520);
    const off = await metrics(page);
    check('desligar o menu recolhível mantém só os ícones, sem nomes', off.railW < 100 && !off.collapsible, `${off.railW}px, classe ${off.collapsible}`);
    await page.evaluate(() => setCfg({ nav_collapse: true }));
    await sleep(500);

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
