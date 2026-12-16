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

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('premier lancement : la prévision apparaîtra ici', async ({ page }) => {
  const empty = page.getByTestId('empty-state');
  await expect(empty).toContainText('La prévision apparaîtra ici');
  await expect(empty).toContainText('Collez votre backlog depuis Excel');
  await expect(empty).toContainText('saisissez au moins trois sprints de vélocité');
  await expect(empty).toContainText("Le calcul se fait sur votre poste ; rien n'est envoyé.");
});

test('E01-REQ-01, 02 : collage avec en-tête, tabulations ou « ; »', async ({ page }) => {
  await pasteBacklog(page, 'Titre;Points;Priorité\nLogin;3;M\nExport;5;S\nThèmes;8;C');
  await expect(backlogRows(page)).toHaveCount(3);
  await expect(backlogRows(page).first()).toContainText('US 1');
  await expect(page.locator('#us-title-1')).toHaveValue('Login');
  await expect(page.getByTestId('ignored-stories')).toHaveCount(0);

  // Repartir de zéro par « Effacer… ».
  await page.getByRole('button', { name: 'Effacer…' }).click();
  await page.getByTestId('confirm-dialog').getByRole('button', { name: 'Effacer' }).click();
  await pasteBacklog(page, 'Titre\tPoints\tPriorité\nLogin\t3\tM\nExport\t5\tS\nThèmes\t8\tC');
  await expect(backlogRows(page)).toHaveCount(3);
  await expect(page.getByTestId('ignored-stories')).toHaveCount(0);
});

test('E01-REQ-01 : virgule décimale', async ({ page }) => {
  await pasteBacklog(page, 'Login ; 2,5 ; M');
  await expect(backlogRows(page)).toHaveCount(1);
  await expect(page.locator('#us-points-1')).toHaveValue('2,5');
  await expect.poll(() => textOf(page.getByTestId('target-summary'))).toContain('2,5 points');
});

test('E01-REQ-01 : saisie au clavier, puis « Créer le tableau »', async ({ page }) => {
  const area = page.locator('#backlog-paste');
  const create = page.getByRole('button', { name: 'Créer le tableau' });
  await area.fill('Login;3;M\nExport;5;S');
  // Encore désactivé, le bouton serait sauté par la tabulation.
  await expect(create).toBeEnabled();
  await area.press('Tab');
  await expect(backlogRows(page)).toHaveCount(0);
  await expect(create).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(backlogRows(page)).toHaveCount(2);
  await expect(page.locator('#us-title-1')).toBeFocused();
});

test('E01-REQ-03, 04 : US et sprint invalides en rouge, calcul partiel annoncé', async ({
  page,
}) => {
  await pasteBacklog(page, 'Login;3;M\nExport;8?;M\nThèmes;5;Z\nArchive;5;M');
  await expect(page.locator('#us-points-2')).toHaveClass(/cell-invalid/);
  await expect(page.locator('#us-points-2')).toHaveValue('8?');
  const ignored = page.getByTestId('ignored-stories');
  await expect(ignored).toContainText("US 2 : « 8? » n'est pas un nombre de points.");
  await expect(ignored).toContainText('US 3 : priorité « Z » non reconnue.');
  await expect(page.locator('tr[data-us="3"] .cell-invalid')).toHaveCount(1);

  await typeHistory(page, '10 ; abc ; 12 ; 11');
  await expect(page.getByTestId('ignored-sprints')).toContainText(
    "Sprint 2 : « abc » n'est pas un nombre positif.",
  );
  await expect
    .poll(() => textOf(page.getByTestId('partial-banner')))
    .toBe(
      'Prévision calculée sans 2 US et 1 sprint : corrigez les cases en rouge pour les inclure.',
    );
  // Seules les US 1 et 4 (8 points) sont dans la cible « Les Must ».
  await expect.poll(() => textOf(page.getByTestId('target-summary'))).toContain('8 points');
});

