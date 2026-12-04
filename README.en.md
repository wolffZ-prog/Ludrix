<p align="center">
  <img src="docs/img/ludrix-256.png" width="128" alt="LudrixHub">
</p>

<h1 align="center">LudrixHub</h1>

<p align="center">
  A portable game launcher for Windows.<br>
  Library, emulators and Store in one place — no account, no installer, nothing running in the background.
</p>

<p align="center">
  <a href="https://github.com/wolffZ-prog/Ludrix/releases/latest"><img alt="Version" src="https://img.shields.io/github/v/release/wolffZ-prog/Ludrix?label=version&color=5c6b82"></a>
  <a href="https://github.com/wolffZ-prog/Ludrix/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/wolffZ-prog/Ludrix/total?color=5c6b82"></a>
  <img alt="Windows 10/11" src="https://img.shields.io/badge/Windows-10%20%7C%2011%20x64-5c6b82">
  <img alt="Electron" src="https://img.shields.io/badge/Electron-44-5c6b82">
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/wolffZ-prog/Ludrix?color=5c6b82"></a>
</p>

<p align="center">
  <a href="#download">Download</a> ·
  <a href="#what-ludrix-does">What it does</a> ·
  <a href="#appearance-and-the-studio">Appearance</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#game-sources">Sources</a> ·
  <a href="#build">Build</a> ·
  <a href="docs/">Documentation</a> ·
  <a href="README.md">Português</a>
</p>

<p align="center">
  <img src="docs/img/capturas/biblioteca.jpg" width="900" alt="LudrixHub library">
</p>

---

## Download

| File | For whom |
|---|---|
| **`LudrixHub-Setup-<version>-x64.exe`** | Simple installer for 64-bit Windows: pick a folder (default `C:\Users\<you>\Ludrix`), creates shortcuts, no administrator prompt. Games live inside the chosen folder; settings, library and backups in `%APPDATA%\.ludrixdata`. |
| **`Ludrix-<version>.zip`** | Portable. Extract anywhere and open `Ludrix.exe`. Nothing is installed on the system. For a USB stick or external drive, create an empty `portable.txt` next to the exe and everything stays in the folder. |
| `ludrix-<version>-patch.lxup` | Update. Ludrix downloads and applies it by itself under **Settings → System → Check for updates**; it can also be dragged onto the window. |
| `ludrix-<version>-full.lxup` | Full update (program + runtime). Only appears when the runtime changes. |
| `LudrixHub-<version>-x86_64.AppImage` | Linux (experimental). Data in `~/.local/share/Ludrix`. |

