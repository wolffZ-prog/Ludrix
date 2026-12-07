const APPEARANCE_PRESETS = [
  { id: 'editorial', name: 'Padrão', desc: 'Iridescente e vidro. A moldura de origem do Ludrix.', patch: { appearance_preset: 'editorial', face: 'arquivo', theme: 'system', theme_mode: 'system', animations: 'light', reduce_motion: false, high_contrast: false, parallax: true, detail_art: 'auto', glass: true, glass_alpha: 40, accent_from_cover: true, cover_accent_intensity: 80, cover_accent_contrast: 60, accent_mode: 'theme', accent: '' } },
  { id: 'vigilia', name: 'Vigília', desc: 'Observatório à noite: estrelas, órbita e capas em destaque.', patch: { appearance_preset: 'vigilia', face: 'planetario', theme: 'dark', theme_mode: 'system', animations: 'light', reduce_motion: false, high_contrast: false, parallax: true, detail_art: 'sharp', glass: true, glass_alpha: 34, accent_from_cover: true, cover_accent_intensity: 80, cover_accent_contrast: 60, accent_mode: 'theme', accent: '' } },
  { id: 'remessa', name: 'Remessa', desc: 'Carta com selo postal, papel claro e leitura direta.', patch: { appearance_preset: 'remessa', face: 'carimbo', theme: 'light', theme_mode: 'system', animations: 'light', reduce_motion: false, high_contrast: false, parallax: false, detail_art: 'auto', glass: false, glass_alpha: 34, accent_from_cover: false, cover_accent_intensity: 100, cover_accent_contrast: 60, accent_mode: 'theme', accent: '' } },
  { id: 'fita-gravada', name: 'Fita Gravada', desc: 'Caixa de cassete escura, movimento completo e cor da capa.', patch: { appearance_preset: 'fita-gravada', face: 'cassete', theme: 'dark', theme_mode: 'system', animations: 'full', reduce_motion: false, high_contrast: false, parallax: false, detail_art: 'auto', glass: false, glass_alpha: 34, accent_from_cover: true, cover_accent_intensity: 100, cover_accent_contrast: 60, accent_mode: 'theme', accent: '' } },
  { id: 'rascunho', name: 'Rascunho', desc: 'Papel quadriculado, sem movimento, para ler sem distração.', patch: { appearance_preset: 'rascunho', face: 'caderno', theme: 'light', theme_mode: 'system', animations: 'off', reduce_motion: true, high_contrast: false, parallax: false, detail_art: 'off', glass: false, glass_alpha: 34, accent_from_cover: false, cover_accent_intensity: 100, cover_accent_contrast: 60, accent_mode: 'theme', accent: '' } },
  { id: 'mosaico', name: 'Mosaico', desc: 'Azulejo noturno com vidro e cor da capa suave.', patch: { appearance_preset: 'mosaico', face: 'azulejo', theme: 'dark', theme_mode: 'system', animations: 'light', reduce_motion: false, high_contrast: false, parallax: false, detail_art: 'auto', glass: true, glass_alpha: 46, accent_from_cover: true, cover_accent_intensity: 50, cover_accent_contrast: 60, accent_mode: 'theme', accent: '' } },
  { id: 'pixel-cheio', name: 'Pixel Cheio', desc: 'Tramas de pixel, movimento completo e capas nítidas.', patch: { appearance_preset: 'pixel-cheio', face: 'pixel', theme: 'dark', theme_mode: 'system', animations: 'full', reduce_motion: false, high_contrast: false, parallax: true, detail_art: 'sharp', glass: false, glass_alpha: 34, accent_from_cover: false, cover_accent_intensity: 100, cover_accent_contrast: 60, accent_mode: 'theme', accent: '' } },
  { id: 'contraste', name: 'Alto contraste', desc: 'Sem transparência, sem movimento e leitura máxima.', patch: { appearance_preset: 'contraste', face: 'arquivo', theme: 'dark', theme_mode: 'system', animations: 'off', reduce_motion: true, high_contrast: true, parallax: false, detail_art: 'off', glass: false, glass_alpha: 34, accent_from_cover: false, cover_accent_intensity: 100, cover_accent_contrast: 60, accent_mode: 'theme', accent: '' } },
];
const APPEARANCE_STUDIO_KEYS = ['theme', 'theme_mode', 'face', 'accent', 'accent_mode', 'nav_layout', 'animations', 'reduce_motion', 'high_contrast', 'parallax', 'detail_art', 'glass', 'glass_alpha', 'accent_from_cover', 'cover_accent_intensity', 'cover_accent_contrast', 'home_spot', 'view_mode', 'hero_enabled', 'cover_slideshow', 'appearance_preset'];
const APPEARANCE_CONFIG_KEYS = new Set([...APPEARANCE_STUDIO_KEYS, 'fx_scanlines', 'fx_grain', 'card_radius', 'card_tilt', 'focus_ring', 'frameless', 'status_position', 'clock', 'layout', 'nav', 'nav_hidden', 'nav_order', 'rail_icons', 'ui_scale', 'card_size', 'density', 'acrylic', 'fx_type', 'fx_intensity', 'card_hover', 'cover_slideshow_secs', 'detail_art']);
const STUDIO_MODES = ['system', 'dark', 'light'];
const STUDIO_MODE_LABEL = { system: 'Sistema', dark: 'Escuro', light: 'Claro' };
const STUDIO_ANIM_LABEL = { full: 'completas', light: 'leves', off: 'desligadas' };
const STUDIO_ACCENT_LABEL = { theme: 'Automática', system: 'Do Windows', custom: 'Minha cor' };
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
function studioPresetPatch(id) {
  const p = APPEARANCE_PRESETS.find(x => x.id === id);
  if (!p) return null;
  const patch = { ...p.patch };
  delete patch.accent;
  delete patch.accent_mode;
  return patch;
}
function studioApplyPreset(d, id) {
  const patch = studioPresetPatch(id);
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
  const acc = STUDIO_ACCENT_LABEL[d.accent_mode] || STUDIO_ACCENT_LABEL.theme;
  return `Base: ${base} · Modo: ${STUDIO_MODE_LABEL[studioModeOf(d)]} · Destaque: ${acc}${d.accent_from_cover ? ' + capa' : ''}`;
}
function studioPresetChanges(p, faces) {
  const x = p.patch;
  const face = (faces || []).find(f => f.id === x.face);
  const out = [`base ${face ? face.name : x.face}`, `modo ${STUDIO_MODE_LABEL[x.theme] || 'Sistema'}`, `animações ${STUDIO_ANIM_LABEL[x.animations] || x.animations}`];
  if (x.reduce_motion) out.push('reduzir movimento');
  if (x.high_contrast) out.push('alto contraste');
  if (x.accent_from_cover) out.push('cor da capa');
  if (x.glass) out.push('vidro');
  return out;
}
const STUDIO_SECTIONS = [['presets', 'Presets'], ['faces', 'Base'], ['accent', 'Cores'], ['effects', 'Efeitos'], ['themes', 'Temas']];
if (typeof module !== 'undefined' && module.exports) module.exports = {
  APPEARANCE_PRESETS, APPEARANCE_STUDIO_KEYS, APPEARANCE_CONFIG_KEYS, STUDIO_MODES, STUDIO_SECTIONS,
  appearancePresetTitle, studioIsFile, studioModeOf, studioModePatch, studioFacePatch, studioThemePatch,
  studioPresetPatch, studioApplyPreset, studioManual, studioMotion, studioChangedPatch, studioDropDeletedThemes,
  studioStatus, studioPresetChanges
};
