import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import * as electron from 'electron';
import * as P from './paths';
import * as log from './log';
import * as util from './util';
import * as dialogs from './dialogs';
import * as backendMod from './backend';
import * as serverMod from './server';
import * as store from './store';
import * as diagMod from './diag';
import * as server2 from './server2';
import * as trayMod from './tray';
import * as notifyMod from './notify';
import * as gamepadMod from './gamepad';
import * as imgdecode from './imgdecode';
let win = null;
let backend = null;
let server = null;
let allowClose = false;
const getWindow = () => win;
const CONSOLE = process.argv.includes('--console');
const MODE = CONSOLE ? 'console' : 'window';
try {
    const ud = path.join(P.CACHE, CONSOLE ? 'chromium-console' : 'chromium');
    const old = path.join(P.CACHE, CONSOLE ? 'webview-console' : 'webview');
    if (!fs.existsSync(ud) && fs.existsSync(old))
        fs.renameSync(old, ud);
    fs.mkdirSync(ud, { recursive: true });
    electron.app.setPath('userData', ud);
    electron.app.setPath('sessionData', ud);
}
catch (e: any) {
    log.warn('userData: %s', e?.message || e);
}
if (process.platform === 'win32')
    electron.app.setAppUserModelId('com.ludrix.hub');
function pidAlive(pid: number) {
    if (!pid || pid === process.pid)
        return false;
    try {
        process.kill(pid, 0);
        return true;
    }
    catch (e: any) {
        return e?.code === 'EPERM';
    }
}
async function closeOther(timeout = 6000) {
    const cur = util.readJson(P.INSTANCE_FILE, null);
    const pid = Number(cur?.pid || 0);
    if (!cur || !pidAlive(pid))
        return false;
    log.info('fechando %s (pid %s) para abrir %s', cur.mode, pid, MODE);
    if (cur.port) {
        try {
            await fetch(`http://127.0.0.1:${cur.port}/api/window`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Ludrix-Token': cur.token || '' }, body: JSON.stringify({ cmd: 'quit' }), signal: AbortSignal.timeout(3000) });
        }
        catch (e) {
            log.debug('quit por http: %s', e);
        }
    }
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
        if (!pidAlive(pid))
            return true;
        await new Promise((r) => setTimeout(r, 200));
    }
    try {
        process.kill(pid, 'SIGKILL');
    }
    catch { }
    await new Promise((r) => setTimeout(r, 500));
    return true;
}
const fileArgRe = /\.(lxup|lxtheme)$/i;
const gotLock = electron.app.requestSingleInstanceLock({ files: process.argv.slice(1).filter((a) => fileArgRe.test(a)).map((a) => path.resolve(a)), urls: process.argv.slice(1).filter((a) => notifyMod.isUrlArg(a)) });
if (!gotLock)
    electron.app.exit(0);