Latest version: **[Releases](https://github.com/wolffZ-prog/Ludrix/releases/latest)**. Full history in [CHANGELOG.md](CHANGELOG.md). Only the two most recent releases stay published; older ones are removed.

Requirements: Windows 10 or 11, 64-bit. No account, login, WebView2 or installation — the runtime ships inside the folder.

## What Ludrix does

- **One library.** PC games, ROMs and quick games (Flash/HTML5) appear together, in an alphabetical grid with letter dividers, covers, categories and combinable filters. Tabs at the top (Library, Store, Emulators…), search beside them, and every cover shows system, year and last played. One click on a cover opens the side panel with Play, playtime, folder and genres; double-click opens the details.
- **A Store fed by sources.** No catalog is built in. The Store only shows what the `.json` lists, websites, archive.org collections, GitHub repositories or local folders added by the user offer. Direct download, file hosts and torrents (no DHT, UPnP or NAT-PMP).
- **Ready-made emulators.** Systems and emulators are catalogued, installed from the official site with one click and kept inside the Ludrix folder. ROMs enter the Library with covers and open in the emulator chosen for that system.
- **Reliable play session.** "Playing now" shows while the game runs and goes away when it closes. Services and tools from other programs in the game's folder don't keep the session open.
- **Controlled motion.** Screens, buttons and cards have short transitions. Under **Appearance › Effects** you choose Full, Light or Off; "Reduce motion" turns everything off.
- **Local profiles.** Each person has their own theme, appearance and preferences; the library, covers, saves and downloads are shared. No password: on opening, Ludrix asks who is playing (optional), and switching lives in the avatar on the bar.
- **Navigation bar your way.** Top (default), icons-only side bar, side bar with labels, bottom, or **floating**: separate from the content, with rounded corners.
- **Full-frame Settings.** When you open Settings, the side menu collapses and the page fills the whole frame. The arrow in the top-left corner (or Esc) takes you back to where you came from.
- **Fast on HDDs.** The library opens from a cold cache while the disk wakes up; the integrity check runs afterwards without holding the screen. An optional script (`Ludrix-HDD.ps1`) tunes Windows for mechanical drives without touching your data.
- **Predictable.** Games, emulators and downloads stay in the program folder; settings, library, copied saves, themes and backups stay in `%APPDATA%\.ludrixdata` (or in `data/` inside the folder if a `portable.txt` exists). Nothing in the registry; nothing runs after you quit. **One-click backup**: Settings › System › Backup creates a zip of everything that is yours and restores it.
- **Portuguese (Brazil) and English**, with everything added arriving in both languages at once.

**Library, in detail**
- Imports from Playnite, Steam, Epic, GOG, Ubisoft Connect, EA app, Battle.net, Amazon Games, itch.io, Heroic, ES-DE, LaunchBox, Pegasus and Windows shortcuts. Names typed by the user are never changed.
- Covers, background art, description, year, developer, screenshots and requirements fetched automatically (Steam, GOG, Wikipedia, Wikidata — no API key), with a list of candidates to pick the right game. Everything is editable.
- Status (planned, playing, completed, 100 %, on hold, dropped), rating from 1 to 10, favorites, tags (`tag:` in search), collections and groups. Prefix search: `dev:`, `ano:`, `gen:`, `sis:`, `origem:`, `tag:`.
- Right-click any game: play, open folder, change cover, mods, saves, desktop shortcut, verify files, move the game folder, Requirements × PC.
- Duplicates are detected and never shown twice. Automatic save backups. Export/import the whole library in one file; export to Steam.
- Controller navigation (couch mode), a random game picker, cover slideshow, configurable keyboard shortcuts, optional Discord Rich Presence.

**Store by sources**
- Sources accepted under **Store → Sources**: `.json` list (`ludrix-pack/1`), website page, archive.org collection or item, GitHub repository, local folder, Hydra-format lists.
- Staged downloads, pause, scheduling, queue with history. Extracts `.zip`/`.7z`/`.rar`, runs installers, mounts disk images and asks before creating shortcuts.

**Central**
- Dependencies almost every game needs (Visual C++, DirectX, .NET, PhysX…): detects what is missing and installs in batch. Minecraft: detects the official launcher and alternatives. Disk space per folder.

**Console mode**
- A separate executable (`LudrixConsole.exe`) for TV and controllers: large covers, analog/D-pad navigation, the same tabs as the launcher.

**System**
- System tray, start with Windows (optional), single instance per folder, remembers window size and position, diagnostic zip.
- Signed updates (Ed25519). A package without a valid signature is not applied. If an update fails to open twice in a row, Ludrix rolls back to the previous version on its own.

## Appearance and the Studio

Everything that changes the look lives in the **Appearance Studio** (Settings › Appearance › Open studio). It has four sections. Nothing is saved until you confirm with **Apply to profile** — except background colors, which save immediately.

- **Presets:** eight ready-made combinations, each with face, mode, glass, motion and readability. The preview shows the result before you apply.
- **Faces and background:** eight built-in faces, all on the same Ludrix frame (side menu, header and cards). Each face has its own palette, background and pieces. Below, the **background colors**: gradients behind the frame, with an option for two custom colors.
- **Themes:** installed and imported themes (`.lxtheme`), with import and **Delete all**.
- **Accent:** color from the focused cover, intensity, contrast, art at the top of details, high contrast and reduce motion.

The eight built-in faces:

| Face | Idea |
|---|---|
| **Padrão** (Default) | Editorial: blurred iridescent background, fine lines and glass. |
| **Grafite** (Graphite) | Solid gray, no shine. |
| **Azulejo** (Tile) | Portuguese tile wall, with rosettes and grout lines. |
| **Carimbo Postal** (Postmark) | Letter paper, stamp-shaped cards and a postmark in the corner. |
| **Caderno de Campo** (Field Notebook) | Squared paper, red margin and cards taped down. |
| **Fita Dupla** (Double Tape) | Cassette case, paper labels and screws in the corners. |
| **Pixel Vitrine** (Pixel Showcase) | Pixel patterns and cards with stepped corners. |
| **Planetário** (Planetarium) | Night sky, a thin orbit behind the screen and cards that glow. |

<p align="center">
  <img src="docs/img/capturas/faces-escuro.jpg" width="900" alt="The eight faces in dark mode">
</p>

## Screenshots

<p align="center">
  <img src="docs/img/capturas/estudio-presets.jpg" width="900" alt="Appearance Studio, Presets section">
</p>

<table>
  <tr>
    <td><img src="docs/img/capturas/estudio-faces-fundo.jpg" alt="Studio, faces and background colors"><br><sub>Studio: faces and background colors, saved immediately</sub></td>
    <td><img src="docs/img/capturas/ajustes.jpg" alt="Full-frame Settings"><br><sub>Full-frame Settings, with the back arrow in the corner</sub></td>
  </tr>
  <tr>
    <td><img src="docs/img/capturas/faces-claro.jpg" alt="The eight faces in light mode"><br><sub>The eight faces in light mode</sub></td>
    <td><img src="docs/img/capturas/biblioteca.jpg" alt="Library"><br><sub>Library, with covers and filters on one line</sub></td>
  </tr>
</table>

## Game sources

The Store only shows what the sources provide. Types accepted under **Store → Sources**:

| Type | Example |
|---|---|
| `.json` list (`ludrix-pack/1`) | local file or link; format in [docs/FONTES.md](docs/FONTES.md) |
| Website page | Ludrix reads the page and lists the games it finds |
| archive.org collection or item | collection link |
| GitHub repository | releases with a Windows build |
| Local folder | games that already exist on another drive |
| Hydra-format lists | compatible |

Ready-made packs come with the releases: `Colecoes.zip` with **PC Collections**, **ROMs Collection** and **Recomps** (recompilations/ports with a Windows build, based on [Recompendium](https://github.com/Nio03/unricopie)).

## Imported themes

Besides the eight faces, Ludrix accepts third-party themes in two formats:

- **Face package** (`.lxtheme` with `theme.json` + `face.css` + `dark.css` + `light.css` + `preview.png`): a full front end, with its own layout, dark and light.
- **Color theme** (`theme.json` with `vars`, accent, bar layout, icons and, if wanted, `extra.css`, wallpapers and fonts): the classic format, layered over Padrão. Full format in [docs/TEMAS.md](docs/TEMAS.md).

Import under **Appearance Studio › Themes** (or by dropping the file onto the window).

## Build

```bat
git clone https://github.com/wolffZ-prog/Ludrix.git
cd Ludrix
build.bat                     :: installs Node if missing, downloads dependencies and builds a release\<version>\Ludrix\
node tools\build.js all       :: folder + zip + patch + full + src + feed (signed, if the key exists)
```

Requires Windows and Node.js 20+ (`build.bat` installs via winget if missing). `node tools\check.js` runs tsc, checks renderer syntax, JSON files, translations, routes and config keys — it is the gate before any release. `npm run test:unit` runs the tests (RetroArch, operations and game sessions). Details in [docs/COMPILAR.md](docs/COMPILAR.md).

Layout:

```
src/main/        main process (TypeScript): local server, library, Store, emulators, updater, tray
src/main/assets/ catalogs (emulators, dependencies, categories), icons, native executables
src/renderer/    interface (HTML/CSS/JS), appearances (themes/), console mode, translations
tools/build.js   build, packaging, signing, update feed, publishing
tools/check.js   code integrity checks
tools/test/      unit tests
tools/native/    Ludrix.exe, LudrixConsole.exe and ludrix-gamepad.exe (C, mingw)
docs/            documentation and images
```

## Updates

Ludrix checks this repository (`releases/latest/download/ludrix-updates.json`). When a new version comes out, it lets you know; accept, and it downloads, verifies the signature, applies and reopens. Quick fixes (`-hfN`) come through the same path and replace only the changed files. You can also point it at your own `https` address or apply a `.lxup` manually. More in [docs/ATUALIZACOES.md](docs/ATUALIZACOES.md).

## Security

- Local server bound to `127.0.0.1` only, stable port per folder, per-session token, origin check, allowed-paths list and CSP; renderer in a sandbox.
- Update packages signed with Ed25519; the private key is never in the code.
- Torrents without DHT, UPnP, NAT-PMP or local discovery.
- No telemetry, no account, no ads, no plugins, no AI.

Found a problem? See [SECURITY.md](SECURITY.md).

## Contributing

Issues and pull requests are welcome — read [CONTRIBUTING.md](CONTRIBUTING.md) first. Short rules: code without comments or docstrings, direct interface without narration, everything in Portuguese (Brazil) and English at the same time, nothing runs in the background unless the user turns it on.

## Credits

**WOLFFZ — creator and project lead.**

Libraries: [Electron](https://www.electronjs.org/), [TypeScript](https://www.typescriptlang.org/), [webtorrent](https://webtorrent.io/), [adm-zip](https://github.com/cthackers/adm-zip), [electron-log](https://github.com/megahertz/electron-log). Icons based on [Tabler Icons](https://tabler.io/icons). Font [Rubik](https://fonts.google.com/specimen/Rubik).

License [MIT](LICENSE). Games, covers and trademarks belong to their owners; Ludrix does not distribute games.
