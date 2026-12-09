import { expect, test } from '@playwright/test';
import { backlogRows, textOf } from './helpers';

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
  expect(saved.schemaVersion).toBe(1);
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
  await expect(dialog).toContainText(
    'Effacer la prévision en cours ? Exportez-la en JSON si vous voulez la garder.',
  );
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
