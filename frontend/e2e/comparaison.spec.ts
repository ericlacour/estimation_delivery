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

test('E01-REQ-20, E08-REQ-05, 06 : cibles Prio Jira et Points Jira', async ({ page }) => {
  await pasteBacklog(page, 'A;3;critique\nB;5;HAUTE\nC;8;Moyenne\nD;2;faible\nE;1;Mineure');
  await typeHistory(page, '10;10;10');
  await page.getByLabel('Technique de priorisation').selectOption({ label: 'Prio Jira' });
  await expect(comparisonRows(page)).toHaveCount(5);
  await expect
    .poll(async () =>
      (await comparisonRows(page).locator('th').allInnerTexts()).map((t) =>
        t.replace(/\s+/g, ' ').trim(),
      ),
    )
    .toEqual([
      'Critique 3 points',
      "Jusqu'à Haute 8 points",
      "Jusqu'à Moyenne 16 points",
      "Jusqu'à Faible 18 points",
      'Tout le backlog 19 points',
    ]);
  await expect(page.getByTestId('ignored-stories')).toHaveCount(0);

  await page.locator('#paste-open').click();
  await page.locator('#backlog-paste-more').fill('A;3;5\nB;5;30\nC;8;80');
  await page.getByRole('button', { name: 'Remplacer le backlog' }).click();
  await page.getByLabel('Technique de priorisation').selectOption({ label: 'Points Jira' });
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
  // La ligne du N saisi reste (E02-REQ-20).
  await expect(comparisonRows(page)).toHaveCount(5);
});

test('E02-REQ-13 : colonne Gauss à côté des chances Monte Carlo', async ({ page }) => {
  await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
  const rows = comparisonRows(page);
  await expect(rows).toHaveCount(4);
  await expect(page.locator('.comparison-table thead')).toContainText('Gauss');
  // R5 : le mot « Chances » est lu par un lecteur d'écran.
  const table = page.locator('.comparison-table');
  await expect(table.getByRole('columnheader', { name: 'Chances Monte Carlo' })).toHaveCount(1);
  await expect(table.getByRole('columnheader', { name: 'Chances Gauss' })).toHaveCount(1);
  const mustShould = rows.nth(1);
  await expect(mustShould).toHaveAttribute('aria-current', 'true');
  await expect.poll(() => textOf(mustShould.getByTestId('comparison-chances'))).toBe('83 %');
  await expect.poll(() => textOf(mustShould.getByTestId('comparison-gauss'))).toBe('81 %');
  // La ligne affichée a les chances de la carte Gauss, quelle que soit la ligne.
  for (const i of [0, 1, 2, 3]) {
    await rows.nth(i).click();
    await expect(rows.nth(i)).toHaveAttribute('aria-current', 'true');
    await expect
      .poll(() => textOf(rows.nth(i).getByTestId('comparison-gauss')))
      .toBe(await textOf(page.getByTestId('gauss-chances')));
  }
  // Gauss en Cavalier, Monte Carlo en rouge foncé : aucun bleu.
  const colors = await mustShould.evaluate((row) => ({
    mc: getComputedStyle(row.querySelector('.comparison-chances')!).color,
    gauss: getComputedStyle(row.querySelector('.comparison-gauss')!).color,
  }));
  expect(colors).toEqual({ mc: 'rgb(176, 19, 14)', gauss: 'rgb(130, 7, 42)' });
});

