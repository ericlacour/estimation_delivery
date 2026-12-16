import { readFileSync } from 'node:fs';
import { Download, Locator, Page, expect } from '@playwright/test';
import { pdfPageCount, pdfPages } from './pdf-text';

/** Backlog d'exemple de l'ébauche, en MoSCoW, avec sa ligne d'en-tête. */
export const EXAMPLE_MOSCOW = [
  'Titre\tPoints\tPriorité',
  'Connexion SSO\t8\tM',
  'Calcul P50 / P85\t13\tM',
  'Saisie de la vélocité\t5\tM',
  'Tableau de bord équipe\t13\tM',
  'Connecteur Jira\t21\tM',
  'Import CSV des tickets\t8\tM',
  'Gestion des droits\t13\tM',
  'Historique des prévisions\t13\tS',
  'Comparaison de scénarios\t13\tS',
  'Export PDF du rapport\t8\tS',
  'Filtre par épopée\t5\tS',
  'Notifications Teams\t8\tS',
  'Statistiques avancées\t13\tC',
  'Traduction anglaise\t8\tC',
  'Mode sombre\t3\tC',
  'Thèmes de couleur\t5\tC',
  'Archivage automatique\t5\tW',
  'Application mobile\t21\tW',
].join('\n');

export const EXAMPLE_HISTORY = '28 ; 35 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29';

/**
 * Colle du texte dans la zone de collage, comme un Ctrl+V (événement `paste`).
 * Par défaut, tout le contenu est sélectionné avant ; `selectAll: false` colle au curseur.
 * `createsTable: false` : le texte ne contient aucune US, la zone de collage reste.
 */
export async function pasteBacklog(
  page: Page,
  text: string,
  { selectAll = true, createsTable = true } = {},
): Promise<void> {
  await page.locator('#backlog-paste').evaluate(
    (area: HTMLTextAreaElement, [value, select]: [string, boolean]) => {
      area.focus();
      if (select) {
        area.select();
      } else {
        area.setSelectionRange(area.value.length, area.value.length);
      }
      const data = new DataTransfer();
      data.setData('text/plain', value);
      // Firefox ignore `clipboardData` dans un événement synthétique : il lit les champs
      // `dataType` et `data` de son ClipboardEventInit. Chromium lit `clipboardData`.
      const init = {
        clipboardData: data,
        dataType: 'text/plain',
        data: value,
        bubbles: true,
        cancelable: true,
      } as ClipboardEventInit;
      area.dispatchEvent(new ClipboardEvent('paste', init));
    },
    [text, selectAll] as [string, boolean],
  );
  // Le tableau créé prend le focus à l'affichage suivant : l'attendre, sinon il le reprend au
  // champ que le test utilise ensuite, et la touche envoyée est perdue.
  if (createsTable) {
    await expect(page.locator('#us-title-1')).toBeFocused();
  }
}

/** Saisit l'historique de vélocité puis quitte le champ. */
export async function typeHistory(page: Page, text: string): Promise<void> {
  const field = page.locator('#velocity-history');
  await field.fill(text);
  await field.press('Tab');
}

/** Règle l'échéance au clavier. */
export async function setDeadline(page: Page, deadline: number): Promise<void> {
  const slider = page.locator('#deadline');
  const current = Number(await slider.inputValue());
  await slider.focus();
  const key = deadline > current ? 'ArrowRight' : 'ArrowLeft';
  for (let i = 0; i < Math.abs(deadline - current); i++) {
    await slider.press(key);
  }
  await expect(slider).toHaveValue(String(deadline));
}

/** Texte d'un élément, espaces (insécables compris) ramenés à une espace simple. */
export async function textOf(locator: Locator): Promise<string> {
  return (await locator.innerText()).replace(/\s+/g, ' ').trim();
}

export function backlogRows(page: Page): Locator {
  return page.locator('.backlog-table tbody tr');
}

/** Ouvre « Coller depuis Excel », colle le texte et choisit « Ajouter à la fin » ou « Remplacer ». */
export async function pasteMore(
  page: Page,
  text: string,
  choice: 'Ajouter à la fin' | 'Remplacer le backlog',
): Promise<void> {
  await page.getByRole('button', { name: 'Coller depuis Excel' }).click();
  const area = page.locator('#backlog-paste-more');
  await expect(area).toBeFocused();
  await area.fill(text);
  await page.getByRole('button', { name: choice }).click();
  await expect(area).toHaveCount(0);
}

/** Rangées de la comparaison des cibles. */
export function comparisonRows(page: Page): Locator {
  return page.locator('.comparison-table tbody tr');
}

