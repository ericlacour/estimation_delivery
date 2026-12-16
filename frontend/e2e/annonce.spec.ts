import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Locator, Page, expect, test } from '@playwright/test';
import {
  backlogRows,
  exportButton,
  frenchDay,
  openSettings,
  openTracking,
  setDeadline,
  textOf,
} from './helpers';

/**
 * Story 7.3 (E07) : pendant l'affinage, le bandeau « Écart à l'annonce » compare l'annonce à
 * aujourd'hui, la colonne de prévision ne défile pas, et « Réannoncer… » remplace l'annonce.
 */

// Les tests partent du dossier `frontend/`.
const EXAMPLES_DIR = join(resolve(process.cwd(), '..', 'contract'), 'examples');

type Json = Record<string, unknown> & { userStories: Record<string, unknown>[] };

/**
 * `valide-v6-affinee.json` : Must de 120 points, US 1 et 2 cochées, annonce du 14/11/2026 avec
 * 6 sprints d'historique et l'échéance 8. `edit` modifie la Prévision et son annonce.
 */
function refinedFile(edit: (forecast: Json, announcement: Json) => void = () => undefined): string {
  const refined = JSON.parse(readFileSync(join(EXAMPLES_DIR, 'valide-v6-affinee.json'), 'utf8'));
  edit(refined, refined.announcement);
  return JSON.stringify(refined);
}

/** Échéance 9 dans l'annonce et aujourd'hui. */
function deadline9(forecast: Json, announcement: Json): void {
  forecast['deadline'] = 9;
  announcement['deadline'] = 9;
}

/** Changement d'équipe au sprint `sprint` de l'annonce. */
function teamChange(sprint: number): (forecast: Json, announcement: Json) => void {
  return (forecast, announcement) => {
    deadline9(forecast, announcement);
    for (const body of [forecast, announcement]) {
      body['team'] = { ...(body['team'] as object), changeSprint: sprint };
    }
  };
}

async function importText(page: Page, text: string): Promise<void> {
  const chooserPromise = page.waitForEvent('filechooser');
  await page.locator('app-header').getByRole('button', { name: 'Importer un JSON' }).click();
  await (
    await chooserPromise
  ).setFiles({
    name: 'prevision.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text, 'utf8'),
  });
  await expect(backlogRows(page)).not.toHaveCount(0);
  await openTracking(page);
}

async function addSprints(page: Page, ...velocities: string[]): Promise<void> {
  for (const velocity of velocities) {
    await page.getByLabel('Vélocité du sprint fini').fill(velocity);
    await page.getByLabel('Vélocité du sprint fini').press('Enter');
  }
}

async function withoutDelivery(page: Page, count: number): Promise<void> {
  for (let i = 0; i < count; i++) {
    await page.getByRole('button', { name: 'Fini sans livraison' }).click();
  }
}

async function markDone(page: Page, ...numbers: number[]): Promise<void> {
  for (const number of numbers) {
    await page.getByRole('checkbox', { name: `US ${number} réalisée`, exact: true }).check();
  }
}

async function addStory(page: Page, title: string, points: string, priority: string) {
  const count = await backlogRows(page).count();
  await page.getByRole('button', { name: '+ Ajouter une US' }).click();
  const row = backlogRows(page).nth(count);
  await row.locator('.cell-input').first().fill(title);
  await row.locator('.cell-points').first().fill(points);
  await row.locator('.cell-points').first().press('Tab');
  await row.locator('.cell-priority').selectOption(priority);
}

function gap(page: Page): Locator {
  return page.getByRole('region', { name: "Écart à l'annonce" });
}

function headline(page: Page): Promise<string> {
  return textOf(page.getByTestId('gap-headline'));
}

function reannounceButton(page: Page): Locator {
  return page.getByRole('button', { name: 'Réannoncer…' });
}

function reannounceDialog(page: Page): Locator {
  return page.getByTestId('reannounce-dialog');
}

async function exportJson(page: Page): Promise<string> {
  await exportButton(page).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'JSON — prévision rejouable' }).click();
  return readFileSync(await (await downloadPromise).path(), 'utf8');
}