else {
    electron.app.on('second-instance', (_e, argv, _cwd, extra: any) => {
        const urls: string[] = Array.isArray(extra?.urls) ? extra.urls : (argv || []).filter((a: string) => notifyMod.isUrlArg(a));
        const files = Array.isArray(extra?.files) ? extra.files : (argv || []).filter((a: string) => fileArgRe.test(a));
        if (!urls.length || files.length)
            showWindow();
        for (const u of urls)
            handleUrlArg(u);
        for (const f of files)
            void handleFileArg(f);
    });
}
let mainUrl = '';
let standby = false;
let standbyTimer: any = null;
let pendingJs: string[] = [];
const WINDOW_FILE = () => path.join(P.DATA, 'window.json');
let windowTimer: any = null;
function savedWindow(): { x: number; y: number; width: number; height: number; maximized: boolean } | null {
    const w = util.readJson(WINDOW_FILE(), null);
    if (!w || !(w.width > 0 && w.height > 0))
        return null;
    const fits = electron.screen.getAllDisplays().some((d) => {
        const a = d.workArea;
        return w.x + w.width - 80 > a.x && w.x + 80 < a.x + a.width && w.y + 40 > a.y && w.y + 40 < a.y + a.height;
    });
    if (!fits)
        return null;
    return { x: Math.round(w.x), y: Math.round(w.y), width: Math.round(w.width), height: Math.round(w.height), maximized: Boolean(w.maximized) };
}
function rememberWindow() {
    clearTimeout(windowTimer);
    windowTimer = setTimeout(() => {
        if (!win || win.isDestroyed() || win.isFullScreen() || win.isMinimized())
            return;
        const b = win.getNormalBounds();
        if (!(b.width > 0 && b.height > 0))
            return;
        util.writeJson(WINDOW_FILE(), { ...b, maximized: win.isMaximized() });
    }, 400);
}
function createWindow(url, recreate = false) {
    mainUrl = url;
    const iconPath = path.join(P.UI, 'icon.png');
    const icon = fs.existsSync(iconPath) ? electron.nativeImage.createFromPath(iconPath) : undefined;
    const frameless = Boolean(backend?.store.config.frameless ?? true) && process.platform === 'win32';
    store.setRuntimeFrameless(frameless);
    const winBuild = process.platform === 'win32' ? Number((os.release().split('.')[2] || '0')) : 0;
    const acrylic = process.platform === 'win32' && winBuild >= 22621 && Boolean(backend?.store.config.acrylic);
    store.setRuntimeAcrylic(acrylic);
    const startHidden = !recreate && process.argv.includes('--minimized') && backend?.store.config.tray_enabled !== false;
    const area = electron.screen.getPrimaryDisplay().workAreaSize;
    // tamanho inicial: a área útil da tela (já sem barra de tarefas), com uma margem pequena
    const width = Math.max(640, area.width - 24);
    const height = Math.max(480, area.height - 24);
    const saved = savedWindow();
    const dark = String(backend?.store.config.theme || 'dark') !== 'light';
    win = new electron.BrowserWindow({
        width: saved ? saved.width : width,
        height: saved ? saved.height : height,
        ...(saved ? { x: saved.x, y: saved.y } : {}),
        minWidth: Math.min(1000, width),
        minHeight: Math.min(660, height),
        title: 'Ludrix',
        ...(acrylic ? { backgroundMaterial: 'acrylic' as const } : { backgroundColor: dark ? '#14161c' : '#e9eaee' }),
        frame: !frameless,
        show: false,
        autoHideMenuBar: true,
        icon,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            spellcheck: false,
            backgroundThrottling: false,
        },
    });
    win.setMenuBarVisibility(false);
    if (frameless)
        win.on('system-context-menu', (e) => { e.preventDefault(); });
    win.webContents.setWindowOpenHandler(({ url: target }) => {
        if (/^https?:/i.test(target))
            void electron.shell.openExternal(target);
        return { action: 'deny' };
    });
    win.webContents.on('will-navigate', (e, target) => {
        let origin = '';
        try {
            origin = new URL(target).origin;
        }
        catch { }
        if (origin === `http://127.0.0.1:${server?.port ?? 0}`)
            return;
        e.preventDefault();
        if (/^https?:/i.test(target))
            void electron.shell.openExternal(target);
    });
    win.once('ready-to-show', () => {
        if (saved?.maximized)
            win?.maximize();
        if (!startHidden) {
            win?.show();
            if (recreate)
                win?.focus();
        }
        if (backend)
            win?.setTitle(`Ludrix ${backend.publicConfig().version || ''}`.trim());
    });
    for (const ev of ['maximize', 'unmaximize'] as const)
        win.on(ev, () => { backend?.push({ type: 'win', max: ev === 'maximize' }); rememberWindow(); });
    for (const ev of ['resize', 'move'] as const)
        win.on(ev, rememberWindow);
    win.on('close', (e) => {
        if (allowClose)
            return;
        e.preventDefault();
        onClosing();
    });
    win.on('closed', () => {
        win = null;
        if (standby) {
            standby = false;
            return;
        }
        allowClose = true;
        electron.app.quit();
    });
    win.on('show', () => { clearTimeout(standbyTimer); standbyTimer = null; });
    win.on('hide', () => scheduleStandby());
    void win.loadURL(url);
    win.webContents.on('console-message', (_e, level, message, line, sourceId) => {
        if (level >= 2)
            log.error('ui: %s (%s:%s)', message, String(sourceId || '').split('/').pop() || '', line);
    });
    win.webContents.on('did-fail-load', (_e, code, desc) => log.error('falha ao carregar a interface: %s %s', code, desc));
    win.webContents.on('did-finish-load', () => {
        try {
            const z = Math.min(150, Math.max(80, Number(backend?.store?.config?.app_zoom) || 100)) / 100;
            serverMod.applyZoom(win, z);
        }
        catch (e) { log.warn('zoom inicial: %s', e); }
        if (pendingJs.length) {
            const codes = pendingJs.splice(0);
            setTimeout(() => { for (const c of codes) win?.webContents.executeJavaScript(c, true).catch((e) => log.warn('bandeja js: %s', e)); }, 900);
        }
        win?.webContents.executeJavaScript(`
      window.addEventListener('mouseup', function () {
        try {
          fetch('/api/window', { method:'POST', headers: {'Content-Type':'application/json','X-Ludrix-Token': ${JSON.stringify(serverMod.TOKEN)}}, body: JSON.stringify({cmd:'resize_end'}) });
        } catch (e) {}
      }, true);
    `).catch(() => undefined);
    });
    win.webContents.on('before-input-event', (e, input) => {
        if (input.key === 'F12') {
            win?.webContents.toggleDevTools();
            e.preventDefault();
        }
        else if (input.key === 'F11') {
            win?.setFullScreen(!win.isFullScreen());
            e.preventDefault();
        }
    });
}
function createConsoleWindow(url) {
    const iconPath = path.join(P.UI, 'console', 'icon.png');
    const icon = fs.existsSync(iconPath) ? electron.nativeImage.createFromPath(iconPath) : undefined;
    const bounds = electron.screen.getPrimaryDisplay().bounds;
    win = new electron.BrowserWindow({
        width: Math.min(1280, bounds.width),
        height: Math.min(720, bounds.height),
        minWidth: Math.min(960, bounds.width),
        minHeight: Math.min(540, bounds.height),
        title: 'LudrixHub Console',
        backgroundColor: '#0c0d10',
        frame: false,
        fullscreen: process.platform !== 'win32',
        show: false,
        autoHideMenuBar: true,
        icon,
        webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, backgroundThrottling: false },
    });
    win.setMenuBarVisibility(false);
    win.webContents.setWindowOpenHandler(({ url: target }) => {
        if (/^https?:/i.test(target))
            void electron.shell.openExternal(target);
        return { action: 'deny' };
    });
    win.once('ready-to-show', () => {
        if (process.platform === 'win32') {
            win?.setBounds(bounds);
            win?.maximize();
        }
        win?.show();
        win?.focus();
    });
    win.on('closed', () => {
        win = null;
        allowClose = true;
        electron.app.quit();
    });
    void win.loadURL(url);
    win.webContents.on('console-message', (_e, level, message, line, sourceId) => {
        if (level >= 2)
            log.error('ui: %s (%s:%s)', message, String(sourceId || '').split('/').pop() || '', line);
    });
    win.webContents.on('did-fail-load', (_e, code, desc) => log.error('falha ao carregar a interface: %s %s', code, desc));
    win.webContents.on('before-input-event', (e, input) => {
        if (input.key === 'F12') {
            win?.webContents.toggleDevTools();
            e.preventDefault();
        }
    });
}
let trayTold = false;
function scheduleStandby() {
    clearTimeout(standbyTimer);
    standbyTimer = null;
    if (!win || CONSOLE)
        return;
    const cfg = backend?.store.config || {};
    if (cfg.tray_sleep === false || !canTray())
        return;
    standbyTimer = setTimeout(() => {
        standbyTimer = null;
        if (!win || win.isVisible() || !canTray() || (backend?.store.config || {}).tray_sleep === false)
            return;
        standby = true;
        const w = win;
        win = null;
        try {
            w.destroy();
            log.info('em espera na bandeja: janela liberada da memória');
            setTimeout(() => { try { backend?.standby(); } catch (e) { log.warn('em espera: %s', e); } }, 1000).unref?.();
        }
        catch (e) {
            standby = false;
            win = w;
            log.warn('em espera: %s', e);
        }
    }, 25_000);
    standbyTimer.unref?.();
}
function showWindow() {
    if (!win) {
        if (mainUrl && !CONSOLE)
            createWindow(mainUrl, true);
        return;
    }
    if (!win.isVisible())
        win.show();
    if (win.isMinimized())
        win.restore();
    win.focus();
}
function runJs(code: string) {
    if (win && !win.webContents.isLoading())
        win.webContents.executeJavaScript(code, true).catch((e) => log.warn('bandeja js: %s', e));
    else
        pendingJs.push(code);
}
let quitting = false;
export let hotkeyStatus: { ok: boolean; error: string; accel: string } = { ok: false, error: '', accel: '' };
function applyHotkey() {
    const gs = electron.globalShortcut;
    if (!gs)
        return hotkeyStatus;
    try {
        gs.unregisterAll();
    }
    catch { }
    const cfg = backend?.store.config || {};
    const accel = String(cfg.hotkey || '').trim();
    if (cfg.hotkey_enabled === false || !accel || CONSOLE) {
        hotkeyStatus = { ok: false, error: '', accel };
        return hotkeyStatus;
    }
    try {
        const ok = gs.register(accel, () => {
            if (!win) {
                showWindow();
                return;
            }
            if (win.isVisible() && win.isFocused() && !win.isMinimized())
                hideWindow();
            else
                showWindow();
        });
        hotkeyStatus = ok ? { ok: true, error: '', accel } : { ok: false, error: 'Esse atalho já está em uso por outro programa.', accel };
    }
    catch (e: any) {
        hotkeyStatus = { ok: false, error: 'Atalho inválido.', accel };
    }
    if (!hotkeyStatus.ok && hotkeyStatus.error)
        log.warn('atalho global %s: %s', accel, hotkeyStatus.error);
    return hotkeyStatus;
}
function canTray() {
    return Boolean(backend && backend.store.config.tray_enabled !== false && trayMod.present());
}
function hideWindow(msg: string | null = null) {
    if (!win)
        return;
    if (canTray()) {
        win.hide();
        if (msg === null)
            msg = backend.sessions.active.size ? 'Minimizado na bandeja. O tempo de jogo continua sendo contado.' : 'O Ludrix continua na bandeja, perto do relógio. Clique no ícone pra abrir de novo.';
        if (!trayTold) {
            trayMod.notify(msg);
            trayTold = true;
        }
    }
    else
        win.minimize();
}
function quitApp() {
    if (quitting)
        return;
    quitting = true;
    allowClose = true;
    setTimeout(() => { log.warn('saída forçada'); process.exit(0); }, 6000).unref();
    backend?.gamepad?.stop();
    trayMod.destroy();
    electron.app.quit();
}
function onClosing(): boolean {
    if (quitting)
        return true;
    const ct = canTray();
    const action = ct ? String(backend.store.config.close_action || 'ask') : 'quit';
    if (action === 'quit' && (!backend.sessions.active.size || !ct)) {
        quitApp();
        return true;
    }
    if (action === 'quit' || action === 'tray') {
        hideWindow();
        return false;
    }
    win?.webContents.executeJavaScript('window.onCloseAsk ? (onCloseAsk(), 1) : 0', true).then((r) => { if (!r) hideWindow(); }).catch(() => hideWindow());
    return false;
}
function updateGuard() {
    const pv = P.PENDING_VERIFY;
    if (!fs.existsSync(pv))
        return false;
    let info: any;
    try {
        info = JSON.parse(fs.readFileSync(pv, 'utf8'));
    }
    catch {
        fs.rmSync(pv, { force: true });
        return false;
    }
    if (P.bootTries() < 2)
        return false;
    const backup = String(info.backup || '');
    if (!backup || !fs.existsSync(backup) || !fs.statSync(backup).isDirectory()) {
        log.warn('atualização %s não abriu, mas não há backup para voltar', info.version);
        fs.rmSync(pv, { force: true });
        return false;
    }
    log.error('a versão %s não conseguiu abrir duas vezes; voltando para %s', info.version, info.from);
    try {
        for (const d of info.dirs || []) {
            const src = path.join(backup, d);
            if (fs.existsSync(src) && fs.statSync(src).isDirectory()) {
                fs.rmSync(path.join(P.ROOT, d), { recursive: true, force: true });
                fs.cpSync(src, path.join(P.ROOT, d), { recursive: true });
            }
        }
        for (const f of info.files || []) {
            const src = path.join(backup, f);
            if (fs.existsSync(src) && fs.statSync(src).isFile())
                fs.copyFileSync(src, path.join(P.ROOT, f));
        }
    }
    catch (e) {
        log.error('rollback falhou: %s', e);
        fs.rmSync(pv, { force: true });
        return false;
    }
    fs.rmSync(pv, { force: true });
    P.bootOk();
    try {
        fs.writeFileSync(path.join(P.UPDATES, 'rolled_back.json'), JSON.stringify({ from: info.version, to: info.from, at: Date.now() / 1000 }), 'utf8');
    }
    catch { }
    electron.app.relaunch();
    log.flushSync();
    electron.app.exit(0);
    return true;
}
/**
 * 4.4.0 — migração única: dados saem da pasta do programa (data\, themes\) para %APPDATA%\.ludrixdata e os restos de
 * versões antigas são apagados. Roda antes de tudo (ensureDirs/log/boot). Devolve linhas para o log.
 * TODO(4.6): remover esta função e o arquivo migrated-4.4.json — todo mundo já terá passado pela 4.4.
 */
