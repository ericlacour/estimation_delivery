import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Page, expect, test } from '@playwright/test';
import {
  downloadBytes,
  loadExample,
  openPdfDialog,
  openTracking,
  savePdf,
  textOf,
} from './helpers';
import { pdfPages } from './pdf-text';
import { addSprints, addStory, importText, markDone, withoutDelivery } from './refined-helpers';

/**
 * Feedback observé (E09-REQ-05 à 11, 17, 23) : une US ajoutée après un sprint fini se marque « vient
 * du feedback » ; « Suivi » compare le feedback observé à l'hypothèse et donne le hors cible à part.
 */

// Les tests partent du dossier `frontend/`.
const EXAMPLES_DIR = join(resolve(process.cwd(), '..', 'contract'), 'examples');

function markOf(page: Page, number: number) {
  return page.getByRole('checkbox', { name: `US ${number} vient du feedback`, exact: true });
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('E09-REQ-05, 06 : la case est proposée à toute US dès un sprint fini, et rattache l’US', async ({
  page,
}) => {
  await loadExample(page);
  await openTracking(page);
  await markDone(page, 1);
  await addStory(page, 'Ajoutée avant', '5', 'M');
  await expect(page.getByRole('checkbox', { name: /vient du feedback/ })).toHaveCount(0);

  const stories = await page.locator('.backlog-table tbody tr').count();
  await addSprints(page, '26');
  // Toute US, même là avant le sprint fini (choix du PO du 2026-12-18).
  await expect(page.getByRole('checkbox', { name: /vient du feedback/ })).toHaveCount(stories);
  await addStory(page, 'Née de la revue', '8', 'M');
  await withoutDelivery(page, 1);
  await addStory(page, 'Née de la revue suivante', '5', 'S');
  await expect(page.getByRole('checkbox', { name: /vient du feedback/ })).toHaveCount(stories + 2);
  await expect(page.getByTestId('observed-feedback')).toHaveCount(0);

  await markOf(page, 20).check();
  await markOf(page, 21).check();
  await expect(page.getByTestId('us-feedback-sprint-20')).toHaveText(
    '· sprint fini n° 1 depuis la première annonce',
  );
  await expect(page.getByTestId('us-feedback-sprint-21')).toHaveText(
    '· sprint fini n° 2 depuis la première annonce',
  );
  await expect(page.getByTestId('observed-feedback-value')).toHaveText('1 US');
  await expect(page.getByTestId('estimated-feedback-value')).toHaveText('0 US');
  await expect(page.getByTestId('observed-feedback-not-decisive')).toContainText('2 sprints');

  await markOf(page, 21).uncheck();
  await expect(page.getByTestId('observed-feedback-value')).toHaveText('0,5 US');
  // L'US ajoutée avant le premier sprint fini se rattache au sprint où on la coche.
  await markOf(page, 19).check();
  await expect(page.getByTestId('us-feedback-sprint-19')).toHaveText(
    '· sprint fini n° 2 depuis la première annonce',
  );
  await markOf(page, 19).uncheck();
  await page.getByRole('button', { name: 'Régler le feedback' }).click();
  await expect(page.locator('#feedback')).toBeFocused();
  await page.locator('#feedback').press('ArrowRight');
  await expect(page.getByTestId('observed-feedback-question')).toContainText('rien à ajuster');

  // Hors de « Suivi », la case n'est pas montrée.
  await page.getByRole('tab', { name: 'Nouvelle prévision' }).click();
  await expect(page.getByRole('checkbox', { name: /vient du feedback/ })).toHaveCount(0);
});

test('E09-REQ-07 à 11, 17, 23 : l’exemple du PRD s’affiche, et les marques partent dans le JSON', async ({
  page,
}) => {
  const text = readFileSync(join(EXAMPLES_DIR, 'valide-v9-feedback-observe.json'), 'utf8');
  await importText(page, text);
  const block = await textOf(page.getByTestId('observed-feedback'));
  expect(block).toContain('1,7 US 10,7 points par sprint review, en 3 sprints');
  expect(block).toContain('1 US environ 7 points par sprint review');
  await expect(page.getByTestId('observed-feedback-question')).toContainText(
    'faut-il augmenter le feedback ?',
  );
  await expect(page.getByTestId('observed-feedback-not-decisive')).toHaveCount(0);
  await expect(page.getByTestId('observed-run-value')).toHaveText('25\u00a0%');
  await expect(page.getByTestId('observed-out-of-target')).toContainText(
    'Hors cible : 3 points sur 3 sprints',
  );

  await page.getByRole('button', { name: 'Exporter', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'JSON — prévision rejouable' }).click();
  const file = JSON.parse(readFileSync(await (await downloadPromise).path(), 'utf8'));
  expect(file.userStories).toEqual(JSON.parse(text).userStories);
});

test('E09-REQ-18 : un JSON affiné d’avant la v9 s’ouvre sans feedback observé ni case', async ({
  page,
}) => {
  await importText(page, readFileSync(join(EXAMPLES_DIR, 'valide-v6-affinee.json'), 'utf8'));
  await expect(page.getByTestId('since-announcement')).toBeVisible();
  await expect(page.getByTestId('observed-run')).toHaveCount(0);
  await expect(page.getByTestId('observed-feedback')).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: /vient du feedback/ })).toHaveCount(0);
});

