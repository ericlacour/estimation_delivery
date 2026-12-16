import { Page, expect, test } from '@playwright/test';
import { EXAMPLE_HISTORY, openSettings, pasteBacklog, typeHistory } from './helpers';

/**
 * La colonne de la prévision tient entière, sans défiler : seule la colonne des saisies défile
 * (EXPERIENCE.md, DESIGN.md : sans débordement à partir de 1160 × 630). 1280 × 577 est la fenêtre
 * d'un écran 1920 × 1080 affiché à 150 %.
 */
const SIZES = [
  { width: 1160, height: 630 },
  { width: 1280, height: 577 },
  { width: 1280, height: 630 },
  { width: 1366, height: 657 },
  { width: 1280, height: 720 },
  { width: 1440, height: 789 },
  { width: 1920, height: 1080 },
];

/** Backlog Points Jira de 18 US : la comparaison affiche 1 à 10, 25, 30 (saisi), 50 et Tout le backlog. */
const NOTE_BACKLOG = Array.from(
  { length: 18 },
  (_, i) => `US ${i + 1}\t${[3, 5, 8, 13][i % 4]}\t${i * 3 + 1}`,
).join('\n');

/** Backlog Prio Jira : la comparaison affiche Critique, jusqu'à Haute, Moyenne, Faible, puis Tout le backlog. */
const JIRA_BACKLOG = 'A;8;Critique\nB;13;Haute\nC;21;Moyenne\nD;5;Faible\nE;8;Mineure';

const SCENARIOS: { name: string; setUp: (page: Page) => Promise<void>; rows: number }[] = [
  {
    name: 'exemple MoSCoW',
    rows: 4,
    setUp: async (page) => {
      await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
    },
  },
  {
    // Encart des ajouts du run et du feedback sous la carte Monte Carlo (story 3.2).
    name: 'exemple MoSCoW, run et feedback réglés',
    rows: 4,
    setUp: async (page) => {
      await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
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
      await expect(page.getByTestId('feedback-averages')).toBeVisible();
    },
  },
  {
    // Ajouts au P85 avec la ligne de l'équipe (story 4.2) : l'encart le plus long.
    name: 'exemple MoSCoW, run, feedback et équipe réglés',
    rows: 4,
    setUp: async (page) => {
      await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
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
      await page.locator('#team-bottleneck').selectOption('developers');
      await page.locator('#team-developersAfter').fill('5');
      await page.locator('#team-developersAfter').press('Tab');
      await expect(page.getByTestId('hazard-additions')).toContainText(
        "le changement d'équipe retire",
      );
    },
  },
  {
    name: 'Prio Jira, cinq lignes de comparaison',
    rows: 5,
    setUp: async (page) => {
      await page.getByLabel('Technique de priorisation').selectOption({ label: 'Prio Jira' });
      await pasteBacklog(page, JIRA_BACKLOG);
      await typeHistory(page, EXAMPLE_HISTORY);
    },
  },
  {
    name: 'Points Jira, cinq lignes de comparaison',
    rows: 5,
    setUp: async (page) => {
      await page.getByLabel('Technique de priorisation').selectOption({ label: 'Points Jira' });
      await pasteBacklog(page, NOTE_BACKLOG);
      await typeHistory(page, EXAMPLE_HISTORY);
      const noteMax = page.locator('#note-max');
      await noteMax.fill('30');
      await noteMax.press('Tab');
    },
  },
];

for (const scenario of SCENARIOS) {
  for (const size of SIZES) {
    test(`la prévision tient sans défiler en ${size.width} × ${size.height}, ${scenario.name}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto('/');
      await openSettings(page);
      await scenario.setUp(page);
      await expect(page.getByTestId('gauss')).toBeVisible();
      await expect(page.locator('.comparison-table tbody tr')).toHaveCount(scenario.rows);

      const layout = await page.evaluate(() => {
        const card = document.querySelector('.forecast-card') as HTMLElement;
        const comparison = document.querySelector('.comparison') as HTMLElement;
        const plot = document.querySelector('.chart-plot') as HTMLElement;
        return {
          verticalOverflow: card.scrollHeight - card.clientHeight,
          horizontalOverflow: comparison.scrollWidth - comparison.clientWidth,
          chartHeight: plot.getBoundingClientRect().height,
        };
      });
      expect(layout.verticalOverflow).toBeLessThanOrEqual(0);
      expect(layout.horizontalOverflow).toBeLessThanOrEqual(0);
      // Le graphique garde sa hauteur minimale : 150 px, 120 px sous 700 px de haut.
      expect(layout.chartHeight).toBeGreaterThanOrEqual(size.height < 700 ? 120 : 150);
    });
  }
}
