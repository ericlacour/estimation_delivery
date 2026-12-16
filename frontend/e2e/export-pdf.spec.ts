import { Download, expect, test } from '@playwright/test';
import {
  downloadBytes,
  DRAFT_KEY,
  EXAMPLE_HISTORY,
  EXAMPLE_MOSCOW,
  exportButton,
  frenchDay,
  isoDay,
  loadExample,
  openPdfDialog,
  openSettings,
  pasteBacklog,
  PDF_FOOTER,
  PDF_ITEM,
  pdfDialog,
  readPdf,
  savePdf,
  setDeadline,
  textOf,
  typeHistory,
} from './helpers';
import { pdfHasImage } from './pdf-text';

const DISABLED_REASON = "Complétez la prévision pour l'exporter en PDF.";
const ANSWER = '83 % de chances de livrer Must + Should en 5 sprints';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await openSettings(page);
});

test('E05-REQ-15, 16, 19 à 22, INV-12 : le PDF nommé dit la réponse, les deux méthodes et les hypothèses', async ({
  page,
  baseURL,
}) => {
  const origin = new URL(baseURL!).origin;
  const outside: string[] = [];
  const problems: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(origin + '/') && !url.startsWith('data:') && !url.startsWith('blob:')) {
      outside.push(url);
    }
  });
  page.on('console', (message) => {
    if (message.type() === 'error') {
      problems.push(message.text());
    }
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await page.addInitScript(() => {
    const store = window as unknown as { violations: string[] };
    store.violations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      store.violations.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  await page.goto('/');
  await openSettings(page);
  await loadExample(page);
  await expect.poll(() => textOf(page.getByTestId('gauss-chances'))).toBe('81 %');

  await exportButton(page).click();
  await expect(page.getByRole('menuitem')).toHaveText(['JSON — prévision rejouable', PDF_ITEM]);
  await expect(page.getByRole('menuitem', { name: PDF_ITEM })).not.toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await page.getByRole('menuitem', { name: PDF_ITEM }).click();
  await expect(pdfDialog(page)).toBeVisible();
  await expect(pdfDialog(page).getByRole('heading')).toHaveText('Exporter en PDF');
  await expect(page.getByLabel('Équipe et projet')).toBeFocused();
  await expect(page.getByLabel('Équipe et projet')).toHaveValue('');
  await expect(page.getByLabel('Équipe et projet')).toHaveAttribute('maxlength', '80');

  const download = await savePdf(page, 'Équipe Atlas');
  expect(download.suggestedFilename()).toBe(`prevision-${isoDay()}.pdf`);
  const { pages, count } = await readPdf(download);
  // E05-REQ-20 : l'image du graphique est en page 1.
  const bytes = await downloadBytes(download);
  expect(pdfHasImage(bytes, 1)).toBe(true);
  // REQ-12 : chaque page finit par le pied, puis la marque.
  for (const text of pages) {
    expect(text.endsWith(`${PDF_FOOTER} OVIA · Pilotage agile`)).toBe(true);
    expect(text).not.toContain('fichier JSON de la même date');
  }
  expect(count).toBe(2);
  expect(pages).toHaveLength(2);
  const [summary, detail] = pages;
  // Première phrase après l'en-tête : la réponse de Monte Carlo (OKR-3).
  expect(
    summary.startsWith(`PRÉVISION DE LIVRAISON Équipe Atlas Prévision du ${frenchDay()} ${ANSWER}`),
  ).toBe(true);
  expect(summary).toContain(
    '85 % de chances en 6 sprints, 50 % en 5 sprints · 12 US, 128 points · Monte Carlo, 10 000 tirages',
  );
  expect(summary).toContain('Monte Carlo 6 sprints au P85 · P50 : 5 sprints');
  expect(summary).toContain(
    'Loi de Gauss - sans run, feedback ni équipe 6 sprints au P85 · P50 : 5 sprints',
  );
  expect(summary).toContain('81 %');
  expect(summary).toContain('Cible : Must + Should · 12 US, 128 points');
  expect(summary).toContain('Échéance : 5 sprints');
  expect(summary).toContain(
    'Historique : 10 sprints (28 ; 35 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29), moyenne 28,6',
  );
  expect(summary).toContain('Run : 0 % au départ, 0 % en fin de projet');
  expect(summary).toContain('Feedback : 0 US par sprint review');
  expect(summary).toContain('10 000 tirages · graine 20261208');
  expect(summary).toContain(`Date de la prévision : ${frenchDay()}`);
  expect(summary).toContain('Paramètres du modèle : par défaut');
  expect(summary).not.toContain('Calculé sans');
  expect(summary).toContain('Page 1 / 2');
  expect(detail).toContain('Must + Should 128 points 6 sprints 83 % 81 %');
  expect(detail).toContain('N° Titre Points Priorité US 1 Connexion SSO 8 Must');
  expect(detail).not.toContain('Mode sombre');
  expect(detail).toContain('Page 2 / 2');

  // La Prévision ne change pas ; aucune requête hors de l'origine, aucune violation de la CSP.
  await expect(page.getByTestId('chances')).toHaveText('83 %');
  await expect(page.getByTestId('pdf-export-error')).toHaveCount(0);
  const violations = await page.evaluate(
    () => (window as unknown as { violations?: string[] }).violations ?? [],
  );
  expect(violations).toEqual([]);
  expect(outside).toEqual([]);
  expect(problems).toEqual([]);
});

test('E05-REQ-16 : sans nom, le titre est « Prévision de livraison » seul ; Entrée enregistre', async ({
  page,
}) => {
  await loadExample(page);
  await openPdfDialog(page);
  const downloadPromise = page.waitForEvent('download');
  await page.getByLabel('Équipe et projet').press('Enter');
  const download = await downloadPromise;
  await expect(pdfDialog(page)).not.toBeVisible();
  await expect(exportButton(page)).toBeFocused();
  const { pages } = await readPdf(download);
  expect(pages[0].startsWith(`Prévision de livraison Prévision du ${frenchDay()} ${ANSWER}`)).toBe(
    true,
  );
});

test('E05-REQ-16 : « Annuler » puis Échap ferment la fenêtre sans rien enregistrer', async ({
  page,
}) => {
  await loadExample(page);
  const downloads: Download[] = [];
  page.on('download', (download) => downloads.push(download));

  await openPdfDialog(page);
  await page.getByLabel('Équipe et projet').fill('Équipe Atlas');
  await pdfDialog(page).getByRole('button', { name: 'Annuler' }).click();
  await expect(pdfDialog(page)).not.toBeVisible();
  await expect(exportButton(page)).toBeFocused();

  await openPdfDialog(page);
  await page.keyboard.press('Escape');
  await expect(pdfDialog(page)).not.toBeVisible();
  await expect(exportButton(page)).toBeFocused();

  await page.waitForTimeout(500);
  expect(downloads).toEqual([]);
});

test('E05-REQ-17 : le nom est repris dans l’onglet, jamais enregistré dans le navigateur', async ({
  page,
}) => {
  await loadExample(page);
  await openPdfDialog(page);
  await savePdf(page, 'Équipe Atlas');

  await openPdfDialog(page);
  await expect(page.getByLabel('Équipe et projet')).toHaveValue('Équipe Atlas');
  await page.keyboard.press('Escape');

  const stored = await page.evaluate(() => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
    values: [...Object.values(localStorage), ...Object.values(sessionStorage)].join('\n'),
  }));
  expect(stored.local).toEqual([DRAFT_KEY]);
  expect(stored.session).toEqual([]);
  expect(stored.values).not.toContain('Atlas');

  await page.reload();

  await openSettings(page);
  await expect(page.getByTestId('p85')).toHaveText('6');
  await openPdfDialog(page);
  await expect(page.getByLabel('Équipe et projet')).toHaveValue('');
});

