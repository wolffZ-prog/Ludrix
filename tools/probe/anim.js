'use strict';
// Probe: animações do Padrão (arquivo) vs Grafite, com e sem movimento reduzido do SO.
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const cp = require('node:child_process');
const { chromium } = require('/home/user/ludrix/src/node_modules/playwright-core');
const ROOT = process.env.ROOT || '/home/user/ludrix/src';
const PORT = Number(process.env.PORT || 9441);
const OUT = process.env.OUT || '/tmp/probe/anim';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function run(face, cfgExtra, osReduce, tag, r_pre) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ludrix-probe-'));
  if (process.env.WIN) fs.writeFileSync(path.join(dataDir,'window.json'), JSON.stringify({x:0,y:0,width:1515,height:895,maximized:false}));
  if (process.env.SEED_DATA) cp.execSync(`cp -r ${process.env.SEED_DATA}/. ${dataDir}/`);
  fs.writeFileSync(path.join(dataDir, 'config.json'), JSON.stringify(Object.assign({ welcome_done: true, look: 23, face, animations: 'full', nav_style: 'classic' }, cfgExtra)));
  const electron = require('/home/user/ludrix/src/node_modules/electron');
  const args = ['--no-sandbox', `--remote-debugging-port=${PORT}`, '.'];
  const app = cp.spawn(electron, args, { cwd: ROOT, env: { ...process.env, LUDRIX_DATA: dataDir }, stdio: 'ignore', detached: true });
  const kill = () => { try { process.kill(-app.pid, 'SIGTERM'); } catch { } };
  let browser;
  try {
    let ok = false;
    for (let i = 0; i < 180 && !ok; i++) { try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); ok = r.ok; } catch { } if (!ok) await sleep(500); }
    browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`);
    const page = browser.contexts().flatMap((c) => c.pages()).find((p) => p.url().includes('127.0.0.1')) || browser.contexts()[0].pages()[0];
    await page.waitForFunction(() => typeof setCfg === 'function' && typeof S === 'object' && !!S.config, null, { timeout: 60000 });
    await page.evaluate(() => { window.loadCatalog = async () => {}; window.setGames = (l) => { S.games = l.map(hydrate); S.byKey = Object.fromEntries(S.games.map(g => [g.key, g])); S._sorted = null; S._poolKey = ''; }; S.loaded = true; const L = Array.from({ length: 40 }, (_, i) => ({ key: 'tst-' + i, title: 'Jogo de teste ' + (i + 1), system: 'pc', creator: 'Estúdio', year: 2001 + (i % 20), genres: ['Ação'], tags: [], installed: i % 3 === 0, cover: '', status: 'ok' })); window.setGames(L); });
    if (osReduce) await page.emulateMedia({ reducedMotion: 'reduce' });
    await sleep(800);
    await sleep(0); const seen = await page.evaluate(() => ({ nG: S.games.length, face: S.config.face, rmCfg: !!S.config.reduce_motion, dataFace: document.body.dataset.face, osRM: matchMedia('(prefers-reduced-motion: reduce)').matches, bodyRm: document.body.classList.contains('rm') }));
    await page.evaluate(() => { S._sorted = null; S._az = null; setView('home'); renderLibrary(); });
    await sleep(1800);
    if (r_pre) { await page.evaluate(r_pre); await sleep(1500); }
    const info = await page.evaluate(() => ({ bodyFace: document.body.dataset.face, lay: document.body.dataset.layout || document.documentElement.dataset.layout || '', navCls: document.body.className.slice(0,80), themeLayout: typeof themeLayout!=='undefined'? themeLayout : 'n/a', navCfg: S.config.nav_layout, navStyle: S.config.nav_style, cfgFace: S.config.face, faceIds: (S.faces||[]).map(f=>f.id).join(','), appbg: document.documentElement.dataset.appbg, font: getComputedStyle(document.body).fontFamily.slice(0,30), size: getComputedStyle(document.body).fontSize, light: document.documentElement.dataset.light, btn: (document.getElementById('schemeBtn')||{}).dataset ? document.getElementById('schemeBtn').dataset.mode : 'none', chip: (()=>{const c=document.querySelector('.chip.on'); if(!c) return null; const cs=getComputedStyle(c); return [c.textContent.trim().slice(0,12), cs.color, cs.backgroundColor, cs.borderColor, c.className]})(), btnRect: (()=>{const b=document.getElementById('schemeBtn'); if(!b) return null; const r=b.getBoundingClientRect(); return [r.x,r.y,r.width,r.height]})() }));
    console.log(JSON.stringify({tag, info}));
    const m = await page.evaluate(() => {
      const first = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).animationName + ' ' + getComputedStyle(e).animationDuration : '-'; };
      const cards = [...document.querySelectorAll('.card')].slice(0, 6).map((e) => getComputedStyle(e).animationName);
      const gc=document.querySelectorAll('.card').length; const fc=document.querySelector('.card'); return { nCards: gc, gridCls: (document.querySelector('.grid')||{}).className, cardAnim: fc? getComputedStyle(fc).animationName+' '+getComputedStyle(fc).animationDuration : '-', viewChild: first('#view>*'), card: first('#view .card'), cardNames: cards, gpanel: first('.gpanel'), rbOn: first('.rb.on'), reduceAnim: getComputedStyle(document.body).animationName };
    });
    await page.screenshot({ path: path.join(OUT, tag + '.png') });
    const cfgNow = fs.readFileSync(path.join(dataDir,'config.json'),'utf8'); const schemaNow = fs.existsSync(path.join(dataDir,'schema.json')) ? fs.readFileSync(path.join(dataDir,'schema.json'),'utf8') : 'NOSCHEMA'; console.log(JSON.stringify({ tag, face, osReduce, cfgExtra, seen, m, dataDir, cfgFace: (JSON.parse(cfgNow)).face, schemaNow: schemaNow.slice(0,120), files: fs.readdirSync(dataDir).join(',') }));
  } catch (e) { console.log(JSON.stringify({ tag, error: String(e.message).slice(0, 300) })); }
  finally { try { if (browser) await browser.close(); } catch { } kill(); await sleep(1200); }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const runs = JSON.parse(process.env.RUNS || '[]');
  for (const r of runs) await run(r.face, r.cfg || {}, !!r.osReduce, r.tag, r.pre);
  process.exit(0);
})();
