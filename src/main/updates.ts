import fs from 'node:fs';
import path from 'node:path';
import * as cp from 'node:child_process';
import nodeCrypto from 'node:crypto';
import * as P from './paths';
import * as log from './log';
import * as util from './util';
import { Restore, vcmp, PUBLIC_KEY } from './updater';

const SETUP_MAX_BYTES = 800 * 1024 * 1024;

export function installDirFromRegistry(): string | null {
    if (process.platform !== 'win32')
        return null;
    try {
        const out = cp.execFileSync('reg', ['query', 'HKCU\\Software\\LudrixHub', '/v', 'InstallDir'], { encoding: 'utf8', windowsHide: true });
        const m = /InstallDir\s+REG_SZ\s+(.+)/.exec(out);
        return m ? m[1].trim() : null;
    }
    catch {
        return null;
    }
}

export function installedHere(): boolean {
    const d = installDirFromRegistry();
    if (!d)
        return false;
    return path.resolve(d).toLowerCase() === path.resolve(P.ROOT).toLowerCase();
}

function validSetup(s: any, curInfo: any): any {
    if (!s || typeof s !== 'object')
        return null;
    const url = String(s.url || ''), sha = String(s.sha256 || ''), sig = String(s.sig || '');
    if (!url.toLowerCase().startsWith('https://') || !/^[0-9a-f]{64}$/.test(sha) || !/^[0-9a-f]{128}$/.test(sig) || !s.version)
        return null;
    if (!newer(s, curInfo))
        return null;
    const digest = nodeCrypto.createHash('sha256').update(`ludrix-setup|${s.version}|${sha}`).digest();
    const key = nodeCrypto.createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(PUBLIC_KEY, 'hex')]), format: 'der', type: 'spki' });
    if (!nodeCrypto.verify(null, digest, key, Buffer.from(sig, 'hex'))) {
        log.warn('setup: assinatura inválida, ignorado');
        return null;
    }
    return { ...s, kind: 'setup', rev: Number(s.rev || 0) };
}

export { PROTECTED } from './pkgCheck';
export const MAX_UPDATE_BYTES = 600 * 1024 * 1024;
export const DEFAULT_FEED = 'https://github.com/wolffZ-prog/Ludrix/releases/latest/download/ludrix-updates.json';
const VERSION_FILE = path.join(P.APP_DIR, 'version.json');

const gt = (a: any, b: any) => vcmp(a, b) > 0;
const revOf = (m: any) => Number((m && m.rev) || 0);
export const newer = (m: any, cur: any) => vcmp(m.version, cur.version) > 0 || (vcmp(m.version, cur.version) === 0 && revOf(m) > revOf(cur));
export const vlabel = (m: any) => String((m && m.version) || '') + (revOf(m) ? ` (correção ${revOf(m)})` : '');

export function currentVersion(): any {
    try {
        return JSON.parse(fs.readFileSync(VERSION_FILE, 'utf8'));
    }
    catch {
        return { version: '0.0.0', channel: 'stable' };
    }
}

export { readManifest, readManifestAsync } from './pkgCheck';
import { readManifestAsync } from './pkgCheck';

export class UpdateManager {
    available: any = null;
    remote: any = null;
    inst: boolean = installedHere();
    state: any = { busy: false, text: '', error: '', checked_at: 0 };
    constructor(private store: any, private http: any) { }

    status() {
        return {
            current: currentVersion(), available: this.pub(this.available), remote: this.remote, state: { ...this.state },
            feed: this.store.config.update_feed || '', default_feed: DEFAULT_FEED, last_result: this.lastResult(),
            updater_present: Boolean(this.updaterCmd()), frozen: P.FROZEN, installed: this.inst,
        };
    }

    pub(m: any) {
        if (!m)
            return null;
        const out: any = {};
        for (const [k, v] of Object.entries(m))
            if (!k.startsWith('_'))
                out[k] = v;
        out.path = m._path;
        out.size = m._size;
        return out;
    }

    lastResult() {
        try {
            const r = JSON.parse(fs.readFileSync(path.join(P.UPDATES, 'last_result.json'), 'utf8'));
            return r.shown ? null : r;
        }
        catch {
            return null;
        }
    }

    ackResult() {
        const p = path.join(P.UPDATES, 'last_result.json');
        try {
            const r = JSON.parse(fs.readFileSync(p, 'utf8'));
            r.shown = true;
            fs.writeFileSync(p, JSON.stringify(r), 'utf8');
        }
        catch { }
        return { ok: true };
    }

    applies(m: any) {
        if (m.kind === 'full')
            return true;
        const mv = m.min_version;
        return !mv || vcmp(mv, currentVersion().version) <= 0;
    }

