# KARNAGE

> **Русская версия:** [README.ru.md](README.ru.md)

**KARNAGE is a browser fighting game that runs as a static site on GitHub Pages.** Play it here: https://darkdaro.github.io/karnage/ — no installation required.

The game ships 13 fighters, 10 arenas, an arcade run with a final boss, a fight against the CPU, a two-player local mode and a training room with a passive dummy. All graphics are drawn procedurally in Canvas 2D, audio is a mix of WAV/MP3 and Web Audio, and fonts and assets are stored locally. No backend is needed: the site is fully static.

## Features

- 13 fighters with different speed, weight, damage and two special moves each.
- 10 arenas with parallax, weather and scenery.
- Arcade with saved progress, a final boss and a hall of fame; VS CPU and 2P on one keyboard.
- Training: pick a fighter, the dummy stands still or blocks, HP and rage never run out, input is displayed, `T` toggles block, `R` resets, `Esc` shows the move list.
- Supers, fatalities, combo counter, block, running, dodges, throws and special cancels.
- Damage scaling in long combos and verified damage/range/speed boundaries.
- Anti-stun-lock combat rules: hitstun decays in long chains, the 4th consecutive hit forces a knockdown, and getting up is fully invulnerable.
- CC0 effects: `hitLight`, `hitHeavy`, `dust`, `block`, `smoke`, `dustRun`, `fireImpact`, `iceImpact`, `shadowImpact`, `explosion`.
- All 10 arenas built from assets: `far/mid/props/fg` layers, parallax, lighting and weather; foreground layers never cover the fighters.
- UI: 9-slice panels from Kenney Fantasy UI, a shared menu background, and pause/character-select cards without overlaps.
- Mobile mode: touch D-pad, P/K/block, dedicated throw button `P+K`, specials `SPEC1`/`SPEC2` and super `SUPER`, pause, safe areas and a fullscreen button; buttons scale adaptively at 44–56 px, the grid is computed from `visualViewport`. In landscape the logical scene width stretches toward 20:9 and the canvas fills the screen; in portrait the game is centered above the controls with an `EXPAND` button. Buttons are consistent: a single corner-radius token, pause and fullscreen share one top stack, pause is visible only during a fight; the command throw `↓P+K` is collapsed by default and expands via the `MORE` chip in the D-pad corner, and the choice is persisted. A PWA manifest with landscape orientation supports home-screen installation.
- Local fonts, no CDN.
- Main-menu settings: sound, voices, volume, CRT, blood, screen shake and reduced motion.
- Sound on by default; WAV effects and MP3 music, the choice is persisted.

## How the site works

- GitHub Pages serves static files from the `main` branch; the entry point is the root `index.html`.
- `index.html` loads `release/app.js`; the `release/` folder can be opened locally without a server.
- `dev.html` and `npm run dev` are the development mode with modules from `src/`.
- There is no backend, database or CDN: HTML, CSS, JS, fonts, audio and graphics all live in the repository.
- Touch devices automatically get mobile controls.

## Requirements

- Node.js 24 and npm 11.
- Python 3 (3.14 or newer recommended) — for `tools/audit.py`, `tools/write_archive_sums.py` and `tools/assets_import.py`; any Python 3 works via the `tools/py.mjs` launcher.
- Chromium for Playwright: `npx playwright install chromium`.

## Status

- Live page: https://darkdaro.github.io/karnage/ — running.
- Ready-made launch: `index.html` (loads `release/app.js`).
- Portable build: `release/index.html`.
- Active development: `dev.html` → `src/main.js` → `src/game/karnage.js`.
- Fighters and arenas live in `src/data`.
- Core logic is still in a transitional monolith wrapper; the split into modules continues.
- Fighters, portraits, HUD and effects are drawn in `src/render/render.js`; the title, logo and menu are drawn in `src/render/ui-art.js`.
- Sound, the WAV/MP3 bank, SFX and music live in `src/audio/audio.js`.
- 10 FX atlases are connected: `hitLight`, `hitHeavy`, `dust`, `block`, `smoke`, `dustRun`, `fireImpact`, `iceImpact`, `shadowImpact`, `explosion`.
- Tests: 100 scenarios (21 unit + 79 Playwright), ESLint covers `src`.
- Interface language: Russian; an English translation of the UI is planned (scope in `docs/ROADMAP.md`).
- Known bugs and limitations: `DEVNOTES.md`.

## Running

### Online

GitHub Pages: https://darkdaro.github.io/karnage/ — the page is live.

Verified: title, menu, 13 fighters, 10 arenas, FX atlases, no 404s or console errors.

The page serves the root `index.html`, which loads `release/app.js` and `release/assets`. After changes in `src/` or `assets/` run `npm run build`, commit `release/` and push.

### Ready build

Open `index.html` in the project root by double-clicking. It loads `release/app.js` and local assets; no server needed.

The `release/` folder can be moved elsewhere on its own: it contains its own `index.html`, `app.js` and `assets/`.

### Development

```bash
npm ci
npm run dev
```

Open `http://127.0.0.1:8613/dev.html`.

After changes in `src/` or `assets/`, rebuild the release:

```bash
npm run build
```

`release/` is a generated folder. Make edits in `src/` and `assets/`, not in `release/`.

### Tests

```bash
npx playwright install chromium
npm test
```

