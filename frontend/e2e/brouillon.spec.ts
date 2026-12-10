import { expect, test } from '@playwright/test';
import {
  EXAMPLE_HISTORY,
  backlogRows,
  comparisonRows,
  pasteBacklog,
  textOf,
  typeHistory,
} from './helpers';

const DRAFT_KEY = 'prevision-de-livraison.brouillon';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

async function loadExample(page: import('@playwright/test').Page): Promise<void> {
  await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
  await expect(backlogRows(page)).toHaveCount(18);
}

test('E01-REQ-27 : premier lancement, « Créer le tableau » et encart de ce qui manque', async ({
  page,
}) => {
  await expect(page.locator('#backlog-paste')).toBeVisible();
  const create = page.getByRole('button', { name: 'Créer le tableau' });
  await expect(create).toBeDisabled();
  await expect(page.getByRole('button', { name: "Charger l'exemple" })).toHaveCount(2);
  const empty = page.getByTestId('empty-state');
  await expect(empty).toContainText('La prévision apparaîtra ici');
  await expect(empty).toContainText(
    'Collez votre backlog depuis Excel et saisissez au moins trois sprints de vélocité.',
  );

  await page.locator('#backlog-paste').fill('Titre;Points;Priorité');
  await expect(create).toBeDisabled();
  await page.locator('#backlog-paste').fill('Titre;Points;Priorité\nLogin;3;M\nExport;5;S');
  await expect(create).toBeEnabled();
  await create.click();
  await expect(backlogRows(page)).toHaveCount(2);
  await expect(page.locator('#us-title-1')).toBeFocused();
});

test('E01-REQ-27 : « Charger l’exemple » n’est proposé que s’il n’y a rien à perdre', async ({
  page,
}) => {
  await page.locator('#velocity-history').fill('20;22;24');
  await page.locator('#velocity-history').press('Tab');
  await expect(page.getByRole('button', { name: "Charger l'exemple" })).toHaveCount(0);
  await page.locator('#velocity-history').fill('');
  await page.locator('#velocity-history').press('Tab');
  await expect(page.getByRole('button', { name: "Charger l'exemple" })).toHaveCount(2);
  await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
  await expect(page.getByTestId('p85')).toHaveText('6');
  await page.locator('#velocity-history').fill('');
  await page.locator('#velocity-history').press('Tab');
  // Le backlog est saisi : l'encart ne propose plus l'exemple, qui l'écraserait.
  await expect(page.getByTestId('empty-state')).toBeVisible();
  await expect(page.getByRole('button', { name: "Charger l'exemple" })).toHaveCount(0);
});

test('E01-REQ-27, 29 : l’exemple donne une prévision complète et ses hypothèses', async ({
  page,
}) => {
  await loadExample(page);
  await expect(page.getByTestId('p85')).toHaveText('6');
  await expect(page.getByTestId('p50')).toHaveText('5 sprints');
  await expect.poll(() => textOf(page.getByTestId('chances'))).toBe('83 %');
  await expect(page.locator('#target-select')).toHaveValue('mustShould');
  await expect(page.locator('#velocity-history')).toHaveValue(
    '28 ; 35 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29',
  );
  const tags = page.getByTestId('hypotheses').locator('li');
  expect((await tags.allInnerTexts()).map((t) => t.replace(/\s+/g, ' '))).toEqual([
    'Must + Should · 128 points',
    "10 sprints d'historique",
    'Échéance 5 sprints',
    'Graine 20261208',
    'Paramètres par défaut',
    'Gauss : sans run, feedback ni équipe',
  ]);
  await expect(page.getByTestId('parameters-state')).toHaveText('Paramètres par défaut');
});

test('E01-REQ-25 : la prévision revient identique au rechargement', async ({ page }) => {
  await loadExample(page);
  await page.locator('#us-points-1').fill('13');
  await page.locator('#us-points-1').press('Tab');
  await expect.poll(() => textOf(page.getByTestId('target-summary'))).toContain('133 points');
  const before = {
    p50: await textOf(page.getByTestId('p50')),
    p85: await textOf(page.getByTestId('p85')),
    chances: await textOf(page.getByTestId('chances')),
  };
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), DRAFT_KEY);
  expect(saved.schemaVersion).toBe(2);
  expect(saved.userStories[0].points).toBe('13');

  await page.reload();
  await expect(page.locator('#us-points-1')).toHaveValue('13');
  await expect(backlogRows(page)).toHaveCount(18);
  await expect(page.locator('#target-select')).toHaveValue('mustShould');
  await expect.poll(() => textOf(page.getByTestId('p50'))).toBe(before.p50);
  expect(await textOf(page.getByTestId('p85'))).toBe(before.p85);
  expect(await textOf(page.getByTestId('chances'))).toBe(before.chances);
});

