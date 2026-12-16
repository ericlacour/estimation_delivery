import { expect, test } from '@playwright/test';
import {
  EXAMPLE_HISTORY,
  EXAMPLE_MOSCOW,
  backlogRows,
  pasteBacklog,
  pasteMore,
  setDeadline,
  textOf,
  typeHistory,
} from './helpers';

const summary = (page: import('@playwright/test').Page) =>
  textOf(page.getByTestId('target-summary'));

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('E01-REQ-05 : une case modifiée recalcule en la quittant, jamais à la frappe', async ({
  page,
}) => {
  await pasteBacklog(page, EXAMPLE_MOSCOW);
  await typeHistory(page, EXAMPLE_HISTORY);
  await expect.poll(() => summary(page)).toContain('81 points');
  const p85Before = await page.getByTestId('p85').innerText();

  const points = page.locator('#us-points-1');
  await points.fill('130');
  // Pas de recalcul tant qu'on ne quitte pas la case.
  await expect.poll(() => summary(page)).toContain('81 points');
  await expect(page.getByTestId('p85')).toHaveText(p85Before);

  await points.press('Tab');
  await expect.poll(() => summary(page)).toContain('203 points');
  await expect(page.getByTestId('p85')).not.toHaveText(p85Before);
  await expect(page.locator('#us-priority-1')).toBeFocused();
});

