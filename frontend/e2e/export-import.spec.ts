import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Download, Locator, Page, expect, test } from '@playwright/test';
import Ajv2020 from 'ajv/dist/2020';
import { backlogRows, shownFigures, textOf } from './helpers';

// Les tests partent du dossier `frontend/`.
const CONTRACT_DIR = resolve(process.cwd(), '..', 'contract');
const EXAMPLES_DIR = join(CONTRACT_DIR, 'examples');
const DRAFT_KEY = 'prevision-de-livraison.brouillon';

const schema = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.json'), 'utf8'));
const validate = new Ajv2020({ allErrors: true, strictTypes: false }).compile(schema);

/** Fichier à choisir dans la fenêtre « Ouvrir » du navigateur. */
interface ChosenFile {
  readonly name: string;
  readonly mimeType: string;
  readonly buffer: Buffer;
}

function exampleFile(name: string): ChosenFile {
  return {
    name,
    mimeType: 'application/json',
    buffer: readFileSync(join(EXAMPLES_DIR, name)),
  };
}

function textFile(name: string, text: string, mimeType = 'application/json'): ChosenFile {
  return { name, mimeType, buffer: Buffer.from(text, 'utf8') };
}

/** Date locale du jour, AAAA-MM-JJ, comme le nom du fichier exporté. */
function today(): string {
  const now = new Date();
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function headerImport(page: Page): Locator {
  return page.locator('app-header').getByRole('button', { name: 'Importer un JSON' });
}

function emptyStateImport(page: Page): Locator {
  return page.getByTestId('empty-state').getByRole('button', { name: 'Importer un JSON' });
}

/** Clique « Importer un JSON » et choisit le fichier dans la fenêtre « Ouvrir ». */
async function importFile(button: Locator, file: ChosenFile): Promise<void> {
  const chooserPromise = button.page().waitForEvent('filechooser');
  await button.click();
  const chooser = await chooserPromise;
  await chooser.setFiles(file);
}

/**
 * Choisit de nouveau un fichier, sans rouvrir la fenêtre « Ouvrir » : sous Playwright, Firefox
 * n'émet pas de second `filechooser` dans la même page. Le champ, vidé après chaque lecture,
 * reçoit le fichier comme après un choix dans la fenêtre.
 */
async function chooseAgain(button: Locator, file: ChosenFile): Promise<void> {
  await button
    .locator('xpath=ancestor::app-import-json[1]')
    .getByTestId('import-json-input')
    .setInputFiles(file);
}

async function loadExample(page: Page): Promise<void> {
  await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
  await expect(backlogRows(page)).toHaveCount(18);
  await expect(page.getByTestId('p85')).toHaveText('6');
}

/** « Exporter » puis « JSON » : rend le téléchargement. */
async function exportJson(page: Page): Promise<Download> {
  const exportButton = page.getByRole('button', { name: 'Exporter', exact: true });
  await exportButton.click();
  await expect(exportButton).toHaveAttribute('aria-expanded', 'true');
  const item = page.getByRole('menuitem', { name: 'JSON — prévision rejouable' });
  await expect(item).toBeFocused();
  const downloadPromise = page.waitForEvent('download');
  await item.click();
  const download = await downloadPromise;
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(exportButton).toHaveAttribute('aria-expanded', 'false');
  return download;
}

async function readDownload(download: Download): Promise<string> {
  return readFileSync(await download.path(), 'utf8');
}

function readDraft(page: Page): Promise<string | null> {
  return page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('E05-REQ-01, 04 : le bandeau propose « Importer un JSON » et « Exporter », l’encart « Importer un JSON »', async ({
  page,
}) => {
  await expect(headerImport(page)).toBeVisible();
  await expect(emptyStateImport(page)).toBeVisible();
  const exportButton = page.getByRole('button', { name: 'Exporter', exact: true });
  await expect(exportButton).toHaveAttribute('aria-haspopup', 'menu');
  await expect(exportButton).toHaveAttribute('aria-expanded', 'false');

  // Le menu propose le JSON puis le PDF ; Échap le ferme et rend le focus au bouton.
  await exportButton.click();
  await expect(page.getByRole('menuitem')).toHaveText([
    'JSON — prévision rejouable',
    'PDF — pour la direction de programme',
  ]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(exportButton).toBeFocused();
  // Un clic ailleurs le ferme aussi.
  await exportButton.click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.locator('h1').click();
  await expect(page.getByRole('menu')).toHaveCount(0);
});

test('E05-REQ-01, 02 : l’export enregistre un fichier daté, valide, avec la date et les tirages', async ({
  page,
}) => {
  await loadExample(page);
  const download = await exportJson(page);
  expect(download.suggestedFilename()).toBe(`prevision-${today()}.json`);
  const file = JSON.parse(await readDownload(download));
  expect(validate(file), JSON.stringify(validate.errors)).toBe(true);
  expect(file.schemaVersion).toBe(9);
  expect(file.exportedAt).toBe(today());
  expect(file.trials).toBe(10000);
  expect(file.seed).toBe(20261208);
  expect(file.userStories).toHaveLength(18);
  expect(file.target).toEqual({ kind: 'mustShould' });
  expect(file.deadline).toBe(5);
  // Le brouillon note la date d'export, pour l'annonce qu'il deviendra (E07-REQ-20).
  await expect.poll(async () => JSON.parse((await readDraft(page))!).exportedAt).toBe(today());
});

test('E05-REQ-06, 07 : le fichier exporté, réimporté, redonne les saisies et les chiffres', async ({
  page,
}) => {
  await loadExample(page);
  await expect.poll(() => textOf(page.getByTestId('gauss-chances'))).toBe('81 %');
  const before = await shownFigures(page);
  expect(before).toMatchObject({
    p85: '6',
    p50: '5 sprints',
    chances: '83 %',
    gaussP85: '6',
    gaussP50: '5 sprints',
    gaussChances: '81 %',
  });
  const exported = await readDownload(await exportJson(page));

  await page.getByRole('button', { name: 'Effacer…' }).click();
  await page.getByTestId('confirm-dialog').getByRole('button', { name: 'Effacer' }).click();
  await expect(page.getByTestId('empty-state')).toBeVisible();

  await importFile(headerImport(page), textFile(`prevision-${today()}.json`, exported));
  await expect(page.getByTestId('import-confirm-dialog').first()).not.toBeVisible();
  await expect(backlogRows(page)).toHaveCount(18);
  await expect(page.locator('#us-title-1')).toHaveValue('Connexion SSO');
  await expect(page.locator('#target-select')).toHaveValue('mustShould');
  await expect(page.locator('#velocity-history')).toHaveValue(
    '28 ; 35 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29',
  );
  await expect(page.getByTestId('deadline-value')).toHaveText('5 sprints');
  await expect(page.getByTestId('hypotheses')).toContainText('Graine 20261208');
  await expect.poll(() => textOf(page.getByTestId('chances'))).toBe('83 %');
  expect(await shownFigures(page)).toEqual(before);
  await expect(page.getByTestId('import-refusal')).toHaveCount(0);

  // Exporté de nouveau, le fichier ne diffère que par sa date d'export.
  const again = JSON.parse(await readDownload(await exportJson(page)));
  expect({ ...again, exportedAt: null }).toEqual({ ...JSON.parse(exported), exportedAt: null });
});

test('E05-REQ-05 : sur une prévision non vide, l’import demande confirmation', async ({ page }) => {
  await loadExample(page);
  const figures = await shownFigures(page);
  const draft = await readDraft(page);
  const dialog = page.locator('app-header').getByTestId('import-confirm-dialog');

  await importFile(headerImport(page), exampleFile('valide-v2-brouillon.json'));
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Remplacer la prévision en cours ?');
  await dialog.getByRole('button', { name: 'Annuler' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(headerImport(page)).toBeFocused();
  await expect(backlogRows(page)).toHaveCount(18);
  expect(await shownFigures(page)).toEqual(figures);
  expect(await readDraft(page)).toBe(draft);

  // Le même fichier, choisi de nouveau, est relu ; « Remplacer » le charge.
  await chooseAgain(headerImport(page), exampleFile('valide-v2-brouillon.json'));
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Remplacer' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(backlogRows(page)).toHaveCount(2);
  await expect(page.locator('#us-title-2')).toHaveValue('Application mobile');
  await expect(page.getByTestId('deadline-value')).toHaveText('20 sprints');
});

test('E05-REQ-04 : sur un écran vide, l’import remplace sans confirmation, depuis l’encart', async ({
  page,
}) => {
  await importFile(emptyStateImport(page), exampleFile('valide-v2-export.json'));
  await expect(backlogRows(page)).toHaveCount(4);
  await expect(page.getByTestId('import-confirm-dialog')).toHaveCount(1);
  await expect(page.getByTestId('import-confirm-dialog')).not.toBeVisible();
  await expect(page.locator('#target-select')).toHaveValue('mustShould');
});

test('E05-REQ-08 : un fichier qui n’est pas du JSON est refusé, rien ne change', async ({
  page,
}) => {
  await loadExample(page);
  const figures = await shownFigures(page);
  const draft = await readDraft(page);
  const notJson = textFile('backlog.txt', 'Titre;Points;Priorité\nLogin;3;M', 'text/plain');

  await importFile(headerImport(page), notJson);
  const refusal = page.getByTestId('import-refusal');
  await expect(refusal).toHaveText("Fichier refusé : ce n'est pas du JSON.");
  await expect(refusal).toHaveAttribute('role', 'alert');
  await expect(page.getByTestId('import-confirm-dialog').first()).not.toBeVisible();
  expect(await shownFigures(page)).toEqual(figures);
  expect(await readDraft(page)).toBe(draft);

  // Le même fichier, choisi de nouveau, est relu et refusé de nouveau ; le message reste jusqu'au
  // prochain changement de la Prévision.
  await refusal.evaluate((element) => element.setAttribute('data-first', ''));
  await chooseAgain(headerImport(page), notJson);
  await expect(refusal).toHaveText("Fichier refusé : ce n'est pas du JSON.");
  // L'alerte est recréée, donc annoncée de nouveau : ce n'est plus le même élément.
  await expect(refusal).not.toHaveAttribute('data-first', '');
  await page.locator('#deadline').press('ArrowRight');
  await expect(refusal).toHaveCount(0);
});

const INVALID_EXAMPLES = readdirSync(EXAMPLES_DIR).filter((name) => name.startsWith('invalide-'));
const INVALID_REASONS: Record<string, string> = {
  'invalide-cible-hors-technique.json': 'cible « mvp » hors de la technique',
  'invalide-echeance-hors-bornes.json': "l'échéance doit être un entier de 2 à 20 sprints",
  'invalide-graine-manquante.json': 'champ « seed » manquant',
  'invalide-note-max-manquante.json': 'la note maximale de la cible doit être un entier de 1 à 100',
  'invalide-points-nombre.json': 'US 1 : titre, points et priorité doivent être du texte',
  'invalide-version-inconnue.json': "il vient d'une version plus récente de l'outil (version 99)",
  'invalide-version-plus-recente.json':
    "il vient d'une version plus récente de l'outil (version 10)",
  'invalide-v2-tirages.json': 'le nombre de tirages doit être 10 000',
  'invalide-v2-date-export.json': "la date de l'export doit être une date AAAA-MM-JJ ou null",
  'invalide-v3-run-hors-bornes.json': 'le run au départ doit valoir de 0 à 30 %, par pas de 5 %',
  'invalide-v4-cible-jira-inconnue.json': 'cible « upToBlocking » hors de la technique',
  'invalide-v4-mvp.json': 'technique de priorisation inconnue',
  'invalide-v5-equipe-hors-bornes.json':
    'les développeurs à venir doivent être un nombre entier de 0 à 30',
  'invalide-v5-goulot-inconnu.json': 'goulot « chefs » inconnu',
  'invalide-v5-sprint-hors-bornes.json':
    'le sprint du changement doit être un nombre entier de 1 à 12',
  'invalide-v6-annonce-abimee.json':
    'annonce : le run au départ doit valoir de 0 à 30 %, par pas de 5 %',
  'invalide-v6-annonce-imbriquee.json': "annonce : une annonce ne peut pas contenir d'annonce",
  'invalide-v8-run-nombre.json':
    'sprint 7 : le nom doit être du texte, et la part de run du texte ou null',
  'invalide-v9-feedback-sans-sprint.json':
    'US 12 : la marque de feedback doit valoir true ou false, et une US marquée doit être rattachée à un sprint fini, de numéro 1 ou plus',
};

test('E05-REQ-08, 09, INV-9 : chaque exemple invalide du contrat est refusé avec sa raison', async ({
  page,
}) => {
  expect(INVALID_EXAMPLES.sort()).toEqual(Object.keys(INVALID_REASONS).sort());
  await loadExample(page);
  const figures = await shownFigures(page);
  const draft = await readDraft(page);
  const refusal = page.getByTestId('import-refusal');

  for (const [index, name] of INVALID_EXAMPLES.entries()) {
    const choose = index === 0 ? importFile : chooseAgain;
    await choose(headerImport(page), exampleFile(name));
    await expect(refusal, name).toHaveText(`Fichier refusé : ${INVALID_REASONS[name]}.`);
    await expect(page.getByTestId('import-confirm-dialog').first()).not.toBeVisible();
    expect(await shownFigures(page), name).toEqual(figures);
    expect(await readDraft(page), name).toBe(draft);
  }
});

test('E05-REQ-10, INV-10 : un fichier v1 est converti en v9 et accepté', async ({ page }) => {
  await importFile(headerImport(page), exampleFile('valide-moscow.json'));
  await expect(backlogRows(page)).toHaveCount(4);
  await expect(page.getByTestId('import-refusal')).toHaveCount(0);
  await expect(page.locator('#target-select')).toHaveValue('mustShould');
  await expect(page.locator('#velocity-history')).toHaveValue('28 ; 35 ; 22 ; abc ; 31');
  await expect(page.getByTestId('deadline-value')).toHaveText('6 sprints');
  const draft = JSON.parse((await readDraft(page))!);
  expect(draft).toMatchObject({
    schemaVersion: 9,
    trials: 10000,
    exportedAt: null,
    seed: 20261208,
    runStartPercent: 0,
    runEndPercent: 0,
    feedbackPerReview: 0,
    sprintsWithoutDelivery: 0,
    announcement: null,
  });
  expect(draft.userStories.every((story: { done: boolean }) => story.done === false)).toBe(true);
  expect(validate(draft), JSON.stringify(validate.errors)).toBe(true);
});

test('E08-REQ-08, E04-REQ-23, INV-8 : une prévision Prio Jira v4 s’ouvre en v9, équipe par défaut, et revient à l’identique', async ({
  page,
}) => {
  await importFile(headerImport(page), exampleFile('valide-v4-jira.json'));
  await expect(backlogRows(page)).toHaveCount(6);
  await expect(page.getByLabel('Technique de priorisation')).toHaveValue('jira');
  await expect(page.locator('#target-select')).toHaveValue('upToMedium');
  await expect(page.locator('#us-priority-2')).toHaveValue('Haute');
  // La priorité inconnue reste, en rouge, avec sa raison (E08-REQ-04, INV-11).
  await expect(page.locator('#us-priority-6')).toHaveClass(/cell-invalid/);
  await expect(page.getByTestId('ignored-stories')).toContainText(
    'US 6 : priorité « Bloquante » non reconnue',
  );
  await expect(page.getByTestId('p85')).not.toBeEmpty();
  const figures = await shownFigures(page);

  const file = JSON.parse(await readDownload(await exportJson(page)));
  expect(validate(file), JSON.stringify(validate.errors)).toBe(true);
  const original = JSON.parse(readFileSync(join(EXAMPLES_DIR, 'valide-v4-jira.json'), 'utf8'));
  expect(file).toEqual({
    ...original,
    schemaVersion: 9,
    exportedAt: today(),
    userStories: original.userStories.map((story: object) => ({
      ...story,
      done: false,
      actualPoints: null,
      feedback: false,
      addedAfterSprint: null,
    })),
    team: {
      developersBefore: 4,
      testersBefore: 1,
      developersAfter: 4,
      testersAfter: 1,
      bottleneck: 'balanced',
      changeSprint: 1,
    },
    sprintsWithoutDelivery: 0,
    sprintDetails: [],
    announcement: null,
  });

  await page.getByRole('button', { name: 'Effacer…' }).click();
  await page.getByTestId('confirm-dialog').getByRole('button', { name: 'Effacer' }).click();
  await importFile(headerImport(page), textFile('prevision.json', JSON.stringify(file)));
  await expect(backlogRows(page)).toHaveCount(6);
  await expect(page.getByTestId('draft-notice')).toHaveCount(0);
  expect(await shownFigures(page)).toEqual(figures);
});

test('E08-REQ-09 à 11, INV-10 : un fichier v3 en MVP s’ouvre en MoSCoW, « Les Must », avec le message', async ({
  page,
}) => {
  await loadExample(page);
  await importFile(headerImport(page), exampleFile('valide-v3-mvp.json'));
  await page
    .locator('app-header')
    .getByTestId('import-confirm-dialog')
    .getByRole('button', { name: 'Remplacer' })
    .click();
  await expect(backlogRows(page)).toHaveCount(6);
  await expect(page.getByLabel('Technique de priorisation')).toHaveValue('moscow');
  await expect(page.locator('#target-select')).toHaveValue('must');
  await expect(page.locator('#us-priority-1')).toHaveValue('M');
  await expect(page.locator('#us-priority-4')).toHaveValue('W');
  await expect(page.locator('#us-priority-6')).toHaveClass(/cell-invalid/);
  const notice = page.getByTestId('draft-notice');
  await expect(notice).toHaveText(
    "Cette prévision était en MVP : elle s'ouvre en MoSCoW, « Oui » devenu Must et « Non » devenu Won't, et la cible « Le MVP » devenue « Les Must ». Les chiffres ne changent pas.",
  );
  // Chiffres de l'ancienne cible « Le MVP » (relevés avant la v4, contract-examples.spec.ts).
  await expect(page.getByTestId('p50')).toHaveText('1 sprint');
  await expect(page.getByTestId('p85')).toHaveText('2');
  const draft = JSON.parse((await readDraft(page))!);
  expect(draft).toMatchObject({ schemaVersion: 9, technique: 'moscow', target: { kind: 'must' } });
  expect(validate(draft), JSON.stringify(validate.errors)).toBe(true);

  // La première saisie efface le message.
  await page.locator('#deadline').press('ArrowRight');
  await expect(notice).toHaveCount(0);
});

test('E08-REQ-07, 12 : un fichier v3 en Note s’ouvre en Points Jira, mêmes notes', async ({
  page,
}) => {
  await importFile(headerImport(page), exampleFile('valide-v3-note.json'));
  await expect(backlogRows(page)).toHaveCount(4);
  await expect(page.getByLabel('Technique de priorisation')).toHaveValue('note');
  await expect(page.locator('#us-priority-2')).toHaveValue('20');
  await expect(page.locator('#note-max')).toHaveValue('30');
  await expect(page.getByTestId('draft-notice')).toHaveCount(0);
  await expect(page.getByTestId('p85')).toHaveText('2');
});

test('E05-REQ-03, INV-12 : export puis import sans aucune requête hors de l’origine', async ({
  page,
  baseURL,
}) => {
  const origin = new URL(baseURL!).origin;
  const outside: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(origin + '/') && !url.startsWith('data:') && !url.startsWith('blob:')) {
      outside.push(url);
    }
  });
  await loadExample(page);
  const exported = await readDownload(await exportJson(page));
  await importFile(headerImport(page), textFile('prevision.json', exported));
  await page
    .locator('app-header')
    .getByTestId('import-confirm-dialog')
    .getByRole('button', { name: 'Remplacer' })
    .click();
  await expect(page.getByTestId('p85')).toHaveText('6');
  expect(outside).toEqual([]);
});
