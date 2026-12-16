import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Locator, Page, expect, test } from '@playwright/test';
import {
  comparisonRows,
  DRAFT_KEY,
  loadExample,
  openSettings,
  readDraft,
  shownFigures,
  textOf,
} from './helpers';

// Les tests partent du dossier `frontend/`.
const EXAMPLES_DIR = join(resolve(process.cwd(), '..', 'contract'), 'examples');

/** Champs des quatre effectifs de l'équipe (E04-REQ-01). */
const FIELDS = ['developersBefore', 'testersBefore', 'developersAfter', 'testersAfter'] as const;
type TeamField = (typeof FIELDS)[number];

function teamInput(page: Page, field: TeamField): Locator {
  return page.locator(`#team-${field}`);
}

function teamError(page: Page, field: TeamField): Locator {
  return page.getByTestId(`team-${field}-error`);
}

function bottleneck(page: Page): Locator {
  return page.locator('#team-bottleneck');
}

function changeSprint(page: Page): Locator {
  return page.locator('#team-change-sprint');
}

/** Saisit un effectif, puis quitte le champ : la prévision change quand on quitte la case. */
async function typeTeam(page: Page, field: TeamField, text: string): Promise<void> {
  await teamInput(page, field).fill(text);
  await teamInput(page, field).press('Tab');
}

/** Un développeur de plus, goulot : les développeurs, au sprint 1 (cas de l'epic). */
async function addDeveloper(page: Page): Promise<void> {
  await bottleneck(page).selectOption('developers');
  await typeTeam(page, 'developersAfter', '5');
}

/** Efface la prévision en cours par « Effacer… » puis « Effacer ». */
async function erase(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Effacer…' }).click();
  await page.getByTestId('confirm-dialog').getByRole('button', { name: 'Effacer' }).click();
  await expect(page.locator('#backlog-paste')).toBeVisible();
}

async function expectTeam(
  page: Page,
  counts: readonly [string, string, string, string],
  goulot: string,
  sprint: string,
): Promise<void> {
  for (const [index, field] of FIELDS.entries()) {
    await expect(teamInput(page, field), field).toHaveValue(counts[index]);
  }
  await expect(bottleneck(page)).toHaveValue(goulot);
  await expect(changeSprint(page)).toHaveValue(sprint);
  await expect(page.getByTestId('team-change-sprint-value')).toHaveText(sprint);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await openSettings(page);
});

