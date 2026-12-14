import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Page, expect, test } from '@playwright/test';
import {
  EXAMPLE_HISTORY,
  backlogRows,
  comparisonRows,
  pasteBacklog,
  shownFigures,
  textOf,
  typeHistory,
} from './helpers';

const DRAFT_KEY = 'prevision-de-livraison.brouillon';
// Les tests partent du dossier `frontend/`.
const EXAMPLES_DIR = join(resolve(process.cwd(), '..', 'contract'), 'examples');
/** Brouillon d'une version plus récente de l'outil, avec un champ que cette version ignore. */
const NEWER_DRAFT = '{"schemaVersion":9,"futur":{"champ":[1,2,3]}}';
const NEWER_NOTICE =
  "Le brouillon enregistré vient d'une version plus récente de l'outil (version 9) : il est gardé, mais cette version ne sait pas le lire. Votre première saisie le remplacera.";

function readDraft(page: Page): Promise<string | null> {
  return page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY);
}

/** Écrit le brouillon dans le stockage local, puis recharge la page. */
async function reloadWithDraft(page: Page, draft: string): Promise<void> {
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [DRAFT_KEY, draft]);
  await page.reload();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

async function loadExample(page: Page): Promise<void> {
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
    'Run 0 % → 0 %',
    'Feedback 0 US par sprint',
    'Équipe 4 + 1 inchangée',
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
  expect(saved.schemaVersion).toBe(5);
  expect(saved.userStories[0].points).toBe('13');

  await page.reload();
  await expect(page.locator('#us-points-1')).toHaveValue('13');
  await expect(backlogRows(page)).toHaveCount(18);
  await expect(page.locator('#target-select')).toHaveValue('mustShould');
  await expect.poll(() => textOf(page.getByTestId('p50'))).toBe(before.p50);
  expect(await textOf(page.getByTestId('p85'))).toBe(before.p85);
  expect(await textOf(page.getByTestId('chances'))).toBe(before.chances);
});

test('E01-REQ-25, INV-9 : un brouillon illisible est écarté avec un message', async ({ page }) => {
  for (const [draft, reason] of [
    ['{abc', "ce n'est pas du JSON"],
    ['{"schemaVersion":1}', 'champ « seed » manquant'],
    ['{"schemaVersion":2,"seed":1}', 'champ « exportedAt » manquant'],
  ]) {
    await reloadWithDraft(page, draft);
    await expect(page.getByTestId('draft-notice'), draft).toHaveText(
      `Le brouillon enregistré était illisible et a été écarté : ${reason}.`,
    );
    await expect(page.locator('#backlog-paste')).toBeVisible();
    expect(await readDraft(page), draft).toBeNull();
  }
});

test('E05-REQ-12, 13 : un brouillon plus récent est gardé, puis remplacé à la première saisie', async ({
  page,
}) => {
  await reloadWithDraft(page, NEWER_DRAFT);
  const notice = page.getByTestId('draft-notice');
  await expect(notice).toHaveText(NEWER_NOTICE);
  await expect(page.locator('#backlog-paste')).toBeVisible();
  await expect(page.getByTestId('empty-state')).toBeVisible();
  expect(await readDraft(page)).toBe(NEWER_DRAFT);

  // Tant que rien n'a changé, le rechargement redonne le même message et le même brouillon.
  await page.reload();
  await expect(notice).toHaveText(NEWER_NOTICE);
  expect(await readDraft(page)).toBe(NEWER_DRAFT);

  await typeHistory(page, '20;22;24');
  await expect(notice).toHaveCount(0);
  await expect.poll(() => readDraft(page)).not.toBe(NEWER_DRAFT);
  const saved = JSON.parse((await readDraft(page))!);
  expect(saved).toMatchObject({ schemaVersion: 5, velocityHistory: '20;22;24' });
  await page.reload();
  await expect(page.locator('#velocity-history')).toHaveValue('20;22;24');
  await expect(notice).toHaveCount(0);
});

