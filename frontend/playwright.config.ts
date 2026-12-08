import { defineConfig, devices } from '@playwright/test';

/**
 * Parcours de bout en bout contre le build de production (AD-10), servi par
 * `scripts/preview.mjs`. Lancer `npm run build` avant.
 *
 * Sur un poste où le Chromium de Playwright n'est pas installé, `PW_CHROMIUM_EXECUTABLE`
 * donne le chemin d'un autre Chromium. Firefox ne tourne qu'en CI, sauf `PW_FIREFOX=1`.
 */
const PORT = Number(process.env['PREVIEW_PORT'] ?? 4173);
const chromiumExecutable = process.env['PW_CHROMIUM_EXECUTABLE'];
const withFirefox = Boolean(process.env['CI'] || process.env['PW_FIREFOX']);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 1440, height: 900 },
    locale: 'fr-FR',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        launchOptions: chromiumExecutable ? { executablePath: chromiumExecutable } : {},
      },
    },
    ...(withFirefox
      ? [
          {
            name: 'firefox',
            use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 } },
          },
        ]
      : []),
  ],
  webServer: {
    command: 'node scripts/preview.mjs',
    url: `http://127.0.0.1:${PORT}/`,
    env: { PORT: String(PORT) },
    reuseExistingServer: !process.env['CI'],
    timeout: 30_000,
  },
});