/** Hauteurs et largeurs qui dépassent, et ce qui défile. */
function measure(page: Page) {
  return page.evaluate(() => {
    const overflow = (selector: string) => {
      const element = document.querySelector(selector) as HTMLElement;
      return Math.max(
        element.scrollHeight - element.clientHeight,
        element.scrollWidth - element.clientWidth,
      );
    };
    return {
      page: document.documentElement.scrollHeight - document.documentElement.clientHeight,
      card: overflow('.forecast-card'),
      comparison: overflow('.comparison'),
      chart: document.querySelector('.chart-plot')!.getBoundingClientRect().height,
      bottom:
        window.innerHeight -
        document.querySelector('.forecast-card')!.getBoundingClientRect().bottom,
    };
  });
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('E07-REQ-11, 20, 29 : le bandeau compare l’annonce datée et aujourd’hui, Monte Carlo seul', async ({
  page,
}) => {
  await importText(page, refinedFile());
  await expect(gap(page)).toBeVisible();
  // Chiffres de `contract/adr-format-v6-affinage.md`.
  expect(await headline(page)).toBe(
    "2 sprints d'avance sur l'annonce sprint 10 au P85 au lieu du sprint 12",
  );
  expect(await textOf(page.getByTestId('gap-announcement'))).toBe(
    'Annonce du 14/11/2026 sprint 12 sprint 9 31 %',
  );
  expect(await textOf(page.getByTestId('gap-today'))).toBe(
    "Aujourd'hui · 0 sprint passé sprint 10 sprint 8 64 %",
  );
  await expect(page.getByTestId('gap-table')).toContainText('Chances de tenir le sprint 8');
  await expect(gap(page)).not.toContainText('Gauss');
  await expect(gap(page).locator('canvas')).toHaveCount(0);
  await expect(page.getByTestId('gap-target')).toHaveCount(0);
  await expect(page.getByTestId('gap-out-of-target')).toHaveCount(0);

  await addSprints(page, '21', '18', '24');
  await expect(page.getByTestId('gap-today')).toContainText("Aujourd'hui · 3 sprints passés");
});

test('E07-REQ-11 : un changement d’écart est annoncé une seule fois, poliment', async ({
  page,
}) => {
  await importText(page, refinedFile());
  const live = page.getByTestId('gap-headline');
  await expect(live).toHaveAttribute('aria-live', 'polite');
  await expect(gap(page).locator('[aria-live]')).toHaveCount(1);
  await live.evaluate((element) => {
    const seen: string[] = [];
    (window as unknown as { seen: string[] }).seen = seen;
    let last = element.textContent;
    new MutationObserver(() => {
      if (element.textContent !== last) {
        last = element.textContent;
        seen.push(last ?? '');
      }
    }).observe(element, { childList: true, characterData: true, subtree: true });
  });
  await withoutDelivery(page, 1);
  await expect(page.getByTestId('gap-today')).toContainText('1 sprint passé');
  expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toHaveLength(1);
});

test('E07-REQ-20 : une annonce jamais exportée le dit, avec le jour où elle a été gardée', async ({
  page,
}) => {
  await importText(
    page,
    refinedFile((forecast) => {
      forecast['exportedAt'] = null;
      forecast['announcement'] = null;
      forecast.userStories.forEach((story) => (story['done'] = false));
    }),
  );
  await expect(gap(page)).toHaveCount(0);
  await expect(page.getByTestId('hypotheses')).toBeVisible();
  await markDone(page, 1);
  await expect(page.getByTestId('gap-announcement')).toContainText(
    `Annonce non exportée · gardée le ${frenchDay()}`,
  );
  // Les pastilles d'hypothèses laissent leur place au bandeau, puis reviennent.
  await expect(page.getByTestId('hypotheses')).toHaveCount(0);
  await page.getByRole('button', { name: 'Effacer…' }).click();
  await page.getByTestId('confirm-dialog').getByRole('button', { name: 'Effacer' }).click();
  await expect(gap(page)).toHaveCount(0);
  await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
  await expect(page.getByTestId('hypotheses')).toBeVisible();
});

test('E07-REQ-30 : un Must de 8 points ajouté affiche l’écart de cible', async ({ page }) => {
  await importText(page, refinedFile());
  await addStory(page, 'Paiement fractionné', '8', 'M');
  await expect(page.getByTestId('gap-target')).toHaveText(
    "Cible : 120 → 128 points, +1 US depuis l'annonce",
  );
});

test('E07-REQ-37 : un Should de 5 et une US de feedback de 3 cochés hors cible font 8 points', async ({
  page,
}) => {
  await importText(page, refinedFile());
  await addStory(page, 'Relance panier', '5', 'S');
  await addStory(page, 'Retour de review', '3', 'S');
  await expect(page.getByTestId('gap-out-of-target')).toHaveCount(0);
  await markDone(page, 13, 14);
  await expect(page.getByTestId('gap-out-of-target')).toHaveText(
    "8 points faits hors cible depuis l'annonce · comptés dans la vélocité, pas dans la cible",
  );
  await expect(page.getByTestId('gap-target')).toHaveCount(0);
});

test('E07-REQ-36 : échéance passée, les chances d’aujourd’hui laissent place au texte', async ({
  page,
}) => {
  await importText(page, refinedFile(deadline9));
  await withoutDelivery(page, 11);
  const today = page.getByTestId('gap-today');
  await expect(today).toContainText('échéance passée depuis 2 sprints');
  expect(await textOf(today)).toMatch(/sprint \d+ sprint \d+ échéance/);
});

test('E07-REQ-06 : toutes les US de la cible cochées, « Cible livrée au sprint 2 »', async ({
  page,
}) => {
  await importText(page, refinedFile());
  await withoutDelivery(page, 2);
  await markDone(page, 3, 4, 5, 7, 8, 9, 10, 11);
  expect(await headline(page)).toBe(
    'Cible livrée au sprint 2 annoncée au sprint 12 au P85, sprint 9 au P50',
  );
  await expect(page.getByTestId('monte-carlo')).toHaveCount(0);
  await expect(page.locator('app-histogram-chart')).toHaveCount(0);
  await expect(reannounceButton(page)).toHaveCount(0);
});

test('E07-REQ-06 : en fenêtre basse, la cible livrée garde P85 et P50 de l’annonce, annoncée une fois', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1160, height: 630 });
  await importText(page, refinedFile());
  await markDone(page, 3, 4, 5, 7, 8, 9, 10, 11);
  await expect(page.getByTestId('gap-headline')).toContainText('Cible livrée');
  await expect(page.locator('.gap-detail')).toBeVisible();
  await expect(page.locator('.gap-detail')).toHaveText(
    'annoncée au sprint 12 au P85, sprint 9 au P50',
  );
  await expect(page.getByTestId('target-delivered')).toBeVisible();
  await expect(page.getByTestId('target-delivered')).not.toHaveAttribute('role', 'status');
});

