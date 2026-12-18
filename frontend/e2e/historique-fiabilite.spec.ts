import { expect, test } from '@playwright/test';
import { loadExample, typeHistory } from './helpers';

/**
 * Historique court (choix du PO du 2026-12-18) : la prévision reste calculée dès 3 sprints, pour
 * qu'un ancien JSON redonne ses chiffres (INV-7), mais elle est dite très fragile sous 5 sprints et
 * encore fragile sous 10.
 */

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await loadExample(page);
});

test('sous 10 sprints, la prévision est dite fragile ; sous 5, très fragile ; à 10, rien', async ({
  page,
}) => {
  const note = page.getByTestId('history-reliability');
  const tag = page.getByTestId('hypotheses').locator('.tag-alert');
  await expect(note).toHaveCount(0);
  await expect(tag).toHaveCount(0);

  await typeHistory(page, '28 ; 35 ; 22 ; 31 ; 40 ; 26');
  await expect(note).toHaveText(
    "Historique de 6 sprints : prévision encore fragile. Il en faut au moins 10 pour qu'elle soit fiable.",
  );
  await expect(note).not.toHaveClass(/field-error/);
  await expect(tag).toHaveText("6 sprints d'historique · encore fragile");
  await expect(page.getByTestId('p85')).not.toBeEmpty();

  await typeHistory(page, '28 ; 35 ; 22 ; 31');
  await expect(note).toContainText('prévision très fragile');
  await expect(note).toHaveClass(/field-error/);
  await expect(tag).toHaveText("4 sprints d'historique · très fragile");
  // Le calcul reste fait : un ancien JSON redonne ses chiffres (INV-7).
  await expect(page.getByTestId('p85')).not.toBeEmpty();

  await typeHistory(page, '28 ; 35 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29');
  await expect(note).toHaveCount(0);
  await expect(tag).toHaveCount(0);
});
