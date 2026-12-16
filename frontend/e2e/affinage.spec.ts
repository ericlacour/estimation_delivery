import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Locator, Page, expect, test } from '@playwright/test';
import Ajv2020 from 'ajv/dist/2020';
import { backlogRows, openTracking, pasteMore, readDraft, shownFigures, textOf } from './helpers';

/**
 * Story 7.1 (E07) : le PO coche les US réalisées ; la Prévision d'avant la première marque est
 * gardée entière comme annonce ; la prévision porte sur le reste à faire, run recalé ; le JSON v9
 * fait l'aller-retour ; un JSON v5 s'ouvre converti, sans annonce ni US cochée.
 */

// Les tests partent du dossier `frontend/`.
const CONTRACT_DIR = resolve(process.cwd(), '..', 'contract');
const EXAMPLES_DIR = join(CONTRACT_DIR, 'examples');

const schema = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.json'), 'utf8'));
const validate = new Ajv2020({ allErrors: true, strictTypes: false }).compile(schema);

/**
 * `valide-v6-affinee.json` avant l'affinage : cible Must de 120 points, aucune US cochée, sans
 * annonce, exporté le 2026-12-10. US 1 à 3 : 8 + 13 + 13 = 34 points de la cible ; US 6 : un
 * Should de 8 points, hors de la cible.
 */
function announcedFile(): string {
  const refined = JSON.parse(readFileSync(join(EXAMPLES_DIR, 'valide-v6-affinee.json'), 'utf8'));
  return JSON.stringify({
    ...refined,
    exportedAt: '2026-12-10',
    userStories: refined.userStories.map((story: object) => ({ ...story, done: false })),
    announcement: null,
  });
}

function headerImport(page: Page): Locator {
  return page.locator('app-header').getByRole('button', { name: 'Importer un JSON' });
}

/**
 * Clique « Importer un JSON », choisit le fichier dans la fenêtre « Ouvrir », puis ouvre l'onglet
 * « Suivi », où se cochent les US.
 */
async function importText(page: Page, name: string, text: string): Promise<void> {
  const chooserPromise = page.waitForEvent('filechooser');
  await headerImport(page).click();
  await (
    await chooserPromise
  ).setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text, 'utf8') });
  // L'import choisit lui-même l'onglet : attendre qu'il soit fini avant d'ouvrir « Suivi ».
  await expect(backlogRows(page)).not.toHaveCount(0);
  await openTracking(page);
}

/** Ouvre la Prévision annoncée, sur une page vide. */
async function openAnnounced(page: Page): Promise<void> {
  await importText(page, 'prevision-2026-12-10.json', announcedFile());
  await expect(backlogRows(page)).toHaveCount(12);
  await expect(page.getByTestId('p85')).not.toBeEmpty();
}

function doneBox(page: Page, number: number): Locator {
  return page.getByRole('checkbox', { name: `US ${number} réalisée`, exact: true });
}

async function markDone(page: Page, ...numbers: number[]): Promise<void> {
  for (const number of numbers) {
    await doneBox(page, number).check();
  }
}

/** Chiffre clé et détail du résumé de la cible. */
async function targetSummary(page: Page): Promise<string> {
  return textOf(page.getByTestId('target-summary'));
}

