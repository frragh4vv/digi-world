import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import myStuff from './tools/my-stuff.js'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), myStuff()],
  // three.js is only imported lazily. Listing it here prepares it at startup, so
  // the dev server can't swap its dependency files halfway through that import.
  optimizeDeps: { include: ['three'] },
  // `npm run dev:api` serves the guestbook API locally
  server: { proxy: { '/api': 'http://localhost:8791' } },
})
