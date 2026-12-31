# Interactive CV

Static CV web app with two modes, toggled from the always-visible top bar:

1. **Classic View** (default) — clean, scannable, print-ready CV for recruiters, with a technology filter.
2. **Explore in 3D** — a small Three.js world whose rooms are generated from the same CV data.

The UI is bilingual (IT / EN).

## Stack

React + TypeScript + Vite · Tailwind CSS v4 · Lucide icons · Three.js (vanilla, lazy-loaded) · GitHub Pages.

## Editing the CV

All CV content lives in [`src/data/cv.json`](src/data/cv.json) — no CV text is hardcoded in components.
The schema is defined in [`src/types/cv.ts`](src/types/cv.ts) and validated at startup by
[`src/data/index.ts`](src/data/index.ts), so a malformed entry fails fast with the offending path.

- Translatable fields are objects with one key per locale: `{ "it": "…", "en": "…" }`.
- Dates use `YYYY-MM`; `"end": null` means "present".
- `skills[].skills[].level` is an integer from 1 to 5.
- `profile.socials[].kind` is one of `github`, `linkedin`, `website`, `x`, `other`.
- `clients[]` lists the customers you worked for; `experienceId` (optional) must match an `experiences[].id` and shows "via <company>".
- Technology tags (`experiences[].tags`, `projects[].stack`, `clients[].tags`) feed the Classic View filter; skill names matching a tag become clickable.

Interface labels (buttons, section titles) live in [`src/i18n/ui.ts`](src/i18n/ui.ts).

## Scripts

```bash
npm install
npm run dev       # dev server
npm run build     # type-check + production build into dist/
npm run preview   # serve the production build
npm run lint      # oxlint
```

## Printing / PDF

Use **Download / Print PDF** in the Classic View (or `Ctrl+P`) and choose "Save as PDF".
Dedicated `@media print` styles hide the navigation and filter and lay the CV out on A4.

## 3D world

The world is generated procedurally from `cv.json` (no external models): a central **Hub** with the
welcome monolith (profile, bio, contacts, education, certifications), the **Experience** room with one
terminal per job in chronological order, the **Skill Lab** with one platform per skill category
(block height = level), the **Project Gallery** with one pedestal per project and the **Client Gallery**
with one easel per client (procedural logo from the name). Room sizes grow with the data.

- Move with **WASD / arrows** (Shift to run), zoom with the mouse wheel.
- Walk close to an object and press **E**, or click/tap it: the camera zooms onto its in-world board, which
  is redrawn with the full details. Use **← / →** (or the arrows in the bottom bar) to browse the other objects
  in the room, and **Esc** or a click outside the board to go back.
- Use **Quick teleport** (top right) to jump between rooms.
- On touch devices and small screens an on-screen arrow pad replaces the keyboard.

Three.js lives in a vanilla TypeScript engine ([`src/world/engine`](src/world/engine)) mounted by
[`WorldView`](src/world/WorldView.tsx), which is loaded with `React.lazy` so the Classic View never downloads it.
Leaving the 3D view disposes geometries, materials, textures, listeners and the WebGL renderer.

## Deploy (GitHub Pages)

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) lints, builds and publishes `dist/` on every push to `main`.
One-time setup: in the repository **Settings → Pages**, set **Source** to **GitHub Actions**.

`vite.config.ts` uses a relative `base` (`./`), which works for both `<user>.github.io` and
`<user>.github.io/<repo>/`. Set the `VITE_BASE` environment variable at build time to force an absolute base.
