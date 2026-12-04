'use strict';
// Testes da pré-visualização de .lxtheme (pergunta "Instalar tema?"): lê nome e autor sem instalar nada.
// Usa o código compilado em dist/ e um .lxtheme gerado na hora. Não toca no perfil do usuário.
// Rodar: npm run build && node --test tools/test/theme-peek.test.js

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'ludrix-peek-'));
process.env.LUDRIX_DATA = DATA;

const realLoad = Module._load;
Module._load = function (request, ...rest) {
  if (request === 'electron') return { app: { getAppPath: () => ROOT, getPath: () => DATA, isPackaged: false, getVersion: () => '0.0.0', on() { } }, shell: {}, dialog: {}, ipcMain: { handle() { }, on() { } }, BrowserWindow: class { }, screen: {}, Menu: {}, Tray: class { }, nativeImage: {}, clipboard: {}, net: {}, protocol: {} };
  return realLoad.call(this, request, ...rest);
};

const AdmZip = require(path.join(ROOT, 'node_modules', 'adm-zip'));
const themes = require(path.join(ROOT, 'dist', 'main', 'themes.js'));
const paths = require(path.join(ROOT, 'dist', 'main', 'paths.js'));

function makeTheme(name, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ludrix-peek-src-'));
  const file = path.join(dir, 'tema.lxtheme');
  const z = new AdmZip();
  for (const [entry, body] of Object.entries(files)) z.addFile(entry, Buffer.from(body, 'utf8'));
  z.writeZip(file);
  return file;
}

test('lê nome e autor do .lxtheme sem instalar', () => {
  const file = makeTheme('x', { 'Meu Tema Peek/theme.json': JSON.stringify({ name: 'Meu Tema Peek', author: 'Fulano', scheme: 'dark', vars: {} }), 'Meu Tema Peek/extra.css': 'body{}' });
  const before = fs.existsSync(paths.THEMES) ? fs.readdirSync(paths.THEMES) : [];
  const r = themes.themePeek(file);
  assert.equal(r.error, undefined, String(r.error));
  assert.equal(r.name, 'Meu Tema Peek');
  assert.equal(r.author, 'Fulano');
  assert.equal(r.count, 1);
  const after = fs.existsSync(paths.THEMES) ? fs.readdirSync(paths.THEMES) : [];
  assert.deepEqual(after, before, 'a leitura prévia instalou o tema');
});

test('arquivo sem theme.json é recusado na pré-visualização', () => {
  const file = makeTheme('x', { 'solto.txt': 'nada' });
  const r = themes.themePeek(file);
  assert.ok(r.error, 'deveria recusar um arquivo sem theme.json');
});
