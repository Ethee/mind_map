// ABOUTME: Vite config for the mind map frontend; dev server proxies /api to the Go backend.
// ABOUTME: Builds to web/dist, which the Go binary embeds for single-binary production serving.
import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
})
