import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Page, expect } from '@playwright/test';
import { backlogRows, openTracking, textOf } from './helpers';

/** Aides des tests d'une Prévision affinée (E07) : bandeau de l'écran et PDF. */

// Les tests partent du dossier `frontend/`.
const EXAMPLES_DIR = join(resolve(process.cwd(), '..', 'contract'), 'examples');

type Json = Record<string, unknown> & { userStories: Record<string, unknown>[] };

/**
 * `valide-v6-affinee.json` : Must de 120 points, US 1 et 2 cochées, annonce du 14/11/2026 avec
 * 6 sprints d'historique et l'échéance 8. `edit` modifie la Prévision et son annonce.
 */
export function refinedFile(
  edit: (forecast: Json, announcement: Json) => void = () => undefined,
): string {
  const refined = JSON.parse(readFileSync(join(EXAMPLES_DIR, 'valide-v6-affinee.json'), 'utf8'));
  edit(refined, refined.announcement);
  return JSON.stringify(refined);
}

/** Échéance 9 dans l'annonce et aujourd'hui. */
export function deadline9(forecast: Json, announcement: Json): void {
  forecast['deadline'] = 9;
  announcement['deadline'] = 9;
}

/** Changement d'équipe au sprint `sprint` de l'annonce. */
export function teamChange(sprint: number): (forecast: Json, announcement: Json) => void {
  return (forecast, announcement) => {
    deadline9(forecast, announcement);
    for (const body of [forecast, announcement]) {
      body['team'] = { ...(body['team'] as object), changeSprint: sprint };
    }
  };
}

export async function importText(page: Page, text: string): Promise<void> {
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

/** Sprints finis depuis l'annonce, affichés sous le champ de saisie. */
async function finishedSprints(page: Page): Promise<number> {
  return parseInt(await textOf(page.getByTestId('since-announcement-count')), 10);
}

/**
 * Finit des sprints par `finish`, puis attend qu'ils soient comptés à l'écran : Angular affiche un
 * instant après l'action, et une lecture immédiate rendrait les chiffres d'avant.
 */
async function finishSprints(
  page: Page,
  count: number,
  finish: () => Promise<void>,
): Promise<void> {
  const before = await finishedSprints(page);
  await finish();
  await expect.poll(() => finishedSprints(page)).toBe(before + count);
}

export async function addSprints(page: Page, ...velocities: string[]): Promise<void> {
  await finishSprints(page, velocities.length, async () => {
    for (const velocity of velocities) {
      await page.getByLabel('Vélocité du sprint fini').fill(velocity);
      await page.getByLabel('Vélocité du sprint fini').press('Enter');
    }
  });
}

export async function withoutDelivery(page: Page, count: number): Promise<void> {
  await finishSprints(page, count, async () => {
    for (let i = 0; i < count; i++) {
      await page.getByRole('button', { name: 'Fini sans livraison' }).click();
    }
  });
}

export async function markDone(page: Page, ...numbers: number[]): Promise<void> {
  for (const number of numbers) {
    await page.getByRole('checkbox', { name: `US ${number} réalisée`, exact: true }).check();
  }
}

export async function addStory(page: Page, title: string, points: string, priority: string) {
  const count = await backlogRows(page).count();
  await page.getByRole('button', { name: '+ Ajouter une US' }).click();
  const row = backlogRows(page).nth(count);
  await row.locator('.cell-input').first().fill(title);
  await row.locator('.cell-points').first().fill(points);
  await row.locator('.cell-points').first().press('Tab');
  await row.locator('.cell-priority').selectOption(priority);
}