test('E01-REQ-04 : pluriel et partie nulle omise', async ({ page }) => {
  await pasteBacklog(page, 'Login;3;M\nExport;8?;M');
  await typeHistory(page, '10 ; abc ; 12 ; x ; 11');
  await expect
    .poll(() => textOf(page.getByTestId('partial-banner')))
    .toBe(
      'Prévision calculée sans 1 US et 2 sprints : corrigez les cases en rouge pour les inclure.',
    );
  await typeHistory(page, '10 ; 12 ; 11');
  await expect
    .poll(() => textOf(page.getByTestId('partial-banner')))
    .toBe('Prévision calculée sans 1 US : corrigez les cases en rouge pour les inclure.');
});

test('E01-REQ-09 à 12 : changement de technique, priorités relues et cibles', async ({ page }) => {
  await pasteBacklog(page, 'Login;3;M\nExport;5;Haute\nThèmes;8;42');
  const select = page.locator('#target-select');
  await expect(select.locator('option')).toHaveText([
    /^\s*Les Must/,
    /^\s*Must \+ Should/,
    /^\s*Must \+ Should \+ Could/,
    /^\s*Tout le backlog/,
  ]);
  await expect(page.getByTestId('ignored-stories')).toContainText('US 2 : priorité « Haute »');

  // E08-REQ-01 : trois techniques, ni MVP ni Note.
  await expect(page.getByLabel('Technique de priorisation').locator('option')).toHaveText([
    'MoSCoW',
    'Prio Jira',
    'Points Jira',
  ]);
  await page.getByLabel('Technique de priorisation').selectOption({ label: 'Prio Jira' });
  await expect(select.locator('option')).toHaveText([
    /^\s*Critique/,
    /^\s*Jusqu'à Haute/,
    /^\s*Jusqu'à Moyenne/,
    /^\s*Jusqu'à Faible/,
    /^\s*Tout le backlog/,
  ]);
  await expect(page.getByTestId('ignored-stories')).toContainText('US 1 : priorité « M »');
  await expect(page.locator('tr[data-us="2"]')).toHaveClass(/out-of-target/);
  await select.selectOption('upToHigh');
  await expect(page.locator('tr[data-us="2"]')).toHaveClass(/in-target/);

  await page.getByLabel('Technique de priorisation').selectOption({ label: 'Points Jira' });
  await expect(select.locator('option')).toHaveText([
    /^\s*Les notes de 1 à 10/,
    /^\s*Tout le backlog/,
  ]);
  await expect(page.getByTestId('ignored-stories')).toContainText('US 2 : priorité « Haute »');
  const noteMax = page.locator('#note-max');
  await noteMax.fill('50');
  await noteMax.press('Tab');
  await expect(select.locator('option').first()).toHaveText(/^\s*Les notes de 1 à 50 · 8 points/);
  await expect(page.locator('tr[data-us="3"]')).toHaveClass(/in-target/);

  await noteMax.fill('150');
  await noteMax.press('Tab');
  await expect(page.locator('#note-max-error')).toContainText('« 150 »');
  await expect(select.locator('option').first()).toHaveText(/^\s*Les notes de 1 à 50/);

  // L'erreur sur N ne survit pas à un changement de technique ; le dernier N valide revient
  // (E02-REQ-21, décision du PO du 2026-12-10).
  await page.getByLabel('Technique de priorisation').selectOption({ label: 'MoSCoW' });
  await page.getByLabel('Technique de priorisation').selectOption({ label: 'Points Jira' });
  await expect(page.locator('#note-max')).toHaveValue('50');
  await expect(page.locator('#note-max-error')).toHaveCount(0);
});

test('E01-REQ-13 : résumé de la cible et US de la cible en gras', async ({ page }) => {
  await pasteBacklog(page, EXAMPLE_MOSCOW);
  await expect(backlogRows(page)).toHaveCount(18);
  await expect
    .poll(() => textOf(page.getByTestId('target-summary')))
    .toBe('81 points 7 US sur 18 · 44 % des points du backlog');
  await page.locator('#target-select').selectOption('mustShould');
  await expect
    .poll(() => textOf(page.getByTestId('target-summary')))
    .toBe('128 points 12 US sur 18 · 70 % des points du backlog');
  await expect(page.locator('tr.in-target')).toHaveCount(12);
  const weight = await page
    .locator('tr[data-us="8"] td')
    .first()
    .evaluate((cell) => getComputedStyle(cell).fontWeight);
  expect(Number(weight)).toBeGreaterThanOrEqual(600);
  await expect(page.locator('tr[data-us="13"]')).toHaveClass(/out-of-target/);
});

