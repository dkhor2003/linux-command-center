import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('../shared', import.meta.url))
    },
  },
  server: {
    proxy: {
      // In development, send /api/* to the API server. The browser only ever
      // talks to Vite, so there are no cross-origin (CORS) problems.
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true // sets Host to 127.0.0.1:4000, which the server's host check expects
      }
    }
  }
})