test('E01-REQ-25 : un brouillon illisible est écarté avec un message', async ({ page }) => {
  await page.evaluate((key) => localStorage.setItem(key, '{"schemaVersion":9}'), DRAFT_KEY);
  await page.reload();
  await expect(page.getByTestId('draft-notice')).toContainText(
    'Le brouillon enregistré était illisible et a été écarté',
  );
  await expect(page.locator('#backlog-paste')).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY)).toBeNull();
});

test('E01-REQ-25 : un enregistrement impossible est signalé', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error('QuotaExceededError');
    };
  });
  await page.reload();
  await loadExample(page);
  await expect(page.getByTestId('draft-save-error')).toContainText(
    "Le brouillon n'a pas pu être enregistré",
  );
  await expect(page.getByTestId('p85')).toHaveText('6');
});

test('E01-REQ-26 : « Nouvelle prévision », « Annuler » puis « Effacer »', async ({ page }) => {
  await loadExample(page);
  const newButton = page.getByRole('button', { name: 'Nouvelle prévision' });
  const dialog = page.getByTestId('confirm-dialog');

  await newButton.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Effacer la prévision en cours ?');
  // L'export arrive avec E05 : la confirmation n'y renvoie pas.
  await expect(dialog).not.toContainText('Export');
  await dialog.getByRole('button', { name: 'Annuler' }).click();
  await expect(dialog).toBeHidden();
  await expect(newButton).toBeFocused();
  await expect(backlogRows(page)).toHaveCount(18);

  await newButton.click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(backlogRows(page)).toHaveCount(18);

  await newButton.click();
  await dialog.getByRole('button', { name: 'Effacer' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#backlog-paste')).toBeVisible();
  await expect(page.getByTestId('empty-state')).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY)).toBeNull();
  await page.reload();
  await expect(page.locator('#backlog-paste')).toBeVisible();
});

/** Efface la prévision en cours par « Nouvelle prévision » puis « Effacer ». */
async function erase(page: import('@playwright/test').Page): Promise<void> {
  await page.getByRole('button', { name: 'Nouvelle prévision' }).click();
  await page.getByTestId('confirm-dialog').getByRole('button', { name: 'Effacer' }).click();
  await expect(page.locator('#backlog-paste')).toBeVisible();
}

test('E01-REQ-26 : après « Effacer », les zones de collage sont vides', async ({ page }) => {
  await pasteBacklog(page, 'Titre;Points;Priorité\nLogin;3;M\nExport;5;S');
  await expect(backlogRows(page)).toHaveCount(2);
  await page.locator('#paste-open').click();
  await page.locator('#backlog-paste-more').fill('Archive;2;M');

  await erase(page);
  await expect(page.locator('#backlog-paste')).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Créer le tableau' })).toBeDisabled();

  await page.locator('#backlog-paste').fill('Mobile;13;W');
  await page.getByRole('button', { name: 'Créer le tableau' }).click();
  await expect(backlogRows(page)).toHaveCount(1);
  await expect(page.locator('#backlog-paste-more')).toHaveCount(0);
  await expect(page.locator('#paste-open')).toBeVisible();
});

test('E01-REQ-25 : le rechargement restitue cases rouges, priorité inconnue et comparaison', async ({
  page,
}) => {
  await pasteBacklog(
    page,
    'Titre;Points;Priorité\nLogin;8?;M\nExport;5;Z\nRapport;13;S\nConnexion;8;M\nCalcul;13;M',
  );
  await typeHistory(page, EXAMPLE_HISTORY);
  const comparison = async () =>
    (await comparisonRows(page).allInnerTexts()).map((t) => t.replace(/\s+/g, ' '));
  await expect(comparisonRows(page)).toHaveCount(4);
  const before = await comparison();

  await page.reload();
  await expect(page.locator('#us-points-1')).toHaveValue('8?');
  await expect(page.locator('#us-points-1')).toHaveClass(/cell-invalid/);
  await expect(page.locator('#us-priority-2 option:checked')).toHaveText('Z ?');
  await expect(page.locator('#us-priority-2')).toHaveClass(/cell-invalid/);
  await expect(comparisonRows(page)).toHaveCount(4);
  expect(await comparison()).toEqual(before);
});

test('E01-REQ-25 : le rechargement restitue la technique Note et un N personnalisé', async ({
  page,
}) => {
  await pasteBacklog(page, 'A;3;5\nB;5;30\nC;8;80');
  await typeHistory(page, '10;10;10');
  await page.getByRole('button', { name: /^Note/ }).click();
  await page.locator('#note-max').fill('37');
  await page.locator('#note-max').press('Tab');
  await expect(comparisonRows(page)).toHaveCount(5);

  await page.reload();
  await expect(page.locator('#note-max')).toHaveValue('37');
  await expect(comparisonRows(page)).toHaveCount(5);
  // Ligne du N triée parmi 10, 25 et 50 (E02-REQ-19).
  await expect(comparisonRows(page).nth(2)).toHaveAttribute('aria-current', 'true');
  await expect(comparisonRows(page).nth(2).locator('th')).toContainText('Les notes de 1 à 37');
});
