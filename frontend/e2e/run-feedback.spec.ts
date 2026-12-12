import { readFileSync } from 'node:fs';
import { Locator, Page, expect, test } from '@playwright/test';
import {
  DRAFT_KEY,
  comparisonRows,
  loadExample,
  readDraft,
  readPdf,
  openPdfDialog,
  savePdf,
  shownFigures,
  textOf,
} from './helpers';

/** Les trois curseurs de l'epic E03, sous l'échéance. */
const SLIDERS = ['run-start', 'run-end', 'feedback'] as const;

function slider(page: Page, id: (typeof SLIDERS)[number]): Locator {
  return page.locator(`#${id}`);
}

function sliderValue(page: Page, id: (typeof SLIDERS)[number]): Locator {
  return page.getByTestId(`${id}-value`);
}

/** Règle un curseur au clavier, d'un cran à la fois, jusqu'à la valeur voulue. */
async function setSlider(
  page: Page,
  id: (typeof SLIDERS)[number],
  value: number,
  step: number,
): Promise<void> {
  const input = slider(page, id);
  const current = Number(await input.inputValue());
  await input.focus();
  const key = value > current ? 'ArrowRight' : 'ArrowLeft';
  for (let i = 0; i < Math.round(Math.abs(value - current) / step); i++) {
    await input.press(key);
  }
  await expect(input).toHaveValue(String(value));
}

/** Run 10 % → 30 % et 1 US de feedback, comme la vérification de la story. */
async function setHazards(page: Page): Promise<void> {
  await setSlider(page, 'run-start', 10, 5);
  await setSlider(page, 'run-end', 30, 5);
  await setSlider(page, 'feedback', 1, 0.5);
}

async function hypotheses(page: Page): Promise<string[]> {
  const tags = page.getByTestId('hypotheses').locator('li');
  return (await tags.allInnerTexts()).map((text) => text.replace(/\s+/g, ' '));
}

