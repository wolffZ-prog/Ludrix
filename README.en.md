<p align="center">
  <img src="docs/img/ludrix-256.png" width="128" alt="Ludrix">
</p>

<h1 align="center">Ludrix</h1>

<p align="center">
  <b>Your game library, on one screen.</b><br>
  PC games, emulators and quick games together. Portable, no account, nothing running in the background.
</p>

<p align="center">
  <a href="https://github.com/wolffZ-prog/Ludrix/releases/latest"><img alt="Version" src="https://img.shields.io/github/v/release/wolffZ-prog/Ludrix?label=version&color=7c4dff"></a>
  <a href="https://github.com/wolffZ-prog/Ludrix/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/wolffZ-prog/Ludrix/total?color=7c4dff"></a>
  <img alt="Windows 10/11 x64" src="https://img.shields.io/badge/Windows-10%20%7C%2011%20x64-7c4dff">
  <img alt="Electron" src="https://img.shields.io/badge/Electron-44-7c4dff">
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/wolffZ-prog/Ludrix?color=7c4dff"></a>
</p>

<p align="center">
  <a href="#download">Download</a> ·
  <a href="#what-it-does">What it does</a> ·
  <a href="#appearance">Appearance</a> ·
  <a href="#game-sources">Sources</a> ·
  <a href="#console-mode">Console Mode</a> ·
  <a href="#building">Building</a> ·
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
| **`LudrixHub-Setup-<version>-x64.exe`** | Installer for 64-bit Windows. Pick the folder (default `C:\\Users\\<you>\\Ludrix`), creates shortcuts and does not ask for administrator. Games stay in the folder you choose; settings, library and backups stay in `%APPDATA%\\.ludrixdata`. |
| **`Ludrix-<version>.zip`** | Portable. Extract to any folder and open `Ludrix.exe`. Nothing is installed on the system. For a USB stick or external drive, create an empty `portable.txt` next to the exe and everything stays inside the folder. |
| `ludrix-<version>-patch.lxup` | Update. Ludrix downloads and applies it by itself in **Settings → System → Check for updates**, or you can drag the file onto the window. |
| `ludrix-<version>-full.lxup` | Full update (program and runtime). Appears only when the runtime changes. |
| `LudrixHub-<version>-x86_64.AppImage` | Linux (experimental). Data in `~/.local/share/Ludrix`. |