test('E04-REQ-01, 03, 04, 06, INV-5 : au premier lancement, le bloc de l’équipe sous le run et le feedback, 4 et 1, équilibré, sprint 1, curseur au clavier', async ({
  page,
}) => {
  const title = page.getByTestId('team-title');
  await expect(title).toHaveText(/Composition de l'équipe\s+· Monte Carlo seulement/);
  // Le bloc vient après le curseur du feedback, dans la carte « Vélocité et échéance ».
  const order = await page
    .locator('app-velocity-card')
    .evaluate((card) =>
      [
        card.querySelector('#feedback'),
        card.querySelector('[data-testid="team-title"]'),
        card.querySelector('#team-developersBefore'),
        card.querySelector('#team-bottleneck'),
        card.querySelector('#team-change-sprint'),
      ].map((element) => (element ? [...card.querySelectorAll('*')].indexOf(element) : -1)),
    );
  expect(order.every((position) => position >= 0)).toBe(true);
  expect([...order].sort((a, b) => a - b)).toEqual(order);

  await expectTeam(page, ['4', '1', '4', '1'], 'balanced', '1');
  await expect(bottleneck(page).locator('option:checked')).toHaveText(/^\s*Équilibré/);
  await expect(
    page.getByRole('textbox', { name: "Développeurs pendant l'historique" }),
  ).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Testeurs à venir' })).toBeVisible();
  await expect(changeSprint(page)).toHaveAttribute('min', '1');
  await expect(changeSprint(page)).toHaveAttribute('max', '12');

  // Curseur du sprint du changement : flèches du clavier, puis − et +.
  const less = page.getByRole('button', { name: 'Changement un sprint plus tôt' });
  const more = page.getByRole('button', { name: 'Changement un sprint plus tard' });
  await expect(less).toBeDisabled();
  await changeSprint(page).focus();
  await changeSprint(page).press('ArrowRight');
  await changeSprint(page).press('ArrowRight');
  await expect(page.getByTestId('team-change-sprint-value')).toHaveText('3');
  await more.click();
  await expect(page.getByTestId('team-change-sprint-value')).toHaveText('4');
  await less.click();
  await expect(page.getByTestId('team-change-sprint-value')).toHaveText('3');
  await changeSprint(page).focus();
  await changeSprint(page).press('End');
  await expect(page.getByTestId('team-change-sprint-value')).toHaveText('12');
  await expect(more).toBeDisabled();

  // L'équipe est une saisie du PO : aucun paramètre du modèle n'est signalé (INV-5).
  await loadExample(page);
  await addDeveloper(page);
  await expect(page.getByTestId('parameters-state')).toHaveText('Paramètres par défaut');
});

test('E04-REQ-02 : une saisie hors bornes est montrée en rouge avec sa raison, et Monte Carlo garde la dernière équipe valide', async ({
  page,
}) => {
  await loadExample(page);
  await addDeveloper(page);
  await expect.poll(async () => Number(await textOf(page.getByTestId('p85')))).toBeLessThan(6);
  const withTeam = await shownFigures(page);

  const cases: [TeamField, string, string][] = [
    [
      'developersBefore',
      '0',
      "Les développeurs pendant l'historique doivent être un nombre entier de 1 à 30.",
    ],
    [
      'testersBefore',
      '16',
      "Les testeurs pendant l'historique doivent être un nombre entier de 0 à 15.",
    ],
    ['testersAfter', '2,5', 'Les testeurs à venir doivent être un nombre entier de 0 à 15.'],
  ];
  for (const [field, text, reason] of cases) {
    await typeTeam(page, field, text);
    await expect(teamError(page, field), field).toHaveText(reason);
    await expect(teamInput(page, field), field).toHaveValue(text);
    await expect(teamInput(page, field), field).toHaveAttribute('aria-invalid', 'true');
    await expect(teamInput(page, field), field).toHaveClass(/field-invalid/);
    expect(await shownFigures(page), field).toEqual(withTeam);
  }
  // Les trois champs restent en rouge ensemble ; le brouillon garde la dernière équipe valide.
  for (const [field] of cases) {
    await expect(teamError(page, field), field).toBeVisible();
  }
  await expect
    .poll(async () => JSON.parse((await readDraft(page))!).team)
    .toEqual({
      developersBefore: 4,
      testersBefore: 1,
      developersAfter: 5,
      testersAfter: 1,
      bottleneck: 'developers',
      changeSprint: 1,
    });

  // Corrigé, le champ redevient normal.
  await typeTeam(page, 'developersBefore', '4');
  await expect(teamError(page, 'developersBefore')).toHaveCount(0);
  await expect(teamInput(page, 'developersBefore')).not.toHaveAttribute('aria-invalid');
  await expect(teamError(page, 'testersBefore')).toBeVisible();

  // Un nombre écrit autrement qu'en décimal simple est refusé, pas lu par `Number`.
  await typeTeam(page, 'developersAfter', '0x5');
  await expect(teamError(page, 'developersAfter')).toHaveText(
    'Les développeurs à venir doivent être un nombre entier de 0 à 30.',
  );
  expect(await shownFigures(page)).toEqual(withTeam);
  // Une saisie valide égale à la valeur enregistrée revient écrite comme elle (« 04 » → « 4 »).
  await typeTeam(page, 'developersAfter', ' 05');
  await expect(teamError(page, 'developersAfter')).toHaveCount(0);
  await expect(teamInput(page, 'developersAfter')).toHaveValue('5');

  // « Effacer… » oublie les saisies refusées.
  await erase(page);
  for (const field of FIELDS) {
    await expect(teamError(page, field), field).toHaveCount(0);
  }
  await expectTeam(page, ['4', '1', '4', '1'], 'balanced', '1');
});

test('E04-REQ-05 : équipe inchangée, autre goulot et autre sprint : les chiffres d’avant, Gauss compris', async ({
  page,
}) => {
  await loadExample(page);
  const before = await shownFigures(page);
  await bottleneck(page).selectOption('testers');
  await changeSprint(page).focus();
  await changeSprint(page).press('ArrowRight');
  await expect(page.getByTestId('team-change-sprint-value')).toHaveText('2');
  await expect(page.getByTestId('p85')).toHaveText('6');
  await expect(page.getByTestId('p50')).toHaveText('5 sprints');
  expect(await shownFigures(page)).toEqual(before);
});

test('E04-REQ-14 à 16, INV-2 : un dév de plus au sprint 1 avance le P85 Monte Carlo, la comparaison suit, Gauss ne bouge pas', async ({
  page,
}) => {
  await loadExample(page);
  const before = await shownFigures(page);
  await addDeveloper(page);
  await expect.poll(async () => Number(await textOf(page.getByTestId('p85')))).toBeLessThan(6);
  const after = await shownFigures(page);
  expect([after['gaussP85'], after['gaussP50'], after['gaussChances']]).toEqual([
    before['gaussP85'],
    before['gaussP50'],
    before['gaussChances'],
  ]);
  const gaussColumn = async () =>
    Promise.all(
      (await comparisonRows(page).all()).map((row) => textOf(row.getByTestId('comparison-gauss'))),
    );
  expect(after['comparison']).not.toEqual(before['comparison']);

  // Ligne « Must + Should » = carte Monte Carlo (E04-REQ-16).
  const active = comparisonRows(page).and(page.locator('[aria-current="true"]'));
  await expect(active).toContainText('Must + Should');
  expect(await textOf(active.getByTestId('comparison-p85'))).toBe(after['p85']);
  expect(await textOf(active.getByTestId('comparison-chances'))).toBe(after['chances']);

  // Même saisie, même graine : mêmes chiffres après un rechargement (INV-7), Gauss inchangé.
  const gaussAfter = await gaussColumn();
  await page.reload();
  await openSettings(page);
  await expect(page.getByTestId('p85')).toHaveText(after['p85'] as string);
  expect(await shownFigures(page)).toEqual(after);
  expect(await gaussColumn()).toEqual(gaussAfter);
});

test('E04-REQ-11, 12 : sans testeur, la capacité s’effondre et le bloc dit que les développeurs devront tester eux-mêmes', async ({
  page,
}) => {
  await loadExample(page);
  const message = page.getByTestId('team-without-testers');
  await expect(message).toHaveCount(0);
  await typeTeam(page, 'testersAfter', '0');
  await expect(message).toContainText('les développeurs devront tester eux-mêmes');
  await expect.poll(async () => Number(await textOf(page.getByTestId('p85')))).toBeGreaterThan(6);
  await typeTeam(page, 'testersBefore', '0');
  await expect(message).toHaveCount(0);
});

test('E04-REQ-22, INV-8 : l’équipe changée exportée en JSON v7, puis réimportée après « Effacer… », redonne la même équipe et les mêmes chiffres', async ({
  page,
}) => {
  await loadExample(page);
  await addDeveloper(page);
  await typeTeam(page, 'testersAfter', '2');
  await changeSprint(page).focus();
  await changeSprint(page).press('ArrowRight');
  await expect(page.getByTestId('team-change-sprint-value')).toHaveText('2');
  const figures = await shownFigures(page);

  await page.getByRole('button', { name: 'Exporter', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'JSON — prévision rejouable' }).click();
  const text = readFileSync(await (await downloadPromise).path(), 'utf8');
  const file = JSON.parse(text);
  expect(file.schemaVersion).toBe(7);
  expect(file.team).toEqual({
    developersBefore: 4,
    testersBefore: 1,
    developersAfter: 5,
    testersAfter: 2,
    bottleneck: 'developers',
    changeSprint: 2,
  });

  await erase(page);
  await expectTeam(page, ['4', '1', '4', '1'], 'balanced', '1');
  const chooserPromise = page.waitForEvent('filechooser');
  await page.locator('app-header').getByRole('button', { name: 'Importer un JSON' }).click();
  await (
    await chooserPromise
  ).setFiles({ name: 'prevision.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await expectTeam(page, ['4', '1', '5', '2'], 'developers', '2');
  await expect(page.getByTestId('p85')).toHaveText(figures['p85'] as string);
  expect(await shownFigures(page)).toEqual(figures);
});

test('E04-REQ-23, INV-10 : un brouillon v4 revient en v7 avec l’équipe par défaut et les chiffres de son import', async ({
  page,
}) => {
  const text = readFileSync(join(EXAMPLES_DIR, 'valide-v4-jira.json'), 'utf8');
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [DRAFT_KEY, text]);
  await page.reload();
  await openSettings(page);
  await expect(page.getByTestId('draft-notice')).toHaveCount(0);
  // Chiffres relevés avant le format v5 (contract-examples.spec.ts).
  await expect(page.getByTestId('p85')).toHaveText('2');
  await expect(page.getByTestId('p50')).toHaveText('1 sprint');
  await expectTeam(page, ['4', '1', '4', '1'], 'balanced', '1');
  const fromDraft = await shownFigures(page);
  await expect
    .poll(async () => JSON.parse((await readDraft(page))!))
    .toMatchObject({
      schemaVersion: 7,
      team: {
        developersBefore: 4,
        testersBefore: 1,
        developersAfter: 4,
        testersAfter: 1,
        bottleneck: 'balanced',
        changeSprint: 1,
      },
    });

  await erase(page);
  const chooserPromise = page.waitForEvent('filechooser');
  await page.locator('app-header').getByRole('button', { name: 'Importer un JSON' }).click();
  await (
    await chooserPromise
  ).setFiles({
    name: 'valide-v4-jira.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  await expect(page.getByTestId('p85')).toHaveText('2');
  expect(await shownFigures(page)).toEqual(fromDraft);
});

test('E04-REQ-25 : au rechargement, les effectifs, le goulot et le sprint du changement reviennent', async ({
  page,
}) => {
  await loadExample(page);
  await addDeveloper(page);
  await typeTeam(page, 'testersBefore', '2');
  await typeTeam(page, 'testersAfter', '3');
  await page.getByRole('button', { name: 'Changement un sprint plus tard' }).click();
  await expect(page.getByTestId('team-change-sprint-value')).toHaveText('2');
  await page.getByRole('button', { name: 'Changement un sprint plus tard' }).click();
  await expect(page.getByTestId('team-change-sprint-value')).toHaveText('3');
  const figures = await shownFigures(page);
  await expect
    .poll(async () => JSON.parse((await readDraft(page))!).team)
    .toEqual({
      developersBefore: 4,
      testersBefore: 2,
      developersAfter: 5,
      testersAfter: 3,
      bottleneck: 'developers',
      changeSprint: 3,
    });

  await page.reload();

  await openSettings(page);
  await expectTeam(page, ['4', '2', '5', '3'], 'developers', '3');
  await expect(page.getByTestId('p85')).toHaveText(figures['p85'] as string);
  expect(await shownFigures(page)).toEqual(figures);
});

/** Bloc des ajouts au P85, sous la carte Monte Carlo. */
function additions(page: Page): Locator {
  return page.getByTestId('hazard-additions');
}

/** Pastille de l'équipe, sous le graphique. */
function teamTagOf(page: Page): Locator {
  return page.getByTestId('hypotheses').locator('li', { hasText: /^\s*Équipe/ });
}

test('E04-REQ-17 à 19, 21, INV-5 : capacité sprint par sprint, goulot à venir, ligne équipe des ajouts et pastille', async ({
  page,
}) => {
  await loadExample(page);
  const capacity = page.getByTestId('team-capacity');
  // Équipe inchangée : la vélocité historique s'applique, aucun bloc d'ajouts.
  await expect(capacity).toHaveText(
    "Équipe inchangée : la vélocité historique s'applique telle quelle.",
  );
  await expect(page.getByTestId('hazard-contributions')).toHaveCount(0);
  await expect(teamTagOf(page)).toHaveText('Équipe 4 + 1 inchangée');
  await expect(teamTagOf(page)).toHaveAttribute(
    'title',
    'Équipe inchangée : 4 développeurs et 1 testeur',
  );
  const before = await shownFigures(page);

  await addDeveloper(page);
  await expect
    .poll(() => textOf(capacity))
    .toBe(
      "Capacité par rapport à l'historique, avant le changement : 100 % · sprint 1 : 102 % · " +
        'sprint 2 : 110 % · sprint 3 : 120 % · à partir du sprint 4 : 125 %. ' +
        'À terme, le goulot sera les développeurs.',
    );
  // Sous le curseur du sprint du changement.
  const order = await page
    .locator('app-velocity-card')
    .evaluate((card) =>
      [
        card.querySelector('#team-change-sprint'),
        card.querySelector('[data-testid="team-capacity"]'),
      ].map((element) => [...card.querySelectorAll('*')].indexOf(element!)),
    );
  expect(order[0]).toBeLessThan(order[1]);
  await expect(additions(page)).toHaveText(
    "Sans changement d'équipe : P85 6 sprints. Le changement d'équipe retire 1 sprint.",
  );
  await expect(page.getByTestId('p85')).toHaveText('5');
  await expect(page.getByTestId('feedback-averages')).toHaveCount(0);
  // Gauss inchangé (INV-2) ; l'équipe est une saisie, pas un paramètre du modèle (INV-5).
  const after = await shownFigures(page);
  expect([after['gaussP85'], after['gaussP50'], after['gaussChances']]).toEqual([
    before['gaussP85'],
    before['gaussP50'],
    before['gaussChances'],
  ]);
  await expect(page.getByTestId('parameters-state')).toHaveText('Paramètres par défaut');
  await expect(page.getByTestId('hypotheses')).toContainText('Paramètres par défaut');

  // Changement au sprint 3 : les sprints d'avant gardent la capacité de l'historique.
  await page.getByRole('button', { name: 'Changement un sprint plus tard' }).click();
  await expect(page.getByTestId('team-change-sprint-value')).toHaveText('2');
  await page.getByRole('button', { name: 'Changement un sprint plus tard' }).click();
  await expect
    .poll(() => textOf(capacity))
    .toBe(
      "Capacité par rapport à l'historique, avant le changement (sprints 1 à 2) : 100 % · " +
        'sprint 3 : 102 % · sprint 4 : 110 % · sprint 5 : 120 % · à partir du sprint 6 : 125 %. ' +
        'À terme, le goulot sera les développeurs.',
    );
  await expect(teamTagOf(page)).toHaveText('Équipe 4 + 1 → 5 + 1 dès le sprint 3');
  await expect(teamTagOf(page)).toHaveAttribute(
    'title',
    'Équipe : 4 développeurs et 1 testeur, puis 5 développeurs et 1 testeur dès le sprint 3 ; ' +
      "goulot de l'historique : les développeurs",
  );

  // Le dernier testeur part, équipe équilibrée : les testeurs seront le goulot.
  await typeTeam(page, 'developersAfter', '4');
  await bottleneck(page).selectOption('balanced');
  await typeTeam(page, 'testersAfter', '0');
  await expect(capacity).toContainText('À terme, le goulot sera les testeurs.');
  const message = page.getByTestId('team-without-testers');
  await expect(message).toContainText('les développeurs devront tester eux-mêmes');
  // La capacité vient avant le message sans testeur.
  expect(
    await page
      .locator('app-velocity-card')
      .evaluate(
        (card) =>
          card
            .querySelector('[data-testid="team-capacity"]')!
            .compareDocumentPosition(card.querySelector('[data-testid="team-without-testers"]')!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ),
  ).toBeTruthy();
});

test('E04-REQ-19 : run, feedback et équipe : une ligne chacun, puis les trois ensemble, égaux au P85 affiché', async ({
  page,
}) => {
  await loadExample(page);
  for (const [id, presses] of [
    ['run-start', 2],
    ['run-end', 6],
    ['feedback', 2],
  ] as const) {
    const slider = page.locator(`#${id}`);
    await slider.focus();
    for (let i = 0; i < presses; i++) {
      await slider.press('ArrowRight');
    }
  }
  await expect(additions(page)).toHaveText(
    'Sans run ni feedback : P85 6 sprints. Le run ajoute 1 sprint, le feedback 1 sprint, ' +
      'les deux ensemble 3 sprints : ils se renforcent.',
  );
  await addDeveloper(page);
  await expect(additions(page)).toHaveText(
    "Sans run, feedback ni changement d'équipe : P85 6 sprints. Le run ajoute 1 sprint, le " +
      "feedback 1 sprint, le changement d'équipe retire 1 sprint, les trois ensemble ajoutent 1 sprint.",
  );
  // Les trois ensemble : la prévision affichée, 6 + 1.
  await expect(page.getByTestId('p85')).toHaveText('7');
  await expect(page.getByTestId('feedback-averages')).toBeVisible();

  // Équipe de nouveau inchangée : le texte de la story 3.2, au chiffre près.
  await typeTeam(page, 'developersAfter', '4');
  await expect(additions(page)).toHaveText(
    'Sans run ni feedback : P85 6 sprints. Le run ajoute 1 sprint, le feedback 1 sprint, ' +
      'les deux ensemble 3 sprints : ils se renforcent.',
  );
});
