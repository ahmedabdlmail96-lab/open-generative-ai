# Zanova Studio — transfer notes

Branded build of the open-generative-ai studio (upstream v2.1.0 + Zanova identity).
All changes are committed on the local branch `zanova-brand`.

---

## 1. Install on the new device

1. Copy `Zanova Studio Setup 2.1.0.exe` to the new PC.
2. Run it. It installs per-user into `%LOCALAPPDATA%\Zanova Studio` — no admin rights needed.
3. Windows will warn that the publisher is unknown: the build is **unsigned** (no code-signing certificate).
   - SmartScreen: *More info* → *Run anyway*.
   - If Windows 11 **Smart App Control** is enabled on the new machine, it will block the app outright
     (no allowlist exists). Check with:
     ```powershell
     (Get-ItemProperty "HKLM:\SYSTEM\CurrentControlSet\Control\CI\Policy").VerifiedAndReputablePolicyState
     ```
     `0` = off (fine), `1` = enforced (the app will not launch).
4. First run asks for an API key. Two ways forward — see below.

---

## 2. Free path: local models (the reason for the better GPU)

Local inference is **desktop app only**; the web build cannot reach it, and the tab is not merely disabled —
it is absent. `isLocalAIAvailable()` in `src/lib/localInferenceClient.js` checks `window.localAI.isElectron`,
which only the Electron preload injects, so in a browser at `localhost:3000` there is no **Local Models** tab
in Settings and no **⚡ Local** toggle in Image Studio. Open the installed app to see them.

**Settings (gear) → Local Models → install the sd.cpp engine** (one click, downloaded in-app), then download a model.
The tab and its model cards are there before the engine is installed; the engine bar just shows an Install button.

Rough guide. What matters is **free system RAM** (shared-memory GPUs have no VRAM of their own — the weights live
in RAM), plus a bit of headroom for activations:

| Free RAM | Sensible choice |
|---|---|
| 10 GB+ | SDXL Base 1.0 (6.9 GB) |
| 8 GB+ | Z-Image Turbo (3.6 GB + 2.7 GB auxiliary) | 
| 5 GB+ | SD 1.5 family — Dreamshaper 8, Realistic Vision 5.1, Anything v5 (~2 GB each) |
| under 5 GB | SD 1.5 only at 512px, expect a minute or more per image |

A full 7.7 GB laptop with Windows running (≈4 GB free) **cannot** load SDXL: the run dies with
`unet segment 1/1 (graph) failed during workspace allocation`. On Vulkan the same machine may instead exit 0 and
write a **blank white PNG** — see the note below.

Then in **Image Studio** flip the **⚡ Local** toggle next to the model picker. No API key involved.

**Video (Wan 2.1/2.2, Hunyuan, LTX-2) needs Wan2GP**, which is *not* bundled — it requires Python + PyTorch
with CUDA on the same machine:

```bash
git clone https://github.com/deepbeepmeep/Wan2GP
cd Wan2GP
./install.sh          # install.bat on Windows
```

Then Settings → Local Models → Wan2GP → point at that folder → **Check**.

Storage: models land in `%APPDATA%\zanova-studio\local-ai` (`bin/`, `models/`, `tmp/`).
Set `OPEN_GENERATIVE_AI_LOCAL_AI_DIR` before launch to move them to another drive (recommended — they are multi-GB).

Downloads are resumable and `.part` files are validated against the server's ETag + size before being promoted. A
partial left over from an interrupted run is safe to keep; if a `.part` ends up *larger* than the remote file
(duplicated bytes after a bad resume) the download is discarded and restarted.

`electron/lib/localInference.js` guards against GPUs that silently mis-compute: after a successful exit the PNG is
decoded and sampled, and a uniform (blank) frame triggers one retry with `--backend cpu`. If that is blank too, the
user gets a "model does not fit in memory" error instead of a white square.

**Free RAM decides everything.** Measured on the 7.7 GB i5-13420H / UHD laptop, DreamShaper 8 at 512×512 / 20
steps:

| Machine state | Sampling | VAE decode | Total |
|---|---|---|---|
| idle (≈3.8 GB free) | 166 s | 18 s | **3.1 min** |
| Chrome + `npm run dev` + the app open | 1886 s | 479 s | **39.5 min** |

Same files, same flags. If local generation suddenly crawls or writes a white frame, close other apps before
touching the model.

---

## 3. Hosted path: MuAPI key

The app is a client for **muapi.ai**. Get a key at <https://muapi.ai/access-keys> and paste the key *value*
(not its label). It is prepaid: each generation deducts credits. Stored in the renderer's localStorage only —
the new device needs its own entry. Without a key nothing generates, but every studio remains browsable.

---

## 4. Developing on it

```powershell
# Node 24 required
npm install                 # ~1 GB, several minutes
npm run build:packages      # studio / workflow / agent / design bundles
npm run dev                 # web    -> http://localhost:3000
npm run electron:dev        # desktop
npm run electron:build:win  # installer -> release/
```

If npm blocks dependency install scripts (`electron`, `esbuild`, `sharp`, `unrs-resolver`), approve them:

```powershell
npm install-scripts approve electron esbuild sharp unrs-resolver
npm install
```

---

## 5. What was changed for the brand

