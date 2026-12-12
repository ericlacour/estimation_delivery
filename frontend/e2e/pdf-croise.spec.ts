/**
 * Parcours qui croisent deux stories de l'epic E05 (rétrospective, constat V4) : PDF d'une
 * prévision réimportée (5.1 × 5.3), import avec un brouillon plus récent gardé (5.2 × 5.1), et
 * ligne du N saisi, que le JSON ne redonne pas.
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Download, Locator, Page, expect, test } from '@playwright/test';
import {
  DRAFT_KEY,
  backlogRows,
  comparisonRows,
  downloadBytes,
  frenchDay,
  isoDay,
  loadExample,
  openPdfDialog,
  pasteBacklog,
  readDraft,
  readPdf,
  savePdf,
  textOf,
  typeHistory,
} from './helpers';

// Les tests partent du dossier `frontend/`.
const EXAMPLES_DIR = join(resolve(process.cwd(), '..', 'contract'), 'examples');
/** Brouillon d'une version plus récente de l'outil, avec un champ que cette version ignore. */
const NEWER_DRAFT = '{"schemaVersion":9,"futur":{"champ":[1,2,3]}}';

/** Fichier à choisir dans la fenêtre « Ouvrir » du navigateur. */
interface ChosenFile {
  readonly name: string;
  readonly mimeType: string;
  readonly buffer: Buffer;
}

function exampleFile(name: string): ChosenFile {
  return { name, mimeType: 'application/json', buffer: readFileSync(join(EXAMPLES_DIR, name)) };
}

function headerImport(page: Page): Locator {
  return page.locator('app-header').getByRole('button', { name: 'Importer un JSON' });
}

/** Clique « Importer un JSON » et choisit le fichier dans la fenêtre « Ouvrir ». */
async function importFile(page: Page, file: ChosenFile): Promise<void> {
  const chooserPromise = page.waitForEvent('filechooser');
  await headerImport(page).click();
  await (await chooserPromise).setFiles(file);
}

/** « Exporter » puis « JSON » : rend le fichier exporté. */
async function exportJson(page: Page): Promise<ChosenFile & { download: Download }> {
  await page.getByRole('button', { name: 'Exporter', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'JSON — prévision rejouable' }).click();
  const download = await downloadPromise;
  return {
    name: download.suggestedFilename(),
    mimeType: 'application/json',
    buffer: await downloadBytes(download),
    download,
  };
}

/** « Nouvelle prévision » puis « Effacer » : écran vide. */
async function erase(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Nouvelle prévision' }).click();
  await page.getByTestId('confirm-dialog').getByRole('button', { name: 'Effacer' }).click();
  await expect(page.getByTestId('empty-state')).toBeVisible();
}

/** Écrit le brouillon dans le stockage local, puis recharge la page. */
async function reloadWithDraft(page: Page, draft: string): Promise<void> {
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [DRAFT_KEY, draft]);
  await page.reload();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('INV-7 : le PDF d’une prévision exportée puis réimportée a le même texte', async ({
  page,
}) => {
  await loadExample(page);
  await expect.poll(() => textOf(page.getByTestId('gauss-chances'))).toBe('81 %');
  await openPdfDialog(page);
  const before = await readPdf(await savePdf(page, 'Équipe Atlas'));
  const exported = await exportJson(page);

  await erase(page);
  await importFile(page, exported);
  await expect(backlogRows(page)).toHaveCount(18);
  await expect.poll(() => textOf(page.getByTestId('gauss-chances'))).toBe('81 %');

  await openPdfDialog(page);
  const after = await readPdf(await savePdf(page, 'Équipe Atlas'));
  expect(after).toEqual(before);
});

test('REQ-13 : le PDF d’un JSON d’un autre jour porte la date du jour de l’export PDF', async ({
  page,
}) => {
  const exportDay = new Date(2026, 2, 14, 10, 0);
  const nextDay = new Date(2026, 2, 15, 9, 0);
  await page.clock.setFixedTime(exportDay);
  await loadExample(page);
  const exported = await exportJson(page);
  expect(exported.name).toBe(`prevision-${isoDay(exportDay)}.json`);
  expect(JSON.parse(exported.buffer.toString('utf8')).exportedAt).toBe(isoDay(exportDay));

  await page.clock.setFixedTime(nextDay);
  await erase(page);
  await importFile(page, exported);
  await expect(page.getByTestId('p85')).toHaveText('6');

  await openPdfDialog(page);
  const download = await savePdf(page, '');
  expect(download.suggestedFilename()).toBe(`prevision-${isoDay(nextDay)}.pdf`);
  const { pages } = await readPdf(download);
  expect(pages[0]).toContain(`Prévision du ${frenchDay(nextDay)}`);
  expect(pages[0]).toContain(`Date de la prévision : ${frenchDay(nextDay)}`);
  expect(pages.join(' ')).not.toContain(frenchDay(exportDay));
});