function migrateData44(): string[] {
    const out: string[] = [];
    if (!P.FROZEN || !P.DATA_EXTERNAL)
        return out;
    const marker = path.join(P.DATA, 'migrated-4.4.json');
    if (fs.existsSync(marker))
        return out;
    const cur = String(backendMod.VERSION || '');
    const oldData = path.join(P.ROOT, 'data'), oldThemes = path.join(P.ROOT, 'themes');
    const rm = (p: string) => { try { if (fs.existsSync(p)) { fs.rmSync(p, { recursive: true, force: true }); return true; } } catch (e: any) { out.push(`não apaguei ${p}: ${e?.message || e}`); } return false; };
    const move = (src: string, dst: string) => {
        fs.mkdirSync(path.dirname(dst), { recursive: true });
        try { fs.renameSync(src, dst); }
        catch { fs.cpSync(src, dst, { recursive: true, force: true }); fs.rmSync(src, { recursive: true, force: true }); }
    };
    // o que não vale levar: cache (refeito sozinho), arquivos de instância/boot/log e os restos do atualizador
    const skipMove = new Set(['cache', 'instance.json', 'boot.json', 'ludrix.log', 'ludrix.log.1', 'integrity-state.json']);
    let n = 0;
    try {
        const hadOld = fs.existsSync(path.join(oldData, 'config.json'));
        const hasNew = fs.existsSync(path.join(P.DATA, 'config.json'));
        if (hadOld && !hasNew) {
            fs.mkdirSync(P.DATA, { recursive: true });
            let moved = 0;
            for (const e of fs.readdirSync(oldData)) {
                if (skipMove.has(e))
                    continue;
                const src = path.join(oldData, e), dst = path.join(P.DATA, e);
                if (e === 'updates') {
                    // só pacotes .lxup ainda não aplicados e o resultado da última atualização; backup/seed/tmp antigos ficam para trás
                    fs.mkdirSync(dst, { recursive: true });
                    for (const u of fs.readdirSync(src)) {
                        const m = /(\d+\.\d+\.\d+)/.exec(u);
                        const applied = m && require('./updater').vcmp(m[1], cur) <= 0;
                        if ((/\.lxup$/i.test(u) && !/^seed-/i.test(u) && !applied) || u === 'last_result.json' || u === 'theme.json')
                            try { move(path.join(src, u), path.join(dst, u)); moved++; } catch { }
                    }
                    continue;
                }
                if (fs.existsSync(dst))
                    continue;
                try { move(src, dst); moved++; }
                catch (err: any) { out.push(`não movi ${e}: ${err?.message || err}`); }
            }
            out.push(`dados movidos de ${oldData} para ${P.DATA} (${moved} itens)`);
            if (fs.existsSync(oldThemes) && !fs.existsSync(P.THEMES)) {
                try { move(oldThemes, P.THEMES); out.push('temas movidos para ' + P.THEMES); }
                catch (err: any) { out.push(`temas: ${err?.message || err}`); }
            }
            // limpeza do que sobrou na pasta do programa (cache, backups do atualizador, versões antigas)
            for (const p of [oldData, oldThemes])
                if (rm(p))
                    n++;
        }
        else if (hadOld && hasNew)
            out.push(`aviso: existem dados em ${oldData} e em ${P.DATA}; usando ${P.DATA} (a pasta antiga não foi tocada)`);
        for (const p of [path.join(P.ROOT, 'app.old'), path.join(P.ROOT, 'runtime.old'), path.join(P.ROOT, 'app.bak'), path.join(P.ROOT, 'runtime.bak'), path.join(P.ROOT, 'python'), path.join(P.ROOT, 'engine'), path.join(P.ROOT, 'ludrix.log'), path.join(P.ROOT, 'updater.log')])
            if (rm(p))
                n++;
        if (n)
            out.push(`restos de versões antigas removidos (${n})`);
        fs.mkdirSync(P.DATA, { recursive: true });
        fs.writeFileSync(marker, JSON.stringify({ at: Date.now() / 1000, from: hadOld ? oldData : '', version: cur }), 'utf8');
    }
    catch (e: any) {
        out.push(`migração 4.4 falhou: ${e?.message || e}`);
    }
    return out;
}
function migrateLegacy() {
    if (!P.FROZEN)
        return;
    const junk = [path.join(P.ROOT, 'updater.exe'), path.join(P.ROOT, 'updater.exe.old'), path.join(P.ROOT, 'Ludrix.exe.old'), path.join(P.ROOT, 'LudrixConsole.exe.old'), path.join(P.APP_DIR, 'pyc.json')];
    const dirs = [path.join(P.APP_DIR, '__pycache__'), path.join(P.APP_DIR, 'core', '__pycache__')];
    let n = 0;
    for (const f of junk) {
        try {
            if (fs.existsSync(f)) {
                fs.rmSync(f, { force: true });
                n++;
            }
        }
        catch (e: any) {
            log.debug('legado %s: %s', f, e?.message || e);
        }
    }
    for (const d of dirs) {
        try {
            if (fs.existsSync(d)) {
                fs.rmSync(d, { recursive: true, force: true });
                n++;
            }
        }
        catch { }
    }
    if (n)
        log.info('restos da versão 3.x removidos (%d)', n);
}
function hardenWebContents() {
    electron.app.on('web-contents-created', (_e, wc) => {
        wc.on('will-attach-webview', (e) => e.preventDefault());
        wc.setWindowOpenHandler(({ url: target }) => {
            if (/^https?:/i.test(target))
                void electron.shell.openExternal(target);
            return { action: 'deny' };
        });
    });
    const ALLOWED = new Set(['fullscreen', 'pointerLock', 'clipboard-sanitized-write']);
    electron.session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(ALLOWED.has(permission)));
    electron.session.defaultSession.setPermissionCheckHandler((_wc, permission) => ALLOWED.has(permission));
}
/** Menu padrão do Electron traz Ctrl +/−/0 (zoom nativo), que brigava com o "Tamanho de tudo".
 *  Sem os papéis de zoom, os atalhos chegam à tela e o próprio app ajusta app_zoom. */