test('E01-REQ-14, 32, 15 : historique court', async ({ page }) => {
  await pasteBacklog(page, 'Login;3;M');
  await typeHistory(page, '20;abc;22');
  await expect(page.getByTestId('ignored-sprints')).toContainText(
    "Sprint 2 : « abc » n'est pas un nombre positif.",
  );
  await expect(page.getByTestId('empty-state')).toContainText(
    'Saisissez au moins trois sprints de vélocité.',
  );
  await expect(page.getByTestId('monte-carlo')).toHaveCount(0);
});

test('E01-REQ-14 : nombre de sprints, moyenne et écart-type', async ({ page }) => {
  await typeHistory(page, EXAMPLE_HISTORY);
  await expect
    .poll(() => textOf(page.getByTestId('velocity-stats')))
    .toBe('10 sprints · moyenne 28,6 points · écart-type 7,6');
});

test('E01-REQ-17, 18 : historique constant', async ({ page }) => {
  await pasteBacklog(page, 'A;10;M\nB;10;M\nC;10;M');
  await typeHistory(page, '10;10;10');
  await setDeadline(page, 3);
  await expect(page.getByTestId('p85')).toHaveText('3');
  await expect(page.getByTestId('p50')).toHaveText('3 sprints');
  await expect.poll(() => textOf(page.getByTestId('chances'))).toBe('100 %');
});

test('E01-REQ-18, 19, 22 : prévision de l’exemple, chiffres connus', async ({ page }) => {
  await pasteBacklog(page, EXAMPLE_MOSCOW);
  await page.locator('#target-select').selectOption('mustShould');
  await typeHistory(page, EXAMPLE_HISTORY);
  await setDeadline(page, 6);

  const card = page.getByTestId('monte-carlo');
  await expect(page.getByTestId('p85')).toHaveText('6');
  await expect(page.getByTestId('p50')).toHaveText('5 sprints');
  // 98,x % : les chances s'arrondissent à l'entier inférieur (E08-REQ-13).
  await expect.poll(() => textOf(page.getByTestId('chances'))).toBe('98 %');
  await expect.poll(() => textOf(card)).toContain('de chances en 6 sprints');
  const label = await page.getByTestId('histogram').getAttribute('aria-label');
  expect(label?.replace(/\s+/g, ' ')).toBe(
    'Monte Carlo : P50 5 sprints, P85 6 sprints, 98 % de chances en 6 sprints. ' +
      'Loi de Gauss : P50 5 sprints, P85 6 sprints, > 99 % de chances.',
  );
  await expect(page.locator('.partial-banner')).toHaveCount(0);
});

test('E01-REQ-16, 23 : curseur d’échéance, boutons et flèches, recalcul immédiat', async ({
  page,
}) => {
  await pasteBacklog(page, EXAMPLE_MOSCOW);
  await page.locator('#target-select').selectOption('mustShould');
  await typeHistory(page, EXAMPLE_HISTORY);
  const value = page.getByTestId('deadline-value');
  await expect(value).toHaveText('6 sprints');

  await page.getByRole('button', { name: 'Un sprint de moins' }).click();
  await expect(value).toHaveText('5 sprints');
  await expect.poll(() => textOf(page.getByTestId('chances'))).toBe('83 %');

  await page.locator('#deadline').press('ArrowRight');
  await expect(value).toHaveText('6 sprints');
  await expect.poll(() => textOf(page.getByTestId('chances'))).toBe('98 %');

  await page.locator('#deadline').press('End');
  await expect(value).toHaveText('20 sprints');
  await expect(page.getByRole('button', { name: 'Un sprint de plus' })).toBeDisabled();
  await page.locator('#deadline').press('Home');
  await expect(value).toHaveText('2 sprints');
  await expect(page.getByRole('button', { name: 'Un sprint de moins' })).toBeDisabled();
});

