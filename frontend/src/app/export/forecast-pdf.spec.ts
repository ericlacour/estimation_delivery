import { pdfPageCount, pdfPages } from '../../../e2e/pdf-text';
import {
  ForecastReport,
  PdfStoryRow,
  buildForecastPdf,
  pdfFileName,
  pdfText,
} from './forecast-pdf';

/** Image PNG de 1 × 1 pixel, à la place du graphique dessiné par `charts`. */
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const NBSP = '\u00a0';

function stories(count: number): PdfStoryRow[] {
  return Array.from({ length: count }, (_, i) => ({
    number: `US ${i + 1}`,
    title: `Fonction ${i + 1}`,
    points: '5',
    priority: 'Must',
  }));
}

/** Rapport de l'exemple, tel que `ui` le formate (espaces insécables comprises). */
function report(overrides: Partial<ForecastReport> = {}): ForecastReport {
  return {
    rubric: 'Prévision de livraison',
    title: 'Équipe Atlas — Projet Portail client',
    detailRubric: 'Prévision de livraison · détail',
    dateLabel: 'Prévision du 11/12/2026',
    answer: { chances: `83${NBSP}%`, text: 'de chances de livrer Must + Should en 5 sprints' },
    answerDetail: `85${NBSP}% de chances en 6 sprints, 50${NBSP}% en 5 sprints · 12 US, 128 points · Monte Carlo, 10${NBSP}000 tirages`,
    partialNotice: null,
    monteCarlo: {
      name: 'Monte Carlo',
      p85: '6',
      p85Label: 'sprints au P85 · P50 : 5 sprints',
      chances: `83${NBSP}%`,
      chancesLabel: 'de chances en 5 sprints',
    },
    gauss: {
      name: 'Loi de Gauss — sans run, feedback ni équipe',
      p85: '6',
      p85Label: 'sprints au P85 · P50 : 5 sprints',
      chances: `81${NBSP}%`,
      chancesLabel: 'de chances en 5 sprints',
    },
    chartTitle: 'Sprints nécessaires — Monte Carlo et Gauss',
    chartLegend: {
      monteCarlo: `Monte Carlo : part des 10${NBSP}000 tirages finis en N sprints`,
      gauss: 'Loi de Gauss',
      deadline: 'Échéance ; au-delà, barres estompées',
    },
    hypothesesTitle: 'Hypothèses',
    hypotheses: [
      'Cible : Must + Should · 12 US, 128 points',
      'Échéance : 5 sprints',
      'Historique : 10 sprints (28 ; 35 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29), moyenne 28,6',
      `10${NBSP}000 tirages · graine 20261208`,
      'Date de la prévision : 11/12/2026',
    ],
    defaultParameters: 'Paramètres du modèle : par défaut',
    modifiedParametersTitle: 'Paramètres du modèle modifiés :',
    modifiedParameters: [],
    comparisonTitle: 'Comparaison des cibles — échéance 5 sprints',
    comparisonHeaders: [
      'Cible',
      'Points',
      'P85 Monte Carlo',
      'Chances Monte Carlo',
      'Chances Gauss',
    ],
    comparison: [
      {
        target: 'Les Must',
        points: '81 points',
        p85: '4 sprints',
        monteCarloChances: `>${NBSP}99${NBSP}%`,
        gaussChances: `98${NBSP}%`,
        active: false,
      },
      {
        target: 'Must + Should',
        points: '128 points',
        p85: '6 sprints',
        monteCarloChances: `83${NBSP}%`,
        gaussChances: `81${NBSP}%`,
        active: true,
      },
    ],
    velocityTitle: 'Historique de vélocité — 10 sprints, moyenne 28,6, écart-type 7,6',
    velocity: ['28', '35', '22', '31', '40', '26', '33', '12', '30', '29'],
    velocityHeaders: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10'],
    ignoredTitle: 'Saisies ignorées',
    ignoredHeaders: ['Saisie', 'Raison'],
    ignored: [],
    storiesTitle: 'US de la cible Must + Should — 12 US, 128 points',
    storyHeaders: ['N°', 'Titre', 'Points', 'Priorité'],
    stories: stories(12),
    footer:
      'Calculé sur le poste du PO avec l’outil Prévision de livraison. Le fichier JSON de la même date permet de rejouer la prévision.',
    brand: 'OVIA · Pilotage agile',
    ...overrides,
  };
}

async function pagesOf(value: ForecastReport): Promise<{ pages: string[]; count: number }> {
  const blob = await buildForecastPdf(value, PNG);
  expect(blob.type).toBe('application/pdf');
  const buffer = new Uint8Array(await blob.arrayBuffer());
  return { pages: pdfPages(buffer), count: pdfPageCount(buffer) };
}

describe('pdfText', () => {
  it('ramène le texte au Latin-1 d’Helvetica (AD-12)', () => {
    expect(pdfText(`10${NBSP}000 tirages · 83\u202f%`)).toBe('10 000 tirages · 83 %');
    expect(pdfText('Gauss — sans run – ni équipe')).toBe('Gauss - sans run - ni équipe');
    expect(pdfText('l’outil « Prévision »…')).toBe("l'outil « Prévision »...");
    expect(pdfText('≥ 3 ✓')).toBe('? 3 ?');
    expect(pdfText('N° Écart-type, cœur')).toBe('N° Écart-type, coeur');
  });
});