/** Efface la prévision en cours par « Nouvelle prévision » puis « Effacer ». */
async function erase(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Nouvelle prévision' }).click();
  await page.getByTestId('confirm-dialog').getByRole('button', { name: 'Effacer' }).click();
  await expect(page.locator('#backlog-paste')).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('E03-REQ-01 à 04 : trois curseurs sous l’échéance, à zéro, réglables au clavier et restitués au rechargement', async ({
  page,
}) => {
  await expect(page.getByTestId('hazards-title')).toHaveText(
    /Run et feedback\s+· Monte Carlo seulement/,
  );
  await expect(sliderValue(page, 'run-start')).toHaveText('0 %');
  await expect(sliderValue(page, 'run-end')).toHaveText('0 %');
  await expect(sliderValue(page, 'feedback')).toHaveText('0 US');
  await expect(slider(page, 'run-start')).toHaveAttribute('max', '30');
  await expect(slider(page, 'run-end')).toHaveAttribute('max', '60');
  await expect(slider(page, 'feedback')).toHaveAttribute('max', '3');
  await expect(slider(page, 'feedback')).toHaveAttribute('step', '0.5');
  await expect(page.getByRole('slider', { name: 'Run au départ' })).toBeVisible();
  await expect(page.getByRole('slider', { name: 'Run en fin de projet' })).toBeVisible();
  await expect(
    page.getByRole('slider', { name: 'US de feedback par sprint review' }),
  ).toBeVisible();

  // Sous l'échéance, dans l'ordre, dans la carte « Vélocité et échéance ».
  const card = page.locator('app-velocity-card');
  const tops = await Promise.all(
    ['#deadline', ...SLIDERS.map((id) => `#${id}`)].map(
      async (selector) => (await card.locator(selector).boundingBox())!.y,
    ),
  );
  expect([...tops].sort((a, b) => a - b)).toEqual(tops);

  await loadExample(page);
  await setHazards(page);
  await expect(sliderValue(page, 'run-start')).toHaveText('10 %');
  await expect(sliderValue(page, 'run-end')).toHaveText('30 %');
  await expect(sliderValue(page, 'feedback')).toHaveText('1 US');
  await expect(slider(page, 'run-end')).toHaveAttribute(
    'aria-valuetext',
    /30\s%\sde run en fin de projet/,
  );

  // Boutons − et + : un cran de 0,5 US.
  await card.getByRole('button', { name: '0,5 US de feedback en plus' }).click();
  await expect(sliderValue(page, 'feedback')).toHaveText('1,5 US');
  await card.getByRole('button', { name: '0,5 US de feedback en moins' }).click();
  await expect(sliderValue(page, 'feedback')).toHaveText('1 US');
  await expect(
    card.getByRole('button', { name: '5\u00a0% de run au départ en moins' }),
  ).toBeEnabled();

  const before = await shownFigures(page);
  await page.reload();
  await expect(sliderValue(page, 'run-start')).toHaveText('10 %');
  await expect(sliderValue(page, 'run-end')).toHaveText('30 %');
  await expect(sliderValue(page, 'feedback')).toHaveText('1 US');
  await expect(slider(page, 'run-end')).toHaveValue('30');
  expect(await shownFigures(page)).toEqual(before);
});

test('E03-REQ-12, 21, 28, INV-2, INV-5 : Monte Carlo et la comparaison suivent le run et le feedback, Gauss non', async ({
  page,
}) => {
  await loadExample(page);
  const before = await shownFigures(page);
  const gaussColumn = async () =>
    Promise.all(
      (await comparisonRows(page).all()).map((row) => textOf(row.getByTestId('comparison-gauss'))),
    );
  const gaussBefore = await gaussColumn();
  expect(await hypotheses(page)).toEqual([
    'Must + Should · 128 points',
    "10 sprints d'historique",
    'Échéance 5 sprints',
    'Run 0 % → 0 %',
    'Feedback 0 US par sprint',
    'Graine 20261208',
    'Paramètres par défaut',
    'Gauss : sans run, feedback ni équipe',
  ]);

  await setHazards(page);
  await expect.poll(async () => Number(await textOf(page.getByTestId('p85')))).toBeGreaterThan(6);
  const after = await shownFigures(page);
  // Gauss inchangé : carte et chances de chaque ligne (INV-2).
  expect([after['gaussP85'], after['gaussP50'], after['gaussChances']]).toEqual([
    before['gaussP85'],
    before['gaussP50'],
    before['gaussChances'],
  ]);
  expect(await gaussColumn()).toEqual(gaussBefore);

  // Ligne « Must + Should » = carte Monte Carlo (E03-REQ-12).
  const active = comparisonRows(page).and(page.locator('[aria-current="true"]'));
  await expect(active).toContainText('Must + Should');
  expect(await textOf(active.getByTestId('comparison-p85'))).toBe(after['p85']);
  expect(await textOf(active.getByTestId('comparison-chances'))).toBe(after['chances']);

  // Hypothèses : run et feedback ; les paramètres du modèle restent par défaut (INV-5).
  const shown = await hypotheses(page);
  expect(shown).toContain('Run 10 % → 30 %');
  expect(shown).toContain('Feedback 1 US par sprint');
  const tags = page.getByTestId('hypotheses').locator('li');
  await expect(tags.filter({ hasText: /^Run/ })).toHaveAttribute(
    'title',
    /^Run : 10\s% au départ, 30\s% en fin de projet$/,
  );
  await expect(tags.filter({ hasText: /^Feedback/ })).toHaveAttribute(
    'title',
    'Feedback : 1 US par sprint review',
  );
  await expect(page.getByTestId('parameters-state')).toHaveText('Paramètres par défaut');

  // Une autre ligne choisie garde ses chiffres : sa carte les reprend.
  const all = comparisonRows(page).nth(3);
  const allP85 = await textOf(all.getByTestId('comparison-p85'));
  const allChances = await textOf(all.getByTestId('comparison-chances'));
  await all.click();
  await expect(page.getByTestId('p85')).toHaveText(allP85);
  expect(await textOf(page.getByTestId('chances'))).toBe(allChances);
});

test('E03-REQ-24 : les hypothèses du PDF donnent le run et le feedback', async ({ page }) => {
  await loadExample(page);
  await setHazards(page);
  await openPdfDialog(page);
  const { pages } = await readPdf(await savePdf(page, 'Équipe Atlas'));
  const [summary] = pages;
  expect(summary).toContain('Run : 10 % au départ, 30 % en fin de projet');
  expect(summary).toContain('Feedback : 1 US par sprint review');
  expect(summary).toContain('Paramètres du modèle : par défaut');
  expect(summary).toContain('Loi de Gauss - sans run, feedback ni équipe 6 sprints au P85');
});

test('E03-REQ-22 : le JSON v3 exporté puis réimporté redonne les mêmes réglages et les mêmes chiffres', async ({
  page,
}) => {
  await loadExample(page);
  await setHazards(page);
  const figures = await shownFigures(page);

  const exportButton = page.getByRole('button', { name: 'Exporter', exact: true });
  await exportButton.click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'JSON — prévision rejouable' }).click();
  const download = await downloadPromise;
  const text = readFileSync(await download.path(), 'utf8');
  expect(JSON.parse(text)).toMatchObject({
    schemaVersion: 3,
    runStartPercent: 10,
    runEndPercent: 30,
    feedbackPerReview: 1,
  });

  await erase(page);
  await expect(sliderValue(page, 'run-start')).toHaveText('0 %');
  await expect(sliderValue(page, 'feedback')).toHaveText('0 US');

  const chooserPromise = page.waitForEvent('filechooser');
  await page.locator('app-header').getByRole('button', { name: 'Importer un JSON' }).click();
  await (
    await chooserPromise
  ).setFiles({ name: 'prevision.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await expect(sliderValue(page, 'run-start')).toHaveText('10 %');
  await expect(sliderValue(page, 'run-end')).toHaveText('30 %');
  await expect(sliderValue(page, 'feedback')).toHaveText('1 US');
  await expect(page.getByTestId('p85')).toHaveText(figures['p85'] as string);
  expect(await shownFigures(page)).toEqual(figures);
});

test('E03-REQ-23, INV-10 : un brouillon v2 revient en v3, run et feedback à zéro, mêmes chiffres', async ({
  page,
}) => {
  await loadExample(page);
  const figures = await shownFigures(page);
  const v2 = JSON.parse((await readDraft(page))!);
  delete v2.runStartPercent;
  delete v2.runEndPercent;
  delete v2.feedbackPerReview;
  v2.schemaVersion = 2;
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [DRAFT_KEY, JSON.stringify(v2)],
  );
  await page.reload();
  await expect(page.getByTestId('draft-notice')).toHaveCount(0);
  await expect(page.getByTestId('p85')).toHaveText('6');
  expect(await shownFigures(page)).toEqual(figures);
  await expect(sliderValue(page, 'run-start')).toHaveText('0 %');
  await expect(sliderValue(page, 'run-end')).toHaveText('0 %');
  await expect(sliderValue(page, 'feedback')).toHaveText('0 US');
  await expect
    .poll(async () => JSON.parse((await readDraft(page))!))
    .toMatchObject({
      schemaVersion: 3,
      runStartPercent: 0,
      runEndPercent: 0,
      feedbackPerReview: 0,
    });
});

