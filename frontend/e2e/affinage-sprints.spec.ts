import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Locator, Page, expect, test } from '@playwright/test';
import { comparisonRows, exportButton, openSettings, openTracking, textOf } from './helpers';

/**
 * Story 7.2 (E07) : le PO ajoute les sprints finis ou un sprint fini sans livraison ; l'outil
 * compte les sprints passés, recale l'équipe et exprime la prévision, les cibles et le graphique en
 * sprints depuis l'annonce, sur l'échéance de l'annonce.
 */

// Les tests partent du dossier `frontend/`.
const EXAMPLES_DIR = join(resolve(process.cwd(), '..', 'contract'), 'examples');
const ANNOUNCED_HISTORY = '22 ; 19 ; 25 ; 17 ; 23 ; 20';

/**
 * `valide-v6-affinee.json` : Must de 120 points, US 1 et 2 cochées, annonce du 14/11/2026 avec
 * 6 sprints d'historique, échéance 9 ; `team` change le sprint du changement d'équipe (4 + 1 →
 * 5 + 1). Sans annonce : la même Prévision avant l'affinage.
 */
function refinedFile(options: { changeSprint?: number; announced?: boolean } = {}): string {
  const refined = JSON.parse(readFileSync(join(EXAMPLES_DIR, 'valide-v6-affinee.json'), 'utf8'));
  const team = { ...refined.team, changeSprint: options.changeSprint ?? refined.team.changeSprint };
  if (options.announced === false) {
    return JSON.stringify({
      ...refined,
      deadline: 9,
      team,
      userStories: refined.userStories.map((story: object) => ({ ...story, done: false })),
      announcement: null,
    });
  }
  return JSON.stringify({
    ...refined,
    deadline: 9,
    team,
    announcement: { ...refined.announcement, deadline: 9, team },
  });
}

async function importText(page: Page, text: string): Promise<void> {
  const chooserPromise = page.waitForEvent('filechooser');
  await page.locator('app-header').getByRole('button', { name: 'Importer un JSON' }).click();
  await (
    await chooserPromise
  ).setFiles({
    name: 'prevision-2026-12-15.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text, 'utf8'),
  });
  await expect(page.getByTestId('p85')).not.toBeEmpty();
  await openTracking(page);
}

function velocityField(page: Page): Locator {
  return page.getByLabel('Vélocité du sprint fini');
}

function history(page: Page): Locator {
  return page.locator('#velocity-history');
}

function counter(page: Page): Locator {
  return page.getByTestId('since-announcement-count');
}

/** Saisit les vélocités une à une, chacune validée par Entrée. */
async function addSprints(page: Page, ...velocities: string[]): Promise<void> {
  for (const velocity of velocities) {
    await velocityField(page).fill(velocity);
    await velocityField(page).press('Enter');
  }
}

