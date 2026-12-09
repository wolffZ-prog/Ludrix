#!/usr/bin/env node
'use strict';
// Teste de regressão do Estúdio de Aparência no app real (Electron + Chrome DevTools).
// Usa um diretório de dados temporário (LUDRIX_DATA), então não toca no perfil do usuário.
// Linux sem tela: rodar com xvfb-run (ou DISPLAY já definido).

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..', '..');
const PORT = Number(process.env.LUDRIX_E2E_PORT || 9333);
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

async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ludrix-e2e-data-'));
  // compila antes: o build de release apaga dist/
  cp.execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', path.join(ROOT, 'tsconfig.json')], { cwd: ROOT, stdio: 'inherit' });
  const electron = require('electron'); // em Node, devolve o caminho do binário do Electron
  const args = [...(process.platform === 'linux' ? ['--no-sandbox'] : []), `--remote-debugging-port=${PORT}`, '.'];
  const env = { ...process.env, LUDRIX_DATA: dataDir };
  const app = cp.spawn(electron, args, { cwd: ROOT, env, stdio: 'ignore', detached: process.platform !== 'win32' });
  const killApp = () => { try { process.platform === 'win32' ? cp.spawnSync('taskkill', ['/pid', String(app.pid), '/t', '/f']) : process.kill(-app.pid, 'SIGTERM'); } catch { } };
  let browser;
  try {
    await waitCdp();
    browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`);
    const page = browser.contexts().flatMap((c) => c.pages()).find((p) => p.url().includes('127.0.0.1')) || await new Promise((r) => setTimeout(r, 1000)).then(() => browser.contexts()[0].pages()[0]);
    // o teste de copiar/colar precisa da permissão de área de transferência
    await browser.contexts()[0].grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin }).catch(() => { });
    const consoleErrors = [];
    const httpErrors = [];
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
    page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
    page.on('response', (r) => { if (r.status() >= 400) httpErrors.push(`${r.status()} ${new URL(r.url()).pathname}`); });

    await page.waitForFunction(() => typeof appearanceStudio === 'function' && typeof S === 'object' && !!S.config, null, { timeout: 60000 });
    await sleep(1000);

    console.log('Estúdio de Aparência');
    const presetIds = await page.evaluate(() => APPEARANCE_PRESETS.map((p) => p.id));
    const before = await page.evaluate(() => ({ preset: S.config.appearance_preset, intensity: S.config.cover_accent_intensity }));

    await page.evaluate(() => appearanceStudio());
    await page.waitForSelector('#appearanceStudio .as-window', { timeout: 10000 });
    await sleep(500);
    await page.screenshot({ path: path.join(SHOTS, '01-presets.png') });

    // layout: conteúdo precisa ficar abaixo das abas, nunca dentro delas
    const layout = await page.evaluate(() => {
      const nav = document.querySelector('#asNav')?.getBoundingClientRect();
      const content = document.querySelector('#asContent')?.getBoundingClientRect();
      const cards = [...document.querySelectorAll('#asContent .as-preset')].map((el) => el.getBoundingClientRect());
      const navCards = document.querySelectorAll('#asNav .as-preset, #asNav .as-choice, #asNav .as-setting').length;
      return { navBottom: nav?.bottom, contentTop: content?.top, cardsInside: cards.length > 0 && cards.every((r) => r.left >= (content?.left || 0) - 1 && r.right <= (content?.right || 0) + 1), navCards };
    });
    check('presets ficam dentro da área de conteúdo', layout.cardsInside);
    check('abas não contêm conteúdo', layout.navCards === 0, `${layout.navCards} elementos nas abas`);
    check('conteúdo começa abaixo das abas', layout.contentTop >= layout.navBottom - 1, `content ${layout.contentTop} / abas ${layout.navBottom}`);

    const tabNames = await page.evaluate(() => [...document.querySelectorAll('#asNav .as-tab')].map((b) => b.textContent.trim()));
    check('abas do Estúdio são Presets, Base, Efeitos e Temas', tabNames.join('|') === 'Presets|Base|Efeitos|Temas', tabNames.join('|'));
    check('não há aba Cores', !tabNames.some((t) => /cores/i.test(t)));
    for (const sec of ['presets', 'base', 'effects', 'themes']) {
      await page.evaluate((s) => appearanceStudioSection(s), sec);
      await sleep(300);
      await page.screenshot({ path: path.join(SHOTS, `02-${sec}.png`) });
      const ok = await page.evaluate(() => { const h = document.querySelector('#asContent h3'); return !!h && h.textContent.trim().length > 0 && !document.querySelector('#asNav .as-choice, #asNav .as-setting'); });
      check(`seção ${sec} renderiza no conteúdo`, ok);
    }

    await page.evaluate(() => appearanceStudioSection('base'));
    await sleep(200);
    const baseImported = await page.evaluate(() => document.querySelectorAll('#asContent img[src*="file%3A"], #asContent img[src*="file:"]').length);
    check('aba Base não lista temas importados', baseImported === 0, `${baseImported}`);
    const baseLevels = await page.evaluate(() => document.querySelectorAll('#asContent .as-item').length);
    check('aba Base não tem níveis de efeito', baseLevels === 0, `${baseLevels}`);

    await page.evaluate(() => appearanceStudioSection('effects'));
    await sleep(200);
    const effectsLevels = await page.evaluate(() => document.querySelectorAll('#asContent .as-levels button').length);
    check('aba Efeitos tem seis itens com quatro níveis', effectsLevels === 24, `${effectsLevels}`);

    await page.evaluate(() => appearanceStudioSection('effects'));
    const beforeLevel = await page.evaluate(() => ({ blur: S._appearanceDraft.backdrop_blur, dim: S._appearanceDraft.backdrop_dim }));
    await page.evaluate(() => appearanceStudioLevel('glass', 'off'));
    const afterLevel = await page.evaluate(() => ({ glass: S._appearanceDraft.glass, blur: S._appearanceDraft.backdrop_blur, dim: S._appearanceDraft.backdrop_dim }));
    check('nível Vidro Desligado desliga o vidro', afterLevel.glass === false, JSON.stringify(afterLevel));
    check('nível de um item não reseta outros', afterLevel.blur === beforeLevel.blur && afterLevel.dim === beforeLevel.dim, `${JSON.stringify(beforeLevel)} → ${JSON.stringify(afterLevel)}`);

    // prévia temporária: troca o preset no rascunho sem gravar
    const pick = presetIds.find((id) => id !== before.preset) || presetIds[0];
    await page.evaluate((id) => appearanceStudioPreset(id), pick);
    await sleep(300);
    const draftPreset = await page.evaluate(() => S._appearanceDraft.appearance_preset);
    check('preset escolhido vira prévia', draftPreset === pick, `draft=${draftPreset}`);
    const liveDuringPreview = await page.evaluate(() => S.config.appearance_preset);
    check('prévia aplica ao vivo', liveDuringPreview === pick, `config=${liveDuringPreview}`);
    await page.evaluate(() => appearanceStudioSection('presets'));
    await sleep(200);
    const thumbSig = await page.evaluate(() => [...document.querySelectorAll('#asContent .as-preset .as-thumb')].map((t) => t.innerHTML.replace(/\s+/g, '')));
    check('miniaturas dos presets mostram efeitos diferentes', new Set(thumbSig).size >= 10, `${new Set(thumbSig).size} de ${thumbSig.length}`);
    await page.evaluate(() => appearanceStudioPreset('rockstar-noir'));
    await sleep(250);
    check('preset com linhas de varredura liga na prévia', await page.evaluate(() => document.body.classList.contains('fx-scan')));
    await page.evaluate(() => appearanceStudioPreset('playstation-home'));
    await sleep(250);
    const radiusVar = await page.evaluate(() => document.body.style.getPropertyValue('--cr'));
    check('preset com cantos redondos muda o raio na prévia', radiusVar === '16px', `--cr=${radiusVar}`);

    // regras do Estúdio (só no rascunho, sem gravar)
    await page.evaluate(() => { appearanceStudioUpdate({ face: 'pixel', theme: 'dark', nav_layout: 'rail', accent_mode: 'custom', accent: '#336699', animations: 'full' }, true, false); });
    await page.evaluate(() => appearanceStudioMode('light'));
    const modeRule = await page.evaluate(() => ({ theme: S._appearanceDraft.theme, face: S._appearanceDraft.face }));
    check('modo não troca a face', modeRule.face === 'pixel' && modeRule.theme === 'light', JSON.stringify(modeRule));
    await page.evaluate(() => appearanceStudioFace('azulejo'));
    const faceRule = await page.evaluate(() => ({ face: S._appearanceDraft.face, theme: S._appearanceDraft.theme, nav: S._appearanceDraft.nav_layout }));
    check('trocar face mantém o modo', faceRule.face === 'azulejo' && faceRule.theme === 'light', JSON.stringify(faceRule));
    check('trocar face não mexe na barra de navegação', faceRule.nav === 'rail', `nav=${faceRule.nav}`);
    await page.evaluate(() => appearanceStudioPreset('fita-gravada'));
    const presetRule = await page.evaluate(() => ({ accent: S._appearanceDraft.accent, mode: S._appearanceDraft.accent_mode }));
    check('preset mantém a cor personalizada', presetRule.accent === '#336699' && presetRule.mode === 'custom', JSON.stringify(presetRule));
    await page.evaluate(() => appearanceStudioUpdate({ reduce_motion: true }, true, false));
    const motionOn = await page.evaluate(() => ({ anim: S._appearanceDraft.animations, reduce: S._appearanceDraft.reduce_motion }));
    await page.evaluate(() => appearanceStudioUpdate({ reduce_motion: false }, true, false));
    const motionOff = await page.evaluate(() => S._appearanceDraft.animations);
    check('reduzir movimento não apaga a escolha de animações', motionOn.anim === 'full' && motionOn.reduce === true && motionOff === 'full', JSON.stringify(motionOn) + ' / ' + motionOff);
    const status = await page.evaluate(() => (document.querySelector('#asCaption') || {}).textContent || '');
    check('prévia mostra base, modo e preset', /Base: .* · Modo: .* · Preset: /.test(status), status);
    // restaurar padrão: volta ao padrão do app (só no rascunho)
    await page.evaluate(() => appearanceStudioUpdate({ cover_accent_intensity: 10 }, true, false));
    await page.evaluate(() => appearanceStudioReset());
    await sleep(700);
    const reset = await page.evaluate(() => ({ intensity: S._appearanceDraft.cover_accent_intensity, preset: S._appearanceDraft.appearance_preset, saved: S.config.cover_accent_intensity }));
    check('restaurar padrão volta a intensidade padrão', reset.intensity === 100, `draft=${reset.intensity}`);
    check('restaurar padrão marca preset personalizado', reset.preset === 'custom', reset.preset);
    check('restaurar padrão não grava antes de confirmar', reset.saved === before.intensity || reset.saved !== 10, `config=${reset.saved}`);

    // copiar e colar: ida e volta pela área de transferência
    await page.evaluate((id) => appearanceStudioPreset(id), pick);
    await page.evaluate(() => appearanceStudioCopy());
    await sleep(400);
    const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
    check('copiar gera preset Ludrix na área de transferência', clip.includes('ludrix-appearance'), clip.slice(0, 40));
    await page.evaluate(() => appearanceStudioReset());
    await sleep(500);
    await page.evaluate(() => appearanceStudioPaste());
    await sleep(500);
    const pasted = await page.evaluate(() => S._appearanceDraft.appearance_preset);
    check('colar restaura o preset copiado', pasted === pick, `draft=${pasted}`);
    // conteúdo que não é preset é recusado
    await page.evaluate(() => navigator.clipboard.writeText('isto não é um preset').catch(() => { }));
    await sleep(200);
    await page.evaluate(() => appearanceStudioPaste());
    await sleep(300);
    const stillPasted = await page.evaluate(() => S._appearanceDraft.appearance_preset);
    check('colar recusa conteúdo que não é preset', stillPasted === pick, `draft=${stillPasted}`);

    // acessibilidade: cartões de preset informam o estado
    await page.evaluate(() => appearanceStudioSection('presets'));
    await sleep(200);
    const pressed = await page.evaluate(() => [...document.querySelectorAll('#asContent .as-preset')].map(b => b.getAttribute('aria-pressed')));
    check('cartões de preset têm aria-pressed', pressed.length > 0 && pressed.every(v => v === 'true' || v === 'false'), pressed.join(','));

    // aba Temas: salvar, aplicar, editar, apagar e apagar todos (com modal de confirmação)
    const modalOk = async (wait) => { await page.waitForSelector('#mIn, #mOk', { timeout: 5000 }); if (wait) await page.fill('#mIn', wait); await page.click('#mOk'); await sleep(800); };
    await page.evaluate(() => { appearanceStudioSection('themes'); });
    await sleep(300);
    const themesTitle = await page.evaluate(() => document.querySelector('#asContent h3')?.textContent || '');
    check('aba Temas renderiza', themesTitle === 'Temas', themesTitle);
    await page.screenshot({ path: path.join(SHOTS, '06-themes.png') });
    await page.evaluate(() => appearanceStudioSaveTheme());
    await modalOk('Teste E2E');
    const saved = await page.evaluate(() => (S.themes || []).find(t => t.id && t.id.startsWith('file:') && t.name === 'Teste E2E') || null);
    check('salvar aparência cria tema importável', !!saved, saved ? saved.id : 'nenhum tema');
    if (saved) {
      const rows = await page.evaluate(() => document.querySelectorAll('#asContent .as-theme-row').length);
      check('aba Temas lista o tema salvo', rows >= 1, `${rows} linhas`);
      const accBefore = await page.evaluate(() => S._appearanceDraft.accent);
      await page.evaluate((t) => appearanceStudioTheme(t), saved.id);
      await sleep(300);
      const applied = await page.evaluate(() => ({ theme: S._appearanceDraft.theme, accent: S._appearanceDraft.accent }));
      check('aplicar tema importado troca a base', applied.theme === saved.id, applied.theme);
      check('aplicar tema mantém a cor de destaque', applied.accent === accBefore, `${applied.accent} vs ${accBefore}`);
      await page.evaluate((t) => themeEdit(t), saved.id);
      await page.waitForSelector('#tvName', { timeout: 5000 });
      await page.fill('#tvName', 'Teste E2E 2');
      await page.click('#mOk');
      await sleep(800);
      const renamed = await page.evaluate((t) => (S.themes || []).find(x => x.id === t)?.name || '', saved.id);
      check('editar tema grava o novo nome', renamed === 'Teste E2E 2', renamed);
      check('editar tema mantém a base aplicada', await page.evaluate(() => S._appearanceDraft.theme) === saved.id);
      await page.evaluate((t) => themeDelete(t, 'Teste E2E 2'), saved.id);
      await modalOk(null);
      const gone = await page.evaluate((t) => !(S.themes || []).some(x => x.id === t), saved.id);
      check('apagar tema tira ele da lista', gone);
      const reset = await page.evaluate(() => S._appearanceDraft.theme);
      check('apagar o tema em uso devolve a base ao Sistema', reset === 'system', reset);
    }
    await page.evaluate(async () => {
      await api.post('/api/theme/save', { name: 'Lote A', scheme: 'dark', accent: '#224466' });
      await api.post('/api/theme/save', { name: 'Lote B', scheme: 'light', accent: '#446622' });
      S.themes = await api.get('/api/themes/full');
      appearanceStudioRender();
      themeDeleteAll();
    });
    await modalOk(null);
    const leftover = await page.evaluate(() => (S.themes || []).filter(t => t.id && t.id.startsWith('file:')).length);
    check('apagar todos remove todos os temas importados', leftover === 0, `${leftover} restantes`);
    await page.evaluate(() => appearanceStudioSection('themes'));
    await sleep(200);
    const emptyHint = await page.evaluate(() => /Nenhum tema importado/.test(document.querySelector('#asContent')?.textContent || ''));
    check('aba Temas mostra o vazio depois de apagar todos', emptyHint);

    // janela pequena: rodapé e prévia não estouram a tela
    await page.setViewportSize({ width: 760, height: 620 }).catch(() => { });
    await sleep(500);
    const small = await page.evaluate(() => {
      const w = document.querySelector('#appearanceStudio .as-window');
      const foot = document.querySelector('#appearanceStudio .as-foot');
      const r = w?.getBoundingClientRect();
      const fr = foot?.getBoundingClientRect();
      return { overflowX: w ? w.scrollWidth - w.clientWidth : 0, footInside: !!(r && fr && fr.right <= r.right + 1 && fr.bottom <= r.bottom + 1) };
    });
    check('janela pequena sem rolagem horizontal', small.overflowX <= 1, `${small.overflowX}px`);
    check('rodapé do Estúdio cabe na janela pequena', small.footInside);
    await page.screenshot({ path: path.join(SHOTS, '05-small-window.png') });
    await page.setViewportSize({ width: 1400, height: 900 }).catch(() => { });
    await sleep(300);

    // descartar restaura
    await page.evaluate(() => appearanceStudioClose(false));
    await sleep(500);
    const afterDiscard = await page.evaluate(() => ({ open: !!document.querySelector('#appearanceStudio'), preset: S.config.appearance_preset, intensity: S.config.cover_accent_intensity }));
    check('descartar fecha o Estúdio', !afterDiscard.open);
    check('descartar restaura o preset anterior', afterDiscard.preset === before.preset, `${afterDiscard.preset} vs ${before.preset}`);

    // Escape fecha sem gravar
    await page.evaluate(() => appearanceStudio());
    await page.waitForSelector('#appearanceStudio .as-window', { timeout: 10000 });
    await page.keyboard.press('Escape');
    await sleep(500);
    check('Escape fecha o Estúdio', !(await page.evaluate(() => !!document.querySelector('#appearanceStudio'))));

    // aplicar grava na pasta de dados temporária
    await page.evaluate(() => appearanceStudio());
    await page.waitForSelector('#appearanceStudio .as-window', { timeout: 10000 });
    await page.evaluate((id) => appearanceStudioPreset(id), pick);
    await page.click('#asApply');
    await sleep(1500);
    const applied = await page.evaluate(() => ({ open: !!document.querySelector('#appearanceStudio'), preset: S.config.appearance_preset }));
    check('aplicar fecha o Estúdio', !applied.open);
    check('aplicar grava o preset escolhido', applied.preset === pick, applied.preset);

    check('sem erros de console', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
    check('sem respostas HTTP de erro', httpErrors.length === 0, httpErrors.slice(0, 3).join(' | '));
    await page.screenshot({ path: path.join(SHOTS, '04-after-apply.png') });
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
