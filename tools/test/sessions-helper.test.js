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

test('helper órfão com o mesmo executável, jogo com mais de 20 s: a sessão dura enquanto ele existir', { timeout: 90000 }, async () => {
  const g = fakeGame();
  const sm = makeManager(g.exe);
  // o helper (duplo fork, órfão) vive 30 s; o processo principal dura 21 s e sai antes dele.
  // Depois de 20 s a busca de filhos é pulada: sem checar o diretório do jogo, a sessão terminaria
  // com o helper ainda rodando e o watcher externo voltaria a mostrar "Jogando agora".
  sm.launch('jogo-helper', [g.exe, '-c', '( (sleep 30; true) & ); sleep 21; exit 0'], g.dir, 'Jogo com helper');
  await sleep(24000);
  assert.equal(sm.active.has('jogo-helper'), true, 'a sessão caiu com o helper ainda rodando (Jogando agora sumiria e voltaria)');
  const ended = await waitFor(() => !sm.active.has('jogo-helper'), 25000);
  assert.equal(ended, true, 'a sessão continuou ativa depois que o helper terminou (Jogando agora preso)');
});

