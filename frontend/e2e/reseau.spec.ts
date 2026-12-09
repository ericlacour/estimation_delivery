import { expect, test } from '@playwright/test';
import { EXAMPLE_HISTORY, EXAMPLE_MOSCOW, pasteBacklog, typeHistory } from './helpers';

test('E01-REQ-30 : aucune requête hors de l’origine, CSP présente et respectée', async ({
  page,
  baseURL,
}) => {
  const origin = new URL(baseURL!).origin;
  const outside: string[] = [];
  const problems: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(origin + '/') && !url.startsWith('data:') && !url.startsWith('blob:')) {
      outside.push(url);
    }
  });
  page.on('console', (message) => {
    if (message.type() === 'error') {
      problems.push(message.text());
    }
  });
  page.on('pageerror', (error) => problems.push(error.message));

  // Écoute posée avant le chargement : les violations pendant le démarrage sont comptées.
  await page.addInitScript(() => {
    const store = window as unknown as { violations: string[] };
    store.violations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      store.violations.push(event.violatedDirective);
    });
  });
  await page.goto('/');

  const csp = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute('content');
  expect(csp).toContain("connect-src 'none'");
  expect(csp).toContain("script-src 'self'");
  expect(csp).toContain("style-src 'self'");
  expect(csp).toContain("font-src 'self'");
  expect(csp).not.toContain('unsafe-inline');

  // Parcours complet : collage, cible, historique, prévision et graphique.
  await pasteBacklog(page, EXAMPLE_MOSCOW);
  await page.locator('#target-select').selectOption('mustShould');
  await typeHistory(page, EXAMPLE_HISTORY);
  await expect(page.getByTestId('p85')).toHaveText('6');
  await page.locator('#deadline').press('ArrowLeft');
  await expect(page.getByTestId('deadline-value')).toHaveText('5 sprints');

  // Une requête vers l'extérieur est refusée par la CSP.
  const blocked = await page.evaluate(() =>
    fetch('https://example.com/').then(
      () => 'envoyée',
      () => 'refusée',
    ),
  );
  expect(blocked).toBe('refusée');
  outside.splice(0, outside.length, ...outside.filter((url) => url !== 'https://example.com/'));

  const violations = await page.evaluate(
    () => (window as unknown as { violations?: string[] }).violations ?? [],
  );
  expect(violations.filter((directive) => !directive.startsWith('connect-src'))).toEqual([]);
  expect(outside).toEqual([]);
  expect(
    // Seul le refus attendu de la requête vers example.com est toléré.
    problems.filter((text) => !/example\.com|connect-src/i.test(text)),
  ).toEqual([]);
});

test('E01-REQ-30 : aucune police ni feuille de style externe', async ({ page }) => {
  await page.goto('/');
  const externals = await page.evaluate(() =>
    [...document.querySelectorAll('link[href], script[src]')]
      .map((element) => element.getAttribute('href') ?? element.getAttribute('src') ?? '')
      .filter((url) => /^(https?:)?\/\//.test(url)),
  );
  expect(externals).toEqual([]);
  const inlineStyles = await page.evaluate(() => document.querySelectorAll('style').length);
  expect(inlineStyles).toBe(0);
});

test('INV-12 : aucun autre site ne peut afficher l’outil dans un cadre', async ({
  page,
  request,
  baseURL,
}) => {
  const response = await request.get('/');
  expect(response.headers()['content-security-policy']).toBe("frame-ancestors 'none'");
  expect(response.headers()['x-frame-options']).toBe('DENY');

  // Une page d'une autre origine qui tente d'afficher l'outil dans un cadre n'y parvient pas.
  await page.setContent(`<iframe id="piege" src="${baseURL}/"></iframe>`);
  await page.waitForTimeout(1000);
  const frame = page.frames().find((f) => f.url().startsWith(baseURL!));
  const loaded = frame
    ? await frame
        .locator('app-root')
        .count()
        .catch(() => 0)
    : 0;
  expect(loaded).toBe(0);
});