async function exportJson(page: Page): Promise<string> {
  await page.getByRole('button', { name: 'Exporter', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'JSON — prévision rejouable' }).click();
  return readFileSync(await (await downloadPromise).path(), 'utf8');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('E07-REQ-04 : cocher l’US 5 la barre et l’estompe, à sa place ; la ligne reste cochée en Prio Jira', async ({
  page,
}) => {
  await openAnnounced(page);
  await expect(page.locator('.backlog-table thead th').first()).toHaveText('✓Réalisée');
  await expect(doneBox(page, 5)).not.toBeChecked();
  await markDone(page, 5);
  await expect(doneBox(page, 5)).toBeChecked();
  const row = backlogRows(page).nth(4);
  await expect(row).toHaveAttribute('data-us', '5');
  await expect(row).toHaveClass(/\bdone\b/);
  await expect(row.locator('#us-title-5')).toHaveValue('Mot de passe oublié');
  await expect(row.locator('#us-title-5')).toHaveCSS('text-decoration-line', 'line-through');
  await expect(row.locator('#us-title-5')).toHaveCSS('color', 'rgb(138, 122, 127)');
  // Filet de la cible au bord gauche de la ligne, passé en sable ; hors cible, aucun filet.
  await expect(row.locator('td.row-done')).toHaveCSS(
    'box-shadow',
    'rgb(200, 179, 159) 3px 0px 0px 0px inset',
  );
  await expect(row.locator('.row-number')).toHaveCSS('box-shadow', 'none');
  await expect(page.locator('.card-subtitle').first()).toContainText(
    'en gras, les US de la cible livrée · barrées, les US réalisées',
  );
  await expect(page.getByTestId('done-hint')).toHaveText(
    'Cochez une US quand elle est finie. Une US livrée en partie ne se coche pas : elle compte quand elle est finie. « Réel » réestime une US ; vide, elle revaut ses points estimés. Une US ajoutée après un sprint fini peut venir du feedback : cochez-le sous son titre.',
  );

  await page.getByLabel('Technique de priorisation').selectOption({ label: 'Prio Jira' });
  await expect(doneBox(page, 5)).toBeChecked();
  await expect(backlogRows(page).nth(4)).toHaveClass(/\bdone\b/);
  await page.getByLabel('Technique de priorisation').selectOption({ label: 'MoSCoW' });
  await expect(doneBox(page, 5)).toBeChecked();
  for (const number of [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12]) {
    await expect(doneBox(page, number)).not.toBeChecked();
  }
});

test('E07-REQ-05, 34, 27 : le reste à faire suit les marques ; la prévision change ; le run est recalé', async ({
  page,
}) => {
  await openAnnounced(page);
  await expect.poll(() => targetSummary(page)).toContain('120 points');
  await expect
    .poll(() => textOf(page.getByTestId('hazards-summary')))
    .toBe('Run 10 % → 30 % · Feedback 1 US par sprint');
  const announced = await shownFigures(page);

  await markDone(page, 1, 2, 3);
  await expect
    .poll(() => targetSummary(page))
    .toBe('86 points restants sur 120 · 3 US réalisées (34 points)');
  // Run recalé sur 34 / 120 points : 28 % d'avancement (AD-16).
  await expect
    .poll(() => textOf(page.getByTestId('hazards-summary')))
    .toBe("Run 10 % → 30 % · recalé à 28 % d'avancement · Feedback 1 US par sprint");
  await expect.poll(async () => (await shownFigures(page))['p85']).not.toBe(announced['p85']);

  await doneBox(page, 1).uncheck();
  await expect
    .poll(() => targetSummary(page))
    .toBe('94 points restants sur 120 · 2 US réalisées (26 points)');

  // Un Should de 8 points coché : barré, sans changer la cible ni son reste à faire. Gauss, sur
  // les seuls points restants de la cible, ne bouge pas ; Monte Carlo peut changer, la part de
  // feedback de la cible se comptant sur les US non cochées (E07-REQ-38).
  const gaussBefore = await textOf(page.getByTestId('gauss'));
  await markDone(page, 6);
  await expect(backlogRows(page).nth(5)).toHaveClass(/\bdone\b/);
  await expect
    .poll(() => targetSummary(page))
    .toBe('94 points restants sur 120 · 2 US réalisées (26 points)');
  expect(await textOf(page.getByTestId('gauss'))).toBe(gaussBefore);
  const before = await shownFigures(page);

  // Liste repliée : le rappel compte toutes les US réalisées, et le reste à faire de la cible.
  const toggle = page.getByTestId('backlog-list-toggle');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByTestId('backlog-recap')).toHaveText(
    '12 US · 3 réalisées (34 points) · 94 points restants dans la cible',
  );
  expect(await shownFigures(page)).toEqual(before);
  await toggle.click();
  await expect(page.getByTestId('backlog-recap')).toHaveCount(0);
});

