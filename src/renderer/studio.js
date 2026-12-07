function appearanceStudioPreviewUrl(c) {
  const theme = String(c.theme || 'system');
  if (studioIsFile(theme)) return '/api/theme/' + enc(theme) + '/preview';
  const scheme = theme === 'light' || theme === 'dark' ? theme : (document.documentElement.dataset.light === '1' ? 'light' : 'dark');
  return '/api/theme/' + enc((c.face || DEFAULT_FACE) + '-' + scheme) + '/preview';
}
function appearanceStudio() {
  if ($('#appearanceStudio')) return;
  S._appearanceOriginal = JSON.parse(JSON.stringify(S.config || {}));
  S._appearanceDraft = JSON.parse(JSON.stringify(S._appearanceOriginal));
  S._appearanceSection = 'presets';
  const profile = (PROF.list || []).find(p => p.id === PROF.active);
  const savedTo = profile ? `Salvo no perfil ${esc(profile.name)}` : 'Salvo nas preferências deste dispositivo';
  const root = document.createElement('div');
  root.id = 'appearanceStudio'; root.className = 'astudio';
  root.innerHTML = `<div class="asveil" onclick="appearanceStudioClose(false)"></div><section class="as-window" role="dialog" aria-modal="true" aria-labelledby="asTitle" tabindex="-1">
    <header class="as-head"><div class="as-brand"><span class="as-spark">${I.spark}</span><div><h2 id="asTitle">Estúdio de Aparência</h2><small>${savedTo} · prévia temporária</small></div></div><div class="as-modebar" id="asMode"></div><button class="ib as-close" onclick="appearanceStudioClose(false)" aria-label="Fechar">${I.x}</button></header>
    <div class="as-body"><nav class="as-nav" id="asNav"></nav><div class="as-content" id="asContent"></div><aside class="as-preview"><div class="as-prev-head"><div><b>Prévia visual</b><small>O app ao fundo também muda temporariamente</small></div><span class="as-live-dot">AO VIVO</span></div><div class="as-shot"><img id="asPreviewShot" alt="Prévia da aparência" onerror="this.classList.add('bad')"><div class="as-shot-fallback">${I.image}<span>Prévia indisponível</span></div></div><div class="as-mini"><div class="as-mini-top"><span class="as-mini-mark">LX</span><b>LudrixHub</b><span class="as-mini-current">BIBLIOTECA</span><i></i><i></i></div><div class="as-mini-hero"><span class="as-mini-copy"><small>AGORA NA SUA BIBLIOTECA</small><b>Uma coleção<br>do seu jeito</b><button>Continuar jogando</button></span><span class="as-mini-cover"></span></div><div class="as-mini-cards"><i></i><i></i><i></i><i></i></div></div><small class="as-caption" id="asCaption"></small></aside></div>
    <footer class="as-foot"><button class="btn s sm" onclick="appearanceStudioClose(false)">Descartar</button><span class="as-save-note">Nada será salvo até confirmar.</span><span class="sp"></span><button class="btn s sm" onclick="appearanceStudioReset()">Restaurar padrão</button><button class="btn s sm" onclick="appearanceStudioCopy()">Copiar</button><button class="btn s sm" onclick="appearanceStudioPaste()">Colar</button><button class="btn p" id="asApply" onclick="appearanceStudioApply()">${I.check} Aplicar ao perfil</button></footer>
  </section>`;
  document.body.appendChild(root);
  appearanceStudioRender();
  requestAnimationFrame(() => { root.classList.add('on'); root.querySelector('.as-window')?.focus(); });
  document.addEventListener('keydown', appearanceStudioKeydown);
}
function appearanceStudioKeydown(e) {
  const root = $('#appearanceStudio'); if (!root) return;
  if (e.key === 'Escape') { e.preventDefault(); if (!S._appearanceSaving) appearanceStudioClose(false); return; }
  if (e.key !== 'Tab') return;
  const items = [...root.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]')].filter(x => x.offsetParent !== null);
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function appearanceStudioSection(id) {
  if (!STUDIO_SECTIONS.some(([k]) => k === id)) return;
  S._appearanceSection = id; appearanceStudioRender();
}
function appearanceStudioHead(title, hint) { return `<div class="as-head-row"><h3>${title}</h3><span class="as-hint">${hint}</span></div>`; }
function appearanceStudioSeg(items, cur, fn) {
  return `<div class="as-seg" role="group">${items.map(([id, label]) => `<button class="${cur === id ? 'on' : ''}" aria-pressed="${cur === id}" onclick="${fn}('${id}')">${esc(label)}</button>`).join('')}</div>`;
}
function appearanceStudioSwitch(on, fn) { return `<button class="sw ${on ? 'on' : ''}" aria-pressed="${!!on}" onclick="${fn}"></button>`; }
function appearanceStudioSwatchCss(id, gr) {
  if (id === 'off') return 'background:repeating-linear-gradient(135deg,var(--card) 0 8px,var(--card2) 8px 16px)';
  const acc = cssVar('--accent');
  const cols = id === 'accent' ? [acc, `color-mix(in srgb,${acc} 45%,var(--bg))`, `color-mix(in srgb,${acc} 20%,var(--bg))`] : id === 'custom' ? [gr.c1 || '#6d28d9', gr.c2 || '#0ea5e9', `color-mix(in srgb,${gr.c1 || '#6d28d9'} 50%,${gr.c2 || '#0ea5e9'})`] : GRAD_COLORS[id] || ['#333', '#666', '#999'];
  return `background:linear-gradient(135deg,${cols[0]} 0%,${cols[1]} 55%,${cols[2]} 100%)`;
}
function appearanceStudioRender() {
  const root = $('#appearanceStudio'), draft = S._appearanceDraft;
  if (!root || !draft) return;
  const cur = S._appearanceSection || 'presets';
  $('#asNav').innerHTML = STUDIO_SECTIONS.map(([id, title]) => `<button class="as-navbtn ${cur === id ? 'on' : ''}" aria-pressed="${cur === id}" onclick="appearanceStudioSection('${id}')">${title}</button>`).join('');
  const modeBar = $('#asMode');
  if (modeBar) modeBar.innerHTML = appearanceStudioSeg([['system', 'Sistema'], ['dark', 'Escuro'], ['light', 'Claro']], studioModeOf(draft), 'appearanceStudioMode');
  const content = $('#asContent');
  if (cur === 'presets') content.innerHTML = appearanceStudioPresetsHtml(draft);
  else if (cur === 'faces') content.innerHTML = appearanceStudioBaseHtml(draft);
  else if (cur === 'accent') content.innerHTML = appearanceStudioColorsHtml(draft);
  else if (cur === 'themes') content.innerHTML = appearanceStudioThemesHtml(draft);
  else content.innerHTML = appearanceStudioEffectsHtml(draft);
  const shot = $('#asPreviewShot'); if (shot) shot.src = appearanceStudioPreviewUrl(draft);
  const caption = $('#asCaption'); if (caption) caption.textContent = studioStatus(draft, S.themes, S.faces);
}
function appearanceStudioPresetsHtml(draft) {
  const cards = APPEARANCE_PRESETS.map(p => {
    const on = draft.appearance_preset === p.id;
    const changes = studioPresetChanges(p, S.faces).join(' · ');
    return `<button class="as-preset ${on ? 'on' : ''}" aria-pressed="${on}" onclick="appearanceStudioPreset('${p.id}')"><img src="${appearanceStudioPreviewUrl({ ...draft, ...p.patch })}" alt="Prévia ${esc(p.name)}" loading="lazy" onerror="this.classList.add('bad')"><span class="as-preset-name"><b>${esc(p.name)}</b>${on ? '<em>EM USO</em>' : ''}</span><small>${esc(p.desc)}</small><small class="as-changes">Muda: ${esc(changes)}</small></button>`;
  }).join('');
  return appearanceStudioHead('Presets', 'Ponto de partida. Muda base, modo e efeitos; sua cor de destaque e a cor de fundo ficam.') + `<div class="as-presets">${cards}</div>`;
}
function appearanceStudioBaseHtml(draft) {
  const faces = S.faces || [];
  const imported = (S.themes || []).filter(t => t.id && t.id.startsWith('file:'));
  const file = studioIsFile(draft.theme);
  const faceChoices = faces.map(f => {
    const on = !file && draft.face === f.id;
    return `<button class="as-choice ${on ? 'on' : ''}" aria-pressed="${on}" title="${esc(f.description || '')}" onclick="appearanceStudioFace(${jsq(f.id)})"><img src="${appearanceStudioPreviewUrl({ ...draft, face: f.id, theme: studioModeOf(draft) })}" alt="Prévia ${esc(f.name)}" loading="lazy" onerror="this.classList.add('bad')"><span><b>${esc(f.name)}</b><small>${esc(f.description || '')}</small></span>${on ? '<em class="as-badge">ATIVA</em>' : ''}</button>`;
  }).join('');
  const themeChoices = imported.map(t => {
    const on = draft.theme === t.id;
    return `<button class="as-choice ${on ? 'on' : ''}" aria-pressed="${on}" onclick="appearanceStudioTheme(${jsq(t.id)})"><img src="/api/theme/${enc(t.id)}/preview" alt="Prévia ${esc(t.name)}" loading="lazy" onerror="this.classList.add('bad')"><span><b>${esc(t.name)}</b><small>${esc(studioThemeMeta(t))}</small></span>${on ? '<em class="as-badge">ATIVO</em>' : ''}</button>`;
  }).join('');
  return appearanceStudioHead('Base', 'Uma por vez: face embutida ou tema importado. Trocar a base mantém o modo e a cor.') + `<div class="as-sub"><b>Faces</b></div><div class="as-choices">${faceChoices}</div>${faces.length ? '' : '<p class="as-empty">As faces ainda estão carregando. Feche e reabra o Estúdio em instantes.</p>'}<div class="as-sub"><b>Temas importados</b><small>Editar e apagar ficam na aba Temas.</small></div>${imported.length ? `<div class="as-choices as-theme-choices">${themeChoices}</div>` : '<p class="as-empty">Nenhum tema importado ainda.</p>'}`;
}
function studioThemeMeta(t) {
  return [t.face ? 'Escuro e claro' : t.scheme === 'light' ? 'Claro' : 'Escuro', t.author, t.official ? 'oficial' : ''].filter(Boolean).join(' · ');
}
function appearanceStudioColorsHtml(draft) {
  const intensity = Math.max(0, Math.min(100, Number(draft.cover_accent_intensity ?? 100)));
  const gr = (S.custom && S.custom.gradient) || {}, grCur = gr.preset || 'off';
  const swatches = GRAD_PRESETS.map(([id, label]) => `<button class="as-swatch ${grCur === id ? 'on' : ''}" aria-pressed="${grCur === id}" title="${esc(label)}" onclick="appearanceStudioGradient('${id}')"><i style="${appearanceStudioSwatchCss(id, gr)}"></i><span>${esc(label)}</span></button>`).join('');
  const customColors = grCur === 'custom' ? `<div class="as-colors"><label class="as-color"><input type="color" value="${gr.c1 || '#6d28d9'}" onchange="appearanceStudioGradientColor('c1',this.value)"><span>Cor 1</span></label><label class="as-color"><input type="color" value="${gr.c2 || '#0ea5e9'}" onchange="appearanceStudioGradientColor('c2',this.value)"><span>Cor 2</span></label></div>` : '';
  const modes = [['theme', 'Automática'], ...(S.config.os === 'windows' ? [['system', 'Do Windows']] : []), ['custom', 'Minha cor']];
  const accentNow = draft.accent_mode === 'custom' ? esc(draft.accent || cssVar('--accent')) : '';
  const accentPick = draft.accent_mode === 'custom' ? `<div class="as-colors"><label class="as-color"><input type="color" value="${esc(draft.accent || cssVar('--accent'))}" oninput="appearanceStudioUpdate({accent:this.value},true,false)"><span>${accentNow}</span></label></div>` : '';
  const coverRange = draft.accent_from_cover ? `<div class="as-setting as-range"><span><b>Intensidade</b><small>0% usa só o destaque; 100% a cor da capa.</small></span><label><input type="range" min="0" max="100" step="5" value="${intensity}" oninput="appearanceStudioRange('cover_accent_intensity',this.value,'asIntensity')"><output id="asIntensity">${intensity}%</output></label></div><div class="as-setting"><span><b>Corrigir contraste</b><small>Protege a leitura dos controles quando a cor da capa é clara ou escura demais.</small></span>${appearanceStudioSwitch(draft.cover_accent_contrast !== false, `appearanceStudioUpdate({cover_accent_contrast:${draft.cover_accent_contrast === false}})`)}</div>` : '';
  return appearanceStudioHead('Cores', 'Não muda quando você troca de base.') +
    `<div class="as-tile"><h4>Destaque</h4><p>Automática segue a face ou o tema. Minha cor fica salva mesmo trocando de base.</p>${appearanceStudioSeg(modes, draft.accent_mode || 'theme', 'appearanceStudioAccentMode')}${accentPick}</div>` +
    `<div class="as-tile"><h4>Cor da capa</h4><p>Usa a cor do jogo em foco por cima do destaque. Só aparece com um jogo em foco.</p><div class="as-setting"><span><b>Cor acompanha a capa</b><small>Liga ou desliga a cor da capa.</small></span>${appearanceStudioSwitch(draft.accent_from_cover, `appearanceStudioUpdate({accent_from_cover:${!draft.accent_from_cover}})`)}</div>${coverRange}</div>` +
    `<div class="as-tile"><h4>Cores de fundo</h4><p>Degradê atrás da moldura. Salva na hora, independente da base e do modo.</p><div class="as-swatches">${swatches}</div>${customColors}</div>`;
}
function appearanceStudioEffectsHtml(draft) {
  const motion = studioMotion(draft);
  return appearanceStudioHead('Efeitos', 'Movimento e leitura. Aplica ao vivo.') +
    `<div class="as-setting as-stack"><span><b>Animações</b><small>Muda o movimento de telas, botões e cartões. Efeito atual: ${esc(STUDIO_ANIM_LABEL[motion] || motion)}.</small></span>${appearanceStudioSeg([['full', 'Completas'], ['light', 'Leves'], ['off', 'Desligadas']], draft.animations || 'light', 'appearanceStudioAnim')}</div>` +
    `<div class="as-setting"><span><b>Reduzir movimento</b><small>Desliga animações e paralaxe. Não apaga a escolha de animações acima.</small></span>${appearanceStudioSwitch(draft.reduce_motion, `appearanceStudioUpdate({reduce_motion:${!draft.reduce_motion}})`)}</div>` +
    `<div class="as-setting"><span><b>Arte no topo dos detalhes</b><small>Muda só a imagem do topo da página de um jogo.</small></span><select class="sel" onchange="appearanceStudioUpdate({detail_art:this.value})"><option value="auto" ${draft.detail_art === 'auto' ? 'selected' : ''}>Desfocada</option><option value="sharp" ${draft.detail_art === 'sharp' ? 'selected' : ''}>Nítida</option><option value="off" ${draft.detail_art === 'off' ? 'selected' : ''}>Desligada</option></select></div>` +
    `<div class="as-setting"><span><b>Alto contraste</b><small>Muda bordas e foco para leitura máxima.</small></span>${appearanceStudioSwitch(draft.high_contrast, `appearanceStudioUpdate({high_contrast:${!draft.high_contrast}})`)}</div>`;
}
function appearanceStudioThemesHtml(draft) {
  const imported = (S.themes || []).filter(t => t.id && t.id.startsWith('file:'));
  const rows = imported.map(t => {
    const on = draft.theme === t.id;
    return `<div class="as-theme-row ${on ? 'on' : ''}"><button class="as-choice ${on ? 'on' : ''}" aria-pressed="${on}" onclick="appearanceStudioTheme(${jsq(t.id)})"><img src="/api/theme/${enc(t.id)}/preview" alt="Prévia ${esc(t.name)}" loading="lazy" onerror="this.classList.add('bad')"><span><b>${esc(t.name)}</b><small>${esc(studioThemeMeta(t))}</small></span>${on ? '<em class="as-badge">ATIVO</em>' : ''}</button><div class="as-theme-acts"><button class="btn s xs" onclick="themeEdit(${jsq(t.id)})">${I.edit || ''} Editar</button><button class="btn s xs" onclick="themeExport(${jsq(t.id)},'lxtheme')">${I.ext || ''} Exportar</button><button class="btn s xs" onclick="themeDelete(${jsq(t.id)},${jsq(t.name)})">${I.trash || ''} Apagar</button></div></div>`;
  }).join('');
  return appearanceStudioHead('Temas', 'Importe, salve, edite e apague. Estes ficam guardados mesmo sem estar em uso.') +
    `<div class="as-toolbar-row"><button class="btn s sm" onclick="themeImport()">${I.plus || ''} Importar .lxtheme</button><button class="btn s sm" onclick="appearanceStudioSaveTheme()">${I.check || ''} Salvar aparência atual como tema</button>${imported.length ? `<button class="btn s sm" onclick="themeDeleteAll()">${I.trash || ''} Apagar todos <small>(${imported.length})</small></button>` : ''}</div>` +
    (imported.length ? `<div class="as-theme-list">${rows}</div>` : '<p class="as-empty">Nenhum tema importado ainda. Importe um .lxtheme ou salve a aparência atual.</p>');
}
function appearanceStudioPreset(id) {
  if (!S._appearanceDraft) return;
  S._appearanceDraft = studioApplyPreset(S._appearanceDraft, id);
  appearanceStudioPreview(); appearanceStudioRender();
}
function appearanceStudioUpdate(patch, manual = true, rerender = true) {
  if (!S._appearanceDraft) return;
  S._appearanceDraft = manual ? studioManual(S._appearanceDraft, patch) : { ...S._appearanceDraft, ...patch };
  appearanceStudioPreview();
  if (rerender) appearanceStudioRender();
}
async function appearanceStudioReset() {
  if (!S._appearanceDraft) return;
  const d = await api.get('/api/config/defaults?keys=' + encodeURIComponent(APPEARANCE_STUDIO_KEYS.join(',')));
  if (!d || d.error) return toast('err', 'Estúdio de Aparência', (d || {}).error || 'Não foi possível ler o padrão.');
  appearanceStudioUpdate(d, false);
  toast('ok', 'Estúdio de Aparência', 'Padrão na prévia. Confirme para salvar.');
}
async function appearanceStudioCopy() {
  const d = S._appearanceDraft; if (!d) return;
  const data = { format: 'ludrix-appearance', version: 1, settings: Object.fromEntries(APPEARANCE_STUDIO_KEYS.map(k => [k, d[k]])) };
  try { await navigator.clipboard.writeText(JSON.stringify(data, null, 2)); toast('ok', 'Estúdio de Aparência', 'Preset copiado.'); }
  catch { toast('err', 'Estúdio de Aparência', 'Não consegui acessar a área de transferência.'); }
}
async function appearanceStudioPaste() {
  let text = '';
  try { text = await navigator.clipboard.readText(); }
  catch { return toast('err', 'Estúdio de Aparência', 'Não consegui ler a área de transferência.'); }
  if (text.length > 20000) return toast('err', 'Estúdio de Aparência', 'Conteúdo grande demais para ser um preset.');
  let data = null; try { data = JSON.parse(text); } catch { }
  if (!data || data.format !== 'ludrix-appearance' || data.version !== 1 || !data.settings || typeof data.settings !== 'object')
    return toast('err', 'Estúdio de Aparência', 'A área de transferência não tem um preset do Ludrix.');
  const patch = {};
  for (const k of APPEARANCE_STUDIO_KEYS)
    if (Object.prototype.hasOwnProperty.call(data.settings, k) && ['string', 'boolean', 'number'].includes(typeof data.settings[k])) patch[k] = data.settings[k];
  if (!Object.keys(patch).length) return toast('err', 'Estúdio de Aparência', 'Nenhuma opção reconhecida no preset.');
  appearanceStudioUpdate(patch, true);
  toast('ok', 'Estúdio de Aparência', 'Preset colado. Confirme para salvar.');
}
function appearanceStudioRange(key, value, outputId) {
  const number = Math.max(0, Math.min(100, Number(value) || 0));
  appearanceStudioUpdate({ [key]: number }, true, false);
  const out = document.getElementById(outputId); if (out) out.textContent = number + '%';
}
function appearanceStudioMode(m) {
  if (!S._appearanceDraft) return;
  appearanceStudioUpdate(studioModePatch(S._appearanceDraft, m));
}
function appearanceStudioAnim(v) { appearanceStudioUpdate({ animations: v }); }
function appearanceStudioFace(id) {
  if (!S._appearanceDraft) return;
  appearanceStudioUpdate(studioFacePatch(S._appearanceDraft, id));
}
function appearanceStudioTheme(id) {
  if (!S._appearanceDraft) return;
  appearanceStudioUpdate(studioThemePatch(S._appearanceDraft, id));
}
async function appearanceStudioAccentMode(mode) {
  const patch = { accent_mode: mode };
  if (mode === 'system' && S.config.os === 'windows' && !S.sysAccent) {
    const r = await api.post('/api/window', { cmd: 'sys_accent' });
    S.sysAccent = (r && r.hex) || '';
  }
  if (mode === 'custom' && !S._appearanceDraft.accent) patch.accent = cssVar('--accent') || '#6b93d6';
  appearanceStudioUpdate(patch);
}
async function appearanceStudioGradient(id) {
  await cset({ gradient: { preset: id } });
  if (S._appearanceSection === 'accent' && $('#appearanceStudio')) appearanceStudioRender();
}
async function appearanceStudioGradientColor(key, value) {
  await cset({ gradient: { [key]: value } });
  if (S._appearanceSection === 'accent' && $('#appearanceStudio')) appearanceStudioRender();
}
function appearanceStudioPreview() {
  if (!S._appearanceOriginal || !S._appearanceDraft) return;
  S.config = { ...S._appearanceOriginal, ...S._appearanceDraft };
  applyTheme(); applyMotion(); applyAnim(); applyScale(); applyChrome(); applyRailIcons(); applyClock();
  if (typeof gameFocus === 'function') gameFocus(S._focusKey || S.stageKey || null);
  if (['home', 'store'].includes(S.view)) renderLibrary();
  const shot = $('#asPreviewShot'); if (shot) shot.src = appearanceStudioPreviewUrl(S._appearanceDraft);
}
function appearanceStudioRestore(config) {
  S.config = config;
  applyTheme(); applyMotion(); applyAnim(); applyScale(); applyChrome(); applyRailIcons(); applyClock();
  if (typeof gameFocus === 'function') gameFocus(S._focusKey || S.stageKey || null);
  if (['home', 'store'].includes(S.view)) renderLibrary();
  if (S.view === 'settings') renderSettings();
}
function appearanceStudioClose(save = false) {
  if (S._appearanceSaving) return;
  const original = S._appearanceOriginal;
  if (!original) { $('#appearanceStudio')?.remove(); return; }
  S._appearanceOriginal = null; S._appearanceDraft = null;
  document.removeEventListener('keydown', appearanceStudioKeydown);
  const root = $('#appearanceStudio'); if (root) { root.classList.remove('on'); setTimeout(() => root.remove(), 220); }
  appearanceStudioRestore(original);
}
async function appearanceStudioApply() {
  if (!S._appearanceOriginal || !S._appearanceDraft || S._appearanceSaving) return;
  const patch = studioChangedPatch(S._appearanceOriginal, S._appearanceDraft);
  if (!Object.keys(patch).length) { appearanceStudioClose(false); return; }
  S._appearanceSaving = true;
  const button = $('#asApply'); if (button) { button.disabled = true; button.textContent = 'Salvando…'; }
  const result = await api.post('/api/config', patch);
  if (!result || result.error) {
    S._appearanceSaving = false;
    if (button) { button.disabled = false; button.innerHTML = `${I.check} Aplicar ao perfil`; }
    return toast('err', 'Estúdio de Aparência', (result || {}).error || 'Não foi possível salvar.');
  }
  S.config = result; S._appearanceOriginal = null; S._appearanceDraft = null; S._appearanceSaving = false;
  document.removeEventListener('keydown', appearanceStudioKeydown);
  const root = $('#appearanceStudio'); if (root) { root.classList.remove('on'); setTimeout(() => root.remove(), 220); }
  appearanceStudioRestore(result);
  toast('ok', 'Aparência salva', `Preset ${appearancePresetTitle(result.appearance_preset || 'custom')} aplicado.`);
}
function appearanceStudioSaveTheme() {
  const d = S._appearanceDraft; if (!d) return;
  modal({ title: 'Salvar como tema', text: 'Guarda o modo e a cor de destaque desta aparência como um tema que pode ser editado, exportado e aplicado depois.', input: 'Meu tema', ok: 'Salvar', onOk: async v => {
    const name = String(v || '').trim(); if (!name) return toast('err', 'Nome vazio', 'Dê um nome ao tema.');
    const mode = studioModeOf(d);
    const scheme = mode === 'light' || mode === 'dark' ? mode : (document.documentElement.dataset.light === '1' ? 'light' : 'dark');
    const accent = d.accent_mode === 'custom' && d.accent ? d.accent : (cssVar('--accent') || '');
    const r = await api.post('/api/theme/save', { name, scheme, accent });
    if (r.error) return toast('err', 'Não foi possível concluir', r.error);
    S.themes = await api.get('/api/themes/full');
    appearanceStudioRender(); toast('ok', 'Tema salvo', name);
  } });
}
function appearanceStudioThemesChanged(deletedIds = []) {
  if (!S._appearanceDraft) return;
  S._appearanceDraft = studioDropDeletedThemes(S._appearanceDraft, deletedIds);
  appearanceStudioPreview(); appearanceStudioRender();
}