test('E05-REQ-18 : prévision incomplète, « PDF » grisé dit pourquoi, « JSON » reste actif', async ({
  page,
}) => {
  await expect(page.getByTestId('empty-state')).toBeVisible();
  await exportButton(page).click();
  const json = page.getByRole('menuitem', { name: 'JSON — prévision rejouable' });
  const pdf = page.getByRole('menuitem', { name: PDF_ITEM });
  await expect(json).toBeFocused();
  await expect(json).not.toHaveAttribute('aria-disabled', 'true');
  await expect(pdf).toHaveAttribute('aria-disabled', 'true');
  await expect(pdf).toHaveAccessibleDescription(DISABLED_REASON);
  await expect(page.getByTestId('export-pdf-reason')).toHaveText(DISABLED_REASON);

  // L'entrée grisée garde le focus clavier ; Entrée et clic sont sans effet.
  await page.keyboard.press('Tab');
  await expect(pdf).toBeFocused();
  await page.keyboard.press('Enter');
  await pdf.click({ force: true });
  await expect(pdfDialog(page)).not.toBeVisible();
  await expect(page.getByRole('menu')).toBeVisible();
});

test('E05-REQ-23, 24, INV-11 : calcul partiel signalé en page 1, saisies ignorées en page 2', async ({
  page,
}) => {
  await pasteBacklog(
    page,
    [EXAMPLE_MOSCOW, 'Ligne cassée\tabc\tS', 'Rapport annuel\t-2\tS'].join('\n'),
  );
  await page.locator('#target-select').selectOption('mustShould');
  await typeHistory(page, EXAMPLE_HISTORY);
  await setDeadline(page, 5);
  await expect(page.getByTestId('chances')).toHaveText('83 %');
  await expect(page.getByTestId('partial-banner')).toBeVisible();

  await openPdfDialog(page);
  const { pages } = await readPdf(await savePdf(page, 'Équipe Atlas'));
  expect(pages[0]).toContain(`${ANSWER}`);
  expect(pages[0]).toContain('Calculé sans 2 US invalides : voir le détail page 2.');
  expect(pages[1]).toContain(
    "Saisies ignorées Saisie Raison US 19 « abc » n'est pas un nombre de points. US 20 « -2 » : les points ne peuvent pas être négatifs.",
  );
});

