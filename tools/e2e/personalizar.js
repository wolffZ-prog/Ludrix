#!/usr/bin/env node
'use strict';
// Personalizar: a cor escolhida em Configurações › Personalizar tem que chegar à tela.
// O servidor entrega o CSS em /api/custom.css; a página precisa carregar esse CSS.
// Usa um diretório de dados temporário (LUDRIX_DATA), então não toca no perfil do usuário.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..', '..');
const PORT = Number(process.env.LUDRIX_E2E_PORT || 9336);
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

const bgVar = (page) => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toLowerCase());

async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ludrix-e2e-data-'));
  fs.writeFileSync(path.join(dataDir, 'config.json'), JSON.stringify({ welcome_done: true }));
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
    await page.waitForFunction(() => typeof cset === 'function' && typeof S === 'object' && !!S.config, null, { timeout: 60000 });
    await sleep(800);

    const themeBg = await bgVar(page);
    check('a página tem o link do CSS personalizado', await page.evaluate(() => !!document.getElementById('customLink')));

    await page.evaluate(() => cset({ on: true, colors: { bg: '#123456' } }));
    await sleep(400);
    const custom = await bgVar(page);
    check('cor de fundo personalizada chega à tela', custom === '#123456', `--bg = ${custom || 'vazio'}, tema = ${themeBg || 'vazio'}`);
    await page.screenshot({ path: path.join(SHOTS, 'personalizar-on.png') });

    await page.evaluate(() => cset({ on: false }));
    await sleep(400);
    const off = await bgVar(page);
    check('desligar a personalização volta à cor do tema', off !== '#123456' && off === themeBg, `--bg = ${off || 'vazio'}`);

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
