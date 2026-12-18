import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 180000,
  expect: { timeout: 30000 },
  webServer: { command: 'npm run dev', url: 'http://localhost:5173', reuseExistingServer: true },
  use: {
    baseURL: 'http://localhost:5173',
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: ['--enable-unsafe-swiftshader'],
    },
  },
});