test('E05-REQ-25 : une longue cible garde l’ordre du backlog et répète l’en-tête du tableau', async ({
  page,
}) => {
  const stories = Array.from(
    { length: 46 },
    (_, i) => `Fonction ${i + 1}\t3\t${i < 45 ? 'M' : 'W'}`,
  );
  await pasteBacklog(page, ['Titre\tPoints\tPriorité', ...stories].join('\n'));
  await typeHistory(page, EXAMPLE_HISTORY);
  await expect(page.locator('#target-select')).toHaveValue('must');
  await expect(page.getByTestId('p85')).toBeVisible();

  await openPdfDialog(page);
  const { pages, count } = await readPdf(await savePdf(page, ''));
  expect(count).toBeGreaterThanOrEqual(3);
  expect(pages).toHaveLength(count);
  for (const [index, page] of pages.entries()) {
    expect(page).toContain(`Page ${index + 1} / ${count}`);
  }
  for (const detail of pages.slice(1)) {
    expect(detail).toContain('N° Titre Points Priorité');
  }
  const listed = pages.join(' ').match(/US \d+ Fonction \d+/g) ?? [];
  expect(listed).toEqual(Array.from({ length: 45 }, (_, i) => `US ${i + 1} Fonction ${i + 1}`));
});

test('REQ-02, REQ-04, REQ-05, INV-6 : 300 sprints, historique abrégé en page 1, complet en détail', async ({
  page,
}) => {
  // Le cas de la story : 300 sprints de 10 à 49 points, dont un à 1 point ; la liste complète
  // dépasserait six lignes de l'encadré.
  const velocities = Array.from({ length: 300 }, (_, i) => (i === 0 ? 1 : 10 + ((i * 7) % 40)));
  await pasteBacklog(page, EXAMPLE_MOSCOW);
  await page.locator('#target-select').selectOption('mustShould');
  await typeHistory(page, velocities.join(' ; '));
  await expect(page.getByTestId('p85')).toBeVisible();

  await openPdfDialog(page);
  const { pages } = await readPdf(await savePdf(page, 'Équipe Ω'));
  const [summary] = pages;
  expect(summary.startsWith('PRÉVISION DE LIVRAISON Équipe ? Prévision du')).toBe(true);
  expect(summary).toMatch(/Historique : 300 sprints, moyenne [\d,]+ \(détail page 2\)/);
  expect(summary).not.toContain('Historique : 300 sprints (');
  expect(summary).toContain('Paramètres du modèle : par défaut');
  expect(pages[1]).toContain('Historique de vélocité - 300 sprints');
  // Les 300 vélocités en page de détail, par rangées de 15.
  const detail = pages.slice(1).join(' ');
  for (let start = 0; start < 300; start += 15) {
    const headers = velocities.slice(start, start + 15).map((_, i) => `S${start + i + 1}`);
    const values = velocities.slice(start, start + 15);
    expect(detail).toContain(`${headers.join(' ')} ${values.join(' ')}`);
  }
});