describe('pdfFileName', () => {
  it('nomme le fichier avec la date locale du jour, comme le JSON (E05-REQ-16)', () => {
    expect(pdfFileName(new Date(2026, 11, 10, 23, 30))).toBe('prevision-2026-12-10.pdf');
  });
});

describe('buildForecastPdf', () => {
  it('écrit la réponse, les cartes et les hypothèses en page 1 (E05-REQ-19 à 22, INV-1, INV-2)', async () => {
    const { pages, count } = await pagesOf(report());
    expect(count).toBe(2);
    expect(pages).toHaveLength(2);
    const [summary] = pages;
    expect(summary).toContain(
      'PRÉVISION DE LIVRAISON Équipe Atlas - Projet Portail client Prévision du 11/12/2026 83 % de chances de livrer Must + Should en 5 sprints',
    );
    expect(summary).toContain(
      '85 % de chances en 6 sprints, 50 % en 5 sprints · 12 US, 128 points · Monte Carlo, 10 000 tirages',
    );
    expect(summary).toContain('Loi de Gauss - sans run, feedback ni équipe');
    expect(summary).toContain('81 %');
    expect(summary).toContain(
      'Historique : 10 sprints (28 ; 35 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29), moyenne 28,6',
    );
    expect(summary).toContain('10 000 tirages · graine 20261208');
    expect(summary).toContain('Date de la prévision : 11/12/2026');
    expect(summary).toContain('Paramètres du modèle : par défaut');
    expect(summary).toContain('Page 1 / 2');
    expect(summary).toContain("Calculé sur le poste du PO avec l'outil Prévision de livraison.");
    expect(summary).not.toContain('Calculé sans');
    expect(pages[1]).toContain('Page 2 / 2');
  });

  it('nomme chaque paramètre modifié avec sa valeur par défaut (E05-REQ-22, INV-5)', async () => {
    const { pages } = await pagesOf(
      report({
        modifiedParameters: [{ name: 'Réserve', defaultValue: `25${NBSP}%`, value: `30${NBSP}%` }],
      }),
    );
    expect(pages[0]).toContain('Paramètres du modèle modifiés : Réserve : 30 % (défaut 25 %)');
    expect(pages[0]).not.toContain('Paramètres du modèle : par défaut');
  });

  it('signale le calcul partiel en page 1 et liste chaque saisie ignorée en page 2 (E05-REQ-23, 24)', async () => {
    const { pages } = await pagesOf(
      report({
        partialNotice: 'Calculé sans 2 US et 1 sprint invalides : voir le détail page 2.',
        ignored: [
          { input: 'US 3', reason: 'le titre est vide.' },
          { input: 'US 7', reason: '« 3? » n’est pas un nombre de points.' },
          { input: 'Sprint 2', reason: '« abc » n’est pas un nombre positif.' },
        ],
      }),
    );
    expect(pages[0]).toContain('Calculé sans 2 US et 1 sprint invalides : voir le détail page 2.');
    expect(pages[1]).toContain(
      "Saisies ignorées Saisie Raison US 3 le titre est vide. US 7 « 3? » n'est pas un nombre de points. Sprint 2 « abc » n'est pas un nombre positif.",
    );
  });

  it('écrit la comparaison, l’historique et les US de la cible en page 2', async () => {
    const { pages } = await pagesOf(report());
    const detail = pages[1];
    expect(detail).toContain('PRÉVISION DE LIVRAISON · DÉTAIL');
    expect(detail).toContain(
      'Comparaison des cibles - échéance 5 sprints Cible Points P85 Monte Carlo Chances Monte Carlo Chances Gauss',
    );
    expect(detail).toContain('Must + Should 128 points 6 sprints 83 % 81 %');
    expect(detail).toContain('S1 S2 S3 S4 S5 S6 S7 S8 S9 S10 28 35 22 31 40 26 33 12 30 29');
    expect(detail).toContain('N° Titre Points Priorité US 1 Fonction 1 5 Must');
    expect(detail).not.toContain('Saisies ignorées');
  });

  it('répète l’en-tête des US sur chaque page de détail, et numérote « Page k / N » (E05-REQ-25)', async () => {
    const { pages, count } = await pagesOf(
      report({ stories: stories(45), storiesTitle: 'US de la cible Tout le backlog — 45 US' }),
    );
    expect(count).toBeGreaterThanOrEqual(3);
    expect(pages).toHaveLength(count);
    pages.forEach((page, index) => {
      expect(page).toContain(`Page ${index + 1} / ${count}`);
    });
    for (const detail of pages.slice(1)) {
      expect(detail).toContain('N° Titre Points Priorité');
      expect(detail).toContain('PRÉVISION DE LIVRAISON · DÉTAIL');
    }
    // Toutes les US, une seule fois, dans l'ordre du backlog.
    const numbers = pages.join(' ').match(/US \d+ Fonction/g) ?? [];
    expect(numbers).toEqual(stories(45).map((story) => `${story.number} Fonction`));
  });

  it('titre « Prévision de livraison » seul sans nom d’équipe (E05-REQ-16)', async () => {
    const { pages } = await pagesOf(report({ rubric: null, title: 'Prévision de livraison' }));
    expect(pages[0].startsWith('Prévision de livraison Prévision du 11/12/2026 83 %')).toBe(true);
  });
});
