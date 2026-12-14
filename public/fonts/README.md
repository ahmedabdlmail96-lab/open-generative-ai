# Brand fonts — drop-in folder

The Zanova brand kit specifies **TBJ Cinea Sans** (Latin) and **HS Ishraq** (Kurdish / Arabic).
Neither was shipped as a font file: the PDF has them outlined, so they cannot be extracted. Until the real
files are dropped here the UI renders in **Plus Jakarta Sans**, which is the declared fallback.

## Filenames the stylesheet expects

Weights are the ones the app actually uses (300 / 400 / 500 / 600 / 700). `.woff2` is preferred; `.woff`
is accepted as a second source, and `.ttf`/`.otf` also work if that is all you have.

```
public/fonts/
  TBJCineaSans-Light.woff2        (300)
  TBJCineaSans-Regular.woff2      (400)
  TBJCineaSans-Medium.woff2       (500)
  TBJCineaSans-SemiBold.woff2     (600)
  TBJCineaSans-Bold.woff2         (700)
  HSIshraq-Light.woff2            (300, Kurdish/Arabic — not wired into the UI yet)
  HSIshraq-Regular.woff2          (400)
  HSIshraq-Medium.woff2           (500)
  HSIshraq-Bold.woff2             (700)
```

## Two ways to install them

**One step, automatic** — point the helper at the folder the fonts arrived in:

```powershell
node scripts/brand-fonts.js --from "D:\Ahmed\Design\zanova\fonts"
```

It recognises `cinea` / `ishraq` plus a weight word (`light`, `regular`/`book`, `medium`, `semibold`/`demi`,
`bold`) in each filename, copies the file here under the canonical name above, and rewrites the matching
`@font-face` `src` in `app/globals.css` if the extension is not `.woff2`/`.woff`. Use `--dry-run` to preview.

**Manual** — copy the files in with the names above. Nothing else to change: `app/globals.css` already lists
`'TBJ Cinea Sans'` ahead of `'Plus Jakarta Sans'`, and `tailwind.config.js`, `packages/studio/tailwind.config.js`
and `src/styles/variables.css` carry the same stack. A missing file is inert — the browser just falls through.

## Checking

```powershell
node scripts/brand-fonts.js          # which faces are present, which are still missing
```

After a swap, `npm run build:packages && npm run dev` is enough for the web build;
`npm run electron:build:win` re-bakes the installer.
