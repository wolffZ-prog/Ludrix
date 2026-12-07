<p align="center">
  <img src="docs/img/ludrix-256.png" width="120" alt="Ludrix">
</p>

<h1 align="center">Ludrix</h1>

<p align="center">
  <b>Your game library, on one screen.</b><br>
  PC games, emulators and quick-play games together. Portable, no account, nothing running hidden.
</p>

<p align="center">
  <a href="https://github.com/wolffZ-prog/Ludrix/releases/latest"><img alt="Versão" src="https://img.shields.io/github/v/release/wolffZ-prog/Ludrix?label=vers%C3%A3o&color=7c4dff"></a>
  <a href="https://github.com/wolffZ-prog/Ludrix/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/wolffZ-prog/Ludrix/total?color=7c4dff"></a>
  <img alt="Windows 10/11" src="https://img.shields.io/badge/Windows-10%20%7C%2011%20x64-7c4dff">
  <img alt="Electron" src="https://img.shields.io/badge/Electron-44-7c4dff">
  <a href="LICENSE"><img alt="Licença" src="https://img.shields.io/github/license/wolffZ-prog/Ludrix?color=7c4dff"></a>
</p>

<p align="center">
  <a href="#download">Download</a> ·
  <a href="#highlights">Highlights</a> ·
  <a href="#appearance-and-the-studio">Appearance</a> ·
  <a href="#game-sources">Sources</a> ·
  <a href="#build">Build</a> ·
  <a href="docs/">Documentation</a> ·
  <a href="README.md">Português</a>
</p>

<p align="center">
  <img src="docs/img/capturas/biblioteca.png" width="960" alt="Ludrix library">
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

## Highlights

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>One library</h3>
      PC games, ROMs and quick-play games (Flash/HTML5) together, in an alphabetical grid with covers, categories and filters. Search by system, year and last played.
    </td>
    <td width="50%" valign="top">
      <h3>Store by sources</h3>
      No catalog ships built in. The Store shows what your <code>.json</code> lists, web pages, archive.org collections, GitHub repositories or local folders offer.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Ready-made emulators</h3>
      Systems and emulators installed from their official sites with one click, kept inside the Ludrix folder. ROMs join the library with covers.
    </td>
    <td width="50%" valign="top">
      <h3>Automatic metadata</h3>
      Covers, background art, description, year, developer and requirements, with a list of candidates to pick the right game. Everything is editable.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Couch mode and Console mode</h3>
      Controller navigation, large covers, and a separate executable (<code>LudrixConsole.exe</code>) for TVs.
    </td>
    <td width="50%" valign="top">
      <h3>Your look</h3>
      Eight faces, presets, <code>.lxtheme</code> themes and an Appearance Studio where every control says what it changes.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Predictable</h3>
      Games and emulators stay in the program folder. Settings, library, saves and backups live in <code>%APPDATA%\.ludrixdata</code>, or inside the folder with <code>portable.txt</code>. Nothing in the registry.
    </td>
    <td width="50%" valign="top">
      <h3>Fast on HDDs</h3>
      The library opens from a cold cache while the disk wakes up. The integrity check runs afterwards without holding the screen. Data files are rewritten only when they change.
    </td>
  </tr>
</table>

<details>
<summary><b>Everything Ludrix does</b></summary>