- Palette: `#03403A` Deep Forest (surfaces), `#04BF9D` Nova Mint (accent), `#F2CA99` Sand, `#262626` Graphite
  — 422 colour replacements across 36 files, plus `tailwind.config.js` and both theme files
  (`app/globals.css`, `src/styles/variables.css`).
- Name: `Zanova Studio`, `appId com.zanova.studio`, window/installer titles, i18n strings.
- Logo: official Kufic SVGs from the brand kit in `public/brand/`, wired into the app header and key screen.
  The desktop build has its own shell (`src/`, legacy Vite) which originally kept upstream's placeholder
  "layers" glyph — `src/components/Header.js` (and the unused `Sidebar.js`) now carry `mark-white.svg` plus the
  ZANOVA wordmark. Note the path is `./brand/...`, not `/brand/...`: the desktop loads `dist/index.html` over
  `file://`, where root-absolute URLs resolve to `C:\brand\...` and silently fail.
- Window chrome: `electron/main.js` is frameless (`titleBarStyle: 'hidden'`) with a Deep Forest `titleBarOverlay`,
  the native menu is removed (`Menu.setApplicationMenu(null)`), and a 34px drag strip with matching padding is
  injected on load — previously a white title bar and File/Edit/View menu sat on top of the dark UI.
- Agents: the agent surface took its palette from each agent's own metadata (`themes[agent.theme]`), so upstream
  demo agents rendered in lavender/blue "glossy" and introduced themselves as "by @author". A `zanova` theme now
  exists in `packages/agents/src/components/themes.jsx`, `AiAgent.jsx` locks every agent to it (`BRAND_THEME`,
  metadata can no longer override it), and the author line reads "by Zanova".
- Icons: `app/icon.png`, `build/icon.png`, `public/favicon.png` (1200×1200 from the kit).
- Type: the kit's **TBJ Cinea Sans** and **HS Ishraq** were **not supplied as font files** — the PDF has them
  outlined, not embedded, so nothing could be extracted. `Plus Jakarta Sans` renders in their place and the app
  is already wired for the swap:
  - `app/globals.css` carries `@font-face` rules for Cinea 300/400/500/600/700 and Ishraq 300/400/500/700,
    with `'TBJ Cinea Sans'` first in the `body` stack, `--font-brand` / `--font-arabic` tokens, and Plus Jakarta
    behind it as the fallback. A missing file fails silently — the browser just uses the next family.
  - `tailwind.config.js`, `packages/studio/tailwind.config.js` and `src/styles/variables.css` list the same stack.
  - `public/fonts/README.md` names the exact files expected.
  - `node scripts/brand-fonts.js --from <folder>` copies whatever fonts arrive under the canonical names and
    rewrites the `@font-face` `src` if they are `.otf`/`.ttf`; `node scripts/brand-fonts.js` alone reports what is
    still missing. Verified working end-to-end with stand-in files, then reverted.
- Kurdish/Arabic (`HS Ishraq`) has its `@font-face` rules in place but is **not** applied to any UI: that needs RTL
  layout support, which is a separate piece of work, not a colour swap.


## 6. Not done / open items

- **Desktop and web are two different frontends.** The installer ships the legacy Vite shell (`src/`, top nav:
  Image, Video, Lip Sync, Cinema Studio, Workflows, Agents, MCP & CLI). The web build is the Next app
  (`app/`, `components/StandaloneShell.js`, sidebar) and additionally owns the agent chat, workflows and i18n.
  Both are branded, but the layouts differ and the desktop **Agents** tab is a "web only" placeholder. Making
  them identical means having Electron serve the Next build (`output: 'standalone'`, spawn the bundled server,
  load `http://127.0.0.1:<port>`, package `.next` + `public` instead of `dist`) — a separate piece of work with
  its own packaging risk.
- The MuAPI key gate is still the first screen. For a client-facing tool it should be Zanova-owned credentials
  (server-side key or your own billing) rather than exposing a third-party provider.
- Installer is unsigned; Smart App Control will block it on machines where it is enforced.

## 7. Source of truth

Pushed to GitHub on 2026-12-14 — branch `zanova-brand` (not the default `main`):

```powershell
git clone -b zanova-brand --recurse-submodules https://github.com/ahmedabdlmail96-lab/open-generative-ai.git
```

Commits: `1ae82a9` brand identity, `acecbcd` installer/build, `848e555` submodule palette,
`985d8c1` submodule pointers. The default branch stays a clean mirror of upstream v2.1.0, so upstream
updates remain a plain `git merge upstream/main`.

Two submodules were modified for the palette, and neither upstream repo allows pushes, so both were forked
and `.gitmodules` now points at the forks (each keeps the original as a remote named `upstream`):

| Path | Fork (origin) | Upstream |
|---|---|---|
| `packages/Open-Poe-AI` | `ahmedabdlmail96-lab/open-ai-agents-hub` | `Anil-matcha/Open-Poe-AI` (renamed upstream) |
| `packages/Vibe-Workflow` | `ahmedabdlmail96-lab/Vibe-Workflow` | `SamurAIGPT/Vibe-Workflow` |

Both carry a `zanova-brand` branch with the 11-line colour swap. `packages/Open-AI-Design-Agent` is untouched
and still points upstream.