`npm test` builds the release, runs the unit tests and the Playwright scenarios.

## Controls

| Action | Player 1 | Player 2 |
|---|---|---|
| Walk | `A` / `D` | `←` / `→` |
| Jump | `W` | `↑` |
| Crouch | `S` | `↓` |
| Punch | `J` | `I` |
| Kick | `K` | `O` |
| Block | `L` | `P` |
| Uppercut | `S` + `J` | `↓` + `I` |
| Sweep | `S` + `K` | `↓` + `O` |
| Roundhouse | back + `K` | back + `O` |
| Run | double-tap a direction | double-tap a direction |
| Dodge | run + `L` | run + `P` |
| Special move | directions + `J`/`K` | directions + `I`/`O` |
| Super | `S`, `S` + `J` at full rage | `↓`, `↓` + `I` at full rage |
| Throw | `J` + `K` up close | `I` + `O` up close |
| Fatality | combination during the `FINISH HIM` window | combination during the `FINISH HIM` window |

`M` — mute. Sound is on by default; settings in the main menu change it and the choice is saved. `Esc` — pause in a fight and back navigation in menus.

The «SETTINGS» item in the main menu opens sound, voices, volume, CRT, blood, shake and reduced motion. Navigation: `W`/`S` — select, `A`/`D` — change, `J` — toggle, `Esc` — back.

Special-move and fatality combinations are shown in the pause menu and on the character-select screen. In combinations `←`/`→` mean "away from / toward the opponent", not the physical screen side.

A throw is performed with `J` + `K` up close; it cannot be blocked and it does not catch a crouch or a jump. After a regular attack connects, it can be canceled into a special move; the cancel does not work on block or on whiff.

## Modes

- **Arcade** — 11 regular opponents and the final boss «KAISER-PRIME». Progress is saved; continues are available from the main menu.
- **VS CPU** — pick a fighter, an opponent, the difficulty and the arena.
- **2P local** — on one keyboard.

## Structure

```text
index.html              ready-made launch from the root
dev.html                dev entry for the server
src/main.js             application entry
src/game/karnage.js     transitional monolith wrapper
src/data                fighters and arenas
src/legacy              frozen copy of the original monolith
assets/styles           CSS
assets/fonts            local WOFF2 and OFL license texts
assets/fx               effect atlases
assets/vendor           source CC0 packs and licenses
tools                   serve, build, check, audit, Python launcher
tests                   unit and e2e
docs                    architecture, testing, controls, concept
archive                 snapshots for rollback
release                 built folder for playing
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local server without caching |
| `npm run build` | Builds `release/` via esbuild |
| `npm run build -- --minify` | Builds release with a minified `app.js` |
| `npm test` | Build + unit + e2e |
| `npm run test:unit` | Data, texts and combinations checks |
| `npm run test:e2e` | Browser scenarios via the dev server |
| `npm run check` | Syntax, ESLint and audit |
| `npm run audit` | UTF-8, BOM, braces, roster, documentation |
| `npm run audit:fix-bom` | Removes UTF-8 BOM from text files |
| `npm run audit:write-roster` | Updates the roster table in `DEVNOTES.md` |
| `npm run audit:write-sums` | Regenerates `SHA256SUMS.txt` for the `archive/` snapshots after their files change |
| `npm run assets:build` | Rebuilds the effect atlases from `assets/vendor` |

## Documentation

- `docs/ROADMAP.md` — roadmap: what is next and in which order.
- `docs/TECH_DEBT.md` — technical debt registry: rules and entries.
- `docs/HANDOFF.md` — starting a new chat: state, commands, next tasks.
- `docs/STATUS.md` — current state, what is done, what is left and the work order.
- `docs/ASSETS.md` — brief on environment and effects, licenses and pipeline.
- `DEVNOTES.md` — architecture, states, known issues, editing rules.
- `docs/ARCHITECTURE.md` — layers and contracts.
- `docs/TESTING.md` — tests and deterministic runs.
- `docs/CONTROLS.md` — controls.
- `docs/karnage-concept.md` — concept.
- `CHANGELOG.md` — changes per version.

## License

The game code, graphics, audio and all other materials (except the third-party assets listed below) are proprietary — see `LICENSE` for the terms of use. The Russo One and Rubik Mono One fonts are distributed under the SIL Open Font License 1.1 with license texts in `assets/fonts/`; third-party CC0 assets are listed in `LICENSES.md`.

## Assets

- `assets/fx` — finished effect atlases and `fx.json`.
- `assets/vendor` — source CC0 packs, `LICENSE.txt` and `SOURCE.md`.
- `assets/vendor/*/extracted/` is not in git; it is unpacked from the zip.
- Rebuild: `npm run assets:build`.
- Brief and next slots: `docs/ASSETS.md`.

## Archive

`archive/2026-10-24-baseline/` — the original monolith, the concept, the old `DEVNOTES.md` and `karnage.rar`.

`archive/2026-10-24-infrastructure/` — a release snapshot after the project was split out and moved to the modular entry.

`archive/2026-10-24-preproduction/` — a snapshot after the finish/KO, input, supers and status blockers.

`archive/2026-10-24-fx-pilot/` — a snapshot after the CC0 effects were connected.

`archive/2026-10-24-handoff/` — a snapshot before the new chat: FX, mute, blockstun/wakeup, technical pass.

The archives are kept in git for rollback.