async function withoutDelivery(page: Page, count: number): Promise<void> {
  for (let i = 0; i < count; i++) {
    await page.getByRole('button', { name: 'Fini sans livraison' }).click();
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('E07-REQ-07, 08, 26 : 21, 18, 24 validés par Entrée s’ajoutent surlignés ; le compteur dit 3 sprints ; le champ reste prêt', async ({
  page,
}) => {
  await importText(page, refinedFile());
  await expect(counter(page)).toHaveText("0 sprint depuis l'annonce, dont 0 sans livraison");
  await addSprints(page, '21', '18', '24');
  await expect(history(page)).toHaveValue(`${ANNOUNCED_HISTORY} ; 21 ; 18 ; 24`);
  await expect(page.getByTestId('history-added')).toHaveText(['21', '18', '24']);
  await expect(page.getByTestId('velocity-stats')).toContainText('9 sprints');
  await expect(counter(page)).toHaveText("3 sprints depuis l'annonce, dont 0 sans livraison");
  await expect(velocityField(page)).toHaveValue('');
  await expect(page.getByLabel('Nom du sprint fini')).toBeFocused();

  // E07-REQ-08 : une valeur surlignée corrigée dans l'historique ne fait rien perdre.
  await history(page).fill(`${ANNOUNCED_HISTORY} ; 21 ; 19 ; 24`);
  await history(page).press('Tab');
  await expect(counter(page)).toHaveText("3 sprints depuis l'annonce, dont 0 sans livraison");
  await expect(page.getByTestId('history-added')).toHaveText(['21', '19', '24']);
});

test('E07-REQ-07 : au clavier, le champ, puis « Ajouter », puis « Fini sans livraison »', async ({
  page,
}) => {
  await importText(page, refinedFile());
  await page.getByLabel('Nom du sprint fini').focus();
  await page.keyboard.press('Tab');
  await expect(velocityField(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Dont run, en points')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Ajouter', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Fini sans livraison' })).toBeFocused();
  // « Ajouter » au clic : même ajout, champs vidés, focus sur le nom du sprint suivant.
  await velocityField(page).fill('20,5');
  await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  await expect(history(page)).toHaveValue(`${ANNOUNCED_HISTORY} ; 20,5`);
  await expect(page.getByLabel('Nom du sprint fini')).toBeFocused();
});

test('E07-REQ-09 : une vélocité vide, négative ou non numérique est refusée avec sa raison, rien n’est ajouté', async ({
  page,
}) => {
  await importText(page, refinedFile());
  for (const [text, reason] of [
    ['', 'Saisissez la vélocité du sprint fini.'],
    ['-3', "« -3 » n'est pas un nombre positif."],
    ['abc', "« abc » n'est pas un nombre positif."],
    ['2 3', '« 2 3 » : saisissez une seule vélocité, celle du sprint fini.'],
  ]) {
    await velocityField(page).fill(text);
    await velocityField(page).press('Enter');
    await expect(velocityField(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByTestId('finished-sprint-error')).toHaveText(reason);
    await expect(history(page)).toHaveValue(ANNOUNCED_HISTORY);
  }
  await expect(counter(page)).toHaveText("0 sprint depuis l'annonce, dont 0 sans livraison");
});

test('E07-REQ-09, 35 : « 0 » propose « Fini sans livraison » ; le sprint compte sans toucher l’historique, puis se retire', async ({
  page,
}) => {
  await importText(page, refinedFile());
  await velocityField(page).fill('0');
  await velocityField(page).press('Enter');
  await expect(page.getByTestId('finished-sprint-error')).toContainText(
    'utilisez « Fini sans livraison » pour un sprint sans rien de livré',
  );
  await page.getByRole('button', { name: 'Fini sans livraison' }).click();
  await expect(counter(page)).toHaveText("1 sprint depuis l'annonce, dont 1 sans livraison");
  await expect(page.getByTestId('finished-sprint-error')).toHaveCount(0);
  await expect(history(page)).toHaveValue(ANNOUNCED_HISTORY);

  const remove = page.getByRole('button', { name: 'Retirer un sprint sans livraison' });
  await remove.click();
  await expect(counter(page)).toHaveText("0 sprint depuis l'annonce, dont 0 sans livraison");
  await expect(remove).toHaveCount(0);
});

test('E07-REQ-26 : sans annonce, le bloc dit qu’ajouter un sprint fini garde la prévision actuelle', async ({
  page,
}) => {
  await importText(page, refinedFile({ announced: false }));
  await expect(page.getByTestId('since-announcement')).toBeVisible();
  await expect(counter(page)).toHaveText(
    'Aucune annonce : ajouter un sprint fini garde la prévision actuelle comme annonce.',
  );
  // Sans annonce, aucune unité « depuis l'annonce » : la carte reste celle d'avant E07.
  await expect(page.getByTestId('since-announcement-unit')).toHaveCount(0);
  await expect(page.getByTestId('monte-carlo')).toContainText('de chances en 9 sprints');
  await addSprints(page, '21');
  await expect(counter(page)).toHaveText("1 sprint depuis l'annonce, dont 0 sans livraison");
});

test('E07-REQ-25 : un historique plus court que celui de l’annonce bloque la prévision et le PDF, avec sa raison', async ({
  page,
}) => {
  await importText(page, refinedFile());
  await history(page).fill('22 ; 19 ; 25 ; 17 ; 23');
  await history(page).press('Tab');
  const reason =
    "L'historique a 1 sprint de moins que celui de l'annonce : remettez-les pour compter les sprints passés.";
  await expect(history(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByTestId('short-history')).toHaveText(reason);
  await expect(page.getByTestId('short-history-alert')).toContainText(reason);
  await expect(page.getByTestId('p85')).toHaveCount(0);
  await exportButton(page).click();
  await expect(page.getByRole('menuitem', { name: /^PDF/ })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await expect(page.getByTestId('export-pdf-reason')).toHaveText(reason);
});

test('E07-REQ-12, 13 : P85 « Sprint n » depuis l’annonce, chances du sprint 9, graphique avec 3 sprints passés', async ({
  page,
}) => {
  await importText(page, refinedFile());
  const monteCarlo = page.getByTestId('monte-carlo');
  const before = Number(await textOf(page.getByTestId('p85')));
  await addSprints(page, '21', '18', '24');
  await expect(counter(page)).toHaveText("3 sprints depuis l'annonce, dont 0 sans livraison");
  await expect(monteCarlo).toContainText(/Sprint \d+ au P85 · P50 : sprint \d+/);
  await expect(monteCarlo).toContainText('de chances de tenir le sprint 9');
  await expect(page.getByTestId('since-announcement-unit')).toHaveText(
    "en sprints depuis l'annonce",
  );
  await expect(page.getByTestId('gauss')).toContainText('de chances de tenir le sprint 9');
  // Décalage exact (AD-20) : le P85 de la carte est le P85 restant, lu dans l'aide qui compte en
  // sprints restants, plus les 3 sprints passés ; de même pour le P50 et pour Gauss.
  const p85 = Number(await textOf(page.getByTestId('p85')));
  const p50 = Number(await textOf(page.getByTestId('p50')));
  expect(before).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  const help = page.getByTestId('help-dialog');
  const reading = help.locator('.help-reading dd');
  const remaining = async (index: number) =>
    Number(/Ici, en Monte Carlo : (\d+) sprints?\./.exec(await textOf(reading.nth(index)))![1]);
  const remainingP50 = await remaining(0);
  const remainingP85 = await remaining(1);
  expect(remainingP85).toBeGreaterThan(0);
  expect(p85).toBe(remainingP85 + 3);
  expect(p50).toBe(remainingP50 + 3);
  const gaussFigures = /P50 : (\d+) sprints? · P85 : (\d+) sprints?/.exec(
    await textOf(help.getByTestId('help-gauss-figures')),
  )!;
  await expect(page.getByTestId('gauss-p85')).toHaveText(String(Number(gaussFigures[2]) + 3));
  await expect(page.getByTestId('gauss-p50')).toHaveText(String(Number(gaussFigures[1]) + 3));
  await page.keyboard.press('Escape');
  await expect(help).toBeHidden();
  await expect(page.getByTestId('comparison')).toContainText(
    'Chances de tenir le sprint 9, par cible',
  );
  await expect(comparisonRows(page).first().getByTestId('comparison-p85')).toHaveText(
    /^sprint \d+$/,
  );
  await expect(page.getByTestId('legend-past-sprints')).toHaveText('Sprints passés');
  await expect(page.getByTestId('histogram')).toHaveAttribute(
    'aria-label',
    /de chances de tenir le sprint 9\..*Sprints comptés depuis l'annonce ; 3 sprints passés\.$/,
  );
});

test('E07-REQ-36 : à 9 sprints passés « échéance atteinte », à 11 « échéance passée depuis 2 sprints » ; P50 et P85 restent', async ({
  page,
}) => {
  await importText(page, refinedFile());
  await withoutDelivery(page, 9);
  await expect(page.getByTestId('chances')).toHaveText('échéance atteinte');
  await expect(page.getByTestId('gauss-chances')).toHaveText('échéance atteinte');
  await withoutDelivery(page, 2);
  await expect(counter(page)).toHaveText("11 sprints depuis l'annonce, dont 11 sans livraison");
  await expect(page.getByTestId('chances')).toHaveText('échéance passée depuis 2 sprints');
  await expect(page.getByTestId('gauss-chances')).toHaveText('échéance passée depuis 2 sprints');
  await expect(comparisonRows(page).first().getByTestId('comparison-chances')).toHaveText(
    'échéance passée depuis 2 sprints',
  );
  expect(Number(await textOf(page.getByTestId('p85')))).toBeGreaterThan(11);
  expect(Number(await textOf(page.getByTestId('p50')))).toBeGreaterThan(11);
  // L'aide dit l'échéance passée au lieu des chances, sans échéance nulle ou négative, et garde
  // la cloche, sans part colorée.
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  const help = page.getByTestId('help-dialog');
  await expect(help.getByTestId('help-passed-deadline')).toContainText(
    'échéance passée depuis 2 sprints',
  );
  await expect(help.getByTestId('help-gauss-passed-deadline')).toContainText(
    'échéance passée depuis 2 sprints',
  );
  await expect(help.getByTestId('help-bell')).toBeVisible();
  await expect(help.getByTestId('help-bell').locator('path')).toHaveCount(1);
  await expect(help).not.toContainText(/(?:^|[^\d])(?:0|-\d+) sprints?/);
});

test('E07-REQ-28 : changement au sprint 5, 3 sprints passés : rappel « dans 2 sprints »', async ({
  page,
}) => {
  await importText(page, refinedFile({ changeSprint: 5 }));
  await addSprints(page, '21', '18', '24');
  await expect(page.getByTestId('team-summary')).toHaveText(
    "Équipe 4 + 1 → 5 + 1 dès le sprint 5 de l'annonce (dans 2 sprints)",
  );
  await expect(page.getByTestId('team-change-passed-note')).toHaveCount(0);
});

test('E07-REQ-28 : changement au sprint 2, 3 sprints passés : « déjà passé », champ désactivé, limite d’AD-19 ; une nouvelle composition le réactive', async ({
  page,
}) => {
  await importText(page, refinedFile({ changeSprint: 2 }));
  await addSprints(page, '21', '18', '24');
  await expect(page.getByTestId('team-summary')).toHaveText(
    "Équipe 4 + 1 → 5 + 1 au sprint 2 de l'annonce (déjà passé depuis 2 sprints)",
  );
  const note = page.getByTestId('team-change-passed-note');
  await expect(note).toContainText('les sprints ajoutés depuis sont comptés tels quels');

  // L'aide « Et si l'équipe change ? » dit la même limite.
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  await expect(page.getByTestId('help-team-passed')).toContainText(
    'sans correction : la prévision surestime un peu la vélocité de la nouvelle équipe',
  );
  await page.keyboard.press('Escape');

  await openSettings(page);
  const slider = page.locator('#team-change-sprint');
  await expect(page.getByTestId('team-change-sprint-value')).toHaveText('passé');
  await expect(slider).toBeDisabled();

  const developersAfter = page.getByTestId('team-developersAfter');
  await developersAfter.fill('6');
  await developersAfter.press('Tab');
  await expect(slider).toBeEnabled();
  await expect(page.getByTestId('team-change-sprint-value')).toHaveText('4');
  await expect(slider).toHaveAttribute('min', '1');
  await expect(slider).toHaveAttribute('max', '12');
  await expect(note).toHaveCount(0);
});
