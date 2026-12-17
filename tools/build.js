#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const VERSION_FILE = path.join(ROOT, 'version.json');
const OUT = process.env.LUDRIX_BUILD_OUT || path.join(ROOT, 'release');
const CACHE = process.env.LUDRIX_BUILD_CACHE || (process.platform === 'win32' ? path.join(process.env.LOCALAPPDATA || path.join(require('os').homedir(), 'AppData', 'Local'), 'Ludrix-Dev', 'cache') : path.join(require('os').homedir(), '.cache', 'ludrix-build'));
const WIN = process.platform === 'win32';
const FEED_REPO = 'wolffZ-prog/Ludrix';
const FEED_BASE = `https://github.com/${FEED_REPO}/releases/latest/download`;

const vinfo = () => JSON.parse(fs.readFileSync(VERSION_FILE, 'utf8'));
const version = () => vinfo().version;
const rev = () => Number(vinfo().rev || 0);
const vtag = () => version() + (rev() ? `-hf${rev()}` : '');
const vkey = (i) => String(i.version) + (Number(i.rev || 0) ? `-hf${Number(i.rev)}` : '');
const rel = () => { const d = path.join(OUT, vtag()); fs.mkdirSync(d, { recursive: true }); return d; };
const log = (...a) => console.log(...a);
const die = (m, code = 1) => { console.error(m); process.exit(code); };
const run = (cmd, args, opts = {}) => {
    const r = cp.spawnSync(cmd, args, { stdio: 'inherit', shell: WIN, cwd: ROOT, ...opts });
    if (r.status !== 0)
        die(`${cmd} ${args.join(' ')} terminou com erro ${r.status}`);
};
const sha256File = (p) => { const h = crypto.createHash('sha256'); h.update(fs.readFileSync(p)); return h.digest('hex'); };
const AdmZip = () => require(path.join(ROOT, 'node_modules', 'adm-zip'));
const mod = (n) => {
    const f = path.join(ROOT, 'dist', 'main', n);
    if (!fs.existsSync(f))
        run(path.join(ROOT, 'node_modules', '.bin', WIN ? 'tsc.cmd' : 'tsc'), ['-p', 'tsconfig.json']);
    return require(f);
};

