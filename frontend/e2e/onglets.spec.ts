import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Page, expect, test } from '@playwright/test';
import { loadExample, openTracking } from './helpers';

/**
 * Onglets « Nouvelle prévision » et « Suivi » (décision du PO du 2026-12-15) : la même Prévision
 * dans les deux, mais la case « réalisée » et le bloc « Sprints depuis l'annonce » ne sont que
 * dans « Suivi ». Une Prévision annoncée s'ouvre sur « Suivi ».
 */

// Les tests partent du dossier `frontend/`.
const EXAMPLES_DIR = join(resolve(process.cwd(), '..', 'contract'), 'examples');

function tab(page: Page, name: 'Nouvelle prévision' | 'Suivi') {
  return page.getByRole('tab', { name, exact: true });
}

async function importExample(page: Page, name: string, replace = false): Promise<void> {
  const chooserPromise = page.waitForEvent('filechooser');
  await page.locator('app-header').getByRole('button', { name: 'Importer un JSON' }).click();
  await (
    await chooserPromise
  ).setFiles({
    name,
    mimeType: 'application/json',
    buffer: readFileSync(join(EXAMPLES_DIR, name)),
  });
  if (replace) {
    await page.locator('app-header').getByRole('button', { name: 'Remplacer' }).click();
  }
  await expect(page.getByTestId('p85')).not.toBeEmpty();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('au premier lancement, « Nouvelle prévision » est ouvert, sans case « réalisée » ni sprints finis', async ({
  page,
}) => {
  await loadExample(page);
  await expect(tab(page, 'Nouvelle prévision')).toHaveAttribute('aria-selected', 'true');
  await expect(tab(page, 'Suivi')).toHaveAttribute('aria-selected', 'false');
  await expect(page.getByRole('checkbox', { name: /réalisée$/ })).toHaveCount(0);
  await expect(page.getByTestId('done-hint')).toHaveCount(0);
  await expect(page.getByTestId('since-announcement')).toHaveCount(0);
  // Le reste des saisies est là.
  await expect(page.locator('#velocity-history')).toBeVisible();
  await expect(page.locator('#deadline')).toBeVisible();
});

test('« Suivi » montre la case « réalisée » et les sprints finis ; le retour les masque, la prévision reste', async ({
  page,
}) => {
  await loadExample(page);
  const p85 = await page.getByTestId('p85').textContent();
  await openTracking(page);
  await expect(page.getByRole('checkbox', { name: 'US 1 réalisée', exact: true })).toBeVisible();
  await expect(page.getByTestId('done-hint')).toBeVisible();
  await expect(page.getByTestId('since-announcement')).toBeVisible();
  await expect(page.getByTestId('p85')).toHaveText(p85 ?? '');

  await tab(page, 'Nouvelle prévision').click();
  await expect(page.getByRole('checkbox', { name: /réalisée$/ })).toHaveCount(0);
  await expect(page.getByTestId('since-announcement')).toHaveCount(0);
  await expect(page.getByTestId('p85')).toHaveText(p85 ?? '');
});

test('les flèches du clavier changent d’onglet ; le panneau suit l’onglet ouvert', async ({
  page,
}) => {
  await tab(page, 'Nouvelle prévision').focus();
  await page.keyboard.press('ArrowRight');
  await expect(tab(page, 'Suivi')).toBeFocused();
  await expect(tab(page, 'Suivi')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('screen-panel')).toHaveAttribute(
    'aria-labelledby',
    'screen-tab-tracking',
  );
  await page.keyboard.press('ArrowLeft');
  await expect(tab(page, 'Nouvelle prévision')).toBeFocused();
  await expect(tab(page, 'Nouvelle prévision')).toHaveAttribute('aria-selected', 'true');
});

test('une Prévision annoncée s’ouvre sur « Suivi » ; « Effacer » ramène à « Nouvelle prévision »', async ({
  page,
}) => {
  await importExample(page, 'valide-v6-affinee.json');
  await expect(tab(page, 'Suivi')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('checkbox', { name: 'US 1 réalisée', exact: true })).toBeChecked();

  await page.locator('app-header').getByRole('button', { name: 'Effacer…' }).click();
  await page.getByTestId('confirm-dialog').getByRole('button', { name: 'Effacer' }).click();
  await expect(tab(page, 'Nouvelle prévision')).toHaveAttribute('aria-selected', 'true');
});

test('importer une Prévision sans annonce garde l’onglet ouvert (retour du PO du 2026-12-16)', async ({
  page,
}) => {
  await importExample(page, 'valide-v5-equipe.json');
  await expect(tab(page, 'Nouvelle prévision')).toHaveAttribute('aria-selected', 'true');

  await openTracking(page);
  await importExample(page, 'valide-v4-jira.json', true);
  await expect(page.getByLabel('Technique de priorisation')).toHaveValue('jira');
  await expect(tab(page, 'Suivi')).toHaveAttribute('aria-selected', 'true');
});
