import { expect, test } from '@playwright/test';
import { backlogRows, pasteBacklog, textOf, typeHistory } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('E01-REQ-28 : l’aide explique Monte Carlo avec les chiffres en cours', async ({ page }) => {
  await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
  await expect(backlogRows(page)).toHaveCount(18);
  const helpButton = page.getByRole('button', { name: 'Comment ça marche ?' });
  await helpButton.click();
  const dialog = page.getByTestId('help-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('(10 sprints, 28,6 points en moyenne)');
  await expect(dialog.locator('.future')).toHaveCount(3);
  const steps = await textOf(dialog.getByTestId('help-steps'));
  expect(steps).toContain('livrer la cible (128 points)');
  expect(steps).toContain('10 000 fois');
  expect(steps).toContain('83 % des futurs livrent en 5 sprints');
  await expect(dialog).toContainText(
    'Une chance sur deux de livrer à ce sprint ou avant. Ici : 5 sprints.',
  );
  await expect(dialog).toContainText('Ici : 6 sprints.');
  await expect(dialog).not.toContainText('Gauss');
  expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(helpButton).toBeFocused();
});

test('E01-REQ-28 : × et clic à côté ferment l’aide ; sans prévision, ce qui manque', async ({
  page,
}) => {
  const helpButton = page.getByRole('button', { name: 'Comment ça marche ?' });
  const dialog = page.getByTestId('help-dialog');
  await helpButton.click();
  await expect(dialog).toContainText(
    'Pour voir ces étapes avec vos chiffres : Collez votre backlog depuis Excel',
  );
  await expect(dialog.locator('.future')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Fermer' }).click();
  await expect(dialog).toBeHidden();
  await expect(helpButton).toBeFocused();

  await helpButton.click();
  await page.mouse.click(5, 450);
  await expect(dialog).toBeHidden();
  await expect(helpButton).toBeFocused();
});

test('E01-REQ-28 : l’aide tient dans une fenêtre de 1280 × 900', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  const box = page.getByTestId('help-dialog').locator('.modal-box');
  await expect(box).toBeVisible();
  const fits = await box.evaluate((el) => el.scrollHeight <= el.clientHeight);
  expect(fits).toBe(true);
});

test('E01-REQ-28 : un futur arrêté au plafond est dit « plus de 200 sprints »', async ({
  page,
}) => {
  await pasteBacklog(page, 'Énorme;100000;M');
  await typeHistory(page, '1;1;1');
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  const ends = await page.getByTestId('help-dialog').locator('.future-end').allInnerTexts();
  expect(ends.map((t) => t.replace(/\s+/g, ' '))).toEqual([
    'plus de 200 sprints',
    'plus de 200 sprints',
    'plus de 200 sprints',
  ]);
  // P50 et P85 au plafond ne sont pas une livraison (INV-1).
  const text = await textOf(page.getByTestId('help-dialog'));
  // P50 et P85 : deux phrases « Ici : … ».
  expect(text.match(/Ici : plus de 200 sprints\./g)).toHaveLength(2);
  expect(text).not.toMatch(/(?<!plus de )200 sprints/);
});
