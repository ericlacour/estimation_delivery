import { expect, test } from '@playwright/test';
import {
  EXAMPLE_HISTORY,
  EXAMPLE_MOSCOW,
  comparisonRows,
  pasteBacklog,
  setDeadline,
  textOf,
  typeHistory,
} from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('E01-REQ-20 : cibles MoSCoW avec points, P85 et chances', async ({ page }) => {
  await pasteBacklog(page, EXAMPLE_MOSCOW);
  await typeHistory(page, EXAMPLE_HISTORY);
  await setDeadline(page, 5);
  await expect(page.getByTestId('comparison')).toContainText(
    'Chances de tenir 5 sprints, par cible',
  );
  const rows = comparisonRows(page);
  await expect(rows).toHaveCount(4);
  const texts = await Promise.all([0, 1, 2, 3].map((i) => textOf(rows.nth(i).locator('th'))));
  expect(texts).toEqual([
    'Les Must 81 points',
    'Must + Should 128 points',
    'Must + Should + Could 157 points',
    'Tout le backlog 183 points',
  ]);
  for (let i = 0; i < 4; i++) {
    await expect(rows.nth(i).getByTestId('comparison-p85')).toHaveText(/^\d+$/);
    await expect(rows.nth(i).getByTestId('comparison-chances')).toHaveText(/\d+\s%/);
  }
  await expect.poll(() => textOf(rows.nth(1).getByTestId('comparison-chances'))).toBe('83 %');
  await expect(rows.nth(0)).toHaveAttribute('aria-current', 'true');
});

test('E01-REQ-21 : Entrée, Espace ou clic sur une ligne en fait la cible affichée', async ({
  page,
}) => {
  await pasteBacklog(page, EXAMPLE_MOSCOW);
  await typeHistory(page, EXAMPLE_HISTORY);
  await page.locator('#target-select').selectOption('mustShould');
  const rows = comparisonRows(page);
  await expect(rows.nth(1)).toHaveClass(/active/);

  await rows.nth(0).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#target-select')).toHaveValue('must');
  await expect(rows.nth(0)).toHaveAttribute('aria-current', 'true');
  await expect(rows.nth(1)).not.toHaveAttribute('aria-current', 'true');
  await expect(rows.nth(0)).toBeFocused();
  await expect.poll(() => textOf(page.getByTestId('target-summary'))).toContain('81 points');
  await expect(page.locator('tr.in-target')).toHaveCount(7);
  await expect(page.getByTestId('p85')).toHaveText(
    await rows.nth(0).getByTestId('comparison-p85').innerText(),
  );

  await rows.nth(2).focus();
  await page.keyboard.press(' ');
  await expect(page.locator('#target-select')).toHaveValue('mustShouldCould');

  await rows.nth(3).click();
  await expect(page.locator('#target-select')).toHaveValue('all');
  await expect(rows.nth(3)).toHaveClass(/active/);
});

test('E01-REQ-20 : cibles MVP et Note', async ({ page }) => {
  await pasteBacklog(page, 'A;3;oui\nB;5;non');
  await typeHistory(page, '10;10;10');
  await page.getByRole('button', { name: 'MVP' }).click();
  await expect
    .poll(async () => (await comparisonRows(page).locator('th').allInnerTexts()).join('|'))
    .toMatch(/^Le MVP.*\|Tout le backlog/);
  await expect(comparisonRows(page)).toHaveCount(2);

  await page.locator('#paste-open').click();
  await page.locator('#backlog-paste-more').fill('A;3;5\nB;5;30\nC;8;80');
  await page.getByRole('button', { name: 'Remplacer le backlog' }).click();
  await page.getByRole('button', { name: /^Note/ }).click();
  await expect(comparisonRows(page)).toHaveCount(4);
  await page.locator('#note-max').fill('60');
  await page.locator('#note-max').press('Tab');
  await expect(comparisonRows(page)).toHaveCount(5);
  const labels = (await comparisonRows(page).locator('th').allInnerTexts()).map((t) =>
    t.replace(/\s+/g, ' ').replace(/ \d+ points?$/, ''),
  );
  expect(labels).toEqual([
    'Les notes de 1 à 10',
    'Les notes de 1 à 25',
    'Les notes de 1 à 50',
    'Les notes de 1 à 60',
    'Tout le backlog',
  ]);
  await expect(comparisonRows(page).nth(3)).toHaveAttribute('aria-current', 'true');

  await comparisonRows(page).nth(1).click();
  await expect(page.locator('#note-max')).toHaveValue('25');
  await expect(comparisonRows(page)).toHaveCount(4);
});

test('INV-1 : une cible sans US n’affiche aucun nombre de sprints', async ({ page }) => {
  await pasteBacklog(page, 'A;3;M\nB;5;S');
  await typeHistory(page, '10;10;10');
  await expect(comparisonRows(page).nth(2).getByTestId('comparison-p85')).toHaveText(/^\d+$/);

  await page.locator('#paste-open').click();
  await page.locator('#backlog-paste-more').fill('A;3;S');
  await page.getByRole('button', { name: 'Remplacer le backlog' }).click();
  await page.locator('#target-select').selectOption('all');
  const must = comparisonRows(page).nth(0);
  await expect(must.locator('th')).toContainText('Les Must 0 point');
  await expect(must.getByTestId('comparison-p85')).toContainText('—');
  await expect(must.getByTestId('comparison-chances')).toContainText('—');
});