test('E01-REQ-23 : changement de cible recalculé tout de suite', async ({ page }) => {
  await pasteBacklog(page, EXAMPLE_MOSCOW);
  await typeHistory(page, EXAMPLE_HISTORY);
  await setDeadline(page, 5);
  // 99,98 % : presque certain, mais pas certain.
  await expect.poll(() => textOf(page.getByTestId('chances'))).toBe('> 99 %');
  await page.locator('#target-select').selectOption('mustShould');
  await expect.poll(() => textOf(page.getByTestId('chances'))).toBe('83 %');
});

test('INV-11 : backlog entièrement invalide, la prévision dit quoi corriger', async ({ page }) => {
  await pasteBacklog(page, 'Login;-1;M\nExport;5;Z');
  await typeHistory(page, '10;12;11');
  await expect(backlogRows(page)).toHaveCount(2);
  await expect(page.getByTestId('empty-state')).toContainText(
    'Corrigez les US en rouge pour les inclure.',
  );
});

test('E01-REQ-17 : au plafond, la prévision dit « plus de 200 sprints »', async ({ page }) => {
  await pasteBacklog(page, 'Énorme;100000;M');
  await typeHistory(page, '1;1;1');
  await expect(page.getByTestId('p85')).toHaveText('plus de 200');
  await expect(page.getByTestId('p50')).toHaveText('plus de 200 sprints');
  await expect.poll(() => textOf(page.getByTestId('chances'))).toBe('0 %');
  const label = await page.getByTestId('histogram').getAttribute('aria-label');
  expect(label?.replace(/\s+/g, ' ')).toBe(
    'Monte Carlo : P50 plus de 200 sprints, P85 plus de 200 sprints, 0 % de chances en 6 sprints. ' +
      'Loi de Gauss : P50 plus de 200 sprints, P85 plus de 200 sprints, 0 % de chances.',
  );
  await expect(page.getByTestId('gauss-p85')).toHaveText('plus de 200');
  await expect(page.getByTestId('gauss-p50')).toHaveText('plus de 200 sprints');
  await expect.poll(() => textOf(page.getByTestId('gauss-chances'))).toBe('0 %');
});

test('E02-REQ-06 : P50 Gauss atteint et P85 au-delà du plafond, partout la même règle', async ({
  page,
}) => {
  // F(200) entre 0,5 et 0,85 : P50 Gauss en clair, P85 Gauss « plus de 200 ».
  await pasteBacklog(page, 'Gros;264;M');
  await typeHistory(page, '1;1;2');
  await expect(page.getByTestId('gauss-p85')).toHaveText('plus de 200');
  await expect(page.getByTestId('gauss-p50')).toHaveText(/^\d+ sprints$/);
  const p50 = (await textOf(page.getByTestId('gauss-p50'))).replace(/\s+/g, ' ');
  const label = (await page.getByTestId('histogram').getAttribute('aria-label'))!;
  expect(label.replace(/\s+/g, ' ')).toContain(
    `Loi de Gauss : P50 ${p50}, P85 plus de 200 sprints,`,
  );
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  const figures = await textOf(page.getByTestId('help-dialog').getByTestId('help-gauss-figures'));
  expect(figures).toBe(`P50 : ${p50} · P85 : plus de 200 sprints`);
});

