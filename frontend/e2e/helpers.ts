import { Locator, Page, expect } from '@playwright/test';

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
 */
export async function pasteBacklog(page: Page, text: string, selectAll = true): Promise<void> {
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
