'use strict';
// Testes do registro de operações canceláveis (abrir jogo, exportar para a Steam).
// Usa o código compilado em dist/; não acessa a rede nem o perfil do usuário.
// Rodar: npm run build && node --test tools/test/ops.test.js

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'ludrix-ops-'));
process.env.LUDRIX_DATA = DATA;

const realLoad = Module._load;
Module._load = function (request, ...rest) {
  if (request === 'electron') return { app: { getAppPath: () => ROOT, getPath: () => DATA, isPackaged: false, getVersion: () => '0.0.0', on() { } }, shell: {}, dialog: {}, ipcMain: { handle() { }, on() { } }, BrowserWindow: class { }, screen: {} };
  return realLoad.call(this, request, ...rest);
};

const { EmulationManager } = require(path.join(ROOT, 'dist', 'main', 'emulation.js'));
const { CancelledError } = require(path.join(ROOT, 'dist', 'main', 'jobs.js'));

function makeManager() {
  const store = { lib: () => ({}), patchLib: () => { }, config: {}, removeLib() { } };
  return new EmulationManager(store, { request: async () => { throw new Error('rede desligada no teste'); } }, {});
}

test('cancelOp marca a operação ativa e check() lança CancelledError', () => {
  const em = makeManager();
  const op = em.beginOp('rom:teste');
  assert.equal(op.aborted, false);
  op.check(); // ainda não cancelada: não lança
  assert.equal(em.cancelOp('rom:teste'), true);
  assert.equal(op.aborted, true);
  assert.throws(() => op.check(), CancelledError);
});

test('cancelOp de chave sem operação ativa não faz nada', () => {
  const em = makeManager();
  assert.equal(em.cancelOp('nao-existe'), false);
});

test('endOp remove a operação ativa e cancelOp deixa de encontrá-la', () => {
  const em = makeManager();
  const op = em.beginOp('rom:x');
  em.endOp('rom:x', op);
  assert.equal(em.cancelOp('rom:x'), false);
  assert.equal(op.aborted, false);
});

test('endOp de uma operação antiga não remove a nova com a mesma chave', () => {
  const em = makeManager();
  const antiga = em.beginOp('rom:x');
  const nova = em.beginOp('rom:x'); // segundo clique enquanto a primeira ainda roda
  em.endOp('rom:x', antiga);
  assert.equal(em.cancelOp('rom:x'), true);
  assert.equal(nova.aborted, true);
  assert.equal(antiga.aborted, false);
});

test('download de core com operação cancelada termina em CancelledError', async () => {
  const em = makeManager();
  const op = em.beginOp('rom:core');
  em.cancelOp('rom:core');
  await assert.rejects(em.ensureCore('snes9x', op), CancelledError);
  em.endOp('rom:core', op);
});
