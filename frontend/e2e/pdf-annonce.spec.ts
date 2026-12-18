import { Page, expect, test } from '@playwright/test';
import {
  PDF_ITEM,
  downloadBytes,
  exportButton,
  frenchDay,
  openPdfDialog,
  openSettings,
  savePdf,
  setDeadline,
  textOf,
} from './helpers';
import { pdfHasImage, pdfPageCount, pdfPages, pdfTextRuns } from './pdf-text';
import {
  addSprints,
  addStory,
  deadline9,
  importText,
  markDone,
  refinedFile,
  teamChange,
  withoutDelivery,
} from './refined-helpers';

/**
 * Story 7.4 (E07) : la page 1 du PDF d'une Prévision affinée compare l'annonce à aujourd'hui.
 * « → » s'écrit « -> » dans le PDF : Helvetica ne connaît que le Latin-1 (AD-12).
 */

interface RefinedPdf {
  readonly summary: string;
  readonly detail: string;
  readonly hasChart: boolean;
}

/** Enregistre le PDF ; vérifie que la page 1 tient sur une page, rien de coupé ni hors cadre. */
async function exportPdf(page: Page, pageCount = 2): Promise<RefinedPdf> {
  await openPdfDialog(page);
  const bytes = await downloadBytes(await savePdf(page, 'Équipe Atlas'));
  const pages = pdfPages(bytes);
  expect(pdfPageCount(bytes)).toBe(pageCount);
  expect(pages[1]).toMatch(/PRÉVISION DE LIVRAISON · DÉTAIL .* Comparaison des cibles/);
  expect(pages[0]).not.toContain('...');
  expect(pages[0]).not.toContain('?');
  const body = pdfTextRuns(bytes).filter(
    ({ page: number, text }) => number === 1 && !/^Calculé sur|^OVIA/.test(text),
  );
  // Légende du graphique : dans son cadre, large de 165 mm depuis une marge de 14 mm.
  const past = body.find(({ text }) => text === 'Sprints passés');
  expect(past?.x ?? 0).toBeLessThan(14 + 165 - 22);
  expect(Math.max(...body.map(({ y }) => y))).toBeLessThan(210 - 18);
  return { summary: pages[0], detail: pages[1], hasChart: pdfHasImage(bytes, 1) };
}