Latest version: **[Releases](https://github.com/wolffZ-prog/Ludrix/releases/latest)**. Full history in [CHANGELOG.md](CHANGELOG.md). Only the two most recent releases stay published; older ones are removed.

**Requirements:** Windows 10 or 11, 64-bit. No account, no login, no WebView2 and no extra installation: the runtime ships inside the folder.

## What it does

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>One library</h3>
      PC games, ROMs and quick games (Flash and HTML5) together, in a grid with covers, categories and filters. Search by system, year and last time played.
    </td>
    <td width="50%" valign="top">
      <h3>Sources-based store</h3>
      No catalog is built in. The Store shows what your <code>.json</code> lists, web pages, archive.org collections, GitHub repositories or local folders offer.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Ready-made emulators</h3>
      Systems and emulators installed from their official sites with one click, kept inside the Ludrix folder. ROMs enter the library with covers.
    </td>
    <td width="50%" valign="top">
      <h3>Automatic metadata</h3>
      Covers, background art, description, year, developer and requirements, with a list of candidates to pick the right game. Everything is editable.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Console Mode</h3>
      Controller navigation, large covers and a separate executable, <code>LudrixConsole.exe</code>, for TV.
    </td>
    <td width="50%" valign="top">
      <h3>Your look</h3>
      Eight faces, presets, <code>.lxtheme</code> themes and an Appearance Studio where every control says what it changes.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Predictable</h3>
      Games and emulators stay in the program folder. Settings, library, saves and backups stay in <code>%APPDATA%\\.ludrixdata</code>, or inside the folder with <code>portable.txt</code>. Nothing in the registry.
    </td>
    <td width="50%" valign="top">
      <h3>Fast on HDD</h3>
      The library opens from a cold cache while the disk spins up. The integrity check runs afterwards, without holding the screen. Data is only rewritten when it changes.
    </td>
  </tr>
</table>

<details>
<summary><b>Full list</b></summary>

- **Library:** imports from Playnite, Steam, Epic, GOG, Ubisoft Connect, EA app, Battle.net, Amazon Games, itch.io, Heroic, ES-DE, LaunchBox, Pegasus and Windows shortcuts. Names you typed are never changed.
- **Metadata:** covers, background art, description, year, developer, screenshots and requirements fetched automatically (Steam, GOG, Wikipedia, Wikidata, no API key). Everything is editable.
- **Organization:** status (planned, playing, finished, 100 %, on hold, dropped), rating from 1 to 10, favorites, tags, collections and groups. Search with the prefixes `dev:`, `ano:`, `gen:`, `sis:`, `origem:` and `tag:`.
- **Right-click on a game:** play, open folder, change cover, mods, saves, desktop shortcut, verify files, move the game folder, and Requirements × PC.
- **Data:** duplicates are detected and never shown twice. Automatic save backups. Exports and imports the whole library in one file, and exports to Steam.
- **Dependencies:** detects what is missing (Visual C++, DirectX, .NET, PhysX and others) and installs in batch. Minecraft: detects the official launcher and the alternatives.
- **Game session:** "Playing now" appears while the game runs and disappears when it closes. Services from other programs in the game folder do not hold the session.
- **Motion:** screens, buttons and cards have short transitions. "Reduce motion" turns everything off.
- **Navigation bar:** on top (default), side with icons only, side with names, bottom, or floating, separate from the content.
- **Settings in full screen:** when Settings opens, the menu collapses and the page fills the whole frame. The arrow in the corner (or Esc) goes back to the origin screen.
- **System:** tray, start with Windows (optional), single instance per folder, remembers window size and position, diagnostics zip.
- **Signed updates (Ed25519):** a package without a valid signature is not applied. If an update fails to open twice in a row, Ludrix rolls back to the previous version by itself.
- **Brazilian Portuguese and English**, with everything added arriving in both languages at the same time.

</details>

## Appearance

Everything that changes the look lives in the **Appearance Studio** (Settings › Appearance › Open studio). It has five tabs. The mode (System, Dark or Light) is always at the top. Nothing is saved until you confirm with **Set as default**; background colors are the exception and save right away. Every control shows what it changes.

<table>
  <tr>
    <td width="50%"><img src="docs/img/capturas/estudio-presets.png" alt="Studio, Presets"><br><sub><b>Presets.</b> A starting point. Each card says what it changes: base, mode, animations, cover color, glass and readability.</sub></td>
    <td width="50%"><img src="docs/img/capturas/estudio-faces.png" alt="Studio, Base"><br><sub><b>Base.</b> One built-in face or one imported theme at a time. Switching base keeps the mode and the accent color.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/img/capturas/estudio-accent.png" alt="Studio, Colors"><br><sub><b>Colors.</b> Accent color (automatic, from Windows, or yours), the cover color of the game in focus, and the background colors behind the frame.</sub></td>
    <td width="50%"><img src="docs/img/capturas/estudio-effects.png" alt="Studio, Effects"><br><sub><b>Effects.</b> Animations (Full, Light or Off), reduce motion, art at the top of the details and high contrast.</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/img/capturas/estudio-themes.png" alt="Studio, Themes"><br><sub><b>Themes.</b> Import <code>.lxtheme</code>, save the current look as a theme, edit name, author and mode, export, delete one or delete all.</sub></td>
  </tr>
</table>

The eight built-in faces sit on the same Ludrix frame (menu, header and cards). Each face has its own palette, background and pieces.

| Face | Idea |
|---|---|
| **Default** | Editorial: blurred iridescent background, thin lines and glass. |
| **Graphite** | Solid gray, no shine. |
| **Azulejo** | Portuguese tile wall, with rosettes and grout. |
| **Postal Stamp** | Letter paper, stamp-shaped cards and a stamp in the corner. |
| **Field Notebook** | Graph paper, red margin and cards with tape. |
| **Double Tape** | Cassette case, paper labels and screws in the corners. |
| **Pixel Showcase** | Pixel patterns and cards with stepped corners. |
| **Planetarium** | Night sky, a thin orbit behind the screen and glowing cards. |

## Game sources

The Store only shows what the sources provide. Accepted types in **Store → Sources**:

| Type | Example |
|---|---|
| `.json` list (`ludrix-pack/1`) | local file or link; format in [docs/FONTES.md](docs/FONTES.md) |
| Website page | Ludrix reads the page and lists the games it finds |
| archive.org collection or item | collection link |
| GitHub repository | releases with a Windows build |
| Local folder | games that already exist on another disk |
| Hydra-format lists | compatible |

Ready-made packs come with the releases: `Colecoes.zip` with **PC Collections**, **ROMs Collection** and **Recomps** (recompilations and ports with a Windows build, based on [Recompendium](https://github.com/Nio03/unricopie)).

## Imported themes

Besides the eight faces, Ludrix accepts third-party themes in two formats:

- **Face package** (`.lxtheme` with `theme.json`, `face.css`, `dark.css`, `light.css` and `preview.png`): a complete front end, with its own layout, dark and light.
- **Color theme** (`theme.json` with `vars`, accent, navigation bar layout, icons and, if you want, `extra.css`, wallpapers and fonts): the classic format, on top of Default. Full format in [docs/TEMAS.md](docs/TEMAS.md).

Import in **Appearance Studio › Themes**, or drop the file onto the window.

## Console Mode

`LudrixConsole.exe` is the mode for TV and controller: large covers, navigation with the analog stick and D-pad, and the same tabs as the launcher. It only reads the controller while its window has focus. It uses the white icon, to tell it apart from the launcher.

## Building

```bat
git clone https://github.com/wolffZ-prog/Ludrix.git
cd Ludrix
build.bat                     :: installs Node if missing, downloads dependencies and creates release\<version>\Ludrix\
node tools\build.js all       :: folder + zip + patch + full + src + feed (signed, if the key exists)
```

Requires Windows and Node.js 20 or newer (`build.bat` installs it with winget if missing). `node tools\check.js` runs tsc, checks renderer syntax, JSONs, translations, routes and config keys: it is the gate before any release. `npm run test:unit` runs the tests (RetroArch, operations and game sessions). Details in [docs/COMPILAR.md](docs/COMPILAR.md).

Structure:

```
src/main/        main process (TypeScript): local server, library, Store, emulators, updater, tray
src/main/assets/ catalogs (emulators, dependencies, categories), icons and native executables
src/renderer/    interface (HTML, CSS and JS), appearances (themes/), console mode, translations
tools/build.js   build, packaging, signing, update feed, publishing
tools/check.js   code integrity checks
tools/test/      unit tests
tools/native/    Ludrix.exe, LudrixConsole.exe and ludrix-procs.exe (C, mingw)
docs/            documentation and images
```

## Updates

Ludrix checks this repository (`releases/latest/download/ludrix-updates.json`). When a new version comes out, it tells you; if you accept, it downloads, checks the signature, applies it and reopens. Quick fixes (`-hfN`) come through the same path and only replace the changed files. You can also point to your own `https` address or apply a `.lxup` manually. More details in [docs/ATUALIZACOES.md](docs/ATUALIZACOES.md).

## Security

- Local server only on `127.0.0.1`, stable port per folder, session token, origin check, allowed-path list and CSP. The renderer runs in a sandbox.
- Update packages signed with Ed25519. The private key is never in the code.
- Torrent without DHT, UPnP, NAT-PMP or local discovery.
- No telemetry, no account, no ads, no plugins, no AI.

Found a problem? See [SECURITY.md](SECURITY.md).

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Short rules: code without comments or docstrings, direct interface with no narration, everything in pt-BR and English at the same time, and nothing runs in the background unless the user turns it on.

## Credits

**WOLFFZ**: creator and originator of the project.

Libraries: [Electron](https://www.electronjs.org/), [TypeScript](https://www.typescriptlang.org/), [webtorrent](https://webtorrent.io/), [adm-zip](https://github.com/cthackers/adm-zip) and [electron-log](https://github.com/megahertz/electron-log). Icons based on [Tabler Icons](https://tabler.io/icons). Font [Rubik](https://fonts.google.com/specimen/Rubik).

License [MIT](LICENSE). Games, covers and trademarks belong to their owners; Ludrix does not distribute games.
