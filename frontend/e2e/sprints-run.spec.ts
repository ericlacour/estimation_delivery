import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Page, expect, test } from '@playwright/test';
import { loadExample, openTracking, textOf } from './helpers';
import { importText } from './refined-helpers';

/**
 * Noms des sprints et run observé (retours du PO du 2026-12-16, E09-REQ-02 à 11) : chaque sprint de
 * l'historique a un nom ; un sprint fini s'ajoute avec son nom, sa vélocité et sa part de run ;
 * « Suivi » compare le run observé au run estimé.
 */

// Les tests partent du dossier `frontend/`.
const EXAMPLES_DIR = join(resolve(process.cwd(), '..', 'contract'), 'examples');

function nameOf(page: Page, number: number) {
  return page.getByRole('textbox', { name: `Nom du sprint ${number}`, exact: true });
}

function runOf(page: Page, number: number) {
  return page.getByRole('textbox', { name: `Points de run du sprint ${number}`, exact: true });
}

async function addSprint(page: Page, name: string, velocity: string, run: string): Promise<void> {
  await page.getByLabel('Nom du sprint fini').fill(name);
  await page.getByLabel('Vélocité du sprint fini').fill(velocity);
  await page.getByLabel('Dont run, en points').fill(run);
  await page.getByLabel('Dont run, en points').press('Enter');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('l’historique se nomme dans « Nouvelle prévision » ; un sprint retiré emporte son nom ; les noms reviennent au rechargement', async ({
  page,
}) => {
  await loadExample(page);
  await nameOf(page, 1).fill('PI 4 - S1');
  await nameOf(page, 3).fill('PI 4 - S3');
  await nameOf(page, 3).press('Tab');
  await expect(page.getByRole('columnheader', { name: 'Dont run' })).toHaveCount(0);

  const history = page.locator('#velocity-history');
  await history.fill('28 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29');
  await history.press('Tab');
  await expect(nameOf(page, 2)).toHaveValue('PI 4 - S3');
  await expect(nameOf(page, 10)).toHaveCount(0);

  await page.reload();
  await expect(nameOf(page, 1)).toHaveValue('PI 4 - S1');
  await expect(nameOf(page, 2)).toHaveValue('PI 4 - S3');
});

test('un sprint fini s’ajoute avec nom, vélocité et run ; le run observé est comparé au run estimé', async ({
  page,
}) => {
  await loadExample(page);
  await openTracking(page);
  await expect(page.getByTestId('observed-run')).toHaveCount(0);
  await addSprint(page, 'PI 5 - S1', '26', '6');
  await expect(nameOf(page, 11)).toHaveValue('PI 5 - S1');
  await expect(runOf(page, 11)).toHaveValue('6');
  // La liste défile jusqu'au sprint ajouté.
  await expect(nameOf(page, 11)).toBeInViewport();
  await expect(page.getByTestId('sprint-run-share-11')).toHaveText('23\u00a0%');
  // L'historique d'avant l'annonce n'a pas de part de run.
  await expect(runOf(page, 10)).toHaveCount(0);

  // L'exemple n'a pas de run estimé : l'écart pose la question, sans trancher sur un sprint.
  await expect(page.getByTestId('observed-run-value')).toHaveText('23\u00a0%');
  await expect(page.getByTestId('estimated-run-value')).toHaveText('0\u00a0%');
  await expect(page.getByTestId('observed-run-question')).toContainText(
    'faut-il augmenter la part de run ?',
  );
  await expect(page.getByTestId('observed-run-not-decisive')).toContainText('1 sprint');

  await page.getByRole('button', { name: 'Régler la part de run' }).click();
  await expect(page.locator('#run-start')).toBeFocused();
  for (let i = 0; i < 4; i++) {
    await page.locator('#run-start').press('ArrowRight');
  }
  await expect(page.getByTestId('estimated-run-value')).toHaveText('20\u00a0%');
  await expect(page.getByTestId('observed-run-question')).toContainText(
    'faut-il augmenter la part de run ?',
  );
  await page.locator('#run-start').press('ArrowRight');
  await expect(page.getByTestId('observed-run-question')).toContainText('rien à ajuster');

  await addSprint(page, '', '24', '');
  await expect(page.getByTestId('since-announcement-count')).toContainText('2 sprints');
  // Sans part de run, le sprint n'entre pas dans l'observé.
  await expect(page.getByTestId('observed-run-not-decisive')).toContainText('1 sprint');
});

test('E09-REQ-04 : un run plus grand que la vélocité est refusé à l’ajout, et signalé s’il est corrigé dans la liste', async ({
  page,
}) => {
  await loadExample(page);
  await openTracking(page);
  await addSprint(page, 'S11', '10', '12');
  await expect(page.getByTestId('finished-run-error')).toHaveText(
    'Le run (12) dépasse la vélocité du sprint (10), qui le comprend.',
  );
  await expect(page.getByLabel('Nom du sprint fini')).toHaveValue('S11');
  await expect(nameOf(page, 11)).toHaveCount(0);

  await addSprint(page, 'S11', '20', '4');
  await runOf(page, 11).fill('-4');
  await runOf(page, 11).press('Tab');
  await expect(runOf(page, 11)).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByTestId('ignored-runs')).toContainText('Sprint 11');
  await expect(page.getByTestId('observed-run')).toHaveCount(0);
});

test('E09-REQ-17 : les noms et les parts de run partent dans le JSON et reviennent', async ({
  page,
}) => {
  const text = readFileSync(join(EXAMPLES_DIR, 'valide-v8-run-observe.json'), 'utf8');
  await importText(page, text);
  await expect(nameOf(page, 7)).toHaveValue('PI 5 - Sprint 1');
  expect((await textOf(page.getByTestId('observed-run'))).replace(/\u00a0/g, ' ')).toContain(
    '25 % 19 points de run sur 75, en 3 sprints',
  );
  await expect(page.getByTestId('observed-run-not-decisive')).toHaveCount(0);

  await page.getByRole('button', { name: 'Exporter', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'JSON — prévision rejouable' }).click();
  const file = JSON.parse(readFileSync(await (await downloadPromise).path(), 'utf8'));
  expect(file.sprintDetails).toEqual(JSON.parse(text).sprintDetails);
});