test('E05-REQ-26, INV-11 : un enregistrement qui échoue deux fois est signalé, puis réannoncé', async ({
  page,
}) => {
  await loadExample(page);
  const draft = await page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY);
  await page.evaluate(() => {
    URL.createObjectURL = () => {
      throw new Error('espace disque insuffisant');
    };
  });
  const alert = page.getByTestId('pdf-export-error');
  const reason = "Le PDF n'a pas pu être enregistré : espace disque insuffisant.";

  await openPdfDialog(page);
  await page.getByLabel('Équipe et projet').fill('Équipe Atlas');
  await pdfDialog(page).getByRole('button', { name: 'Enregistrer le PDF' }).click();
  await expect(alert).toHaveText(reason);
  await expect(alert).toHaveAttribute('role', 'alert');
  await alert.evaluate((element) => element.setAttribute('data-first-alert', ''));

  // Même raison : l'alerte est un nouvel élément, annoncé de nouveau par les lecteurs d'écran.
  await openPdfDialog(page);
  await pdfDialog(page).getByRole('button', { name: 'Enregistrer le PDF' }).click();
  await expect(alert).toHaveText(reason);
  await expect(alert).not.toHaveAttribute('data-first-alert');
  await expect(alert).toHaveCount(1);

  // La Prévision ne change pas.
  await expect(page.getByTestId('chances')).toHaveText('83 %');
  expect(await page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY)).toBe(draft);
});

test('E08-REQ-06 (OKR-4) : en Prio Jira, le PDF compare les cinq cibles, de Critique à tout le backlog', async ({
  page,
}) => {
  await page.getByLabel('Technique de priorisation').selectOption({ label: 'Prio Jira' });
  await pasteBacklog(
    page,
    'Connexion SSO;8;Critique\nCalcul P50;13;Haute\nExport PDF;8;Moyenne\nMode sombre;3;Faible\nThèmes;5;Mineure',
  );
  await typeHistory(page, EXAMPLE_HISTORY);
  await expect(page.locator('.comparison-table tbody tr')).toHaveCount(5);

  await openPdfDialog(page);
  const { pages } = await readPdf(await savePdf(page, 'Équipe Atlas'));
  const detail = pages.slice(1).join(' ');
  const positions = [
    'Critique 8 points',
    "Jusqu'à Haute 21 points",
    "Jusqu'à Moyenne 29 points",
    "Jusqu'à Faible 32 points",
    'Tout le backlog 37 points',
  ].map((line) => detail.indexOf(line));
  expect(
    positions.every((position) => position >= 0),
    detail,
  ).toBe(true);
  expect([...positions].sort((a, b) => a - b)).toEqual(positions);
});