test('E01-REQ-05 : la case en cours garde le focus et le curseur au recalcul', async ({ page }) => {
  await pasteBacklog(page, EXAMPLE_MOSCOW);
  await typeHistory(page, EXAMPLE_HISTORY);
  const title = page.locator('#us-title-3');
  await title.fill('Saisie des vélocités');
  await title.evaluate((input: HTMLInputElement) => input.setSelectionRange(2, 2));
  await title.press('Enter');
  await expect(title).toHaveValue('Saisie des vélocités');
  await expect(title).toBeFocused();
  expect(await title.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(2);
});

test('E01-REQ-05, INV-11 : corriger « 8? » inclut l’US ; une valeur invalide passe en rouge', async ({
  page,
}) => {
  await pasteBacklog(page, 'Login;3;M\nExport;8?;M');
  await typeHistory(page, '10;10;10');
  const points = page.locator('#us-points-2');
  await expect(points).toHaveClass(/cell-invalid/);
  await expect.poll(() => summary(page)).toContain('3 points');
  // Une case en rouge garde un focus visible.
  await points.focus();
  expect(await points.evaluate((input) => getComputedStyle(input).outlineStyle)).toBe('solid');

  await points.fill('8');
  await points.press('Enter');
  await expect(points).not.toHaveClass(/cell-invalid/);
  await expect(page.getByTestId('ignored-stories')).toHaveCount(0);
  await expect.poll(() => summary(page)).toContain('11 points');
  await expect(page.locator('tr[data-us="2"]')).toHaveClass(/in-target/);

  await points.fill('abc');
  await points.press('Tab');
  await expect(points).toHaveClass(/cell-invalid/);
  await expect(points).toHaveValue('abc');
  await expect(page.getByTestId('ignored-stories')).toContainText(
    "US 2 : « abc » n'est pas un nombre de points.",
  );
  await expect(page.getByTestId('partial-banner')).toContainText('Prévision calculée sans 1 US');
});

test('E01-REQ-06, 07 : ajouter une US vide puis la supprimer, supprimer une US recalcule', async ({
  page,
}) => {
  await pasteBacklog(page, EXAMPLE_MOSCOW);
  await typeHistory(page, EXAMPLE_HISTORY);
  await expect(backlogRows(page)).toHaveCount(18);

  await page.getByRole('button', { name: '+ Ajouter une US' }).click();
  await expect(backlogRows(page)).toHaveCount(19);
  await expect(page.locator('#us-title-19')).toBeFocused();
  await expect(page.locator('#us-title-19')).toHaveValue('');
  // Une ligne entièrement vide est ignorée sans message.
  await expect(page.getByTestId('ignored-stories')).toHaveCount(0);
  await expect(page.getByTestId('partial-banner')).toHaveCount(0);

  await page.getByRole('button', { name: "Supprimer l'US 19" }).click();
  await expect(backlogRows(page)).toHaveCount(18);
  // Le focus passe au bouton de suppression précédent.
  await expect(page.locator('#us-delete-18')).toBeFocused();

  // Échéance courte : la suppression d'une US Must change les chances de « Les Must ».
  await setDeadline(page, 3);
  const chancesBefore = await textOf(page.getByTestId('chances'));
  await page.getByRole('button', { name: "Supprimer l'US 1", exact: true }).click();
  await expect(backlogRows(page)).toHaveCount(17);
  await expect(page.locator('#us-title-1')).toHaveValue('Calcul P50 / P85');
  await expect.poll(() => summary(page)).toContain('73 points');
  await expect.poll(() => textOf(page.getByTestId('chances'))).not.toBe(chancesBefore);
});

test('E01-REQ-07 : supprimer la dernière US ramène la zone du premier collage', async ({
  page,
}) => {
  await pasteBacklog(page, 'Login;3;M');
  await page.getByRole('button', { name: "Supprimer l'US 1", exact: true }).click();
  await expect(page.locator('#backlog-paste')).toBeVisible();
  await expect(page.locator('#backlog-paste')).toBeFocused();
  // La zone revient vide : l'ancien collage n'y est plus.
  await expect(page.locator('#backlog-paste')).toHaveValue('');
  await expect(page.getByTestId('empty-state')).toContainText('Collez votre backlog');
});

test('E01-REQ-08 : coller 2 lignes à la fin, puis à la place du backlog', async ({ page }) => {
  const tenStories = EXAMPLE_MOSCOW.split('\n').slice(0, 11).join('\n');
  await pasteBacklog(page, tenStories);
  await expect(backlogRows(page)).toHaveCount(10);

  await pasteMore(page, 'Archive\t2\tM\nMobile\t13\tW', 'Ajouter à la fin');
  await expect(backlogRows(page)).toHaveCount(12);
  await expect(page.locator('#us-title-11')).toHaveValue('Archive');
  await expect(page.locator('#us-title-12')).toHaveValue('Mobile');
  await expect(page.locator('#paste-open')).toBeFocused();

  await pasteMore(page, 'Titre;Points;Priorité\nLogin;3;M\nExport;5;S', 'Remplacer le backlog');
  await expect(backlogRows(page)).toHaveCount(2);
  await expect(page.locator('#us-title-1')).toHaveValue('Login');
});

test('E01-REQ-08 : collage validé par le validateur commun, zone vide, Annuler et Échap', async ({
  page,
}) => {
  await pasteBacklog(page, 'Login;3;M');
  await page.getByRole('button', { name: 'Coller depuis Excel' }).click();
  await expect(page.getByRole('button', { name: 'Ajouter à la fin' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Remplacer le backlog' })).toBeDisabled();
  await page.locator('#backlog-paste-more').press('Escape');
  await expect(page.locator('#backlog-paste-more')).toHaveCount(0);
  await expect(page.locator('#paste-open')).toBeFocused();

  await page.locator('#paste-open').click();
  // Un en-tête seul ne donne aucune US : rien à ajouter ni à remplacer.
  await page.locator('#backlog-paste-more').fill('Titre;Points;Priorité');
  await expect(page.getByRole('button', { name: 'Remplacer le backlog' })).toBeDisabled();
  await page.getByRole('button', { name: 'Annuler' }).focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#backlog-paste-more')).toHaveCount(0);
  await expect(page.locator('#paste-open')).toBeFocused();

  await page.locator('#paste-open').click();
  await page.getByRole('button', { name: 'Annuler' }).click();
  await expect(page.locator('#paste-open')).toBeFocused();
  await expect(backlogRows(page)).toHaveCount(1);

  await pasteMore(page, 'Export;8?;M', 'Ajouter à la fin');
  await expect(page.locator('#us-points-2')).toHaveClass(/cell-invalid/);
  await expect(page.getByTestId('ignored-stories')).toContainText(
    "US 2 : « 8? » n'est pas un nombre de points.",
  );
});

test('E01-REQ-05 : priorité modifiée dans la liste ; priorité inconnue gardée en rouge', async ({
  page,
}) => {
  await pasteBacklog(page, 'Login;3;M\nExport;5;Z');
  await typeHistory(page, '10;10;10');
  const priority = page.locator('#us-priority-2');
  await expect(priority).toHaveClass(/cell-invalid/);
  await expect(priority).toHaveValue('Z');
  await priority.selectOption('M');
  await expect(priority).not.toHaveClass(/cell-invalid/);
  await expect.poll(() => summary(page)).toContain('8 points');
});

test('INV-11 : un premier collage sans US reste visible dans la zone', async ({ page }) => {
  await pasteBacklog(page, 'Titre;Points;Priorité', { createsTable: false });
  await expect(backlogRows(page)).toHaveCount(0);
  await expect(page.locator('#backlog-paste')).toHaveValue('Titre;Points;Priorité');
  await expect(page.getByRole('button', { name: 'Créer le tableau' })).toBeDisabled();
});

test('E08-REQ-15, 16, INV-11 : une US à 0 point est valide, des points négatifs passent en rouge', async ({
  page,
}) => {
  await pasteBacklog(page, 'Login;3;M\nRevue;0;M\nBug;-1;M');
  await typeHistory(page, '10;10;10');
  // L'US à 0 point compte dans la cible et dans son nombre d'US.
  await expect.poll(() => summary(page)).toContain('3 points');
  await expect.poll(() => summary(page)).toContain('2 US');
  await expect(page.locator('#us-points-2')).not.toHaveClass(/cell-invalid/);
  await expect(page.locator('tr[data-us="2"]')).toHaveClass(/in-target/);

  // Les points négatifs : case rouge, raison donnée, US ignorée, jamais corrigée.
  const negative = page.locator('#us-points-3');
  await expect(negative).toHaveClass(/cell-invalid/);
  await expect(negative).toHaveValue('-1');
  await expect(page.getByTestId('ignored-stories')).toContainText(
    'US 3 : « -1 » : les points ne peuvent pas être négatifs.',
  );
  await expect(page.getByTestId('partial-banner')).toContainText('Prévision calculée sans 1 US');

  // Le signe moins « − » est refusé de même.
  await negative.fill('−2');
  await negative.press('Tab');
  await expect(negative).toHaveClass(/cell-invalid/);
  await expect(page.getByTestId('ignored-stories')).toContainText(
    'US 3 : « −2 » : les points ne peuvent pas être négatifs.',
  );

  // Un 0 saisi dans une case est accepté.
  await negative.fill('0');
  await negative.press('Tab');
  await expect(negative).not.toHaveClass(/cell-invalid/);
  await expect(page.getByTestId('ignored-stories')).toHaveCount(0);
  await expect.poll(() => summary(page)).toContain('3 US');
});