/** Chiffres de la prévision affichée : indicateurs Monte Carlo et Gauss, puis la comparaison. */
export async function shownFigures(page: Page): Promise<Record<string, string | string[]>> {
  const rows = comparisonRows(page);
  return {
    p85: await textOf(page.getByTestId('p85')),
    p50: await textOf(page.getByTestId('p50')),
    chances: await textOf(page.getByTestId('chances')),
    gaussP85: await textOf(page.getByTestId('gauss-p85')),
    gaussP50: await textOf(page.getByTestId('gauss-p50')),
    gaussChances: await textOf(page.getByTestId('gauss-chances')),
    comparison: await Promise.all((await rows.all()).map((row) => textOf(row))),
  };
}

/** Clé du brouillon dans le stockage local. */
export const DRAFT_KEY = 'prevision-de-livraison.brouillon';

/** Brouillon enregistré, tel quel. */
export function readDraft(page: Page): Promise<string | null> {
  return page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY);
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Date locale, AAAA-MM-JJ, comme le nom des fichiers exportés ; par défaut, aujourd'hui. */
export function isoDay(date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Date locale, JJ/MM/AAAA, comme dans le PDF ; par défaut, aujourd'hui. */
export function frenchDay(date = new Date()): string {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export const PDF_ITEM = 'PDF — pour la direction de programme';

/** Pied de chaque page du PDF (REQ-12), en Latin-1 comme dans le fichier. */
export const PDF_FOOTER =
  "Calculé sur le poste du PO avec l'outil Prévision de livraison. Exportez la prévision en JSON le même jour pour pouvoir la rejouer.";

export function exportButton(page: Page): Locator {
  return page.getByRole('button', { name: 'Exporter', exact: true });
}

export function pdfDialog(page: Page): Locator {
  return page.getByTestId('export-pdf-dialog');
}

/** « Charger l'exemple » : la prévision de l'ébauche, P85 de 6 sprints. */
export async function loadExample(page: Page): Promise<void> {
  await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
  await expect(backlogRows(page)).toHaveCount(18);
  await expect(page.getByTestId('p85')).toHaveText('6');
}

/** « Exporter » puis « PDF » : la fenêtre « Exporter en PDF » s'ouvre, le champ focalisé. */
export async function openPdfDialog(page: Page): Promise<void> {
  await exportButton(page).click();
  await page.getByRole('menuitem', { name: PDF_ITEM }).click();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(pdfDialog(page)).toBeVisible();
  await expect(page.getByLabel('Équipe et projet')).toBeFocused();
}

/** Saisit le nom, choisit « Enregistrer le PDF » et rend le téléchargement. */
export async function savePdf(page: Page, teamName: string): Promise<Download> {
  await page.getByLabel('Équipe et projet').fill(teamName);
  const downloadPromise = page.waitForEvent('download');
  await pdfDialog(page).getByRole('button', { name: 'Enregistrer le PDF' }).click();
  const download = await downloadPromise;
  await expect(pdfDialog(page)).not.toBeVisible();
  await expect(exportButton(page)).toBeFocused();
  return download;
}

/** Octets d'un fichier téléchargé. */
export async function downloadBytes(download: Download): Promise<Buffer> {
  return readFileSync(await download.path());
}

/** Texte du PDF téléchargé, page par page, et son nombre de pages. */
export async function readPdf(download: Download): Promise<{ pages: string[]; count: number }> {
  const buffer = await downloadBytes(download);
  return { pages: pdfPages(buffer), count: pdfPageCount(buffer) };
}

/**
 * Ouvre « Run et feedback » et « Composition de l'équipe », fermées au chargement (décision du
 * PO du 2026-12-14), pour les tests qui règlent ces curseurs et ces champs.
 */
export async function openSettings(page: Page): Promise<void> {
  for (const name of [/^Run et feedback/, /^Composition de l'équipe/]) {
    const toggle = page.getByRole('button', { name });
    if ((await toggle.getAttribute('aria-expanded')) === 'false') {
      await openDisclosure(toggle);
    }
  }
}

/**
 * Ouvre un volet et attend qu'il le soit à l'écran : Angular affiche un instant après le clic, et
 * une touche envoyée à un curseur encore caché est perdue.
 */
export async function openDisclosure(toggle: Locator): Promise<void> {
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
}

/** Ouvre l'onglet « Suivi » : seul à proposer la case « réalisée » et les sprints finis. */
export async function openTracking(page: Page): Promise<void> {
  await page.getByRole('tab', { name: 'Suivi' }).click();
  await expect(page.getByRole('tab', { name: 'Suivi' })).toHaveAttribute('aria-selected', 'true');
}