test('E09-REQ-12 à 16, 19, 21 : « Reprendre les valeurs observées » règle run et feedback, signalés à l’écran et dans le PDF', async ({
  page,
}) => {
  await importText(
    page,
    readFileSync(join(EXAMPLES_DIR, 'valide-v9-feedback-observe.json'), 'utf8'),
  );
  const button = page.getByRole('button', { name: 'Reprendre les valeurs observées' });
  const detail = page.getByTestId('adopt-observed-detail');
  const changes = 'run 20 % → 40 % au lieu de 10 % → 30 % ; feedback 1,5 US au lieu de 1 US.';
  expect(await textOf(detail)).toBe(`Donnerait : ${changes}`);
  await expect(page.getByTestId('parameters-state')).not.toContainText('modifiés');

  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('adopted-observed')).toContainText('Valeurs reprises');
  expect(await textOf(page.getByTestId('adopted-observed'))).toBe(`Valeurs reprises : ${changes}`);
  await expect(detail).toBeHidden();
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-disabled', 'true');
  await expect(page.getByTestId('parameters-state')).toHaveText(
    'Paramètres modifiés : run et feedback',
  );
  await expect(page.getByTestId('observed-run-question')).toContainText('rien à ajuster');

  await openPdfDialog(page);
  const bytes = await downloadBytes(await savePdf(page, 'Équipe Atlas'));
  const summary = pdfPages(bytes)[0];
  expect(summary).not.toContain('...');
  expect(summary).toMatch(
    /Run : 10 % -> 30 % à l'annonce, 20 % -> 40 % aujourd'hui, recalé à \d+ % d'avancement ; observé : 25 % sur 3 sprints/,
  );
  expect(summary).toContain(
    "Feedback : 1 US par sprint review à l'annonce, 1,5 US aujourd'hui ; " +
      'observé : 1,7 US et 10,7 points par sprint review sur 3 sprints',
  );

  // Le message s'efface au changement suivant.
  await page.getByRole('button', { name: 'Fini sans livraison' }).click();
  await expect(page.getByTestId('adopted-observed')).toBeEmpty();
});

test('E09-REQ-12, 14, 15 : pas de bouton sans observé ; une borne atteinte et un feedback gardé sont dits', async ({
  page,
}) => {
  await loadExample(page);
  await openTracking(page);
  const button = page.getByRole('button', { name: 'Reprendre les valeurs observées' });
  await markDone(page, 1);
  await addSprints(page, '20');
  await expect(button).toHaveCount(0);

  await page.getByLabel('Vélocité du sprint fini').fill('20');
  await page.getByLabel(/dont run/i).fill('9');
  await page.getByLabel('Vélocité du sprint fini').press('Enter');
  expect(await textOf(page.getByTestId('adopt-observed-detail'))).toBe(
    'Donnerait : run 30 % → 45 % au lieu de 0 % → 0 %. ' +
      'Run au départ ramené à 30 %, le maximum du curseur. ' +
      'Feedback gardé : aucune US valide cochée « vient du feedback ».',
  );
  await button.click();
  await expect(page.getByTestId('run-start-value')).toHaveText('30\u00a0%');
  await expect(page.getByTestId('run-end-value')).toHaveText('45\u00a0%');

  // Début au maximum : un second clic ne relève plus que Fin, et le dit avant ; puis plus rien.
  expect(await textOf(page.getByTestId('adopted-observed'))).toContain('Valeurs reprises');
  await button.click();
  await expect(page.getByTestId('run-start-value')).toHaveText('30\u00a0%');
  await expect(page.getByTestId('run-end-value')).toHaveText('60\u00a0%');
  await expect(button).toHaveAttribute('aria-disabled', 'true');
});