/** Texte de l'écran tel que le PDF l'écrit. */
function asPdf(text: string): string {
  return text.replace(/→/g, '->').replace(/−/g, '-');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('E07-REQ-19 à 21 : la page 1 donne l’écart daté, le tableau et le graphique d’aujourd’hui', async ({
  page,
}) => {
  await importText(page, refinedFile());
  const { summary, hasChart } = await exportPdf(page);
  // Chiffres de `contract/adr-format-v6-affinage.md`.
  expect(summary).toContain(
    "2 sprints d'avance sur l'annonce du 14/11/2026 : sprint 10 au P85 au lieu du sprint 12 · " +
      "chances de tenir le sprint 8 : 31 % à l'annonce -> 64 % aujourd'hui " +
      "0 sprint passé depuis l'annonce · Les Must : 99 points restants sur 120, " +
      '2 US réalisées · Monte Carlo, 10 000 tirages',
  );
  expect(summary).toContain(
    "Annonce · 14/11/2026 Aujourd'hui P85 sprint 12 sprint 10 (0 + 10) P50 sprint 9 sprint 8 (0 + 8) " +
      'Chances de tenir le sprint 8 31 % 64 % Cible Les Must, 120 points Les Must, 120 points',
  );
  expect(hasChart).toBe(true);
  expect(summary).not.toContain('de chances de livrer');
  expect(summary).not.toContain('au P85 · P50');
  // Gauss reste dans les hypothèses seulement (INV-2, E07-OQ-3).
  expect(summary).toMatch(
    /Gauss d'aujourd'hui : sprint \d+ au P85, (> )?\d+ % \(sans run, feedback ni équipe\)/,
  );
  expect(summary).toContain("Échéance : sprint 8 de l'annonce");
  expect(summary).toMatch(/Run : 10 % au départ, 30 % en fin de projet, recalé à 18 %/);
  expect(summary).toContain('Paramètres du modèle : par défaut');
  expect(summary).not.toContain('Sprints passés');
});

test('E07-REQ-19 : sprints passés et restants, historique et échéance en sprints de l’annonce', async ({
  page,
}) => {
  await importText(page, refinedFile(deadline9));
  await addSprints(page, '21', '18', '24');
  await withoutDelivery(page, 1);
  await setDeadline(page, 12);
  const { summary } = await exportPdf(page);
  const today = /P85 sprint 12 sprint (\d+) \(4 \+ (\d+)\)/.exec(summary)!;
  expect(Number(today[1])).toBe(4 + Number(today[2]));
  expect(summary).toContain("4 sprints passés depuis l'annonce");
  expect(summary).toContain("Historique : 9 sprints, dont 3 depuis l'annonce (22 ; 19");
  expect(summary).toContain('plus 1 sprint fini sans livraison');
  expect(summary).toContain("Échéance : sprint 12 de l'annonce (sprint 9 le jour de l'annonce)");
  expect(summary).toContain('Chances de tenir le sprint 9');
  expect(summary).toContain('Sprints passés');
});

test('E07-REQ-20 : une annonce jamais exportée est « gardée le »', async ({ page }) => {
  await importText(
    page,
    refinedFile((forecast) => {
      forecast['exportedAt'] = null;
      forecast['announcement'] = null;
      forecast.userStories.forEach((story) => (story['done'] = false));
    }),
  );
  await markDone(page, 1);
  const { summary } = await exportPdf(page);
  expect(summary).toContain(`Annonce · gardée le ${frenchDay()} Aujourd'hui`);
  expect(summary).toContain(`l'annonce gardée le ${frenchDay()}`);
});

test('E07-REQ-19 : un retard se lit comme à l’écran, daté', async ({ page }) => {
  await importText(page, refinedFile(deadline9));
  await withoutDelivery(page, 4);
  const headline = await textOf(page.getByTestId('gap-headline'));
  const [, gap, detail] = /^(\d+ sprints? de retard sur l'annonce)[ :]*(.*)$/.exec(headline)!;
  const { summary } = await exportPdf(page);
  expect(summary).toContain(`${gap} du 14/11/2026 : ${detail} ·`);
});

test('E07-REQ-19, 37 : écart de cible et travail hors cible ont le texte de l’écran', async ({
  page,
}) => {
  await importText(page, refinedFile());
  await addStory(page, 'Paiement fractionné', '8', 'M');
  await addStory(page, 'Relance panier', '5', 'S');
  await addStory(page, 'Retour de review', '3', 'S');
  await markDone(page, 14, 15);
  await expect(page.getByTestId('gap-out-of-target')).toBeVisible();
  const { summary } = await exportPdf(page);
  expect(summary).toContain("Cible : 120 -> 128 points, +1 US depuis l'annonce");
  expect(summary).toContain(asPdf(await textOf(page.getByTestId('gap-target'))));
  expect(summary).toContain(await textOf(page.getByTestId('gap-out-of-target')));
  expect(summary).toContain("8 points faits hors cible depuis l'annonce");
  expect(summary).toContain('Cible Les Must, 120 points Les Must, 128 points');
});

test('E07-REQ-19, 36 : l’échéance passée remplace les chances d’aujourd’hui', async ({ page }) => {
  await importText(page, refinedFile(deadline9));
  await withoutDelivery(page, 11);
  const { summary } = await exportPdf(page);
  expect(summary).toMatch(
    /chances de tenir le sprint 9 : \d+ % à l'annonce -> échéance passée depuis 2 sprints 11 sprints passés/,
  );
  expect(summary).toMatch(
    /Chances de tenir le sprint 9 \d+ % échéance passée depuis 2 sprints Cible/,
  );
});

test('E07-REQ-19 : une cible livrée a son PDF, sans graphique ni prévision', async ({ page }) => {
  await importText(page, refinedFile());
  await withoutDelivery(page, 2);
  await markDone(page, 3, 4, 5, 7, 8, 9, 10, 11);
  const { summary, detail, hasChart } = await exportPdf(page);
  expect(summary).toContain('Cible livrée · annoncée au sprint 12 au P85, sprint 9 au P50');
  expect(summary).toContain('0 point restant sur 120, 10 US réalisées');
  expect(summary).toContain('P85 sprint 12 - P50 sprint 9 - Chances de tenir le sprint 8 31 % -');
  expect(summary).not.toContain("Gauss d'aujourd'hui");
  expect(hasChart).toBe(false);
  expect(detail).toContain('Les Must 0 sur 120 livrée - -');
});

test('AD-20, E07-REQ-05, 36 : la page 2 compte en sprints de l’annonce, sur les points restants', async ({
  page,
}) => {
  await importText(page, refinedFile(deadline9));
  const { detail } = await exportPdf(page);
  expect(detail).toContain("chances de tenir le sprint 9 de l'annonce");
  expect(detail).toMatch(/Les Must 99 sur 120 sprint \d+ \d+ % \d+ %/);
  expect(detail).toContain('dont 2 US réalisées');
  expect(detail).toContain('(réalisée)');
  await withoutDelivery(page, 11);
  const passed = await exportPdf(page);
  expect(passed.detail).toContain('échéance passée depuis 2 sprints');
});

test('E07-REQ-25 : historique raccourci, le PDF reste grisé', async ({ page }) => {
  await importText(page, refinedFile());
  await page.locator('#velocity-history').fill('22 ; 19 ; 25 ; 17 ; 23');
  await page.locator('#velocity-history').press('Tab');
  await exportButton(page).click();
  await expect(page.getByRole('menuitem', { name: PDF_ITEM })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
});

test('E07-REQ-11 : une annonce sans prévision donne des tirets', async ({ page }) => {
  await importText(
    page,
    refinedFile((_, announcement) => (announcement['velocityHistory'] = '')),
  );
  const { summary } = await exportPdf(page);
  expect(summary).toContain(
    "Annonce du 14/11/2026 sans prévision : une saisie manquait le jour de l'annonce · " +
      'chances de tenir le sprint 8 :',
  );
  expect(summary).toMatch(/P85 - sprint \d+ \(6 \+ \d+\) P50 - sprint/);
});

test('E07-REQ-19, 22 : toutes les hypothèses tiennent dans l’encadré le plus chargé', async ({
  page,
}) => {
  await importText(
    page,
    refinedFile((forecast, announcement) => {
      teamChange(2)(forecast, announcement);
      // Calcul partiel : une US sans points, ignorée.
      forecast.userStories.push({
        title: 'À chiffrer',
        points: 'x',
        priority: 'Must',
        done: false,
      });
    }),
  );
  await addSprints(page, '21', '18');
  // Run et feedback observés, dans les mêmes lignes (E09-REQ-19).
  await page.getByLabel('Vélocité du sprint fini').fill('24');
  await page.getByLabel(/dont run/i).fill('7,5');
  await page.getByLabel('Vélocité du sprint fini').press('Enter');
  // Le sprint ajouté doit être compté avant le suivant.
  await expect(page.getByTestId('since-announcement-count')).toContainText('3 sprints');
  await withoutDelivery(page, 1);
  await openSettings(page);
  // Run au maximum : des ajouts « plus de 200 sprints », les plus longs à écrire.
  await page.locator('#run-end').press('End');
  await page.locator('#feedback').press('ArrowRight');
  await page.locator('#feedback').press('ArrowRight');
  await addStory(page, 'Paiement fractionné', '8', 'M');
  await page
    .getByRole('checkbox', { name: /vient du feedback/ })
    .last()
    .check();
  await markDone(page, 6);
  await setDeadline(page, 12);
  await expect(page.getByTestId('parameters-state')).toHaveText(
    'Paramètres modifiés : run et feedback',
  );
  // La liste des US, longue de 11 lignes, déborde sur une troisième page.
  const { summary } = await exportPdf(page, 3);
  expect(summary).toContain('Calculé sans 1 US invalide : voir le détail page 2.');
  expect(summary).toMatch(
    /Run : 10 % -> 30 % à l'annonce, 10 % -> \d+ % aujourd'hui, recalé à \d+ % d'avancement ; observé : 31 % sur 1 sprint/,
  );
  expect(summary).toContain("Feedback : 1 US par sprint review à l'annonce, 2 US aujourd'hui");
  expect(summary).toMatch(/observé : 0,\d US et [\d,]+ points? par sprint review sur \d+ sprints/);
  expect(summary).toContain("au sprint 2 de l'annonce (déjà passé depuis 3 sprints)");
  expect(summary).toContain('Changement déjà passé : vélocité de la nouvelle équipe');
  expect(summary).toContain('plus 1 sprint fini sans livraison');
  expect(summary).toContain("8 points faits hors cible depuis l'annonce");
  expect(summary).toContain('de chances de tenir le sprint 12 (sans run, feedback ni équipe)');
  expect(summary).toMatch(/graine \d+ Date de la prévision : \d\d\/\d\d\/\d{4} Paramètres du/);
});
