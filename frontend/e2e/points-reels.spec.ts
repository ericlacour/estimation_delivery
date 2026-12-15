import { readFileSync } from 'node:fs';
import { Page, expect, test } from '@playwright/test';
import { loadExample, openTracking, textOf } from './helpers';

/**
 * Points réels (décision du PO du 2026-12-15) : dans « Suivi », chaque US a ses points estimés et
 * ses points réels, alimentés par l'estimation et modifiables ; la prévision porte sur les réels, et
 * le résumé de la cible donne l'écart. « Nouvelle prévision » ne montre que l'estimation.
 */

function actual(page: Page, number: number) {
  return page.getByRole('textbox', { name: `Points réels de l'US ${number}`, exact: true });
}

async function setActual(page: Page, number: number, value: string): Promise<void> {
  await actual(page, number).fill(value);
  await actual(page, number).press('Tab');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await loadExample(page);
});

test('« Nouvelle prévision » n’a qu’une colonne de points ; « Suivi » a l’estimé et le réel, alimenté par l’estimé', async ({
  page,
}) => {
  await expect(page.getByRole('columnheader', { name: 'Points', exact: true })).toBeVisible();
  await expect(actual(page, 1)).toHaveCount(0);

  await openTracking(page);
  await expect(page.getByRole('columnheader', { name: 'Estimé' })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Réel' })).toBeVisible();
  await expect(actual(page, 1)).toHaveValue('8');
  await expect(page.getByTestId('target-reestimate')).toHaveCount(0);
});

test('réestimer une US change la prévision et le résumé de la cible ; vider le réel revient à l’estimé', async ({
  page,
}) => {
  await openTracking(page);
  await setActual(page, 1, '13');
  await expect(actual(page, 1)).toHaveClass(/cell-actual-set/);
  await expect(page.getByTestId('target-reestimate')).toHaveText(
    'Réestimée : 133 points au réel, 128 estimés',
  );
  expect(await textOf(page.getByTestId('target-summary'))).toContain('133 points');

  // L'estimé suit toujours la saisie de « Nouvelle prévision ».
  await page.getByRole('tab', { name: 'Nouvelle prévision' }).click();
  await expect(page.getByLabel("Points de l'US 1", { exact: true })).toHaveValue('8');

  await openTracking(page);
  await setActual(page, 1, '');
  await expect(actual(page, 1)).toHaveValue('8');
  await expect(actual(page, 1)).not.toHaveClass(/cell-actual-set/);
  await expect(page.getByTestId('target-reestimate')).toHaveCount(0);
});

test('un réel non modifié suit l’estimé changé dans « Nouvelle prévision »', async ({ page }) => {
  await page.getByLabel("Points de l'US 1", { exact: true }).fill('5');
  await page.getByLabel("Points de l'US 1", { exact: true }).press('Tab');
  await openTracking(page);
  await expect(actual(page, 1)).toHaveValue('5');
  await expect(page.getByTestId('target-reestimate')).toHaveCount(0);
});

test('les points réels partent dans le JSON v7 et reviennent à l’import', async ({ page }) => {
  await openTracking(page);
  await setActual(page, 2, '20');
  await page.getByRole('button', { name: 'Exporter', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'JSON — prévision rejouable' }).click();
  const text = readFileSync(await (await downloadPromise).path(), 'utf8');
  const file = JSON.parse(text);
  expect(file.schemaVersion).toBe(7);
  expect(file.userStories[1].actualPoints).toBe('20');
  expect(file.userStories[0].actualPoints).toBeNull();
  // Réestimer garde l'annonce, sans les points réels.
  expect(file.announcement.userStories[1].actualPoints).toBeNull();

  await page.locator('app-header').getByRole('button', { name: 'Effacer…' }).click();
  await page.getByTestId('confirm-dialog').getByRole('button', { name: 'Effacer' }).click();
  const chooserPromise = page.waitForEvent('filechooser');
  await page.locator('app-header').getByRole('button', { name: 'Importer un JSON' }).click();
  await (
    await chooserPromise
  ).setFiles({ name: 'prevision.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  // Annoncée, elle s'ouvre sur « Suivi ».
  await expect(actual(page, 2)).toHaveValue('20');
  await expect(page.getByTestId('target-reestimate')).toHaveText(
    'Réestimée : 135 points au réel, 128 estimés',
  );
});