/** Encart des ajouts sous la carte Monte Carlo (story 3.2). */
function additions(page: Page): Locator {
  return page.getByTestId('hazard-additions');
}

test('E03-REQ-14 à 18 : l’encart donne le P85 sans aléas, ce que le run, le feedback et les deux ajoutent, et les moyennes du feedback', async ({
  page,
}) => {
  await loadExample(page);
  await expect(page.getByTestId('hazard-contributions')).toHaveCount(0);
  await setHazards(page);
  await expect(additions(page)).toHaveText(
    'Sans run ni feedback : P85 6 sprints. Le run ajoute 1 sprint, le feedback 1 sprint, ' +
      'les deux ensemble 3 sprints : le run et le feedback se renforcent.',
  );
  await expect(page.getByTestId('feedback-averages')).toHaveText(
    /^En moyenne par tirage : \d+(,\d)? US de feedback, \d+(,\d)? dans la cible, \+\d+(,\d)? points\.$/,
  );
  // P85 sans aléas + ajout des deux = P85 de la carte.
  await expect(page.getByTestId('p85')).toHaveText('9');

  // Sous les cartes de méthode et la comparaison, au-dessus du graphique.
  const noteBox = (await page.getByTestId('hazard-contributions').boundingBox())!;
  for (const testId of ['monte-carlo', 'gauss']) {
    const box = (await page.getByTestId(testId).boundingBox())!;
    expect(noteBox.y).toBeGreaterThanOrEqual(box.y + box.height);
  }
  const chartBox = (await page.getByTestId('histogram').boundingBox())!;
  expect(chartBox.y).toBeGreaterThanOrEqual(noteBox.y + noteBox.height);
});