test('E07-REQ-18 : les US ajoutées ou collées arrivent non cochées ; le reste à faire augmente', async ({
  page,
}) => {
  await openAnnounced(page);
  await markDone(page, 1, 2, 3);
  await expect.poll(() => targetSummary(page)).toContain('86 points restants');

  await page.getByRole('button', { name: '+ Ajouter une US' }).click();
  await expect(backlogRows(page)).toHaveCount(13);
  await expect(doneBox(page, 13)).not.toBeChecked();

  await pasteMore(page, 'Paiement fractionné\t8\tMust', 'Ajouter à la fin');
  await expect(backlogRows(page)).toHaveCount(14);
  await expect(doneBox(page, 14)).not.toBeChecked();
  await expect
    .poll(() => targetSummary(page))
    .toBe('94 points restants sur 128 · 3 US réalisées (34 points)');
});

test('E07-REQ-06 : toutes les US de la cible cochées, « Cible livrée », sans cartes ni graphique', async ({
  page,
}) => {
  await openAnnounced(page);
  await markDone(page, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11);
  await expect
    .poll(() => targetSummary(page))
    .toBe('Cible livrée 120 points sur 120 · 10 US réalisées');
  await expect(page.getByTestId('target-delivered')).toContainText('Cible livrée');
  await expect(page.getByTestId('monte-carlo')).toHaveCount(0);
  await expect(page.getByTestId('gauss')).toHaveCount(0);
  await expect(page.locator('.forecast-card canvas')).toHaveCount(0);
  await expect(page.getByTestId('empty-state')).toHaveCount(0);
  // Le tableau des cibles reste : la cible livrée n'a plus de reste, la suivante garde sa prévision.
  await expect(page.getByTestId('comparison')).toBeVisible();
  await expect(page.getByTestId('comparison')).toContainText('0 point restant');
  await expect(page.getByTestId('hazards-summary')).not.toContainText('recalé');

  // Une US décochée : la prévision revient.
  await doneBox(page, 11).uncheck();
  await expect(page.getByTestId('target-delivered')).toHaveCount(0);
  await expect(page.getByTestId('p85')).not.toBeEmpty();
  await expect.poll(() => targetSummary(page)).toContain('5 points restants');
});