test('E07-REQ-11 : une annonce sans prévision affiche des tirets et propose de réannoncer', async ({
  page,
}) => {
  await importText(
    page,
    refinedFile((_, announcement) => (announcement['velocityHistory'] = '')),
  );
  expect(await headline(page)).toContain('Annonce sans prévision');
  expect(await textOf(page.getByTestId('gap-announcement'))).toBe('Annonce du 14/11/2026 — — —');
  await expect(page.getByTestId('gap-today')).toContainText(/sprint \d+/);
  await reannounceButton(page).click();
  await expect(reannounceDialog(page)).not.toContainText('au P85');
  await reannounceDialog(page).getByRole('button', { name: 'Réannoncer' }).click();
  expect(await headline(page)).toContain('Annonce tenue');
});

test('E07-REQ-20 : exportée puis affinée sans réimport, l’annonce porte sa date d’export', async ({
  page,
}) => {
  await importText(
    page,
    refinedFile((forecast) => {
      forecast['exportedAt'] = null;
      forecast['announcement'] = null;
      forecast.userStories.forEach((story) => (story['done'] = false));
    }),
  );
  await exportJson(page);
  await markDone(page, 1);
  await expect(page.getByTestId('gap-announcement')).toContainText(`Annonce du ${frenchDay()}`);
});

test('E07-REQ-25 : un historique raccourci affiche l’alerte à la place du bandeau', async ({
  page,
}) => {
  await importText(page, refinedFile());
  await page.locator('#velocity-history').fill('22 ; 19 ; 25 ; 17 ; 23');
  await page.locator('#velocity-history').press('Tab');
  await expect(page.getByTestId('short-history-alert')).toBeVisible();
  await expect(gap(page)).toHaveCount(0);
});

