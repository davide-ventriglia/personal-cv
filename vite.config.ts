import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative base works on any GitHub Pages path (user site or /<repo>/);
  // set VITE_BASE (e.g. "/personal-cv/") to force an absolute base instead.
  base: process.env.VITE_BASE || './',
  plugins: [react(), tailwindcss()],
  build: {
    // The Three.js chunk is intentionally large and only loaded on demand by the 3D view.
    chunkSizeWarningLimit: 700,
  },
})