test('E07-REQ-14, 15, 24 : la Prévision affinée part en JSON v9 avec l’annonce entière, et revient à l’identique', async ({
  page,
}) => {
  await openAnnounced(page);
  await markDone(page, 1, 2, 3);
  await expect.poll(() => targetSummary(page)).toContain('86 points restants');
  const figures = await shownFigures(page);

  const exported = await exportJson(page);
  const file = JSON.parse(exported);
  expect(validate(file), JSON.stringify(validate.errors)).toBe(true);
  expect(file.schemaVersion).toBe(9);
  expect(
    file.userStories.every((story: { actualPoints: unknown }) => story.actualPoints === null),
  ).toBe(true);
  expect(file.userStories.map((story: { done: boolean }) => story.done)).toEqual([
    true,
    true,
    true,
    ...Array(9).fill(false),
  ]);
  expect(file.sprintsWithoutDelivery).toBe(0);
  // L'annonce : la Prévision d'avant la première marque, avec sa date d'export à elle.
  expect(file.announcement).toMatchObject({
    schemaVersion: 9,
    exportedAt: '2026-12-10',
    trials: 10000,
    seed: 20261215,
    runStartPercent: 10,
    runEndPercent: 30,
    feedbackPerReview: 1,
    sprintsWithoutDelivery: 0,
  });
  expect(file.announcement).not.toHaveProperty('announcement');
  expect(file.announcement.announcedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(
    file.announcement.userStories.every((story: { done: boolean }) => story.done === false),
  ).toBe(true);

  await page.getByRole('button', { name: 'Effacer…' }).click();
  await page.getByTestId('confirm-dialog').getByRole('button', { name: 'Effacer' }).click();
  await expect(page.getByTestId('empty-state')).toBeVisible();

  await importText(page, 'prevision-affinee.json', exported);
  await expect(backlogRows(page)).toHaveCount(12);
  await expect(page.getByTestId('import-refusal')).toHaveCount(0);
  for (const number of [1, 2, 3]) {
    await expect(doneBox(page, number)).toBeChecked();
  }
  await expect(doneBox(page, 4)).not.toBeChecked();
  await expect.poll(() => targetSummary(page)).toContain('86 points restants');
  expect(await shownFigures(page)).toEqual(figures);

  // Réexporté sans changement, le fichier ne diffère que par sa date d'export.
  const again = JSON.parse(await exportJson(page));
  expect({ ...again, exportedAt: null }).toEqual({ ...file, exportedAt: null });
});

test('E07-REQ-23 : affinée puis rechargée, la page redonne les marques, l’annonce et la prévision', async ({
  page,
}) => {
  await openAnnounced(page);
  await markDone(page, 1, 2);
  await expect.poll(() => targetSummary(page)).toContain('99 points restants');
  const figures = await shownFigures(page);
  await expect.poll(async () => JSON.parse((await readDraft(page))!).announcement).not.toBeNull();
  const draft = JSON.parse((await readDraft(page))!);
  expect(draft.exportedAt).toBeNull();
  expect(draft.announcement.exportedAt).toBe('2026-12-10');

  await page.reload();
  await expect(backlogRows(page)).toHaveCount(12);
  await expect(doneBox(page, 1)).toBeChecked();
  await expect(doneBox(page, 2)).toBeChecked();
  await expect(doneBox(page, 3)).not.toBeChecked();
  await expect.poll(() => targetSummary(page)).toContain('99 points restants');
  expect(await shownFigures(page)).toEqual(figures);
  expect(JSON.parse((await readDraft(page))!)).toEqual(draft);
});

test('E07-REQ-16 : un JSON v5 s’ouvre sans annonce ni US cochée, sans message, avec ses chiffres', async ({
  page,
}) => {
  await importText(
    page,
    'valide-v5-equipe.json',
    readFileSync(join(EXAMPLES_DIR, 'valide-v5-equipe.json'), 'utf8'),
  );
  await expect(page.getByTestId('import-refusal')).toHaveCount(0);
  await expect(page.getByTestId('draft-notice')).toHaveCount(0);
  const count = await backlogRows(page).count();
  expect(count).toBeGreaterThan(0);
  for (let number = 1; number <= count; number++) {
    await expect(doneBox(page, number)).not.toBeChecked();
  }
  // Chiffres relevés avant le format v6 (contract-examples.spec.ts).
  await expect(page.getByTestId('p85')).toHaveText('2');
  await expect(page.getByTestId('p50')).toHaveText('1 sprint');
  await expect(page.locator('.card-subtitle').first()).not.toContainText('barrées');
  await expect
    .poll(async () => JSON.parse((await readDraft(page))!))
    .toMatchObject({ schemaVersion: 9, sprintsWithoutDelivery: 0, announcement: null });
});

test('E07-REQ-16 : un JSON v2 s’ouvre lui aussi sans annonce ni US cochée, sans message, avec ses chiffres', async ({
  page,
}) => {
  await importText(
    page,
    'valide-v2-export.json',
    readFileSync(join(EXAMPLES_DIR, 'valide-v2-export.json'), 'utf8'),
  );
  await expect(page.getByTestId('import-refusal')).toHaveCount(0);
  await expect(page.getByTestId('draft-notice')).toHaveCount(0);
  await expect(backlogRows(page)).toHaveCount(4);
  for (const number of [1, 2, 3, 4]) {
    await expect(doneBox(page, number)).not.toBeChecked();
  }
  // Chiffres relevés avant le format v6 (contract-examples.spec.ts, BEFORE_V4).
  await expect(page.getByTestId('p85')).toHaveText('1');
  await expect(page.getByTestId('p50')).toHaveText('1 sprint');
  await expect
    .poll(async () => JSON.parse((await readDraft(page))!))
    .toMatchObject({ schemaVersion: 9, sprintsWithoutDelivery: 0, announcement: null });
});

test('E07-REQ-38 : l’aide donne la part de feedback sur les US non cochées, comme le calcul', async ({
  page,
}) => {
  await openAnnounced(page);
  // 12 US valides, cible Must de 10 US ; US 1 à 3 cochées : 7 US de la cible sur 9 non cochées.
  await markDone(page, 1, 2, 3);
  await expect.poll(() => targetSummary(page)).toContain('86 points restants');
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  const help = page.getByTestId('help-dialog');
  await expect(help).toBeVisible();
  await expect(help.getByTestId('help-feedback')).toContainText(
    'Chacune entre dans la cible avec 77 % de chances',
  );
});
