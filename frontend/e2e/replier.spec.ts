import { expect, test } from '@playwright/test';
import { backlogRows, loadExample, shownFigures } from './helpers';

/**
 * Sections repliables (demande du PO du 2026-12-14) : la liste des US du backlog, le run et le
 * feedback, la composition de l'équipe. Au chargement, la liste est ouverte, le run et le feedback
 * et l'équipe sont repliés ; repliées, les saisies restent et la prévision ne change pas.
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

test('ouvre la liste des US et replie le run, le feedback et l’équipe au chargement', async ({
  page,
}) => {
  await page.goto('/');
  await loadExample(page);
  await expect(page.getByRole('button', { name: 'Liste des US' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  for (const name of [/^Run et feedback/, /^Composition de l'équipe/]) {
    await expect(page.getByRole('button', { name })).toHaveAttribute('aria-expanded', 'false');
  }
  await expect(page.locator('#run-start')).toBeHidden();
  await expect(page.locator('#team-developersAfter')).toBeHidden();
  await expect(page.getByTestId('hazards-summary')).toHaveText(
    'Run 0 % → 0 % · Feedback 0 US par sprint',
  );
  await expect(page.getByTestId('team-summary')).toHaveText('Équipe 4 + 1 inchangée');
});

test('ouvre le run et le feedback, les règle, puis les replie : les réglages restent rappelés', async ({
  page,
}) => {
  await page.goto('/');
  await loadExample(page);
  const toggle = page.getByRole('button', { name: /^Run et feedback/ });
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByTestId('hazards-summary')).toHaveCount(0);
  const runStart = page.locator('#run-start');
  await runStart.focus();
  await runStart.press('ArrowRight');
  await expect(page.getByTestId('run-start-value')).toHaveText('5 %');
  const before = await shownFigures(page);

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(runStart).toBeHidden();
  await expect(page.getByTestId('hazards-summary')).toHaveText(
    'Run 5 % → 0 % · Feedback 0 US par sprint',
  );
  expect(await shownFigures(page)).toEqual(before);
});

test('ouvre l’équipe, la change, puis la replie : le changement reste rappelé et compté', async ({
  page,
}) => {
  await page.goto('/');
  await loadExample(page);
  const toggle = page.getByRole('button', { name: /^Composition de l'équipe/ });
  await toggle.click();
  const developersAfter = page.locator('#team-developersAfter');
  await developersAfter.fill('5');
  await developersAfter.press('Tab');
  await expect(page.getByTestId('team-capacity')).not.toContainText('Équipe inchangée');
  const before = await shownFigures(page);

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(developersAfter).toBeHidden();
  await expect(page.getByTestId('team-summary')).toHaveText('Équipe 4 + 1 → 5 + 1 dès le sprint 1');
  expect(await shownFigures(page)).toEqual(before);

  await toggle.click();
  await expect(developersAfter).toHaveValue('5');
});
