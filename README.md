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
- Technology tags (`experiences[].tags`, `projects[].stack`) feed the Classic View filter; skill names matching a tag become clickable.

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
