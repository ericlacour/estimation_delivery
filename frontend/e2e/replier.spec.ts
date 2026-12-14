import { expect, test } from '@playwright/test';
import { backlogRows, loadExample, shownFigures } from './helpers';

/**
 * Sections repliables (demande du PO du 2026-12-14) : la liste des US du backlog, le run et le
 * feedback, la composition de l'équipe. Ouvertes au chargement ; repliées, leurs saisies restent
 * et la prévision ne change pas.
 */

test('replie puis rouvre la liste des US, sans changer la prévision', async ({ page }) => {
  await page.goto('/');
  await loadExample(page);
  const toggle = page.getByRole('button', { name: 'Liste des US' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(backlogRows(page).first()).toBeVisible();
  const before = await shownFigures(page);

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(backlogRows(page).first()).toBeHidden();
  expect(await shownFigures(page)).toEqual(before);

  // Ajouter une US rouvre la liste : la nouvelle ligne se voit.
  await page.getByRole('button', { name: '+ Ajouter une US' }).click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(backlogRows(page).last()).toBeVisible();
});

test('replie le run et le feedback : leurs réglages restent rappelés dans le titre', async ({
  page,
}) => {
  await page.goto('/');
  await loadExample(page);
  const runStart = page.locator('#run-start');
  await runStart.focus();
  await runStart.press('ArrowRight');
  const before = await shownFigures(page);

  const toggle = page.getByRole('button', { name: /^Run et feedback/ });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(runStart).toBeHidden();
  await expect(page.getByTestId('hazards-summary')).toHaveText(
    'Run 5 % → 0 % · Feedback 0 US par sprint',
  );
  expect(await shownFigures(page)).toEqual(before);

  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(runStart).toBeVisible();
  await expect(page.getByTestId('hazards-summary')).toHaveCount(0);
});

test('replie la composition de l’équipe : le changement reste rappelé et compté', async ({
  page,
}) => {
  await page.goto('/');
  await loadExample(page);
  const developersAfter = page.locator('#team-developersAfter');
  await developersAfter.fill('5');
  await developersAfter.press('Tab');
  const before = await shownFigures(page);

  const toggle = page.getByRole('button', { name: /^Composition de l'équipe/ });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(developersAfter).toBeHidden();
  await expect(page.getByTestId('team-summary')).toHaveText('Équipe 4 + 1 → 5 + 1 dès le sprint 1');
  expect(await shownFigures(page)).toEqual(before);

  await toggle.click();
  await expect(developersAfter).toHaveValue('5');
});