test('E02-REQ-09, 11, 12, INV-1 : la loi de Gauss à côté de Monte Carlo', async ({ page }) => {
  await pasteBacklog(page, EXAMPLE_MOSCOW);
  await page.locator('#target-select').selectOption('mustShould');
  await typeHistory(page, EXAMPLE_HISTORY);
  await setDeadline(page, 5);

  const card = page.getByTestId('gauss');
  await expect(card).toContainText('Loi de Gauss');
  await expect(page.getByTestId('gauss-p85')).toHaveText('6');
  await expect(page.getByTestId('gauss-p50')).toHaveText('5 sprints');
  await expect.poll(() => textOf(page.getByTestId('gauss-chances'))).toBe('81 %');
  await expect.poll(() => textOf(card)).toContain('de chances en 5 sprints');
  const bar = card.locator('.bar i');
  expect(await bar.evaluate((e) => e.getBoundingClientRect().width)).toBeGreaterThan(0);
  await expect(bar).toHaveCSS('background-color', 'rgb(130, 7, 42)');
  // Monte Carlo reste inchangé à côté.
  await expect.poll(() => textOf(page.getByTestId('chances'))).toBe('83 %');

  const label = await page.getByTestId('histogram').getAttribute('aria-label');
  expect(label?.replace(/\s+/g, ' ')).toContain(
    'Loi de Gauss : P50 5 sprints, P85 6 sprints, 81 % de chances.',
  );
  await expect(page.getByTestId('gauss-note')).toHaveText('Gauss : sans run, feedback ni équipe');
  await expect(page.locator('.legend')).toContainText('Loi de Gauss');

  // L'échéance ne change que les chances.
  await setDeadline(page, 6);
  await expect.poll(() => textOf(page.getByTestId('gauss-chances'))).toBe('> 99 %');
  await expect(page.getByTestId('gauss-p85')).toHaveText('6');
});

/** Backlog de la prévision du PO du 2026-12-11 : les Must à 79 points, dont une US à 0 point. */
const PO_BACKLOG = [
  ...[21, 13, 13, 8, 8, 8, 5, 3].map((points, index) => `Must ${index + 1};${points};M`),
  'Revue;0;M',
  'Évolution;13;S',
].join('\n');
const PO_HISTORY = '10 ; 12 ; 15 ; 16 ; 15 ; 18 ; 17 ; 12 ; 15 ; 13 ; 15 ; 12';

test('E08-REQ-13, 14 : les chances s’accordent au P85 dans la prévision du PO', async ({
  page,
}) => {
  await pasteBacklog(page, PO_BACKLOG);
  await page.locator('#target-select').selectOption('must');
  await typeHistory(page, PO_HISTORY);
  await setDeadline(page, 6);
  await expect.poll(() => textOf(page.getByTestId('target-summary'))).toContain('79 points');
  // Gauss : 84,96 % de chances en 6 sprints s'affiche « 84 % », avec un P85 à 7 sprints.
  await expect(page.getByTestId('gauss-p85')).toHaveText('7');
  await expect.poll(() => textOf(page.getByTestId('gauss-chances'))).toBe('84 %');
  const label = (await page.getByTestId('histogram').getAttribute('aria-label'))!;
  expect(label.replace(/\s+/g, ' ')).toContain('P85 7 sprints, 84 % de chances.');
  // Monte Carlo : 8 790 tirages sur 10 000 dans l'échéance, P85 à 6 sprints, « 87 % ».
  await expect(page.getByTestId('p85')).toHaveText('6');
  await expect.poll(() => textOf(page.getByTestId('chances'))).toBe('87 %');
  expect(label.replace(/\s+/g, ' ')).toContain('P85 6 sprints, 87 % de chances en 6 sprints.');
});

test('E08-REQ-17, INV-1 : une cible qui ne compte que des US à 0 point n’a pas de prévision', async ({
  page,
}) => {
  await pasteBacklog(page, 'Revue;0;M\nDémo;0;M\nExport;5;S');
  await typeHistory(page, '10;12;11');
  const empty = page.getByTestId('empty-state');
  await expect(empty).toContainText(
    'La cible ne compte que des US à 0 point : choisissez une cible qui a des points.',
  );
  await expect(empty).not.toContainText('choisissez une cible qui contient des US');
  await expect(page.getByTestId('p85')).toHaveCount(0);
  await expect(page.getByTestId('chances')).toHaveCount(0);
  await expect(page.getByTestId('gauss-chances')).toHaveCount(0);

  // Une cible vide garde sa phrase.
  await pasteMore(page, 'Export;5;S', 'Remplacer le backlog');
  await expect(page.getByTestId('empty-state')).toContainText(
    'Choisissez une cible qui contient des US.',
  );
});
