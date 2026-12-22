import { defineConfig, devices } from '@playwright/test'

// Runs the app on the demo server's made-up account. Needs TEST_DATABASE_URL to
// name a throwaway database (see backend/tests/demo/server.py). Either server
// is left alone if it is running already. E2E_BROWSER can name a Chromium to use in
// place of the one `npx playwright install chromium` gets.
const local = !process.env.CI
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  workers: 2,
  forbidOnly: !local,
  reporter: 'list',
  use: { baseURL: 'http://localhost:5174', trace: 'retain-on-failure', contextOptions: { reducedMotion: 'reduce' }, launchOptions: { executablePath: process.env.E2E_BROWSER } },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], colorScheme: 'light' } },
    // The same engine at a phone's size: only one browser to install.
    { name: 'phone', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, colorScheme: 'dark' }, testMatch: /pages/ },
  ],
  webServer: [
    { command: 'uv run --locked python -m tests.demo.server', cwd: '../backend', url: 'http://127.0.0.1:8010/health', timeout: 180_000, reuseExistingServer: local },
    { command: 'npx vite --port 5174 --strictPort', url: 'http://localhost:5174', env: { VITE_API_BASE_URL: 'http://localhost:8010' }, reuseExistingServer: local },
  ],
})