function installAppMenu() {
    electron.Menu.setApplicationMenu(electron.Menu.buildFromTemplate([
        { role: 'editMenu' },
        { label: 'Exibir', submenu: [{ role: 'reload' }, { role: 'forceReload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    ]));
}
async function main() {
    installAppMenu();
    const mig = migrateData44();
    P.ensureDirs();
    log.initLog();
    hardenWebContents();
    log.info('Ludrix (Electron) iniciando em %s · dados em %s', P.ROOT, P.DATA);
    for (const m of mig)
        log.info('4.4: %s', m);
    if (updateGuard())
        return;
    const safe = CONSOLE ? false : P.bootBegin();
    migrateLegacy();
    await closeOther();
    backend = new backendMod.Backend();
    if (safe) {
        backend.safeMode = true;
        backend.safeSaved = diagMod.enterSafeMode(backend.store);
        log.warn('modo seguro: duas aberturas seguidas não completaram; aparência voltou ao padrão');
    }
    dialogs.bindWindow(getWindow);
    const integrityLog = (rep: any) => {
        if (rep.status === 'repaired')
            log.warn('arquivos reparados a partir do pacote da versão: %s', JSON.stringify((rep.fixed || []).map((b: any) => b.file)));
        if (rep.status === 'damaged')
            log.error('arquivos do launcher alterados/faltando: %s', JSON.stringify((rep.bad || []).map((b: any) => b.file)));
    };
    let integrityPending = false;
    try {
        const integrity = await import('./integrity');
        const rep: any = await integrity.bootCheckDeferred(P.APP_DIR, P.ROOT);
        integrityLog(rep);
        integrityPending = Boolean(rep.pending);
        backend.integrityReport(rep);
    }
    catch (e) {
        log.warn('verificação de arquivos falhou: %s', e);
    }
    if (integrityPending)
        setTimeout(() => {
            void import('./integrity').then((integrity) => integrity.bootCheckFull(P.APP_DIR, P.ROOT)).then((rep: any) => {
                integrityLog(rep);
                if (rep.status !== 'ok')
                    backend?.integrityReport(rep);
                else if (backend)
                    backend.integrity = rep;
            }).catch((e) => log.warn('verificação de arquivos falhou: %s', e));
        }, 20000).unref();
    server = await serverMod.startServer(backend, getWindow);
    setTimeout(() => void backend.sweepAuto(), 90000).unref();
    util.writeJson(P.INSTANCE_FILE, {
        mode: MODE,
        pid: process.pid,
        port: server.port,
        token: server.token || serverMod.TOKEN,
        at: util.now(),
    });
    backend.windowHooks = {
        refresh_tray: () => trayMod.refresh(),
        reload: () => win?.webContents.reload(),
        quit: () => quitApp(),
        hide: (msg?: string) => hideWindow(msg ?? null),
        close: () => onClosing(),
        minimize: () => win?.minimize(),
        maximize: () => { if (!win) return { max: false }; if (win.isMaximized()) win.unmaximize(); else win.maximize(); return { max: win.isMaximized() }; },
        popup: (b) => {
            const w = new electron.BrowserWindow({
                width: Math.max(640, Math.min(Number(b.w || 1280), 1920)), height: Math.max(480, Math.min(Number(b.h || 760), 1200)),
                minWidth: 480, minHeight: 360, backgroundColor: '#0b0d12', title: `${b.title || 'LudrixHub'} — LudrixHub`, autoHideMenuBar: true,
                webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
            });
            w.setMenuBarVisibility(false);
            w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
            w.webContents.on('will-navigate', (e, target) => { if (!/^https?:/i.test(target)) e.preventDefault(); });
            if (!/^https?:\/\//i.test(String(b.url)))
                return { error: 'endereco invalido' };
            void w.loadURL(String(b.url));
            return { ok: true };
        },
        show: () => showWindow(),
        hotkey: () => applyHotkey(),
        notify_hidden: (msg: string) => { if (win && !win.isVisible() && (backend?.store.config || {}).notify_hidden !== false) trayMod.notify(msg); },
        focused: () => Boolean(win && !win.isDestroyed() && win.isVisible() && win.isFocused() && !win.isMinimized()),
        progress: (v: number) => { try { win?.setProgressBar(v, { mode: v < 0 ? 'none' : v >= 1 ? 'none' : 'normal' }); } catch { } },
    };
    if (process.platform === 'win32')
        try {
            electron.systemPreferences.on('accent-color-changed', () => backend?.push({ type: 'sys_accent', hex: server.sysAccent() }));
        }
        catch { }
    if (CONSOLE)
        createConsoleWindow(`http://127.0.0.1:${server.port}/console`);
    else {
        createWindow(`http://127.0.0.1:${server.port}/index.html`);
        applyHotkey();
        trayMod.build({ be: backend, show: () => showWindow(), quit: () => quitApp(), js: (code) => { showWindow(); runJs(code); } });
        notifyMod.attach({ be: backend, show: () => showWindow(), openGame: (k) => { showWindow(); runJs(`openGame(${JSON.stringify(k)})`); }, play: (k) => { showWindow(); runJs(`play(${JSON.stringify(k)})`); } });
    }
    setTimeout(() => backend?.bootstrapRun(), 800);
    let lastTick = Date.now();
    const stall = setInterval(() => {
        const now = Date.now();
        const lag = now - lastTick - 1000;
        if (lag > 700)
            log.warn('processo principal travou %d ms (última rota: %s)', lag, serverMod.lastRoute || '-');
        lastTick = now;
    }, 1000);
    stall.unref?.();
    if (!CONSOLE) {
        const files = [...pendingFiles, ...process.argv.slice(1).filter((a) => fileArgRe.test(a)).map((a) => path.resolve(a))];
        const urls = [...pendingUrls, ...process.argv.slice(1).filter((a) => notifyMod.isUrlArg(a))];
        pendingFiles.length = 0;
        pendingUrls.length = 0;
        setTimeout(() => { for (const f of new Set(files)) void handleFileArg(f); for (const u of new Set(urls)) handleUrlArg(u); }, 2500);
    }
    setTimeout(() => backend?.autostartSync(), 1500);
    if (!CONSOLE) {
        try {
            backend.gamepad = new gamepadMod.GamepadWatcher(backend.store, (why) => {
                showWindow();
                runJs(`window.onGamepadWake && onGamepadWake('${why}')`);
            });
            gamepadMod.setWatcher(backend.gamepad);
            if (backend.store.config.gamepad_wake)
                backend.gamepad.start();
        }
        catch (e: any) {
            log.warn('gamepad: %s', e?.message || e);
        }
    }
    if (process.env.LUDRIX_SCREENSHOT) {
        setTimeout(async () => {
            try {
                const img = await win?.webContents.capturePage();
                if (img)
                    fs.writeFileSync(String(process.env.LUDRIX_SCREENSHOT), img.toPNG());
                if (process.env.LUDRIX_DUMP && win) {
                    const dump = await win.webContents.executeJavaScript(`(() => {
            const q = (s) => document.querySelectorAll(s).length;
            const vis = (el) => { const r = el.getBoundingClientRect(); const st = getComputedStyle(el);
              return r.width > 0 && r.height > 0 && st.display !== 'none' && st.visibility !== 'hidden'; };
            const shown = [...document.querySelectorAll('*')].filter(vis);
            return {
              title: document.title,
              bodyClass: document.body.className,
              counts: { all: q('*'), cards: q('.card,.game,.cover,.tile'), buttons: q('button'), svg: q('svg'), imgs: q('img') },
              visibleTop: shown.slice(0, 400).map(e => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/).slice(0,2).join('.') : '')).slice(0, 120),
              text: (document.body.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 1200),
              theme: document.documentElement.dataset.light === '1' ? 'light' : 'dark',
              link: (document.getElementById('themeLink') || {}).href || '',
            };
          })()`);
                    fs.writeFileSync(String(process.env.LUDRIX_DUMP), JSON.stringify(dump, null, 1), 'utf8');
                }
            }
            catch (e) {
                log.warn('captura de tela: %s', e);
            }
            allowClose = true;
            electron.app.quit();
        }, 9000);
    }
    electron.app.on('before-quit', () => {
        allowClose = true;
        quitting = true;
        try {
            electron.globalShortcut.unregisterAll();
        }
        catch { }
        imgdecode.shutdown();
        backend?.shutdown();
        server?.close();
        try {
            fs.rmSync(P.INSTANCE_FILE, { force: true });
        }
        catch {
        }
        log.flushSync();
    });
}
process.on('SIGTERM', () => quitApp());
process.on('SIGINT', () => quitApp());
electron.app.on('window-all-closed', () => {
    if (standby || (!win && mainUrl && !allowClose))
        return;
    electron.app.quit();
});
const pendingFiles: string[] = [];
const pendingUrls: string[] = [];
function handleUrlArg(u: string) {
    if (!backend || CONSOLE) {
        pendingUrls.push(u);
        return;
    }
    notifyMod.handleUrl(u);
}
/** Aplica um tema importado: grava a base no config e, se pedido, reinicia o Ludrix (sem reabrir o arquivo). */
function applyInstalledTheme(id: string, restart: boolean) {
    const cur = String(backend?.store.config.theme || '');
    const mode = cur === 'dark' || cur === 'light' ? cur : 'system';
    backend?.store.setConfig({ theme: id, theme_mode: mode });
    if (restart) {
        electron.app.relaunch({ args: process.argv.slice(1).filter((a) => !fileArgRe.test(a)) });
        log.flushSync();
        electron.app.exit(0);
        return;
    }
    win?.webContents.reload();
}
async function handleFileArg(file) {
    if (!file || !fs.existsSync(file))
        return;
    if (!backend || CONSOLE) {
        pendingFiles.push(file);
        return;
    }
    const ext = path.extname(file).toLowerCase();
    try {
        if (ext === '.lxup') {
            const front = server2.frontFor(backend);
            const r: any = await front.updates.addFile(file);
            if (r.error)
                electron.dialog.showErrorBox('Atualização recusada', String(r.error));
            else
                backend.push({ type: 'update_available', version: r.available?.version, rev: Number(r.available?.rev || 0) });
        }
        else if (ext === '.lxtheme') {
            const themes = await import('./themes');
            const peek: any = themes.themePeek(file);
            if (peek.error)
                return electron.dialog.showErrorBox('Tema', String(peek.error));
            const isEn = backend?.store.config.language === 'en';
            const box = (o: any) => (win && !win.isDestroyed() ? electron.dialog.showMessageBox(win, o) : electron.dialog.showMessageBox(o));
            const lines: string[] = [];
            if (peek.author)
                lines.push(`${isEn ? 'Author' : 'Autor'}: ${peek.author}`);
            lines.push(peek.face ? (isEn ? 'Type: full face package' : 'Tipo: pacote de cara completa') : (isEn ? 'Type: color theme' : 'Tipo: tema de cores'));
            lines.push(peek.official ? (isEn ? 'Signed by LudrixHub' : 'Assinado pelo LudrixHub') : (isEn ? 'Not officially signed' : 'Sem assinatura oficial'));
            if (peek.count > 1)
                lines.push(isEn ? `${peek.count} themes in this file` : `${peek.count} temas neste arquivo`);
            const ask = await box({ type: 'question', title: isEn ? 'Install theme' : 'Instalar tema', message: isEn ? `Install the theme "${peek.name}"?` : `Instalar o tema "${peek.name}"?`, detail: lines.join('\n'), buttons: [isEn ? 'Install' : 'Instalar', isEn ? 'Cancel' : 'Cancelar'], defaultId: 0, cancelId: 1, noLink: true });
            if (ask.response !== 0)
                return;
            const r: any = themes.themeImportOne(file);
            if (r.error)
                return electron.dialog.showErrorBox('Tema', String(r.error));
            win?.webContents.reload();
            const firstId: string = r.themes?.[0]?.id || '';
            if (!firstId)
                return;
            const done = await box({ type: 'question', title: isEn ? 'Theme installed' : 'Tema instalado', message: isEn ? `"${r.name}" is installed.` : `"${r.name}" está instalado.`, detail: isEn ? 'Apply it now, restart and apply, or later in Studio › Base.' : 'Aplicar agora, reiniciar e aplicar, ou depois, em Estúdio de Aparência › Base.', buttons: [isEn ? 'Apply now' : 'Aplicar agora', isEn ? 'Restart and apply' : 'Reiniciar e aplicar', isEn ? 'Later' : 'Depois'], defaultId: 0, cancelId: 2, noLink: true });
            if (done.response === 0)
                applyInstalledTheme(firstId, false);
            else if (done.response === 1)
                applyInstalledTheme(firstId, true);
        }
    }
    catch (e) {
        log.warn('arquivo %s: %s', file, e);
    }
}
if (process.platform === 'darwin') {
    electron.app.on('open-file', (e, file) => {
        e.preventDefault();
        void handleFileArg(file);
    });
}
if (process.platform === 'linux')
    electron.app.commandLine.appendSwitch('disable-dev-shm-usage');
if (process.argv.includes('--no-gpu'))
    electron.app.disableHardwareAcceleration();
if (gotLock)
    void electron.app.whenReady().then(main).catch((e) => {
    try {
        log.error('falha ao iniciar: %s', e);
    }
    catch {
    }
    electron.dialog.showErrorBox('Ludrix', 'Não foi possível iniciar.\n\n' + String(e));
    electron.app.quit();
});
