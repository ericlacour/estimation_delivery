import { expect, test } from '@playwright/test';
import { loadExample } from './helpers';

/**
 * « Simulation échéance » (choix du PO du 2026-12-18) : le curseur d'échéance est en tête de la
 * prévision, sur la ligne de son titre, et non plus au bas de la carte de vélocité.
 */

test('le curseur « Simulation échéance » est en tête de la prévision et la fait varier', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  // Rien à prévoir : pas de curseur.
  await expect(page.getByTestId('deadline-simulation')).toHaveCount(0);
  await loadExample(page);

  const forecast = page.locator('app-forecast-panel');
  const slider = forecast.getByRole('slider', { name: 'Simulation échéance' });
  await expect(slider).toBeVisible();
  await expect(page.locator('app-velocity-card #deadline')).toHaveCount(0);
  await expect(page.locator('app-velocity-card h2')).toHaveText(/Vélocité$/);

  // Sur la ligne du titre, au-dessus des cartes de méthode.
  const title = (await page.locator('#forecast-title').boundingBox())!;
  const box = (await slider.boundingBox())!;
  const monteCarlo = (await page.getByTestId('monte-carlo').boundingBox())!;
  expect(Math.abs(box.y + box.height / 2 - (title.y + title.height / 2))).toBeLessThan(8);
  expect(box.y + box.height).toBeLessThan(monteCarlo.y);

  await expect(page.getByTestId('deadline-value')).toHaveText('5 sprints');
  const chances = await page.getByTestId('chances').textContent();
  await forecast.getByRole('button', { name: 'Un sprint de plus' }).click();
  await expect(page.getByTestId('deadline-value')).toHaveText('6 sprints');
  await expect(page.getByTestId('chances')).not.toHaveText(chances!);
});