- **Library:** imports from Playnite, Steam, Epic, GOG, Ubisoft Connect, EA app, Battle.net, Amazon Games, itch.io, Heroic, ES-DE, LaunchBox, Pegasus and Windows shortcuts. Names you type are never changed.
- **Metadata:** covers, background art, description, year, developer, screenshots and requirements fetched automatically (Steam, GOG, Wikipedia, Wikidata, no API key). Everything is editable.
- **Organization:** status (planned, playing, finished, 100 %, on hold, dropped), rating from 1 to 10, favorites, tags, collections and groups. Search with `dev:`, `ano:`, `gen:`, `sis:`, `origem:` and `tag:` prefixes.
- **Right-click a game:** play, open folder, change cover, mods, saves, desktop shortcut, verify files, move the game folder, Requirements × PC.
- **Data:** duplicates are detected and never shown twice. Automatic save backups. Export and import the whole library in one file; export to Steam.
- **Dependencies:** detects what is missing (Visual C++, DirectX, .NET, PhysX…) and installs in batch. Minecraft: detects the official launcher and the alternatives.
- **Play session:** "Playing now" appears while the game runs and disappears when it closes. Services from other programs in the game folder don't keep the session alive.
- **Motion:** screens, buttons and cards have short transitions. "Reduce motion" turns them all off.
- **Local profiles:** each person with their own theme, look and preferences. No password. The library, covers, saves and downloads are shared.
- **Navigation bar:** top (default), side with icons only, side with names, bottom, or floating, separate from the content.
- **Full-screen Settings:** when you open Settings, the side menu collapses and the page fills the frame. The arrow in the corner (or Esc) takes you back to where you came from.
- **Console mode:** `LudrixConsole.exe` for TVs and controllers, with large covers, analog stick and D-pad navigation, and the same tabs as the launcher. It only reads the controller while its window has focus.
- **System:** tray icon, start with Windows (optional), single instance per folder, remembers window size and position, diagnostic zip.
- **Signed updates (Ed25519):** a package without a valid signature is not applied. If an update fails to open twice in a row, Ludrix rolls back to the previous version by itself.
- **Portuguese (Brazil) and English**, with everything added arriving in both languages at the same time.

</details>

## Appearance and the Studio

Everything that changes the look lives in the **Appearance Studio** (Settings › Appearance › Open studio). It has five tabs. The mode (System, Dark or Light) always stays at the top. Nothing is saved until you confirm with **Apply to profile**; background colors are the exception and save immediately. Each control shows what it changes.

<table>
  <tr>
    <td width="50%"><img src="docs/img/capturas/estudio-presets.png" alt="Studio, Presets"><br><sub><b>Presets.</b> A starting point. Each card says what it changes: base, mode, animations, cover color, glass and readability.</sub></td>
    <td width="50%"><img src="docs/img/capturas/estudio-faces.png" alt="Studio, Base"><br><sub><b>Base.</b> One built-in face or one imported theme at a time. Switching base keeps the mode and the accent color.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/img/capturas/estudio-accent.png" alt="Studio, Colors"><br><sub><b>Colors.</b> Accent color (automatic, from Windows or your own), the cover color of the focused game and the background colors behind the frame.</sub></td>
    <td width="50%"><img src="docs/img/capturas/estudio-effects.png" alt="Studio, Effects"><br><sub><b>Effects.</b> Animations (Full, Light or Off), reduce motion, art at the top of details and high contrast.</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/img/capturas/estudio-themes.png" alt="Studio, Themes"><br><sub><b>Themes.</b> Import <code>.lxtheme</code>, save the current look as a theme, edit name, author and mode, export, delete one or delete all.</sub></td>
  </tr>
</table>

The eight built-in faces sit on the same Ludrix frame (side menu, header and cards). Each face has its own palette, background and pieces.

| Face | Idea |
|---|---|
| **Padrão** (Default) | Editorial: blurred iridescent background, thin lines and glass. |
| **Grafite** (Graphite) | Solid gray, no shine. |
| **Azulejo** (Tiles) | Portuguese azulejo wall, with rosettes and grout. |
| **Carimbo Postal** (Postal Stamp) | Letter paper, stamp-shaped cards and a postmark in the corner. |
| **Caderno de Campo** (Field Notebook) | Squared paper, red margin and cards with tape. |
| **Fita Dupla** (Double Tape) | Cassette case, paper labels and screws in the corners. |
| **Pixel Vitrine** (Pixel Showcase) | Pixel grids and cards with stepped corners. |
| **Planetário** (Planetarium) | Night sky, a thin orbit behind the screen and cards that glow. |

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
tools/native/    Ludrix.exe, LudrixConsole.exe and ludrix-procs.exe (C, mingw)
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
