import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Browser blockieren Modul-Skripte, wenn man eine HTML-Datei per Doppelklick öffnet (file://).
// Darum wird beim Bauen ein normales Skript daraus. So läuft dist/index.html auch ohne Server.
const perDoppelklick = {
  name: 'per-doppelklick',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => html
      .replace(/\s*<script data-weiterleitung>[\s\S]*?<\/script>/, '')
      .replace(/<script type="module" crossorigin/g, '<script defer')
      .replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"'),
  },
}

export default defineConfig({
  base: './',
  plugins: [react(), perDoppelklick],
  build: {
    modulePreload: false,
    assetsInlineLimit: (datei) => (datei.endsWith('.woff2') ? true : undefined),
    rollupOptions: { output: { format: 'iife' } },
  },
})
