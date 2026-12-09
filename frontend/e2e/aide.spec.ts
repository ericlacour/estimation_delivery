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
    'Une chance sur deux de livrer à ce sprint ou avant. Ici, en Monte Carlo : 5 sprints.',
  );
  await expect(dialog).toContainText('Ici, en Monte Carlo : 6 sprints.');
  expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(helpButton).toBeFocused();
});

test('E02-REQ-14 : la colonne Gauss explique la loi de Gauss avec les chiffres en cours', async ({
  page,
}) => {
  await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  const gauss = page.getByTestId('help-dialog').getByTestId('help-gauss');
  await expect(gauss).toContainText('Loi de Gauss');
  const steps = await textOf(gauss.getByTestId('help-gauss-steps'));
  expect(steps).toContain("la moyenne (28,6 points) et l'écart-type (7,6) des 10 sprints passés");
  expect(steps).toContain('points livrés en 5 sprints');
  expect(steps).toContain('donne la probabilité : 81 %');
  expect(await textOf(gauss.getByTestId('help-gauss-figures'))).toBe(
    'P50 : 5 sprints · P85 : 6 sprints',
  );
  const bell = gauss.getByTestId('help-bell');
  await expect(bell).toBeVisible();
  await expect(bell).toHaveAttribute('role', 'img');
  const alt = (await bell.getAttribute('aria-label'))!.replace(/\s+/g, ' ');
  expect(alt).toContain('points livrés en 5 sprints');
  expect(alt).toContain('cible (128 points) vaut 81 %');
  await expect(gauss).toContainText(
    "elle ne voit ni le run, ni le feedback, ni les changements d'équipe",
  );
  // Filet Cavalier, aucun bleu.
  const filet = await gauss.evaluate((el) => getComputedStyle(el, '::before').backgroundColor);
  expect(filet).toBe('rgb(130, 7, 42)');
});

test('E02-REQ-15 : le bas de l’aide explique l’écart entre les deux méthodes', async ({ page }) => {
  await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  const why = page.getByTestId('help-dialog').getByTestId('help-why');
  const text = await textOf(why);
  expect(text).toContain(
    "Si les deux méthodes donnent presque la même chose, l'historique suffit à prévoir.",
  );
  expect(text).toContain('Ici : 83 % en Monte Carlo, 81 % par Gauss, en 5 sprints.');
  expect(text).toContain(
    "le run, le feedback ou l'équipe pèsent : seule la simulation Monte Carlo en tient compte",
  );
  // En bas de l'aide, sous les deux colonnes.
  const below = await page.getByTestId('help-dialog').evaluate((dialog) => {
    const whyBox = dialog.querySelector('[data-testid="help-why"]')!.getBoundingClientRect();
    const gaussBox = dialog.querySelector('[data-testid="help-gauss"]')!.getBoundingClientRect();
    return whyBox.top >= gaussBox.bottom;
  });
  expect(below).toBe(true);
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
  // La colonne Gauss dit aussi ce qui manque (E02-REQ-14).
  await expect(dialog.getByTestId('help-gauss')).toContainText(
    'Pour voir la courbe avec vos chiffres : Collez votre backlog depuis Excel',
  );
  await expect(dialog.getByTestId('help-bell')).toHaveCount(0);
  await expect(dialog.getByTestId('help-why')).not.toContainText('Ici');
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
  // Les deux colonnes et l'explication de l'écart comprises (E02-REQ-14, 15).
  await expect(box.getByTestId('help-gauss')).toBeVisible();
  await expect(box.getByTestId('help-why')).toBeVisible();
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
  // P50 et P85 : deux phrases « Ici, en Monte Carlo : … ».
  expect(text.match(/Ici, en Monte Carlo : plus de 200 sprints\./g)).toHaveLength(2);
  expect(text).not.toMatch(/(?<!plus de )200 sprints/);
});