test('INV-5 : run et feedback modifiés depuis l’annonce sont nommés, avec leur ancienne valeur', async ({
  page,
}) => {
  await importText(page, refinedFile());
  const summary = page.getByTestId('hazards-summary');
  const state = page.getByTestId('parameters-state');
  await expect(state).toHaveText('Paramètres par défaut');
  await expect(page.getByTestId('velocity-capacity-note')).toContainText(
    'capacité totale du sprint, run compris',
  );
  const toggle = page.getByRole('button', { name: /^Run et feedback/ });
  await toggle.click();
  await page.locator('#run-end').press('ArrowRight');
  await page.locator('#run-end').press('ArrowRight');
  await toggle.click();
  expect(await textOf(summary)).toMatch(
    /^Run 10 % → 40 % · modifié depuis l'annonce \(était 10 % → 30 %\) · recalé à \d+ % d'avancement · Feedback 1 US par sprint$/,
  );
  await expect(state).toHaveText('Paramètres modifiés : run');
  await expect(state).not.toHaveClass(/tag-ok/);

  await toggle.click();
  await page.locator('#feedback').press('ArrowRight');
  await page.locator('#feedback').press('ArrowRight');
  await toggle.click();
  await expect(summary).toContainText(
    "Feedback 2 US par sprint · modifié depuis l'annonce (était 1)",
  );
  await expect(state).toHaveText('Paramètres modifiés : run et feedback');
});