test('E02-REQ-19 à 22 : N saisi trié et gardé, dernier N repris, champ N resynchronisé', async ({
  page,
}) => {
  await pasteBacklog(page, 'A;3;5\nB;5;30\nC;8;80');
  await typeHistory(page, '10;10;10');
  await page.getByLabel('Technique de priorisation').selectOption({ label: 'Points Jira' });
  const noteMax = page.locator('#note-max');
  await noteMax.fill('30');
  await noteMax.press('Tab');
  const labels = async () =>
    (await comparisonRows(page).locator('th').allInnerTexts()).map((t) =>
      t.replace(/\s+/g, ' ').replace(/ \d+ points?$/, ''),
    );
  await expect
    .poll(labels)
    .toEqual([
      'Les notes de 1 à 10',
      'Les notes de 1 à 25',
      'Les notes de 1 à 30',
      'Les notes de 1 à 50',
      'Tout le backlog',
    ]);
  await expect(comparisonRows(page).nth(2)).toHaveAttribute('aria-current', 'true');

  // E02-REQ-20 : clic sur « 1 à 10 », la ligne 30 reste.
  await comparisonRows(page).nth(0).click();
  await expect(noteMax).toHaveValue('10');
  await expect(comparisonRows(page)).toHaveCount(5);
  await expect(comparisonRows(page).nth(2)).toContainText('Les notes de 1 à 30');

  // E02-REQ-21 : « Tout le backlog » puis retour aux notes : N = 30.
  await comparisonRows(page).nth(2).click();
  await page.locator('#target-select').selectOption('all');
  await expect(noteMax).toHaveCount(0);
  await page.locator('#target-select').selectOption('notesUpTo');
  await expect(page.locator('#note-max')).toHaveValue('30');

  // E02-REQ-22 : N refusé, puis clic sur « 1 à 25 » : le champ affiche 25, sans message.
  await noteMax.fill('0');
  await noteMax.press('Tab');
  await expect(page.locator('#note-max-error')).toBeVisible();
  await comparisonRows(page).nth(1).click();
  await expect(noteMax).toHaveValue('25');
  await expect(page.locator('#note-max-error')).toHaveCount(0);

  // Même N que la cible affichée : le champ reprend aussi la valeur de la cible.
  await noteMax.fill('0');
  await noteMax.press('Tab');
  await expect(page.locator('#note-max-error')).toBeVisible();
  await comparisonRows(page).nth(1).click();
  await expect(noteMax).toHaveValue('25');
  await expect(page.locator('#note-max-error')).toHaveCount(0);
});

test('E02-REQ-21 : retour par la technique, le dernier N et sa ligne reviennent', async ({
  page,
}) => {
  await pasteBacklog(page, 'A;3;5\nB;5;30\nC;8;80');
  await typeHistory(page, '10;10;10');
  await page.getByLabel('Technique de priorisation').selectOption({ label: 'Points Jira' });
  await page.locator('#note-max').fill('30');
  await page.locator('#note-max').press('Tab');
  await expect(comparisonRows(page)).toHaveCount(5);
  await page.getByLabel('Technique de priorisation').selectOption({ label: 'MoSCoW' });
  await expect(page.locator('#note-max')).toHaveCount(0);
  await page.getByLabel('Technique de priorisation').selectOption({ label: 'Points Jira' });
  await expect(page.locator('#note-max')).toHaveValue('30');
  await expect(comparisonRows(page)).toHaveCount(5);
  await expect(comparisonRows(page).nth(2)).toContainText('Les notes de 1 à 30');
  await expect(comparisonRows(page).nth(2)).toHaveAttribute('aria-current', 'true');
});

test('A2 : un nouveau backlog collé oublie le N saisi et repart à 10', async ({ page }) => {
  await pasteBacklog(page, 'A;3;5\nB;5;30\nC;8;80');
  await typeHistory(page, '10;10;10');
  await page.getByLabel('Technique de priorisation').selectOption({ label: 'Points Jira' });
  await page.locator('#note-max').fill('30');
  await page.locator('#note-max').press('Tab');
  await expect(comparisonRows(page)).toHaveCount(5);

  await page.locator('#paste-open').click();
  await page.locator('#backlog-paste-more').fill('D;2;5\nE;3;40');
  await page.getByRole('button', { name: 'Remplacer le backlog' }).click();
  await expect(page.locator('#note-max')).toHaveValue('10');
  await expect(comparisonRows(page)).toHaveCount(4);
  await expect(page.locator('.comparison-table')).not.toContainText('Les notes de 1 à 30');
  await expect(comparisonRows(page).nth(0)).toHaveAttribute('aria-current', 'true');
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
  await expect(must.getByTestId('comparison-gauss')).toContainText('—');
});
