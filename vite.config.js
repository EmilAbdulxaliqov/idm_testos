import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 100000, modulePreload: false },
  server: { port: 3000, strictPort: true },
})
