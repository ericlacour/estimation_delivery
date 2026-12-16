import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Page, expect, test } from '@playwright/test';
import { loadExample, openTracking, textOf } from './helpers';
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

test('E09-REQ-05, 06 : la case n’est proposée qu’aux US ajoutées après un sprint fini, et les rattache', async ({
  page,
}) => {
  await loadExample(page);
  await openTracking(page);
  await markDone(page, 1);
  await addStory(page, 'Ajoutée avant', '5', 'M');
  await expect(page.getByRole('checkbox', { name: /vient du feedback/ })).toHaveCount(0);

  await addSprints(page, '26');
  await expect(page.getByRole('checkbox', { name: /vient du feedback/ })).toHaveCount(0);
  await addStory(page, 'Née de la revue', '8', 'M');
  await withoutDelivery(page, 1);
  await addStory(page, 'Née de la revue suivante', '5', 'S');
  await expect(page.getByRole('checkbox', { name: /vient du feedback/ })).toHaveCount(2);
  await expect(page.getByTestId('observed-feedback')).toHaveCount(0);

  await markOf(page, 20).check();
  await markOf(page, 21).check();
  await expect(page.getByTestId('us-feedback-sprint-20')).toHaveText('· sprint fini n° 1');
  await expect(page.getByTestId('us-feedback-sprint-21')).toHaveText('· sprint fini n° 2');
  await expect(page.getByTestId('observed-feedback-value')).toHaveText('1 US');
  await expect(page.getByTestId('estimated-feedback-value')).toHaveText('0 US');
  await expect(page.getByTestId('observed-feedback-not-decisive')).toContainText('2 sprints');

  await markOf(page, 21).uncheck();
  await expect(page.getByTestId('observed-feedback-value')).toHaveText('0,5 US');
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
