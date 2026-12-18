import { expect, test } from '@playwright/test';
import { loadExample } from './helpers';

/**
 * « Simulation échéance » (choix du PO du 2026-12-18) : réglette graduée en tête de la prévision, avec
 * les P85 posés dessus, sous un bandeau aminci à 48 px.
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

  // En tête, au-dessus des cartes de méthode ; le titre n'est plus que lu.
  const box = (await slider.boundingBox())!;
  const monteCarlo = (await page.getByTestId('monte-carlo').boundingBox())!;
  expect(box.y + box.height).toBeLessThan(monteCarlo.y);
  expect((await page.locator('#forecast-title').boundingBox())!.height).toBeLessThanOrEqual(1);
  await expect(page.getByRole('heading', { name: 'La prévision' })).toBeAttached();
  expect((await page.locator('app-header').boundingBox())!.height).toBeLessThan(49);

  // Les P85 sur la piste : égaux dans l'exemple, un seul repère.
  await expect(page.getByTestId('p85-marks')).toHaveText('P85 MC et Gauss · 6');

  await expect(page.getByTestId('deadline-value')).toHaveText('5 sprints');
  const chances = await page.getByTestId('chances').textContent();
  await forecast.getByRole('button', { name: 'Un sprint de plus' }).click();
  await expect(page.getByTestId('deadline-value')).toHaveText('6 sprints');
  await expect(page.getByTestId('chances')).not.toHaveText(chances!);
});
