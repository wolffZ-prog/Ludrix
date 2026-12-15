'use strict';
// Testes da sessão de jogo ("Jogando agora"): a sessão termina quando o jogo fecha,
// inclusive quando o processo principal sai e um helper com o mesmo executável fica vivo.
// Usa o código compilado em dist/ e um "jogo" falso (cópia de /bin/sh). Não toca no perfil do usuário.
// Rodar: npm run build && node --test tools/test/sessions.test.js

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'ludrix-sess-'));
process.env.LUDRIX_DATA = DATA;

const realLoad = Module._load;
Module._load = function (request, ...rest) {
  if (request === 'electron') return { app: { getAppPath: () => ROOT, getPath: () => DATA, isPackaged: false, getVersion: () => '0.0.0', on() { } }, shell: {}, dialog: {}, ipcMain: { handle() { }, on() { } }, BrowserWindow: class { }, screen: {}, Menu: {}, Tray: class { }, nativeImage: {}, clipboard: {}, net: {}, protocol: {} };
  return realLoad.call(this, request, ...rest);
};

const { SessionManager } = require(path.join(ROOT, 'dist', 'main', 'sessions.js'));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fakeGame() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ludrix-game-'));
  const exe = path.join(dir, 'Game');
  fs.copyFileSync('/bin/sh', exe);
  fs.chmodSync(exe, 0o755);
  return { dir, exe };
}

function makeManager(exe) {
  const store = { config: {}, lib: () => ({ exe }), patchLib: () => { }, removeLib() { } };
  const sm = new SessionManager(store);
  sm.onStart = () => { };
  sm.onEnd = () => { };
  return sm;
}

async function waitFor(cond, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (cond()) return true;
    await sleep(200);
  }
  return cond();
}

test('serviço permanente de outro executável na pasta do jogo: a sessão termina quando o jogo fecha', { timeout: 90000 }, async () => {
  const g = fakeGame();
  // serviço com nome diferente, na mesma pasta, criado depois do início; fica vivo para sempre
  const svc = path.join(g.dir, 'Servico');
  fs.copyFileSync('/bin/sh', svc);
  fs.chmodSync(svc, 0o755);
  const pidFile = path.join(g.dir, 'svc.pid');
  const sm = makeManager(g.exe);
  // o jogo passa de 20 s para não usar a busca de filho inicial; sai depois de 22 s
  sm.launch('jogo-servico', [g.exe, '-c', `( "${svc}" -c 'echo $$ > "${pidFile}"; sleep 300' & ); sleep 22; exit 0`], g.dir, 'Jogo com serviço');
  try {
    const ended = await waitFor(() => !sm.active.has('jogo-servico'), 40000);
    assert.equal(ended, true, 'o serviço da pasta manteve "Jogando agora" depois que o jogo fechou');
  } finally {
    try { process.kill(Number(fs.readFileSync(pidFile, 'utf8')), 'SIGKILL'); } catch { }
  }
});