test('REQ-14, REQ-15 : l’écran garde la ligne du N saisi, la comparaison du PDF ne l’a pas', async ({
  page,
}) => {
  await pasteBacklog(page, 'A;3;5\nB;5;7\nC;8;30\nD;5;80');
  await typeHistory(page, '10;10;10');
  await page.getByRole('button', { name: 'Prio Points', exact: true }).click();
  const noteMax = page.locator('#note-max');
  await noteMax.fill('7');
  await noteMax.press('Tab');
  await expect(comparisonRows(page).nth(0)).toContainText('Les notes de 1 à 7');
  // « Notes 1 à 10 » choisie : l'écran garde la ligne « 1 à 7 » (REQ-15).
  await comparisonRows(page).nth(1).click();
  await expect(noteMax).toHaveValue('10');
  await expect(comparisonRows(page)).toHaveCount(5);
  await expect(comparisonRows(page).nth(0)).toContainText('Les notes de 1 à 7');

  await openPdfDialog(page);
  const { pages } = await readPdf(await savePdf(page, ''));
  const detail = pages.slice(1).join(' ');
  expect(detail).toContain('Notes Points P85 Monte Carlo Chances Monte Carlo Chances Gauss');
  expect(detail).toContain('Les notes de 1 à 10');
  expect(detail).toContain('Les notes de 1 à 25');
  expect(detail).toContain('Les notes de 1 à 50');
  expect(detail).not.toContain('Les notes de 1 à 7 ');
});

test('E05-REQ-13 : un brouillon plus récent gardé est remplacé par un import valide', async ({
  page,
}) => {
  await reloadWithDraft(page, NEWER_DRAFT);
  const notice = page.getByTestId('draft-notice');
  await expect(notice).toBeVisible();
  expect(await readDraft(page)).toBe(NEWER_DRAFT);

  await importFile(page, exampleFile('valide-moscow.json'));
  await expect(backlogRows(page)).toHaveCount(4);
  await expect(notice).toHaveCount(0);
  await expect.poll(() => readDraft(page)).not.toBe(NEWER_DRAFT);
  expect(JSON.parse((await readDraft(page))!)).toMatchObject({ schemaVersion: 4 });
});

test('INV-9 : un import refusé laisse le brouillon plus récent intact, octet pour octet', async ({
  page,
}) => {
  await reloadWithDraft(page, NEWER_DRAFT);
  await expect(page.getByTestId('draft-notice')).toBeVisible();

  await importFile(page, exampleFile('invalide-v2-tirages.json'));
  await expect(page.getByTestId('import-refusal')).toBeVisible();
  await expect(page.getByTestId('draft-notice')).toBeVisible();
  await expect(page.getByTestId('empty-state')).toBeVisible();
  expect(await readDraft(page)).toBe(NEWER_DRAFT);
  await page.reload();
  expect(await readDraft(page)).toBe(NEWER_DRAFT);
});

test('INV-10 : l’exemple v1 du contrat, importé, donne un PDF qui signale le calcul partiel', async ({
  page,
}) => {
  await importFile(page, exampleFile('valide-moscow.json'));
  await expect(backlogRows(page)).toHaveCount(4);
  await expect(page.getByTestId('p85')).not.toBeEmpty();

  await openPdfDialog(page);
  const download = await savePdf(page, 'Équipe Atlas');
  expect(download.suggestedFilename()).toBe(`prevision-${isoDay()}.pdf`);
  const { pages } = await readPdf(download);
  expect(pages[0]).toContain('Calculé sans 1 US et 1 sprint invalides : voir le détail page 2.');
  expect(pages[1]).toMatch(/Saisies ignorées Saisie Raison US 3 .* Sprint 4 /);
});