test('E05-REQ-13 : un brouillon plus récent est remplacé par l’exemple, retiré par « Effacer »', async ({
  page,
}) => {
  await reloadWithDraft(page, NEWER_DRAFT);
  await expect(page.getByTestId('draft-notice')).toHaveText(NEWER_NOTICE);
  await loadExample(page);
  await expect(page.getByTestId('draft-notice')).toHaveCount(0);
  await expect.poll(async () => JSON.parse((await readDraft(page))!).seed).toBe(20261208);

  await reloadWithDraft(page, NEWER_DRAFT);
  await expect(page.getByTestId('draft-notice')).toHaveText(NEWER_NOTICE);
  await erase(page);
  await expect(page.getByTestId('draft-notice')).toHaveCount(0);
  expect(await readDraft(page)).toBeNull();
});

test('E05-REQ-11, INV-10 : un brouillon v1 revient converti, avec les chiffres de son import', async ({
  page,
}) => {
  const name = 'valide-moscow.json';
  const text = readFileSync(join(EXAMPLES_DIR, name), 'utf8');
  await reloadWithDraft(page, text);
  await expect(backlogRows(page)).toHaveCount(4);
  await expect(page.getByTestId('draft-notice')).toHaveCount(0);
  await expect(page.locator('#velocity-history')).toHaveValue('28 ; 35 ; 22 ; abc ; 31');
  await expect(page.getByTestId('p85')).not.toBeEmpty();
  const fromDraft = await shownFigures(page);
  await expect.poll(async () => JSON.parse((await readDraft(page))!).schemaVersion).toBe(5);

  await erase(page);
  const chooserPromise = page.waitForEvent('filechooser');
  await page.locator('app-header').getByRole('button', { name: 'Importer un JSON' }).click();
  await (
    await chooserPromise
  ).setFiles({
    name,
    mimeType: 'application/json',
    buffer: Buffer.from(text, 'utf8'),
  });
  await expect(backlogRows(page)).toHaveCount(4);
  expect(await shownFigures(page)).toEqual(fromDraft);
});

test('E08-REQ-09 à 11 : un brouillon v3 en MVP revient en MoSCoW, avec le message et les chiffres de son import', async ({
  page,
}) => {
  const name = 'valide-v3-mvp.json';
  const text = readFileSync(join(EXAMPLES_DIR, name), 'utf8');
  await reloadWithDraft(page, text);
  await expect(backlogRows(page)).toHaveCount(6);
  const notice = page.getByTestId('draft-notice');
  await expect(notice).toContainText('Cette prévision était en MVP');
  await expect(page.getByRole('button', { name: 'MoSCoW' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('#target-select')).toHaveValue('must');
  await expect(page.getByTestId('p85')).toHaveText('2');
  const fromDraft = await shownFigures(page);
  await expect
    .poll(async () => JSON.parse((await readDraft(page))!))
    .toMatchObject({ schemaVersion: 5, technique: 'moscow', target: { kind: 'must' } });

  // Le brouillon réécrit en v5 ne redonne pas le message.
  await page.reload();
  await expect(backlogRows(page)).toHaveCount(6);
  await expect(notice).toHaveCount(0);
  expect(await shownFigures(page)).toEqual(fromDraft);

  await erase(page);
  const chooserPromise = page.waitForEvent('filechooser');
  await page.locator('app-header').getByRole('button', { name: 'Importer un JSON' }).click();
  await (
    await chooserPromise
  ).setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text, 'utf8') });
  await expect(backlogRows(page)).toHaveCount(6);
  await expect(notice).toContainText('Cette prévision était en MVP');
  expect(await shownFigures(page)).toEqual(fromDraft);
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
  await expect(page.locator('#confirm-text')).toHaveText(
    'Effacer la prévision en cours ? Exportez-la en JSON si vous voulez la garder.',
  );
  await expect(dialog.getByRole('button')).toHaveText(['Effacer', 'Annuler']);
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
async function erase(page: Page): Promise<void> {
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
  await page.getByRole('button', { name: 'Points Jira', exact: true }).click();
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