test('E07-REQ-33 : la fenêtre propose l’échéance dans les deux comptes ; Échap et Annuler ne changent rien', async ({
  page,
}) => {
  await importText(page, refinedFile(deadline9));
  await addSprints(page, '21', '18', '24');
  // La valeur proposée part de l'échéance de l'annonce, pas du curseur.
  await setDeadline(page, 12);
  const before = await textOf(gap(page));
  await reannounceButton(page).click();
  const dialog = reannounceDialog(page);
  await expect(dialog).toContainText("L'annonce du 14/11/2026 (sprint 12 au P85) sera perdue");
  await expect(dialog).toContainText('exportez le JSON avant');
  const field = dialog.getByLabel("Nouvelle échéance, en sprints à partir d'aujourd'hui");
  const note = page.getByTestId('new-deadline-note');
  await expect(field).toHaveValue('6');
  await expect(field).toBeFocused();
  await expect(note).toHaveText("soit le sprint 9 de l'annonce du 14/11/2026");
  await dialog.getByRole('button', { name: 'Un sprint de plus' }).click();
  await expect(field).toHaveValue('7');
  await expect(note).toHaveText("soit le sprint 10 de l'annonce du 14/11/2026");

  // Hors de 2 à 20 : la raison, et rien à confirmer.
  for (const refused of ['1', '21', '', '6,5']) {
    await field.fill(refused);
    await expect(note).toHaveText('Saisissez un nombre entier, de 2 à 20 sprints.');
    await expect(dialog.getByRole('button', { name: 'Réannoncer' })).toBeDisabled();
  }
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(reannounceButton(page)).toBeFocused();
  await reannounceButton(page).click();
  await expect(field).toHaveValue('6');
  await dialog.getByRole('button', { name: 'Annuler' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(reannounceButton(page)).toBeFocused();
  expect(await textOf(gap(page))).toBe(before);
});

test('E07-REQ-32 : réannoncer avec 7 repart de zéro, daté du jour, et survit à l’export', async ({
  page,
}) => {
  await importText(page, refinedFile(deadline9));
  await addSprints(page, '21', '18', '24');
  const toggle = page.getByRole('button', { name: /^Run et feedback/ });
  await toggle.click();
  await page.locator('#run-end').press('ArrowRight');
  await toggle.click();
  await expect(page.getByTestId('hazards-summary')).toContainText("modifié depuis l'annonce");

  await reannounceButton(page).click();
  await reannounceDialog(page)
    .getByLabel("Nouvelle échéance, en sprints à partir d'aujourd'hui")
    .fill('7');
  await reannounceDialog(page).getByRole('button', { name: 'Réannoncer' }).click();
  await expect(reannounceDialog(page)).not.toBeVisible();
  await expect(reannounceButton(page)).toBeFocused();
  await expect(page.getByTestId('deadline-value')).toHaveText('7 sprints');
  expect(await headline(page)).toContain('Annonce tenue');
  await expect(page.getByTestId('gap-announcement')).toContainText(`Annonce du ${frenchDay()}`);
  await expect(page.getByTestId('gap-today')).toContainText('0 sprint passé');
  await expect(page.getByTestId('hazards-summary')).not.toContainText('modifié');
  await expect(page.getByTestId('parameters-state')).toHaveText('Paramètres par défaut');

  const shown = await textOf(gap(page));
  const text = await exportJson(page);
  await page.getByRole('button', { name: 'Effacer…' }).click();
  await page.getByTestId('confirm-dialog').getByRole('button', { name: 'Effacer' }).click();
  await importText(page, text);
  await expect(gap(page)).toBeVisible();
  expect(await textOf(gap(page))).toBe(shown);
});

test('E07-REQ-32 : un changement d’équipe passé reste « déjà passé » après la réannonce', async ({
  page,
}) => {
  await importText(page, refinedFile(teamChange(2)));
  await withoutDelivery(page, 3);
  await reannounceButton(page).click();
  await reannounceDialog(page).getByRole('button', { name: 'Réannoncer' }).click();
  await expect(page.getByTestId('team-summary')).toContainText('déjà passé depuis 2 sprints');
  await page.getByRole('button', { name: /^Composition de l'équipe/ }).click();
  await expect(page.locator('#team-change-sprint')).toBeDisabled();
  expect(JSON.parse(await exportJson(page)).team.changeSprint).toBe(-1);
});

const STATES: {
  name: string;
  file: () => string;
  setUp: (page: Page) => Promise<void>;
}[] = [
  {
    name: 'affinage',
    file: () => refinedFile(deadline9),
    setUp: (page) => addSprints(page, '21', '18', '24'),
  },
  {
    name: 'cible changée et travail hors cible',
    file: () => refinedFile(deadline9),
    setUp: async (page) => {
      await addSprints(page, '21', '18', '24');
      await addStory(page, 'Paiement fractionné', '8', 'M');
      await markDone(page, 6);
      await expect(page.getByTestId('gap-target')).toBeVisible();
      await expect(page.getByTestId('gap-out-of-target')).toBeVisible();
    },
  },
  {
    name: 'équipe déjà changée',
    file: () => refinedFile(teamChange(2)),
    setUp: (page) => addSprints(page, '21', '18', '24'),
  },
  {
    name: 'échéance passée',
    file: () => refinedFile(deadline9),
    setUp: (page) => withoutDelivery(page, 11),
  },
];

for (const state of STATES) {
  for (const [width, height] of [
    [1920, 1080],
    [1440, 900],
    [1280, 800],
    [1280, 720],
    [1160, 630],
  ]) {
    test(`pendant l’affinage, la prévision tient sans défiler en ${width} × ${height}, ${state.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await importText(page, state.file());
      await state.setUp(page);
      await openSettings(page);
      await expect(page.getByTestId('gap-today')).toHaveCount(1);
      const layout = await measure(page);
      expect(layout.page).toBeLessThanOrEqual(0);
      expect(layout.card).toBeLessThanOrEqual(0);
      expect(layout.comparison).toBeLessThanOrEqual(0);
      expect(layout.chart).toBeGreaterThanOrEqual(120);
      expect(layout.bottom).toBeGreaterThanOrEqual(0);

      // La colonne de gauche défile seule.
      const column = page.locator('.layout > .inputs-column');
      const top = await page.getByTestId('gap-headline').boundingBox();
      await column.hover();
      await page.mouse.wheel(0, 400);
      await expect.poll(() => column.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      expect(await page.getByTestId('gap-headline').boundingBox()).toEqual(top);

      await expect(page.getByTestId('gauss-note')).toBeVisible();
      if (height < 700) {
        await expect(page.getByTestId('gap-table')).not.toBeVisible();
        const compact = await page.getByTestId('gap-compact').boundingBox();
        expect(compact!.height).toBeLessThanOrEqual(34);
        const title = await page.locator('#forecast-title').boundingBox();
        expect(title!.height).toBeLessThanOrEqual(1);
      }
    });
  }
}

test('la première marque garde la ligne cochée à sa place à l’écran', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await importText(
    page,
    refinedFile((forecast) => {
      forecast['announcement'] = null;
      forecast.userStories.forEach((story) => (story['done'] = false));
    }),
  );
  const box = page.getByRole('checkbox', { name: 'US 5 réalisée', exact: true });
  await page.evaluate(() => window.scrollTo(0, 250));
  const before = await box.boundingBox();
  await box.check();
  await expect(gap(page)).toBeVisible();
  await expect
    .poll(async () => Math.abs((await box.boundingBox())!.y - before!.y))
    .toBeLessThanOrEqual(6);
});

test('E07-REQ-29 : les chances d’aujourd’hui se lisent à l’échéance de l’annonce, même déplacée', async ({
  page,
}) => {
  await importText(page, refinedFile());
  const before = await textOf(page.getByTestId('gap-today'));
  await setDeadline(page, 12);
  await expect(page.getByTestId('monte-carlo')).toContainText('de tenir le sprint 12');
  expect(await textOf(page.getByTestId('gap-today'))).toBe(before);
});