    async check(online = true) {
        const curInfo = currentVersion();
        const cur = curInfo.version;
        this.state.error = '';
        this.state.text = 'Procurando…';
        let best: any = null;
        try {
            fs.mkdirSync(P.UPDATES, { recursive: true });
            for (const n of fs.readdirSync(P.UPDATES).filter((x) => x.endsWith('.lxup')).sort()) {
                const f = path.join(P.UPDATES, n);
                let m: any;
                try {
                    m = await readManifestAsync(f);
                }
                catch (e: any) {
                    log.info('ignorando %s: %s', n, e?.message || e);
                    continue;
                }
                if (newer(m, curInfo) && this.applies(m) && (!best || newer(m, best)))
                    best = m;
            }
        }
        catch (e) {
            log.warn('updates dir: %s', e);
        }
        this.available = best;
        this.remote = null;
        this.inst = installedHere();
        let feed = String(this.store.config.update_feed || '').trim() || DEFAULT_FEED;
        if (feed && online && !feed.toLowerCase().startsWith('https://')) {
            this.state.error = 'O endereço de atualizações precisa começar com https://';
            feed = '';
        }
        if (feed && online) {
            try {
                // cache-buster: o CDN do GitHub (releases/latest/download) segura o JSON por vários minutos
                const url = feed + (feed.includes('?') ? '&' : '?') + 'ts=' + Math.floor(Date.now() / 60_000);
                const r = await this.http.request(url, { timeout: 12_000, headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } });
                if (r.status >= 400)
                    throw new Error(`HTTP ${r.status}`);
                const data = (await r.json()) || {};
                const setupRem = validSetup(data.setup, curInfo);
                let pick: any = null;
                for (const it of [data.latest || {}, ...(Array.isArray(data.all) ? data.all : [])]) {
                    if (!it || typeof it !== 'object' || !it.url)
                        continue;
                    if (!newer(it, curInfo) || (pick && !newer(it, pick)))
                        continue;
                    if (it.min_version && gt(it.min_version, cur) && it.kind !== 'full')
                        continue;
                    pick = it;
                }
                if (setupRem && this.inst)
                    this.remote = setupRem;
                else if (pick && (!best || newer(pick, best)))
                    this.remote = pick;
                if (setupRem && !this.inst && !this.remote)
                    this.state.error = 'Esta cópia não foi instalada pelo instalador. Instale a versão nova pelo LudrixHub-Setup.';
            }
            catch (e: any) {
                this.state.error = `Não consegui consultar o endereço de atualizações (${e?.message || e})`;
                log.warn('feed: %s', e?.message || e);
            }
        }
        this.state.text = '';
        this.state.checked_at = util.now();
        return this.status();
    }

    async download(progressCb?: (f: number) => void) {
        const rem = this.remote;
        if (!rem)
            return { error: 'Nenhuma atualização remota' };
        if (rem.kind === 'setup')
            return this.downloadSetup(rem, progressCb);
        const dest = path.join(P.UPDATES, `ludrix-${rem.version}${revOf(rem) ? '-hf' + revOf(rem) : ''}-${rem.kind || 'patch'}.lxup`);
        const tmp = dest.replace(/\.lxup$/, '.part');
        this.state.busy = true;
        this.state.text = 'Baixando atualização…';
        this.state.error = '';
        try {
            const url = String(rem.url || '');
            if (!url.toLowerCase().startsWith('https://'))
                throw new Error('Atualização recusada: o endereço não usa https');
            fs.mkdirSync(P.UPDATES, { recursive: true });
            const r = await this.http.request(url, { timeout: 60_000 });
            if (r.status >= 400)
                throw new Error(`HTTP ${r.status}`);
            const total = Number(r.headers.get('content-length') || 0);
            if (total > MAX_UPDATE_BYTES)
                throw new Error('Atualização recusada: arquivo grande demais');
            const body = r.body as ReadableStream<Uint8Array> | null;
            if (!body)
                throw new Error('resposta vazia');
            const out = fs.createWriteStream(tmp);
            let got = 0;
            const reader = body.getReader();
            try {
                for (;;) {
                    const { done, value } = await reader.read();
                    if (done)
                        break;
                    got += value.byteLength;
                    if (got > MAX_UPDATE_BYTES)
                        throw new Error('Atualização recusada: arquivo grande demais');
                    if (!out.write(Buffer.from(value)))
                        await new Promise<void>((res) => out.once('drain', () => res()));
                    if (progressCb && total)
                        progressCb(got / total);
                }
            }
            finally {
                await new Promise<void>((res) => out.end(() => res()));
            }
            let m: any;
            try {
                m = await readManifestAsync(tmp, rem.sha256 ? String(rem.sha256) : '');
            }
            catch (e: any) {
                fs.rmSync(tmp, { force: true });
                throw e;
            }
            fs.renameSync(tmp, dest);
            m._path = dest;
            this.available = m;
            this.remote = null;
            return { ok: true, available: this.pub(this.available) };
        }
        catch (e: any) {
            try {
                fs.rmSync(tmp, { force: true });
            }
            catch { }
            this.state.error = String(e?.message || e);
            return { error: String(e?.message || e) };
        }
        finally {
            this.state.busy = false;
            this.state.text = '';
        }
    }

    async downloadSetup(rem: any, progressCb?: (f: number) => void) {
        const dest = path.join(P.UPDATES, `LudrixHub-Setup-${rem.version}-x64.exe`);
        const tmp = dest + '.part';
        this.state.busy = true;
        this.state.text = 'Baixando o instalador…';
        this.state.error = '';
        try {
            fs.mkdirSync(P.UPDATES, { recursive: true });
            const r = await this.http.request(String(rem.url), { timeout: 60_000 });
            if (r.status >= 400)
                throw new Error(`HTTP ${r.status}`);
            const total = Number(r.headers.get('content-length') || rem.size || 0);
            if (total > SETUP_MAX_BYTES)
                throw new Error('Instalador recusado: arquivo grande demais');
            const body = r.body as ReadableStream<Uint8Array> | null;
            if (!body)
                throw new Error('resposta vazia');
            const out = fs.createWriteStream(tmp);
            const hash = nodeCrypto.createHash('sha256');
            let got = 0;
            const reader = body.getReader();
            try {
                for (;;) {
                    const { done, value } = await reader.read();
                    if (done)
                        break;
                    got += value.byteLength;
                    if (got > SETUP_MAX_BYTES)
                        throw new Error('Instalador recusado: arquivo grande demais');
                    hash.update(value);
                    if (!out.write(Buffer.from(value)))
                        await new Promise<void>((res) => out.once('drain', () => res()));
                    if (progressCb && total)
                        progressCb(got / total);
                }
            }
            finally {
                await new Promise<void>((res) => out.end(() => res()));
            }
            if (hash.digest('hex') !== rem.sha256)
                throw new Error('O instalador baixado não confere (sha256). Tente de novo.');
            if (rem.size && got !== Number(rem.size))
                throw new Error('O instalador baixado tem tamanho diferente do anunciado.');
            fs.renameSync(tmp, dest);
            this.available = { version: rem.version, rev: rem.rev || 0, kind: 'setup', title: rem.title || `Ludrix ${rem.version}`, changelog: rem.changelog || '', min_version: '', size: got, _path: dest };
            this.remote = null;
            return { ok: true, available: this.pub(this.available) };
        }
        catch (e: any) {
            try {
                fs.rmSync(tmp, { force: true });
            }
            catch { }
            this.state.error = String(e?.message || e);
            return { error: String(e?.message || e) };
        }
        finally {
            this.state.busy = false;
            this.state.text = '';
        }
    }

    applySetup(relaunch: boolean) {
        const av = this.available;
        if (!av || !av._path || !fs.existsSync(av._path))
            return { error: 'Nenhum instalador pronto' };
        if (!installedHere())
            return { error: 'Esta cópia não foi instalada pelo instalador. Instale a versão nova pelo LudrixHub-Setup.' };
        const res = path.join(P.UPDATES, 'last_result.json');
        const helper = path.join(P.UPDATES, 'instalar-ludrix.cmd');
        const root = P.ROOT;
        const lines = [
            '@echo off',
            `set "SETUP=${av._path}"`,
            `set "APPDIR=${root}"`,
            `set "RES=${res}"`,
            ':espera',
            'tasklist /FI "IMAGENAME eq Ludrix.exe" 2>nul | find /I "Ludrix.exe" >nul',
            'if not errorlevel 1 (ping -n 2 127.0.0.1 >nul & goto espera)',
            '"%SETUP%" /S',
            'if errorlevel 1 goto falhou',
            `echo {"ok":true,"version":"${av.version}"}> "%RES%"`,
            ...(relaunch ? ['start "" "%APPDIR%\\Ludrix.exe"'] : []),
            'del "%SETUP%" >nul 2>&1',
            'goto fim',
            ':falhou',
            'echo {"ok":false,"error":"A instalacao nao terminou. Rode o LudrixHub-Setup de novo."}> "%RES%"',
            ...(relaunch ? ['start "" "%APPDIR%\\Ludrix.exe"'] : []),
            ':fim',
            'del "%~f0" >nul 2>&1'
        ];
        try {
            fs.mkdirSync(P.UPDATES, { recursive: true });
            fs.writeFileSync(helper, lines.join('\r\n') + '\r\n', 'utf8');
            cp.spawn('cmd.exe', ['/c', helper], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
        }
        catch (e: any) {
            return { error: `Não consegui preparar a instalação: ${e?.message || e}` };
        }
        setTimeout(() => {
            try {
                require('electron').app.exit(0);
            }
            catch {
                process.exit(0);
            }
        }, 800).unref?.();
        return { ok: true, quit: true };
    }

    async addFile(p: string | null | undefined) {
        if (!p)
            return { error: 'Nenhum arquivo' };
        let m: any;
        try {
            m = await readManifestAsync(p);
        }
        catch (e: any) {
            return { error: String(e?.message || e) };
        }
        const curInfo = currentVersion();
        if (!newer(m, curInfo))
            return { error: `Esse pacote é da versão ${vlabel(m)} — você já está na ${vlabel(curInfo)}` };
        if (!this.applies(m))
            return { error: `Esse patch precisa da versão ${m.min_version} instalada antes` };
        fs.mkdirSync(P.UPDATES, { recursive: true });
        const dest = path.join(P.UPDATES, path.basename(p));
        if (path.resolve(p) !== path.resolve(dest))
            await fs.promises.copyFile(p, dest);
        m._path = dest;
        this.available = m;
        return { ok: true, available: this.pub(this.available) };
    }

    updaterCmd(): string[] | null {
        const gui = path.join(__dirname, 'updaterGui.js');
        const work = path.join(__dirname, 'updaterWork.js');
        if (!fs.existsSync(gui) || !fs.existsSync(work))
            return null;
        const app = (() => { try { return require('electron').app; } catch { return null; } })();
        return [process.execPath, ...(app && process.defaultApp ? [app.getAppPath()] : []), '--updater'];
    }

    launcherCmd(): string[] {
        const stub = path.join(P.ROOT, process.platform === 'win32' ? 'Ludrix.exe' : 'Ludrix');
        if (P.FROZEN && fs.existsSync(stub))
            return [stub];
        if (P.FROZEN && !process.defaultApp)
            return [process.execPath];
        return [process.execPath, P.APP_DIR];
    }

    static readRestore(p: string | null | undefined, allowSame = false) {
        if (!p)
            return { error: 'Nenhum arquivo' };
        if (!fs.existsSync(p))
            return { error: 'Arquivo não encontrado' };
        let m: any;
        try {
            m = new Restore(p, P.ROOT, () => undefined, () => undefined).read();
        }
        catch (e: any) {
            const msg = String(e?.message || e);
            return { error: /zip inválido|diretório central/i.test(msg) ? 'O arquivo está danificado' : msg };
        }
        const curInfo = currentVersion();
        const cur = curInfo.version || '';
        const same = vcmp(m.version, cur) === 0 && revOf(m) === revOf(curInfo);
        if (same && !allowSame)
            return { error: `Essa já é a versão instalada (${vlabel(curInfo)})` };
        return { ok: true, version: m.version, rev: revOf(m), current: cur, same, newer: newer(m, curInfo), changelog: m.changelog || '', path: p };
    }

    apply(relaunch = true, restore: string | null = null) {
        if (process.env.APPIMAGE)
            return { error: 'No AppImage a atualização é trocar o arquivo .AppImage pelo novo.' };
        if (!restore && this.available && this.available.kind === 'setup')
            return this.applySetup(relaunch);
        let pkg: string;
        if (restore) {
            const r: any = UpdateManager.readRestore(restore);
            if (r.error)
                return r;
            pkg = restore;
        }
        else {
            if (!this.available)
                return { error: 'Nenhuma atualização pronta pra aplicar' };
            pkg = this.available._path;
        }
        const cmd = this.updaterCmd();
        if (!cmd)
            return { error: 'O atualizador (updater) não está na pasta do launcher — extraia o pacote completo de novo por cima' };
        const args = [...cmd.slice(1), restore ? '--restore' : '--apply', pkg, '--root', P.ROOT, '--data', P.DATA, '--wait-pid', String(process.pid), '--from', String(currentVersion().version || '?')];
        if (relaunch)
            args.push('--relaunch', JSON.stringify(this.launcherCmd()));
        try {
            const env = { ...process.env };
            delete env.ELECTRON_RUN_AS_NODE;
            const child = cp.spawn(cmd[0], args, { cwd: P.ROOT, detached: true, stdio: 'ignore', windowsHide: false, env });
            child.unref();
        }
        catch (e: any) {
            return { error: `Não consegui abrir o updater: ${e?.message || e}` };
        }
        setTimeout(() => {
            try {
                require('electron').app.exit(0);
            }
            catch {
                process.exit(0);
            }
        }, 6000).unref?.();
        return { ok: true, quit: true };
    }
}