function releaseKind() {
    const env = String(process.env.LUDRIX_RELEASE || '').toLowerCase();
    if (env === 'full' || env === 'hotfix')
        return env;
    return vinfo().release === 'hotfix' ? 'hotfix' : 'full';
}
function newestFull(exclude) {
    try {
        const feed = JSON.parse(fs.readFileSync(path.join(rel(), 'ludrix-updates.json'), 'utf8'));
        const fulls = (feed.all || []).filter((i) => i.kind === 'full' && i.version !== exclude).map((i) => i.version).sort((a, b) => vlt(a, b) ? 1 : -1);
        return fulls[0] || '';
    }
    catch {
        return '';
    }
}
function changelogFor(v) {
    const p = path.join(ROOT, 'CHANGELOG.md');
    if (!fs.existsSync(p))
        return '';
    if (v === version() && rev() && changelogFor(vtag()))
        return changelogFor(vtag());
    const esc = v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = new RegExp(`^## +${esc}\\b[^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm').exec(fs.readFileSync(p, 'utf8'));
    return (m ? m[1] : '').trim();
}
function changelogAll() {
    const p = path.join(ROOT, 'CHANGELOG.md');
    if (!fs.existsSync(p))
        return [];
    const out = [];
    const re = /^## +(\d+\.\d+\.\d+)[^\S\n]*(?:[—-]+[^\S\n]*(\d{4}-\d{2}-\d{2}))?[^\S\n]*(?:[—-]+[^\S\n]*([^\n]*))?\n([\s\S]*?)(?=^## |(?![\s\S]))/gm;
    let m;
    const txt = fs.readFileSync(p, 'utf8');
    while ((m = re.exec(txt)))
        out.push({ version: m[1], date: m[2] || '', title: (m[3] || '').trim(), text: m[4].trim() });
    return out;
}

/* ------------------------------ montagem ------------------------------ */
const SKIP_EXT = new Set(['.map', '.log', '.tmp', '.part', '.bak', '.ts']);
function copyTree(src, dst, filter = () => true) {
    fs.mkdirSync(dst, { recursive: true });
    for (const e of fs.readdirSync(src, { withFileTypes: true })) {
        const s = path.join(src, e.name), d = path.join(dst, e.name);
        if (!filter(s, e))
            continue;
        if (e.isDirectory())
            copyTree(s, d, filter);
        else
            fs.copyFileSync(s, d);
    }
}
function rmrf(p) {
    fs.rmSync(p, { recursive: true, force: true });
}
function cmdBuild() {
    if (!process.env.LUDRIX_SKIP_CHECK)
        run(process.execPath, [path.join(ROOT, 'tools', 'check.js')], { shell: false });
    run(path.join(ROOT, 'node_modules', '.bin', WIN ? 'tsc.cmd' : 'tsc'), ['-p', 'tsconfig.json']);
}
function prodModules(dst) {
    const cache = path.join(CACHE, 'prod');
    const lock = path.join(ROOT, 'package-lock.json');
    const stamp = path.join(cache, '.lock-sha');
    const want = sha256File(lock) + '|' + process.platform + '|' + process.arch;
    if (!fs.existsSync(path.join(cache, 'node_modules')) || !fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== want) {
        log('instalando dependências de produção...');
        rmrf(cache);
        fs.mkdirSync(cache, { recursive: true });
        fs.copyFileSync(path.join(ROOT, 'package.json'), path.join(cache, 'package.json'));
        fs.copyFileSync(lock, path.join(cache, 'package-lock.json'));
        run(WIN ? 'npm.cmd' : 'npm', ['ci', '--omit=dev', '--no-audit', '--no-fund'], { cwd: cache });
        fs.writeFileSync(stamp, want);
    }
    copyTree(path.join(cache, 'node_modules'), dst, (p, e) => {
        if (e.isDirectory())
            return !['.bin', 'test', 'tests', '__tests__', 'docs', 'example', 'examples', '.github'].includes(e.name);
        const ext = path.extname(e.name).toLowerCase();
        return !['.md', '.markdown', '.ts', '.map', '.txt'].includes(ext) || /licen[cs]e/i.test(e.name);
    });
}
function cmdApp(dst = path.join(OUT, 'stage', 'app')) {
    cmdBuild();
    rmrf(dst);
    fs.mkdirSync(dst, { recursive: true });
    copyTree(path.join(ROOT, 'dist', 'main'), path.join(dst, 'main'), (p, e) => e.isDirectory() || !SKIP_EXT.has(path.extname(e.name)));
    copyTree(path.join(ROOT, 'src', 'renderer'), path.join(dst, 'ui'));
    copyTree(path.join(ROOT, 'src', 'main', 'assets'), path.join(dst, 'assets'));
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    fs.writeFileSync(path.join(dst, 'package.json'), JSON.stringify({ name: pkg.name, productName: 'LudrixHub', version: version(), main: 'main/boot.js', private: true, dependencies: pkg.dependencies }, null, 2));
    fs.copyFileSync(VERSION_FILE, path.join(dst, 'version.json'));
    for (const f of ['LICENSE', 'CHANGELOG.md'])
        if (fs.existsSync(path.join(ROOT, f)))
            fs.copyFileSync(path.join(ROOT, f), path.join(dst, f));
    prodModules(path.join(dst, 'node_modules'));
    const integrity = mod('integrity.js');
    integrity.write(dst, version());
    log('app:', dst);
    return dst;
}
function electronDist() {
    const d = path.join(ROOT, 'node_modules', 'electron', 'dist');
    if (!fs.existsSync(path.join(d, WIN ? 'electron.exe' : 'electron')))
        die('node_modules/electron/dist não encontrado — rode npm ci');
    return d;
}
/** Pasta do Electron win32-x64; fora do Windows x64 baixa (e guarda em cache) o zip oficial. Só 64 bits: o suporte a x86 foi descartado na 4.4. */
async function electronDistFor(arch) {
    if (!arch || (arch === 'x64' && process.arch === 'x64' && WIN))
        return electronDist();
    if (arch !== 'x64')
        die('só x64 é suportado (x86 descartado na 4.4)');
    const ver = JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules', 'electron', 'package.json'), 'utf8')).version;
    const dir = path.join(CACHE, `electron-${ver}-win32-${arch}`);
    if (fs.existsSync(path.join(dir, 'electron.exe')))
        return dir;
    const { downloadArtifact } = require('@electron/get');
    log(`baixando Electron ${ver} win32-${arch}…`);
    const zip = await downloadArtifact({ version: ver, platform: 'win32', arch, artifactName: 'electron' });
    rmrf(dir);
    fs.mkdirSync(dir, { recursive: true });
    new (AdmZip())(zip).extractAllTo(dir, true);
    return dir;
}
async function cmdRuntime(dst = path.join(OUT, 'stage', 'runtime'), arch = '') {
    const src = await electronDistFor(arch);
    rmrf(dst);
    copyTree(src, dst, (p, e) => !(e.isFile() && e.name === 'default_app.asar'));
    const winOut = WIN || !!arch;
    const exe = path.join(dst, winOut ? 'electron.exe' : 'electron');
    const target = path.join(dst, winOut ? 'Ludrix.exe' : 'Ludrix');
    fs.renameSync(exe, target);
    const shim = path.join(dst, 'resources', 'app');
    fs.mkdirSync(shim, { recursive: true });
    for (const f of ['main.js', 'package.json'])
        fs.copyFileSync(path.join(ROOT, 'tools', 'runtime-shim', f), path.join(shim, f));
    const shimPkg = JSON.parse(fs.readFileSync(path.join(shim, 'package.json'), 'utf8'));
    shimPkg.version = version();
    fs.writeFileSync(path.join(shim, 'package.json'), JSON.stringify(shimPkg));
    if (WIN)
        await brandExe(target, 'LudrixHub', 'Ludrix.exe');
    log('runtime:', dst);
    return dst;
}
async function brandExe(exe, desc, orig, icoPath) {
    let rcedit;
    try {
        rcedit = require(path.join(ROOT, 'node_modules', 'rcedit'));
    }
    catch {
        if (process.platform === 'win32')
            die('pacote rcedit ausente — rode npm install antes de gerar o exe');
        log('aviso: pacote rcedit ausente — ícone/versão do', path.basename(exe), 'ficam os do Electron');
        return;
    }
    const v = version();
    const icon = icoPath || path.join(ROOT, 'src', 'main', 'assets', 'icons', 'icon.ico');
    const opts = {
        'version-string': { CompanyName: 'WOLFFZ', FileDescription: desc, ProductName: 'LudrixHub', OriginalFilename: orig, LegalCopyright: 'MIT', InternalName: 'Ludrix' },
        'file-version': v, 'product-version': v, icon,
    };
    let last;
    for (let i = 0; i < 5; i++) {
        try {
            await rcedit(exe, opts);
            return;
        }
        catch (e) {
            last = e;
            await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
        }
    }
    die('rcedit falhou em ' + path.basename(exe) + ': ' + (last && last.message || last));
}
async function cmdFolder() {
    const v = vtag();
    const folder = path.join(rel(), 'Ludrix');
    rmrf(folder);
    fs.mkdirSync(folder, { recursive: true });
    cmdApp(path.join(folder, 'app'));
    await cmdRuntime(path.join(folder, 'runtime'), 'x64');
    const bin = path.join(ROOT, 'src', 'main', 'assets', 'bin');
    // Os launchers vêm pré-compilados em assets/bin com o ícone do momento da compilação; aplica o ícone atual em cada um.
    const launchers = [['Ludrix.exe', 'LudrixHub', 'Ludrix.exe', 'icon.ico'], ['LudrixConsole.exe', 'LudrixHub (modo console)', 'LudrixConsole.exe', 'console.ico']];
    for (const [f, desc, orig, ico] of launchers) {
        const dst = path.join(folder, f);
        fs.copyFileSync(path.join(bin, f), dst);
        if (WIN) await brandExe(dst, desc, orig, path.join(ROOT, 'src', 'main', 'assets', 'icons', ico));
    }
    for (const d of ['games', 'emulation', 'downloads'])
        fs.mkdirSync(path.join(folder, d), { recursive: true });
    fs.writeFileSync(path.join(folder, 'LEIA-ME.txt'), `LudrixHub ${v}\r\n\r\nAbra Ludrix.exe. Jogos, emuladores e downloads ficam nesta pasta; ajustes, biblioteca, saves copiados e backups ficam em %APPDATA%\\.ludrixdata.\r\nQuer tudo dentro desta pasta (pendrive, HD externo)? Crie um arquivo vazio chamado portable.txt ao lado de Ludrix.exe antes de abrir.\r\nLudrixConsole.exe abre o modo console (controle).\r\nAtualizações: dentro do Ludrix, em Ajustes > Sistema > Checar atualizações.\r\n`);
    rmrf(path.join(OUT, 'stage'));
    log('pasta pronta:', folder);
    return folder;
}

/* ------------------------------ setup (NSIS) ------------------------------ */
function makensis() {
    const cands = WIN
        ? ['makensis.exe', path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'NSIS', 'makensis.exe'), path.join(process.env.ProgramFiles || 'C:\\Program Files', 'NSIS', 'makensis.exe'), path.join(process.env.LOCALAPPDATA || '', 'Programs', 'NSIS', 'makensis.exe')]
        : ['makensis'];
    for (const c of cands) {
        const r = cp.spawnSync(c, ['-VERSION'], { encoding: 'utf8', shell: false });
        if (!r.error && r.status === 0)
            return c;
    }
    return '';
}
/** LudrixHub-Setup-<v>-x64.exe: instalador simples (pasta à escolha, sem admin, atalhos, desinstalador que preserva jogos). */
async function cmdSetup() {
    const arch = 'x64';
    const nsis = makensis();
    if (!nsis)
        die('setup: NSIS não encontrado. Instale com  winget install NSIS.NSIS  (Windows) ou  apt install nsis  (Linux) e rode de novo.', 6);
    const v = vtag();
    const folder = path.join(rel(), 'Ludrix');
    if (!fs.existsSync(path.join(folder, 'runtime')))
        await cmdFolder();
    const out = path.join(rel(), `LudrixHub-Setup-${v}-${arch}.exe`);
    const script = path.join(ROOT, 'tools', 'setup.nsi');
    const icon = path.join(ROOT, 'src', 'main', 'assets', 'icons', 'icon.ico');
    const defs = [`-DVERSION=${version()}`, `-DARCH=${arch}`, `-DSRC=${folder}`, `-DOUT=${out}`, `-DICON=${icon}`];
    const opts = ['-V2', '-NOCD', ...defs].map((o) => (WIN ? '/' + o.slice(1) : o)); // makensis.exe usa /D, no Linux -D
    const r = cp.spawnSync(nsis, [...opts, script], { stdio: 'inherit', cwd: ROOT });
    if (r.error || r.status !== 0)
        die('setup: makensis falhou' + (r.error ? ' (' + r.error.message + ')' : ' (código ' + r.status + ')'), 6);
    log('setup:', out, `(${Math.round(fs.statSync(out).size / 1024 / 1024)} MB)`);
    return out;
}

/* ------------------------------ zip (streaming) ------------------------------ */
function sha256Stream(file) {
    return new Promise((resolve, reject) => {
        const h = crypto.createHash('sha256');
        fs.createReadStream(file).on('data', (c) => h.update(c)).on('end', () => resolve(h.digest())).on('error', reject);
    });
}
class ZipOut {
    constructor(out) {
        this.out = out;
        this.items = new Map();
    }
    file(arc, src) { this.items.set(arc, { src }); }
    data(arc, buf) { this.items.set(arc, { buf: Buffer.isBuffer(buf) ? buf : Buffer.from(String(buf), 'utf8') }); }
    tree(folder, prefix, filter = () => true) {
        const walk = (dir, relp) => {
            for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
                const p = path.join(dir, e.name), r = relp ? `${relp}/${e.name}` : e.name;
                if (!filter(p, e))
                    continue;
                if (e.isDirectory())
                    walk(p, r);
                else if (e.isFile())
                    this.file(prefix ? `${prefix}/${r}` : r, p);
            }
        };
        walk(folder, '');
    }
    async write(seed) {
        const yazl = require(path.join(ROOT, 'node_modules', 'yazl'));
        const zip = new yazl.ZipFile();
        const names = [...this.items.keys()].sort();
        const digest = crypto.createHash('sha256');
        for (const n of names) {
            const it = this.items.get(n);
            const h = it.buf ? crypto.createHash('sha256').update(it.buf).digest() : await sha256Stream(it.src);
            digest.update(Buffer.from(n, 'utf8'));
            digest.update(Buffer.from([0]));
            digest.update(h);
            if (it.buf)
                zip.addBuffer(it.buf, n, { mtime: new Date(), mode: 0o100644 });
            else
                zip.addFile(it.src, n, { mode: n.endsWith('.sh') || /\/(Ludrix|chrome-sandbox|chrome_crashpad_handler)$/.test(n) ? 0o100755 : 0o100644 });
        }
        if (seed) {
            const c = mod('crypto.js');
            const sig = c.sign(digest.digest(), seed);
            zip.addBuffer(Buffer.from(sig.toString('hex'), 'utf8'), c.SIG_NAME, { mtime: new Date(), mode: 0o100644 });
        }
        zip.end();
        const tmp = this.out + '.part';
        await new Promise((resolve, reject) => {
            const ws = fs.createWriteStream(tmp);
            zip.outputStream.pipe(ws).on('close', resolve).on('error', reject);
            zip.outputStream.on('error', reject);
        });
        fs.renameSync(tmp, this.out);
        return this.out;
    }
}
function seedOrDie(required) {
    const c = mod('crypto.js');
    const seed = c.loadSeed();
    if (!seed) {
        if (required)
            die(`assinatura: chave não encontrada (${c.keyPaths().join(', ')}). Nunca publique sem assinar.`, 4);
        log('aviso: sem chave — pacote não assinado');
        return null;
    }
    return seed;
}
function verifySigned(file) {
    const c = mod('crypto.js');
    const st = c.zipStatus(file);
    if (st !== 'ok')
        die(`assinatura de ${path.basename(file)} não confere (${st})`, 4);
    log('assinado:', path.basename(file));
}

async function cmdZip() {
    const v = vtag();
    const folder = path.join(rel(), 'Ludrix');
    if (!fs.existsSync(path.join(folder, 'runtime')))
        await cmdFolder();
    const out = path.join(rel(), `Ludrix-${v}.zip`);
    const z = new ZipOut(out);
    z.tree(folder, 'Ludrix');
    await z.write(null);
    log('zip:', out, `(${Math.round(fs.statSync(out).size / 1024)} KB)`);
    return out;
}
function srcEntries() {
    const z = new ZipOut('');
    const skip = (p, e) => !(e.isDirectory() && ['node_modules', 'dist', 'release', 'build-cache', '.git'].includes(e.name));
    for (const d of ['src', 'tools', 'docs', '.github'])
        if (fs.existsSync(path.join(ROOT, d)))
            z.tree(path.join(ROOT, d), d, skip);
    for (const f of ['package.json', 'package-lock.json', 'tsconfig.json', 'version.json', 'electron-builder.yml', 'build.bat', 'README.md', 'README.en.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'SECURITY.md', 'LICENSE', '.gitignore'])
        if (fs.existsSync(path.join(ROOT, f)))
            z.file(f, path.join(ROOT, f));
    return z.items;
}
async function cmdHotfix(base) {
    const v = vtag();
    if (!/^\d+\.\d+\.\d+(-hf\d+)?$/.test(base || ''))
        die('uso: build.js hotfix <versão publicada de base>  ex.: hotfix 4.0.9');
    if (!vlt(base, v))
        die(`hotfix: a base ${base} precisa ser mais antiga que ${v}`);
    const url = `https://github.com/${FEED_REPO}/releases/download/v${base}/Ludrix-${base}-src.zip`;
    log('base:', url);
    const r = await fetch(url, { headers: { 'User-Agent': 'ludrix-build' }, signal: AbortSignal.timeout(120000) });
    if (!r.ok)
        die(`hotfix: não achei o código da ${base} no GitHub (HTTP ${r.status})`);
    const old = new (AdmZip())(Buffer.from(await r.arrayBuffer()));
    const was = new Map();
    for (const e of old.getEntries())
        if (!e.isDirectory && e.entryName.startsWith('Ludrix-src/'))
            was.set(e.entryName.slice('Ludrix-src/'.length), crypto.createHash('sha256').update(e.getData()).digest('hex'));
    const now = srcEntries();
    const z = new ZipOut(path.join(rel(), `Ludrix-${v}-hotfix.zip`));
    const changed = [], removed = [];
    for (const [n, it] of now) {
        const h = crypto.createHash('sha256').update(fs.readFileSync(it.src)).digest('hex');
        if (was.get(n) !== h) {
            changed.push(n);
            z.file(`Ludrix-src/${n}`, it.src);
        }
    }
    for (const n of was.keys())
        if (!now.has(n) && !/^(src\/main\/assets\/bin\/|tools\/native\/)/.test(n))
            removed.push(n);
    if (!changed.length)
        die('hotfix: nada mudou em relação à ' + base);
    z.data('Ludrix-src/hotfix.json', JSON.stringify({ version: v, base, date: new Date().toISOString().slice(0, 10), changed, remove: removed }, null, 1));
    fs.mkdirSync(rel(), { recursive: true });
    await z.write(seedOrDie(false));
    log('hotfix:', z.out, `(${Math.round(fs.statSync(z.out).size / 1024)} KB, ${changed.length} arquivo(s)` + (removed.length ? `, ${removed.length} a remover` : '') + ')');
    for (const n of changed)
        log('   +', n);
    for (const n of removed)
        log('   -', n);
    return z.out;
}
async function cmdSrc() {
    const v = vtag();
    const out = path.join(rel(), `Ludrix-${v}-src.zip`);
    const z = new ZipOut(out);
    const skip = (p, e) => !(e.isDirectory() && ['node_modules', 'dist', 'release', 'build-cache', '.git'].includes(e.name));
    for (const d of ['src', 'tools', 'docs', '.github'])
        if (fs.existsSync(path.join(ROOT, d)))
            z.tree(path.join(ROOT, d), `Ludrix-src/${d}`, skip);
    for (const f of ['package.json', 'package-lock.json', 'tsconfig.json', 'version.json', 'electron-builder.yml', 'build.bat', 'README.md', 'README.en.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'SECURITY.md', 'LICENSE', '.gitignore'])
        if (fs.existsSync(path.join(ROOT, f)))
            z.file(`Ludrix-src/${f}`, path.join(ROOT, f));
    await z.write(seedOrDie(false));
    log('src:', out, `(${Math.round(fs.statSync(out).size / 1024)} KB)`);
    return out;
}
function manifest(kind, dirs, files, minVersion) {
    const v = version();
    return { version: v, rev: rev(), kind, min_version: minVersion || '', date: new Date().toISOString().slice(0, 10), title: (kind === 'patch' ? 'Patch ' : 'Ludrix ') + vtag(), changelog: changelogFor(v), changelog_all: changelogAll(), dirs, files };
}
function stageApp() {
    const folder = path.join(rel(), 'Ludrix');
    const app = path.join(folder, 'app');
    if (!fs.existsSync(path.join(app, 'main', 'boot.js')))
        cmdApp(app);
    return app;
}
async function cmdPatch(minVersion) {
    const v = version();
    const app = stageApp();
    const out = path.join(rel(), `ludrix-${vtag()}-patch.lxup`);
    const seed = seedOrDie(true);
    const z = new ZipOut(out);
    z.data('manifest.json', JSON.stringify(manifest('patch', ['app'], {}, minVersion || vinfo().patch_min || (v.startsWith('4.') ? '4.0.0' : '')), null, 1));
    z.tree(app, 'app');
    await z.write(seed);
    log('patch:', out, `(${Math.round(fs.statSync(out).size / 1024)} KB)`);
    verifySigned(out);
    return out;
}
async function cmdFull() {
    const v = vtag();
    const folder = path.join(rel(), 'Ludrix');
    if (!fs.existsSync(path.join(folder, 'runtime')))
        await cmdFolder();
    const out = path.join(rel(), `ludrix-${v}-full.lxup`);
    const seed = seedOrDie(true);
    const files = { 'Ludrix.exe': sha256File(path.join(folder, 'Ludrix.exe')), 'LudrixConsole.exe': sha256File(path.join(folder, 'LudrixConsole.exe')) };
    const z = new ZipOut(out);
    z.data('manifest.json', JSON.stringify(manifest('full', ['app', 'runtime'], files, null), null, 1));
    z.tree(path.join(folder, 'app'), 'app');
    z.tree(path.join(folder, 'runtime'), 'runtime');
    z.file('Ludrix.exe', path.join(folder, 'Ludrix.exe'));
    z.file('LudrixConsole.exe', path.join(folder, 'LudrixConsole.exe'));
    await z.write(seed);
    log('full:', out, `(${Math.round(fs.statSync(out).size / 1024)} KB)`);
    verifySigned(out);
    return out;
}
const vt = (v) => (String(v || '0').match(/\d+/g) || ['0']).slice(0, 4).map(Number);
const vlt = (a, b) => { const x = vt(a), y = vt(b); for (let i = 0; i < 4; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); return false; };
function feedUrl(base, ver, name) {
    if (base.replace(/\/$/, '') === FEED_BASE)
        return `https://github.com/${FEED_REPO}/releases/download/v${ver}/${name}`;
    return base.replace(/\/$/, '') + '/' + name;
}
async function feedPrevious(base) {
    if (base.replace(/\/$/, '') !== FEED_BASE)
        return [];
    try {
        const r = await fetch(FEED_BASE + '/ludrix-updates.json', { headers: { 'User-Agent': 'ludrix-build', 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(15000) });
        const data = await r.json();
        return (data.all || []).filter((it) => it && it.version && it.url).map((it) => ({ ...it, url: feedUrl(base, vkey(it), String(it.url).split('/').pop()) }));
    }
    catch (e) {
        log('feed: sem feed anterior pra herdar (' + String(e.message || e).slice(0, 60) + ')');
        return [];
    }
}
async function cmdFeed(base = FEED_BASE) {
    const v = vtag();
    const items = [];
    for (const kind of ['patch', 'full']) {
        const p = path.join(rel(), `ludrix-${v}-${kind}.lxup`);
        if (!fs.existsSync(p))
            continue;
        const m = JSON.parse(new (AdmZip())(p).readAsText('manifest.json'));
        items.push({ version: version(), rev: rev(), kind, url: feedUrl(base, v, path.basename(p)), sha256: sha256File(p), size: fs.statSync(p).size, min_version: m.min_version || '', title: m.title, changelog: m.changelog || '', date: m.date });
    }
    if (!items.length)
        die('feed: nenhum .lxup em ' + rel());
    const latest = items.find((i) => i.kind === 'patch') || items[0];
    const seen = new Set(items.map((i) => vkey(i) + '|' + i.kind));
    let older = (await feedPrevious(base)).filter((i) => !seen.has(vkey(i) + '|' + i.kind) && vlt(vkey(i), v)).sort((a, b) => vlt(vkey(a), vkey(b)) ? 1 : -1).slice(0, 12);
    // releases podadas deixavam entradas mortas no feed (404) herdadas para sempre; confere cada herdada e descarta o que já não existe
    const alive = await Promise.all(older.map(async (it) => {
        try {
            const r = await fetch(it.url, { method: 'HEAD', redirect: 'follow', headers: { 'User-Agent': 'ludrix-build' }, signal: AbortSignal.timeout(10000) });
            return r.status === 404 || r.status === 410 ? null : it;
        }
        catch {
            return it; // rede falhou: na dúvida, mantém
        }
    }));
    const dead = older.filter((_, i) => !alive[i]);
    if (dead.length)
        log('feed: descartadas ' + dead.length + ' entrada(s) de releases que não existem mais: ' + dead.map((i) => vkey(i) + ' ' + i.kind).join(', '));
    older = alive.filter(Boolean);
    items.push(...older);
    const out = path.join(rel(), 'ludrix-updates.json');
    const sp = path.join(rel(), `LudrixHub-Setup-${v}-x64.exe`);
    let setup = null;
    const seedKey = fs.existsSync(sp) ? seedOrDie(false) : null;
    if (seedKey) {
        const sha = sha256File(sp);
        const digest = crypto.createHash('sha256').update(`ludrix-setup|${version()}|${sha}`).digest();
        const sig = mod('crypto.js').sign(digest, seedKey).toString('hex');
        setup = { version: version(), rev: rev(), url: feedUrl(base, v, path.basename(sp)), sha256: sha, size: fs.statSync(sp).size, sig, title: `Ludrix ${version()}`, changelog: changelogFor(version()) || '' };
        log('feed: setup assinado', sha.slice(0, 12));
    }
    else
        log('feed: sem instalador assinado; o feed sai só com o .lxup (ponte)');
    fs.writeFileSync(out, JSON.stringify({ latest, all: items, ...(setup ? { setup } : {}) }, null, 1));
    log('feed:', out, `(${items.length} pacote(s))`);
}
function cmdBump(v, kind) {
    if (!/^\d+\.\d+\.\d+$/.test(v))
        die('versão inválida: ' + v);
    if (kind && kind !== 'full' && kind !== 'hotfix')
        die('tipo inválido: ' + kind + ' (full | hotfix)');
    const info = vinfo();
    if (v === info.version) {
        if ((kind || 'full') !== 'hotfix')
            die(`a versão ${v} já é a atual: release completa precisa de número novo (só correção rápida repete a versão)`);
        info.rev = Number(info.rev || 0) + 1;
    }
    else
        delete info.rev;
    info.version = v;
    info.release = kind || 'full';
    info.date = new Date().toISOString().slice(0, 10);
    fs.writeFileSync(VERSION_FILE, JSON.stringify(info, null, 2) + '\n');
    for (const f of ['package.json', path.join('tools', 'runtime-shim', 'package.json')]) {
        const p = path.join(ROOT, f);
        const j = JSON.parse(fs.readFileSync(p, 'utf8'));
        j.version = v;
        fs.writeFileSync(p, JSON.stringify(j, null, f === 'package.json' ? 2 : 0) + '\n');
    }
    const lockPath = path.join(ROOT, 'package-lock.json');
    if (fs.existsSync(lockPath)) {
        const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
        lock.version = v;
        if (lock.packages && lock.packages['']) lock.packages[''].version = v;
        fs.writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
    }
    const rc = path.join(ROOT, 'tools', 'native', 'launcher.rc');
    if (fs.existsSync(rc))
        fs.writeFileSync(rc, fs.readFileSync(rc, 'utf8').replace(/\d+,\d+,\d+,0/g, v.replace(/\./g, ',') + ',0').replace(/"\d+\.\d+\.\d+"/g, `"${v}"`));
    log('versão:', v + (info.rev ? `-hf${info.rev}` : ''), info.release === 'hotfix' ? '(correção rápida)' : '(completa)');
}
function cmdCheck() {
    cmdBuild();
    const problems = [];
    for (const f of ['version.json', 'package.json'])
        try {
            JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
        }
        catch (e) {
            problems.push(`${f}: ${e.message}`);
        }
    const presets = path.join(ROOT, 'src', 'main', 'assets', 'presets');
    if (fs.existsSync(presets))
        for (const f of fs.readdirSync(presets).filter((n) => n.endsWith('.json')))
            try {
                JSON.parse(fs.readFileSync(path.join(presets, f), 'utf8'));
            }
            catch (e) {
                problems.push(`presets/${f}: ${e.message}`);
            }
    if (!changelogFor(version()))
        problems.push(`CHANGELOG.md sem a seção ## ${version()}`);
    for (const f of ['Ludrix.exe', 'LudrixConsole.exe', 'ludrix-procs.exe'])
        if (!fs.existsSync(path.join(ROOT, 'src', 'main', 'assets', 'bin', f)))
            problems.push(`falta src/main/assets/bin/${f} (tools/native/build.sh)`);
    if (problems.length) {
        for (const p of problems)
            log('PROBLEMA:', p);
        process.exit(3);
    }
    log('check: ok');
}
function cmdPublish() {
    const v = vtag();
    // anexos da release: portátil (zip), setup x64, .lxup (patch/full) e o feed. O AppImage é anexado pelo CI.
    // O código-fonte fica só no repositório (Ludrix-<v>-src.zip continua sendo gerado para o Ludrix-Dev, mas não sobe).
    const files = [`ludrix-${v}-patch.lxup`, `ludrix-${v}-full.lxup`, 'ludrix-updates.json', `Ludrix-${v}.zip`, `LudrixHub-Setup-${v}-x64.exe`].map((f) => path.join(rel(), f)).filter((f) => fs.existsSync(f));
    if (!files.some((f) => f.endsWith('.lxup')))
        die('publish: gere o patch antes (build.js patch)', 5);
    const c = mod('crypto.js');
    for (const f of files)
        if (/\.(lxup|zip)$/.test(f) && !/Ludrix-\d.*\.zip$/.test(path.basename(f)) && c.zipStatus(f) !== 'ok')
            die(`publish: ${path.basename(f)} não está assinado`, 4);
    const hot = releaseKind() === 'hotfix';
    let notes = changelogFor(version()) || `Ludrix ${v}`;
    if (hot) {
        const base = newestFull(v);
        if (!base)
            die('publish: hotfix sem versão completa anterior no feed — gere uma release completa (release: full em version.json)', 5);
        notes = `> Correção rápida: só o patch. Quem já usa o Ludrix recebe em **Ajustes → Checar atualizações**.\n\n` + notes;
    }
    const notesFile = path.join(rel(), 'release-notes.md');
    fs.writeFileSync(notesFile, notes);
    const r = cp.spawnSync(WIN ? 'gh.exe' : 'gh', ['release', 'create', `v${v}`, ...files, '--repo', FEED_REPO, '--title', `Ludrix ${v}` + (hot ? ' (correção)' : ''), '--notes-file', notesFile, '--latest'], { stdio: 'inherit' });
    try { fs.unlinkSync(notesFile); } catch { }
    if (r.error || r.status !== 0) {
        log('gh (GitHub CLI) falhou ou não existe' + (r.error ? ' (' + r.error.message + ')' : ' (código ' + r.status + ')') + '. Publique à mão:');
        log(`  1. https://github.com/${FEED_REPO}/releases/new   Tag: v${v}   Título: Ludrix ${v}`);
        log('  2. Arraste:');
        for (const f of files)
            log('     ', f);
        process.exit(r.status || 5);
    }
    log('publicado');
}
async function cmdAll(minVersion) {
    cmdCheck();
    const hot = releaseKind() === 'hotfix';
    log('release:', hot ? 'correção rápida (patch + código + feed)' : 'completa (pasta, zip, patch, full, código, feed)');
    if (!hot) {
        await cmdFolder();
        await cmdZip();
        if (makensis())
            await cmdSetup();
        else
            log('aviso: NSIS não encontrado — setup .exe pulado (winget install NSIS.NSIS)');
    }
    await cmdPatch(minVersion);
    if (!hot)
        await cmdFull();
    await cmdSrc();
    await cmdFeed();
    if (hot && !newestFull(vtag()))
        die('hotfix: o feed anterior não tem nenhuma versão completa — publique uma release completa primeiro', 5);
    rmrf(path.join(OUT, 'stage'));
    rmrf(path.join(ROOT, 'dist'));
    log('tudo em', rel());
}

const HELP = `uso: node tools/build.js <comando>
  check            compila e valida json/changelog/binários
  hotfix <base>    Ludrix-<v>-hotfix.zip: só os arquivos que mudaram desde a versão <base> publicada (para o Ludrix-Dev aplicar sobre o código)
  all              tudo; version.json "release": "hotfix" gera só patch + código + feed (LUDRIX_RELEASE=full força completa)
                   release completa = pasta, zip portátil, setup x64, patch, full, código, feed
  app              monta release/stage/app (código + ui + node_modules de produção + integrity.json)
  runtime          monta release/stage/runtime (Electron renomeado + shim)
  folder           pasta Ludrix/ completa em release/<versão>/
  zip              Ludrix-<v>.zip (portátil)
  setup            LudrixHub-Setup-<v>-x64.exe (NSIS; pasta à escolha, sem admin)
  patch [min]      ludrix-<v>-patch.lxup (só app/), assinado
  full             ludrix-<v>-full.lxup (app/ + runtime/ + exes), assinado
  src              Ludrix-<v>-src.zip
  feed [base]      ludrix-updates.json
  all [min]        tudo acima
  bump X.Y.Z [full|hotfix]  troca a versão (version.json, package.json, shim, rc); hotfix = só patch na release
  publish          gh release create com os arquivos de release/<versão>/`;

(async () => {
    const [cmd, ...args] = process.argv.slice(2);
    switch (cmd) {
        case 'check': return cmdCheck();
        case 'build': return cmdBuild();
        case 'app': return void cmdApp();
        case 'runtime': return void await cmdRuntime();
        case 'folder': return void await cmdFolder();
        case 'zip': return cmdZip();
        case 'setup': return void await cmdSetup();
        case 'patch': return cmdPatch(args[0]);
        case 'full': return cmdFull();
        case 'src': return cmdSrc();
        case 'hotfix': return cmdHotfix(args[0]);
        case 'feed': return cmdFeed(args[0]);
        case 'all': return cmdAll(args[0]);
        case 'bump': return cmdBump(args[0], args[1]);
        case 'publish': return cmdPublish();
        default: log(HELP); process.exit(cmd ? 2 : 0);
    }
})().catch((e) => die(String(e && e.stack || e)));
