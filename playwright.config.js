import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'test',
  testMatch: '**/*.spec.js',
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: 'http://127.0.0.1:3299',
    launchOptions: process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {},
  },
  webServer: {
    command: 'node server/main.js',
    env: {
      PORT: '3299',
      DB_PATH: ':memory:',
      BALL_MS: '1400',
      GROQ_API_KEY: '',
      LLM_BASE_URL: '',
      LLM_API_KEY: '',
    },
    url: 'http://127.0.0.1:3299/api/health',
    reuseExistingServer: false,
  },
})
