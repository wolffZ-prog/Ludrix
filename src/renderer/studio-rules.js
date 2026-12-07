const APPEARANCE_PRESETS = [
  { id: 'ludrix-default', name: 'Balanced', desc: 'Os ajustes de origem do Ludrix. Ponto de partida neutro.', mode: 'system', levels: { glass: 'mid', blur: 'mid', dim: 'mid', motion: 'mid', radius: 'mid', cover: 'mid' }, extra: { high_contrast: false, fx_scanlines: false } },
  { id: 'steam-library', name: 'Steam Library', desc: 'Escuro, capas em destaque e cantos suaves.', mode: 'dark', levels: { glass: 'mid', blur: 'mid', dim: 'mid', motion: 'mid', radius: 'low', cover: 'mid' }, extra: { high_contrast: false, fx_scanlines: false } },
  { id: 'epic-dark', name: 'Epic Dark', desc: 'Fundo bem escuro, cantos retos e cor da capa forte.', mode: 'dark', levels: { glass: 'off', blur: 'off', dim: 'high', motion: 'high', radius: 'off', cover: 'high' }, extra: { high_contrast: false, fx_scanlines: false } },
  { id: 'xbox-console', name: 'Xbox Console', desc: 'Escuro com transparência leve e movimento suave.', mode: 'dark', levels: { glass: 'low', blur: 'low', dim: 'mid', motion: 'mid', radius: 'low', cover: 'off' }, extra: { high_contrast: false, fx_scanlines: false } },
  { id: 'playstation-home', name: 'PlayStation Home', desc: 'Vidro forte, desfoque alto e cantos arredondados.', mode: 'dark', levels: { glass: 'high', blur: 'high', dim: 'high', motion: 'high', radius: 'high', cover: 'high' }, extra: { high_contrast: false, fx_scanlines: false } },
  { id: 'gog-galaxy', name: 'GOG Galaxy', desc: 'Escuro e limpo, sem desfoque e com movimento leve.', mode: 'dark', levels: { glass: 'low', blur: 'off', dim: 'low', motion: 'low', radius: 'mid', cover: 'off' }, extra: { high_contrast: false, fx_scanlines: false } },
  { id: 'battle-net', name: 'Battle.net Frost', desc: 'Painéis sólidos, cantos retos e sem animação.', mode: 'dark', levels: { glass: 'off', blur: 'off', dim: 'mid', motion: 'off', radius: 'off', cover: 'low' }, extra: { high_contrast: false, fx_scanlines: false } },
  { id: 'ea-app', name: 'EA App Clean', desc: 'Claro, painéis sólidos e movimento leve.', mode: 'light', levels: { glass: 'off', blur: 'off', dim: 'off', motion: 'low', radius: 'low', cover: 'off' }, extra: { high_contrast: false, fx_scanlines: false } },
  { id: 'ubisoft-connect', name: 'Ubisoft Connect', desc: 'Escuro com leve desfoque e cor da capa discreta.', mode: 'dark', levels: { glass: 'mid', blur: 'low', dim: 'low', motion: 'mid', radius: 'mid', cover: 'low' }, extra: { high_contrast: false, fx_scanlines: false } },
  { id: 'rockstar-noir', name: 'Rockstar Noir', desc: 'Preto, linhas de varredura e sem movimento.', mode: 'dark', levels: { glass: 'high', blur: 'high', dim: 'high', motion: 'off', radius: 'off', cover: 'off' }, extra: { high_contrast: false, fx_scanlines: true } },
  { id: 'playnite-fullscreen', name: 'Playnite Fullscreen', desc: 'Tela cheia, arte bem visível e movimento completo.', mode: 'dark', levels: { glass: 'off', blur: 'mid', dim: 'high', motion: 'high', radius: 'off', cover: 'high' }, extra: { high_contrast: false, fx_scanlines: false } },
  { id: 'amazon-light', name: 'Amazon Light', desc: 'Claro com leve desfoque e cantos suaves.', mode: 'light', levels: { glass: 'low', blur: 'low', dim: 'off', motion: 'low', radius: 'low', cover: 'off' }, extra: { high_contrast: false, fx_scanlines: false } },
  { id: 'itch-minimal', name: 'itch Minimal', desc: 'Claro, sem efeitos e sem movimento.', mode: 'light', levels: { glass: 'off', blur: 'off', dim: 'off', motion: 'off', radius: 'mid', cover: 'off' }, extra: { high_contrast: false, fx_scanlines: false } },
  { id: 'high-contrast', name: 'High Contrast', desc: 'Sem transparência, sem movimento e leitura máxima.', mode: 'dark', levels: { glass: 'off', blur: 'off', dim: 'high', motion: 'off', radius: 'off', cover: 'off' }, extra: { high_contrast: true, fx_scanlines: false } }
];
const APPEARANCE_STUDIO_KEYS = ['theme', 'theme_mode', 'face', 'accent', 'accent_mode', 'nav_layout', 'animations', 'reduce_motion', 'high_contrast', 'parallax', 'detail_art', 'glass', 'glass_alpha', 'accent_from_cover', 'cover_accent_intensity', 'cover_accent_contrast', 'backdrop_blur', 'backdrop_dim', 'card_radius', 'fx_scanlines', 'home_spot', 'view_mode', 'hero_enabled', 'cover_slideshow', 'appearance_preset'];
const STUDIO_LEVELS = ['off', 'low', 'mid', 'high'];
const STUDIO_LEVEL_LABEL = { off: 'Desligado', low: 'Baixo', mid: 'Médio', high: 'Alto' };
const STUDIO_LEVEL_ITEMS = [
  { id: 'glass', section: 'effects', name: 'Vidro', hint: 'Quanto da arte do jogo aparece atrás dos painéis.', levels: {
    off: { glass: false }, low: { glass: true, glass_alpha: 20 }, mid: { glass: true, glass_alpha: 34 }, high: { glass: true, glass_alpha: 60 } },
    help: { off: 'Painéis sólidos, sem transparência.', low: 'Pouca arte atrás dos painéis.', mid: 'Transparência padrão do Ludrix.', high: 'Arte bem visível atrás dos painéis.' } },
  { id: 'blur', section: 'effects', name: 'Desfoque do fundo', hint: 'Desfoque da arte que fica atrás da biblioteca.', levels: {
    off: { backdrop_blur: 0 }, low: { backdrop_blur: 4 }, mid: { backdrop_blur: 10 }, high: { backdrop_blur: 20 } },
    help: { off: 'Arte de fundo nítida.', low: 'Desfoque leve.', mid: 'Desfoque padrão.', high: 'Arte bem desfocada.' } },
  { id: 'dim', section: 'effects', name: 'Escurecimento do fundo', hint: 'Quão escura fica a arte de fundo.', levels: {
    off: { backdrop_dim: 0 }, low: { backdrop_dim: 25 }, mid: { backdrop_dim: 42 }, high: { backdrop_dim: 60 } },
    help: { off: 'Arte sem escurecer.', low: 'Escurecimento leve.', mid: 'Escurecimento padrão.', high: 'Fundo bem escuro, textos mais legíveis.' } },
  { id: 'motion', section: 'effects', name: 'Movimento', hint: 'Animações de telas, botões, cartões e paralaxe.', levels: {
    off: { reduce_motion: true }, low: { reduce_motion: false, animations: 'light', parallax: false }, mid: { reduce_motion: false, animations: 'light', parallax: true }, high: { reduce_motion: false, animations: 'full', parallax: true } },
    help: { off: 'Sem transições nem paralaxe.', low: 'Animações leves, sem paralaxe.', mid: 'Animações leves com paralaxe.', high: 'Animações completas com paralaxe.' } },
  { id: 'radius', section: 'effects', name: 'Cantos dos cartões', hint: 'Arredondamento das capas e painéis.', levels: {
    off: { card_radius: 'reto' }, low: { card_radius: 'suave' }, mid: { card_radius: 'padrao' }, high: { card_radius: 'redondo' } },
    help: { off: 'Cantos retos.', low: 'Cantos suaves.', mid: 'Cantos padrão do Ludrix.', high: 'Cantos bem arredondados.' } },
  { id: 'cover', section: 'effects', name: 'Cor da capa no destaque', hint: 'Quanto a cor do jogo em foco entra no destaque. Só aparece com um jogo em foco.', levels: {
    off: { accent_from_cover: false }, low: { accent_from_cover: true, cover_accent_intensity: 40 }, mid: { accent_from_cover: true, cover_accent_intensity: 70 }, high: { accent_from_cover: true, cover_accent_intensity: 100 } },
    help: { off: 'Usa só a cor de destaque.', low: 'Cor da capa em 40%.', mid: 'Cor da capa em 70%.', high: 'Cor da capa em 100%.' } }
];
function studioLevelItem(id) { return STUDIO_LEVEL_ITEMS.find(i => i.id === id) || null; }
function studioLevelOf(d, id) {
  const item = studioLevelItem(id); if (!item) return 'custom';
  for (const level of STUDIO_LEVELS) {
    const patch = item.levels[level];
    if (Object.keys(patch).every(k => JSON.stringify(d[k]) === JSON.stringify(patch[k]))) return level;
  }
  return 'custom';
}
function studioLevelPatch(id, level) {
  const item = studioLevelItem(id);
  return item && item.levels[level] ? { ...item.levels[level] } : {};
}
function studioLevelHelp(id, level) {
  const item = studioLevelItem(id);
  return item && item.help[level] ? item.help[level] : 'Ajuste personalizado. Escolha um nível para voltar ao padrão deste item.';
}
const APPEARANCE_CONFIG_KEYS = new Set([...APPEARANCE_STUDIO_KEYS, 'fx_scanlines', 'fx_grain', 'card_radius', 'focus_ring', 'frameless', 'status_position', 'clock', 'layout', 'nav', 'nav_hidden', 'nav_order', 'rail_icons', 'ui_scale', 'card_size', 'density', 'acrylic', 'cover_slideshow_secs', 'detail_art']);
const STUDIO_MODES = ['system', 'dark', 'light'];
const STUDIO_MODE_LABEL = { system: 'Sistema', dark: 'Escuro', light: 'Claro' };
const STUDIO_ANIM_LABEL = { full: 'completas', light: 'leves', off: 'desligadas' };
function appearancePresetTitle(id) { return (APPEARANCE_PRESETS.find(p => p.id === id) || {}).name || 'Personalizado'; }
function studioIsFile(theme) { return String(theme || '').startsWith('file:'); }
function studioModeOf(d) {
  const m = studioIsFile(d.theme) ? d.theme_mode : d.theme;
  return STUDIO_MODES.includes(m) ? m : 'system';
}
function studioModePatch(d, mode) {
  if (!STUDIO_MODES.includes(mode)) return {};
  return studioIsFile(d.theme) ? { theme_mode: mode } : { theme: mode };
}
function studioFacePatch(d, face) { return { face, theme: studioModeOf(d) }; }
function studioThemePatch(d, id) { return { theme: id, theme_mode: studioModeOf(d) }; }
function studioPresetPatch(id, d = {}) {
  const p = APPEARANCE_PRESETS.find(x => x.id === id);
  if (!p) return null;
  const patch = { appearance_preset: p.id, ...studioModePatch(d, p.mode), ...p.extra };
  for (const [item, level] of Object.entries(p.levels)) Object.assign(patch, studioLevelPatch(item, level));
  return patch;
}
function studioApplyPreset(d, id) {
  const patch = studioPresetPatch(id, d);
  return patch ? { ...d, ...patch } : d;
}
function studioManual(d, patch) {
  const next = { ...d, ...patch };
  if (!Object.prototype.hasOwnProperty.call(patch, 'appearance_preset')) next.appearance_preset = 'custom';
  return next;
}
function studioMotion(d) { return d.reduce_motion ? 'off' : (d.animations || 'light'); }
function studioChangedPatch(orig, draft) {
  const patch = {};
  for (const k of APPEARANCE_STUDIO_KEYS)
    if (JSON.stringify(orig[k]) !== JSON.stringify(draft[k])) patch[k] = draft[k];
  return patch;
}
function studioDropDeletedThemes(d, deletedIds) {
  if (!deletedIds.includes(d.theme)) return d;
  return { ...d, theme: 'system', theme_mode: 'system' };
}
function studioStatus(d, themes, faces) {
  const file = studioIsFile(d.theme);
  const base = file
    ? ((themes || []).find(t => t.id === d.theme) || {}).name || 'Tema importado'
    : ((faces || []).find(f => f.id === (d.face || 'arquivo')) || {}).name || 'Padrão';
  return `Base: ${base} · Modo: ${STUDIO_MODE_LABEL[studioModeOf(d)]} · Preset: ${appearancePresetTitle(d.appearance_preset)}`;
}
function studioPresetChanges(p) {
  const out = [`modo ${STUDIO_MODE_LABEL[p.mode] || 'Sistema'}`];
  for (const [item, level] of Object.entries(p.levels)) {
    const it = studioLevelItem(item);
    out.push(`${it.name.toLowerCase()} ${STUDIO_LEVEL_LABEL[level].toLowerCase()}`);
  }
  if (p.extra.high_contrast) out.push('alto contraste');
  if (p.extra.fx_scanlines) out.push('linhas de varredura');
  return out;
}
const STUDIO_SECTIONS = [['presets', 'Presets'], ['base', 'Base'], ['effects', 'Efeitos'], ['themes', 'Temas']];
if (typeof module !== 'undefined' && module.exports) module.exports = {
  APPEARANCE_PRESETS, APPEARANCE_STUDIO_KEYS, APPEARANCE_CONFIG_KEYS, STUDIO_MODES, STUDIO_SECTIONS,
  STUDIO_LEVELS, STUDIO_LEVEL_LABEL, STUDIO_LEVEL_ITEMS,
  appearancePresetTitle, studioIsFile, studioModeOf, studioModePatch, studioFacePatch, studioThemePatch,
  studioPresetPatch, studioApplyPreset, studioManual, studioMotion, studioChangedPatch, studioDropDeletedThemes,
  studioStatus, studioPresetChanges, studioLevelItem, studioLevelOf, studioLevelPatch, studioLevelHelp
};
