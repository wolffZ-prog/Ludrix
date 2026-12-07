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
  const next = R.studioApplyPreset(d, 'steam-library');
  assert.equal(next.accent, '#336699');
  assert.equal(next.accent_mode, 'custom');
  assert.equal(next.appearance_preset, 'steam-library');
});

test('preset não troca a base (face nem tema importado)', () => {
  const d = { ...base, face: 'pixel', theme: 'file:x', theme_mode: 'light' };
  const next = R.studioApplyPreset(d, 'epic-dark');
  assert.equal(next.face, 'pixel');
  assert.equal(next.theme, 'file:x');
  assert.equal(next.theme_mode, 'dark');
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

test('linha de status mostra base, modo e preset', () => {
  const s = R.studioStatus({ ...base, face: 'pixel', theme: 'light', appearance_preset: 'epic-dark' }, [], faces);
  assert.equal(s, 'Base: Pixel · Modo: Claro · Preset: Epic Dark');
});

test('linha de status usa o nome do tema importado', () => {
  const s = R.studioStatus({ ...base, theme: 'file:x', theme_mode: 'dark' }, [{ id: 'file:x', name: 'Noite' }], faces);
  assert.match(s, /^Base: Noite · Modo: Escuro/);
});

test('resumo do preset lista o que muda e nunca fala de base', () => {
  const p = R.APPEARANCE_PRESETS.find(x => x.id === 'steam-library');
  const changes = R.studioPresetChanges(p);
  assert.ok(changes.includes('modo Escuro'));
  assert.ok(changes.includes('vidro médio'));
  assert.ok(changes.some(c => c.startsWith('cantos')));
  assert.equal(changes.some(c => c.startsWith('base')), false);
});

test('todo preset define modo e os seis itens de efeito', () => {
  for (const p of R.APPEARANCE_PRESETS) {
    assert.ok(['system', 'dark', 'light'].includes(p.mode), p.id);
    assert.deepEqual(Object.keys(p.levels).sort(), ['blur', 'cover', 'dim', 'glass', 'motion', 'radius'], p.id);
  }
});

test('nomes de preset não usam o prefixo Ludrix', () => {
  for (const p of R.APPEARANCE_PRESETS) assert.equal(/^ludrix\b/i.test(p.name), false, p.name);
});

test('presets têm ids e nomes únicos', () => {
  const ids = R.APPEARANCE_PRESETS.map(p => p.id);
  const names = R.APPEARANCE_PRESETS.map(p => p.name);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(names).size, names.length);
  assert.ok(R.APPEARANCE_PRESETS.length >= 12);
});

test('preset nunca grava face nem tema', () => {
  for (const p of R.APPEARANCE_PRESETS) {
    const patch = R.studioPresetPatch(p.id, { theme: 'file:x', theme_mode: 'system' });
    assert.equal('face' in patch, false, p.id);
    assert.equal('theme' in patch, false, p.id);
    assert.equal(patch.theme_mode, p.mode, p.id);
  }
});

test('preset nunca grava cor de destaque', () => {
  for (const p of R.APPEARANCE_PRESETS) {
    const patch = R.studioPresetPatch(p.id);
    assert.equal('accent' in patch, false, p.id);
    assert.equal('accent_mode' in patch, false, p.id);
  }
});

test('cada item de nível cobre os quatro níveis com ajuda própria', () => {
  for (const item of R.STUDIO_LEVEL_ITEMS) {
    for (const level of R.STUDIO_LEVELS) {
      assert.ok(item.levels[level], `${item.id}.${level}`);
      assert.ok(item.help[level] && item.help[level].length > 3, `${item.id}.${level} sem ajuda`);
    }
    assert.ok(R.STUDIO_SECTIONS.some(([id]) => id === item.section), item.id);
  }
});

test('chaves de todos os níveis estão na lista salva pelo Estúdio', () => {
  for (const item of R.STUDIO_LEVEL_ITEMS)
    for (const level of R.STUDIO_LEVELS)
      for (const k of Object.keys(item.levels[level]))
        assert.ok(R.APPEARANCE_STUDIO_KEYS.includes(k), `${item.id}.${level} usa ${k}`);
});

test('um nível altera só as chaves do próprio item', () => {
  const d = { ...base, glass: true, glass_alpha: 34, backdrop_blur: 10, backdrop_dim: 42, card_radius: 'padrao', accent_from_cover: true, cover_accent_intensity: 70 };
  for (const item of R.STUDIO_LEVEL_ITEMS)
    for (const level of R.STUDIO_LEVELS) {
      const patch = R.studioLevelPatch(item.id, level);
      const next = R.studioManual(d, patch);
      for (const other of R.STUDIO_LEVEL_ITEMS) {
        if (other.id === item.id) continue;
        for (const k of Object.keys(other.levels.mid))
          assert.equal(next[k], d[k], `${item.id}.${level} alterou ${k} de ${other.id}`);
      }
    }
});

test('studioLevelOf identifica o nível aplicado e retorna personalizado quando misturado', () => {
  for (const item of R.STUDIO_LEVEL_ITEMS)
    for (const level of R.STUDIO_LEVELS) {
      const d = { ...base, ...R.studioLevelPatch(item.id, level) };
      assert.equal(R.studioLevelOf(d, item.id), level, `${item.id}.${level}`);
    }
  const mixed = { ...base, ...R.studioLevelPatch('glass', 'low'), glass_alpha: 21 };
  assert.equal(R.studioLevelOf(mixed, 'glass'), 'custom');
  assert.equal(R.studioLevelOf(base, 'nao-existe'), 'custom');
});

test('um nível muda o preset para personalizado e não mexe em outro item', () => {
  const d = { ...base, backdrop_blur: 10, card_radius: 'padrao' };
  const next = R.studioManual(d, R.studioLevelPatch('glass', 'off'));
  assert.equal(next.appearance_preset, 'custom');
  assert.equal(next.backdrop_blur, 10);
  assert.equal(next.card_radius, 'padrao');
  assert.equal(next.glass, false);
});

test('movimento Desligado usa reduzir movimento sem apagar a animação escolhida', () => {
  const d = { ...base, animations: 'full', parallax: true };
  const off = R.studioManual(d, R.studioLevelPatch('motion', 'off'));
  assert.equal(off.reduce_motion, true);
  assert.equal(off.animations, 'full');
  const back = R.studioManual(off, R.studioLevelPatch('motion', 'low'));
  assert.equal(back.reduce_motion, false);
  assert.equal(back.animations, 'light');
});
