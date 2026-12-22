import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  envDir: path.resolve(import.meta.dirname, '..'),
  server: {
    // Changes to a mounted folder aren't announced inside a container, so they
    // are looked for there. Elsewhere that only keeps the processor busy.
    watch: { usePolling: Boolean(process.env.VITE_USE_POLLING) },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    include: ['src/**/*.test.{js,jsx}'],
    env: { VITE_API_BASE_URL: 'http://api.test' },
    restoreMocks: true,
    unstubGlobals: true,
  },
})
