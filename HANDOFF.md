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

Rough guide by VRAM:

| VRAM | Sensible choice |
|---|---|
| 8 GB+ | SDXL Base 1.0 (6.9 GB) or Z-Image Turbo (2.5 GB + 2.7 GB auxiliary) |
| 6 GB | SD 1.5 family — Dreamshaper 8, Realistic Vision 5.1, Anything v5 (2.1 GB each) |
| < 4 GB | SD 1.5 only, expect minutes per image |

Then in **Image Studio** flip the **⚡ Local** toggle next to the model picker. No API key involved.

**Video (Wan 2.1/2.2, Hunyuan, LTX-2) needs Wan2GP**, which is *not* bundled — it requires Python + PyTorch
with CUDA on the same machine:

```bash
git clone https://github.com/deepbeepmeep/Wan2GP
cd Wan2GP
./install.sh          # install.bat on Windows
```

Then Settings → Local Models → Wan2GP → point at that folder → **Check**.

Storage: models land in `%APPDATA%\open-generative-ai\local-ai` (`bin/`, `models/`, `tmp/`).
Set `OPEN_GENERATIVE_AI_LOCAL_AI_DIR` before launch to move them to another drive (recommended — they are multi-GB).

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
- Icons: `app/icon.png`, `build/icon.png`, `public/favicon.png` (1200×1200 from the kit).
- Type: `Plus Jakarta Sans` substituted for **TBJ Cinea Sans**, which was **not supplied** — the PDF has the
  fonts outlined, not embedded, so they could not be extracted. When the real font files arrive, drop them in
  `public/fonts/`, add an `@font-face` block to `app/globals.css`, and update the family in
  `app/layout.js`, `index.html`, `tailwind.config.js`, `packages/studio/tailwind.config.js`,
  `src/styles/variables.css`.
- Kurdish/Arabic (`HS Ishraq`) is **not** wired up. If Zanova needs Sorani UI, that means RTL layout support
  plus the Ishraq font — a separate piece of work, not a colour swap.

## 6. Not done / open items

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