test('E03-REQ-14, 20 : run seul, son ajout seulement ; à zéro, aucun encart', async ({ page }) => {
  await loadExample(page);
  await setSlider(page, 'run-end', 30, 5);
  await expect(additions(page)).toHaveText(
    /^Sans run ni feedback : P85 6 sprints\. Le run (ajoute \d+ sprints?|n'ajoute aucun sprint)\.$/,
  );
  await expect(page.getByTestId('feedback-averages')).toHaveCount(0);
  await setSlider(page, 'run-end', 0, 5);
  await expect(page.getByTestId('hazard-contributions')).toHaveCount(0);
  await expect(page.getByTestId('p85')).toHaveText('6');
});

test('E03-REQ-25 : les hypothèses du PDF donnent les mêmes ajouts que l’écran', async ({
  page,
}) => {
  await loadExample(page);
  await setHazards(page);
  const shown = await textOf(additions(page));
  await openPdfDialog(page);
  const [summary] = (await readPdf(await savePdf(page, 'Équipe Atlas'))).pages;
  const full = shown.replace(/\s+/g, ' ');
  expect(summary).toContain(full);
  expect(summary).toContain('Paramètres du modèle : par défaut');
});

test('E03-REQ-26 : l’aide explique le run et le feedback avec les réglages en cours, et sans chiffres à zéro', async ({
  page,
}) => {
  await loadExample(page);
  const help = page.getByTestId('help-dialog');
  const open = async () => {
    await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
    await expect(help).toBeVisible();
  };
  await open();
  await expect(help.getByTestId('help-run')).toContainText("Ici, aucun run n'est réglé.");
  await expect(help.getByTestId('help-feedback')).toContainText("Ici, aucun feedback n'est réglé.");
  await expect(help.getByTestId('help-run')).toContainText('90 %');
  await expect(help.getByTestId('help-feedback')).toContainText('3, 5, 8 ou 13 points');
  await expect(help.getByTestId('help-contributions')).toHaveCount(0);
  await expect(help.getByTestId('help-why')).not.toContainText('le run');
  await page.keyboard.press('Escape');
  await expect(help).not.toBeVisible();

  await setHazards(page);
  await open();
  await expect(help.getByTestId('help-run')).toContainText(
    /ici 10\s% au départ, 30\s% en fin de projet/,
  );
  await expect(help.getByTestId('help-feedback')).toContainText(
    'ici 1 US de feedback en moyenne après chaque sprint review',
  );
  await expect(help.getByTestId('help-feedback')).toContainText(/avec 67\s% de chances/);
  await expect(help.getByTestId('help-feedback')).toContainText('En moyenne par tirage');
  await expect(help.getByTestId('help-contributions')).toHaveText(await textOf(additions(page)));
  await expect(help.getByTestId('help-why')).toContainText(
    'Monte Carlo compte aussi le run et le feedback, que la loi de Gauss ignore',
  );
});

test('Axe du graphique coupé au 99e percentile, avec la part des tirages au-delà', async ({
  page,
}) => {
  await loadExample(page);
  const chart = page.getByTestId('histogram');
  await expect(chart).not.toHaveAttribute('aria-label', /au-delà/);
  // Run 10 % → 30 % et feedback 1 : de rares tirages vont jusqu'à 21 sprints ; le 99e
  // percentile est à 12 sprints, l'axe s'arrête un sprint plus loin.
  await setHazards(page);
  await expect(chart).toHaveAttribute(
    'aria-label',
    /\. 0,2\s% des tirages au-delà de 13 sprints\.$/,
  );
});
