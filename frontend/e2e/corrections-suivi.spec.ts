import { expect, test } from '@playwright/test';
import { comparisonRows, pasteMore, setDeadline } from './helpers';
import {
  addSprints,
  addStory,
  importText,
  markDone,
  refinedFile,
  withoutDelivery,
} from './refined-helpers';

/**
 * Corrections issues des rétrospectives E07 et E09 (2026-12-17) : aucune saisie du suivi perdue sans
 * le dire (INV-11).
 */

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await importText(page, refinedFile());
});

test('INV-11 : remplacer le backlog demande confirmation avant de perdre des marques', async ({
  page,
}) => {
  const first = await page.locator('#us-title-1').inputValue();
  const second = await page.locator('#us-title-2').inputValue();
  await page.getByRole('button', { name: 'Coller depuis Excel' }).click();
  const area = page.locator('#backlog-paste-more');
  await area.fill(`Nouvelle;5;M\n${first};13;M`);
  await page.getByRole('button', { name: 'Remplacer le backlog' }).click();
  const lost = page.getByTestId('replace-lost');
  await expect(lost.getByRole('listitem')).toHaveText([`US 2 ${second}`]);
  await expect(page.locator('#us-title-2')).toHaveValue(second);

  // Backlog modifié avant de confirmer : la liste est relue, rien n'est remplacé.
  const third = await page.locator('#us-title-3').inputValue();
  await markDone(page, 3);
  await page.getByRole('button', { name: 'Remplacer quand même' }).click();
  await expect(lost.getByRole('listitem')).toHaveText([`US 2 ${second}`, `US 3 ${third}`]);
  await page.locator('#us-done-3').uncheck();

  // Le collage complété ne perd plus rien : plus de confirmation.
  await area.fill(`Nouvelle;5;M\n${first};13;M\n${second};8;M`);
  await expect(lost).toHaveCount(0);
  await page.getByRole('button', { name: 'Remplacer le backlog' }).click();
  await expect(area).toHaveCount(0);
  await expect(page.locator('#us-done-1')).not.toBeChecked();
  await expect(page.locator('#us-done-2')).toBeChecked();
  await expect(page.locator('#us-done-3')).toBeChecked();

  // Confirmée, la perte est acceptée.
  await page.getByRole('button', { name: 'Coller depuis Excel' }).click();
  await area.fill('Autre;5;M');
  await page.getByRole('button', { name: 'Remplacer le backlog' }).click();
  await page.getByRole('button', { name: 'Remplacer quand même' }).click();
  await expect(page.locator('#us-title-1')).toHaveValue('Autre');
  await expect(page.locator('#us-done-1')).not.toBeChecked();
});

test('INV-11 : un sprint d’avant l’annonce retiré est signalé', async ({ page }) => {
  const history = page.locator('#velocity-history');
  const values = (await history.inputValue()).split(/[;\s]+/);
  const warning = page.getByTestId('announced-sprints-moved');
  await expect(warning).toHaveCount(0);
  await history.fill([...values.slice(1), '77'].join(' ; '));
  await history.press('Tab');
  await expect(warning).toBeVisible();
  await history.fill([...values, '77'].join(' ; '));
  await history.press('Tab');
  await expect(warning).toHaveCount(0);
});

test('E09-REQ-22 : après une réannonce, la part de run d’un sprint reste modifiable, même vidée', async ({
  page,
}) => {
  await addSprints(page, '20');
  const run = page.getByLabel(/^Points de run du sprint/).last();
  await run.fill('5');
  await run.press('Tab');
  await expect(page.getByTestId('observed-run-value')).toHaveText('25\u00a0%');
  await page.getByRole('button', { name: 'Réannoncer…' }).click();
  await page
    .getByTestId('reannounce-dialog')
    .getByRole('button', { name: 'Réannoncer', exact: true })
    .click();
  await expect(page.getByTestId('since-announcement-count')).toContainText('0 sprint');
  await expect(page.getByTestId('observed-run-value')).toHaveText('25\u00a0%');
  await run.fill('');
  await run.press('Tab');
  await expect(page.getByTestId('observed-run')).toHaveCount(0);
  await run.fill('10');
  await run.press('Tab');
  await expect(page.getByTestId('observed-run-value')).toHaveText('50\u00a0%');
});

test('E09-REQ-06, 07 : rang borné aux sprints finis, US de feedback invalide signalée', async ({
  page,
}) => {
  await withoutDelivery(page, 2);
  await addStory(page, 'Née de la revue', '8', 'M');
  const mark = page.getByRole('checkbox', { name: /vient du feedback/ }).last();
  await mark.check();
  const rank = page.locator('[data-testid^="us-feedback-sprint-"]');
  await expect(rank).toContainText('n° 2');
  await page.getByRole('button', { name: /^Retirer/ }).click();
  await expect(rank).toContainText('n° 1');

  const points = page.locator('.backlog-table tbody tr').last().locator('.cell-points').first();
  await points.fill('8?');
  await points.press('Tab');
  await expect(page.getByTestId('observed-feedback-question')).toContainText(
    "1 US cochée « vient du feedback » est ignorée tant qu'elle n'est pas corrigée",
  );
  // Rien de valide à compter : ni « 0 US » ni comparaison (choix du PO du 2026-12-18).
  await expect(page.getByTestId('observed-feedback-value')).toHaveCount(0);
});

test('E07-REQ-06 : cible livrée, la comparaison le dit aux lecteurs d’écran', async ({ page }) => {
  await markDone(page, 3, 4, 5, 7, 8, 9, 10, 11);
  const row = comparisonRows(page).first();
  await expect(row.locator('.visually-hidden', { hasText: 'cible livrée' })).toHaveCount(3);
});

test('E07-REQ-12 : échéance déplacée au maximum, les chances de l’annonce ne bougent pas', async ({
  page,
}) => {
  const chances = page.getByTestId('gap-today').locator('td').last();
  const before = await chances.innerText();
  await setDeadline(page, 12);
  await expect(chances).toHaveText(before);
});

test('INV-11 : sans marque à perdre, le remplacement ne demande rien', async ({ page }) => {
  await page.locator('#us-done-1').uncheck();
  await page.locator('#us-done-2').uncheck();
  await pasteMore(page, 'Autre;5;M', 'Remplacer le backlog');
  await expect(page.locator('#us-title-1')).toHaveValue('Autre');
});