test('E08-REQ-18 : l’échéance est tracée d’un trait épais et étiquetée en gras, à l’écran et dans le PDF', async ({
  page,
}) => {
  // Relève l'épaisseur des traits Violine et la police des textes dessinés dans les canevas.
  await page.addInitScript(() => {
    const drawn: { strokes: number[]; labels: string[] } = { strokes: [], labels: [] };
    (window as unknown as { deadlineDrawing: typeof drawn }).deadlineDrawing = drawn;
    const proto = CanvasRenderingContext2D.prototype;
    const stroke = proto.stroke;
    proto.stroke = function (this: CanvasRenderingContext2D, ...args: []) {
      if (String(this.strokeStyle).toLowerCase() === '#511227') {
        drawn.strokes.push(this.lineWidth);
      }
      return stroke.apply(this, args);
    };
    const fillText = proto.fillText;
    proto.fillText = function (this: CanvasRenderingContext2D, text: string, x: number, y: number) {
      if (text.startsWith('Échéance')) {
        drawn.labels.push(this.font);
      }
      return fillText.call(this, text, x, y);
    };
  });
  await page.reload();
  await openSettings(page);
  await loadExample(page);
  const drawing = () =>
    page.evaluate(
      () =>
        (window as unknown as { deadlineDrawing: { strokes: number[]; labels: string[] } })
          .deadlineDrawing,
    );
  // Écran : trait de 3 px (1,5 avant), étiquette en 800.
  await expect.poll(async () => (await drawing()).strokes).toContain(3);
  expect((await drawing()).labels.at(-1)).toMatch(/^800 13px /);

  // PDF : image dessinée à l'échelle 1,6, et trait de 1 mm dans la légende.
  await openPdfDialog(page);
  const bytes = await downloadBytes(await savePdf(page, 'Équipe Atlas'));
  expect((await drawing()).strokes.map((width) => Math.round(width * 10) / 10)).toContain(4.8);
  expect((await drawing()).labels.at(-1)).toMatch(/^800 20\.8px /);
  const pdf = bytes.toString('latin1');
  expect(pdf).toMatch(/0\.32 0\.07 0\.15 RG\s+2\.83\d* w\s/);
});

test('E04-REQ-21, 26, INV-5 : le PDF cite l’équipe, sa capacité sprint par sprint et ce que le changement retire au P85', async ({
  page,
}) => {
  await loadExample(page);
  // Équipe inchangée : la composition seule, aucune capacité ni ajout.
  await openPdfDialog(page);
  const [unchanged] = (await readPdf(await savePdf(page, 'Équipe Atlas'))).pages;
  expect(unchanged).toContain('Équipe inchangée : 4 développeurs et 1 testeur');
  expect(unchanged).not.toContain('Capacité');
  expect(unchanged).not.toContain("Sans changement d'équipe");

  await page.locator('#team-bottleneck').selectOption('developers');
  await page.locator('#team-developersAfter').fill('5');
  await page.locator('#team-developersAfter').press('Tab');
  await page.getByRole('button', { name: 'Changement un sprint plus tard' }).click();
  await expect(page.getByTestId('team-change-sprint-value')).toHaveText('2');
  const capacity = await textOf(page.getByTestId('team-capacity'));
  expect(capacity).toContain('avant le changement (sprint 1) : 100 % · sprint 2 : 102 %');
  const shownAdditions = await textOf(page.getByTestId('hazard-additions'));
  expect(shownAdditions).toMatch(/^Sans changement d'équipe : P85 6 sprints\./);

  await openPdfDialog(page);
  const [summary] = (await readPdf(await savePdf(page, 'Équipe Atlas'))).pages;
  expect(summary).toContain(
    'Équipe : 4 développeurs et 1 testeur, puis 5 développeurs et 1 testeur dès le sprint 2 ; ' +
      "goulot de l'historique : les développeurs",
  );
  // Capacité et ajouts au P85 comme à l'écran (le point médian reste en Latin-1).
  expect(summary).toContain(capacity);
  expect(summary).toContain(shownAdditions);
  expect(summary).toContain('Paramètres du modèle : par défaut');
  expect(summary).toContain('Loi de Gauss - sans run, feedback ni équipe');
});
