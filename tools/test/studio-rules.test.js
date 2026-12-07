'use strict';
// Regras puras do Estúdio de Aparência (src/renderer/studio-rules.js).
// Não precisa de Electron nem de rede. Rodar: node --test tools/test/studio-rules.test.js

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const R = require(path.join(__dirname, '..', '..', 'src', 'renderer', 'studio-rules.js'));

const base = { theme: 'system', theme_mode: 'system', face: 'arquivo', accent: '', accent_mode: 'theme', nav_layout: 'rail', animations: 'full', reduce_motion: false, appearance_preset: 'editorial' };
const faces = [{ id: 'arquivo', name: 'Arquivo' }, { id: 'pixel', name: 'Pixel' }];

test('modo de uma face fica em theme e não mexe na face', () => {
  const d = { ...base, face: 'pixel', theme: 'dark' };
  const next = { ...d, ...R.studioModePatch(d, 'light') };
  assert.equal(next.theme, 'light');
  assert.equal(next.face, 'pixel');
});

test('modo de um tema importado fica em theme_mode', () => {
  const d = { ...base, theme: 'file:meu', theme_mode: 'dark' };
  assert.deepEqual(R.studioModePatch(d, 'light'), { theme_mode: 'light' });
  assert.equal(R.studioModeOf(d), 'dark');
});

test('modo inválido não gera patch', () => {
  assert.deepEqual(R.studioModePatch(base, 'roxo'), {});
});

test('trocar face mantém o modo e a barra de navegação', () => {
  const d = { ...base, theme: 'light' };
  const next = { ...d, ...R.studioFacePatch(d, 'pixel') };
  assert.equal(next.face, 'pixel');
  assert.equal(next.theme, 'light');
  assert.equal(next.nav_layout, 'rail');
});

test('trocar de tema importado para face usa o modo do tema', () => {
  const d = { ...base, theme: 'file:meu', theme_mode: 'light' };
  const next = { ...d, ...R.studioFacePatch(d, 'arquivo') };
  assert.equal(next.theme, 'light');
});

test('trocar para tema importado mantém o modo', () => {
  const d = { ...base, theme: 'dark' };
  const next = { ...d, ...R.studioThemePatch(d, 'file:x') };
  assert.equal(next.theme, 'file:x');
  assert.equal(next.theme_mode, 'dark');
});

test('preset não apaga a cor personalizada', () => {
  const d = { ...base, accent: '#336699', accent_mode: 'custom' };
  const next = R.studioApplyPreset(d, 'fita-gravada');
  assert.equal(next.accent, '#336699');
  assert.equal(next.accent_mode, 'custom');
  assert.equal(next.appearance_preset, 'fita-gravada');
  assert.equal(next.face, 'cassete');
});

test('preset desconhecido não muda nada', () => {
  assert.equal(R.studioApplyPreset(base, 'nao-existe'), base);
});

test('ajuste manual marca Personalizado, a menos que seja preset', () => {
  assert.equal(R.studioManual(base, { detail_art: 'off' }).appearance_preset, 'custom');
  assert.equal(R.studioManual(base, { appearance_preset: 'vigilia' }).appearance_preset, 'vigilia');
});

test('reduzir movimento não apaga animações', () => {
  const on = { ...base, reduce_motion: true };
  assert.equal(R.studioMotion(on), 'off');
  assert.equal(on.animations, 'full');
  assert.equal(R.studioMotion({ ...base, reduce_motion: false }), 'full');
});

test('patch gravado tem só o que mudou', () => {
  const orig = { ...base };
  const draft = { ...base, face: 'pixel', detail_art: 'sharp' };
  assert.deepEqual(R.studioChangedPatch(orig, draft), { face: 'pixel', detail_art: 'sharp' });
  assert.deepEqual(R.studioChangedPatch(orig, orig), {});
});

test('tema apagado que estava na base volta para o Sistema', () => {
  const d = { ...base, theme: 'file:gone', theme_mode: 'dark' };
  const next = R.studioDropDeletedThemes(d, ['file:gone']);
  assert.equal(next.theme, 'system');
  assert.equal(next.theme_mode, 'system');
});

test('tema apagado que não estava na base não mexe na base', () => {
  const d = { ...base, theme: 'file:ok', theme_mode: 'dark' };
  assert.equal(R.studioDropDeletedThemes(d, ['file:gone']), d);
});

test('linha de status mostra base, modo e destaque', () => {
  const s = R.studioStatus({ ...base, face: 'pixel', theme: 'light', accent_mode: 'custom', accent_from_cover: true }, [], faces);
  assert.match(s, /^Base: Pixel · Modo: Claro · Destaque: Minha cor \+ capa$/);
});

test('linha de status usa o nome do tema importado', () => {
  const s = R.studioStatus({ ...base, theme: 'file:x', theme_mode: 'dark' }, [{ id: 'file:x', name: 'Noite' }], faces);
  assert.match(s, /^Base: Noite · Modo: Escuro/);
});

test('resumo do preset lista o que muda', () => {
  const p = R.APPEARANCE_PRESETS.find(x => x.id === 'fita-gravada');
  const changes = R.studioPresetChanges(p, faces);
  assert.ok(changes.some(c => c.startsWith('base ')));
  assert.ok(changes.includes('animações completas'));
});

test('todo preset tem patch com face e modo', () => {
  for (const p of R.APPEARANCE_PRESETS) {
    assert.ok(p.patch.face, p.id);
    assert.ok(['system', 'dark', 'light'].includes(p.patch.theme), p.id);
  }
});

test('preset nunca grava cor de destaque', () => {
  for (const p of R.APPEARANCE_PRESETS) {
    const patch = R.studioPresetPatch(p.id);
    assert.equal('accent' in patch, false, p.id);
    assert.equal('accent_mode' in patch, false, p.id);
  }
});
