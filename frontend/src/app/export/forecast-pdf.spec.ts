import {
  PdfTextRun,
  pdfHasImage,
  pdfPageCount,
  pdfPages,
  pdfTextRuns,
} from '../../../e2e/pdf-text';
import {
  ForecastReport,
  PDF_PAGE,
  PDF_TOOL_UPDATED,
  PdfAnnouncement,
  PdfStoryRow,
  buildForecastPdf,
  loadPdfLibraries,
  pdfFileName,
  pdfText,
} from './forecast-pdf';

/** Image PNG de 1 × 1 pixel, à la place du graphique dessiné par `charts`. */
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const NBSP = '\u00a0';

const FOOTER =
  'Calculé sur le poste du PO avec l’outil Prévision de livraison. Exportez la prévision en JSON le même jour pour pouvoir la rejouer.';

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
    forecast: {
      answer: { chances: `83${NBSP}%`, text: 'de chances de livrer Must + Should en 5 sprints' },
      answerDetail: `85${NBSP}% de chances en 6 sprints, 50${NBSP}% en 5 sprints · 12 US, 128 points · Monte Carlo, 10${NBSP}000 tirages`,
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
    },
    announcement: null,
    partialNotice: null,
    chartTitle: 'Sprints nécessaires — Monte Carlo et Gauss',
    chartLegend: {
      monteCarlo: `Monte Carlo : part des 10${NBSP}000 tirages finis en N sprints`,
      gauss: 'Loi de Gauss',
      deadline: 'Échéance ; au-delà, barres estompées',
      pastSprints: null,
    },
    hypothesesTitle: 'Hypothèses',
    hypotheses: [
      { text: 'Cible : Must + Should · 12 US, 128 points' },
      { text: 'Échéance : 5 sprints' },
      {
        text: 'Historique : 10 sprints (28 ; 35 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29), moyenne 28,6',
        abbreviated: `Historique : 10 sprints, moyenne 28,6 (détail page ${PDF_PAGE})`,
      },
      { text: `10${NBSP}000 tirages · graine 20261208` },
      { text: 'Date de la prévision : 11/12/2026' },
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
    footer: FOOTER,
    brand: 'OVIA · Pilotage agile',
    ...overrides,
  };
}

async function bufferOf(value: ForecastReport): Promise<Uint8Array> {
  const blob = await buildForecastPdf(value, PNG);
  expect(blob.type).toBe('application/pdf');
  return new Uint8Array(await blob.arrayBuffer());
}

async function pagesOf(value: ForecastReport): Promise<{ pages: string[]; count: number }> {
  const buffer = await bufferOf(value);
  return { pages: pdfPages(buffer), count: pdfPageCount(buffer) };
}

/** Largeur d'un morceau de texte, en mm, mesurée par jsPDF avec sa police et sa taille. */
async function widthOf(run: PdfTextRun): Promise<number> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFont('helvetica', run.font === 'F2' ? 'bold' : 'normal');
  doc.setFontSize(run.size);
  return doc.getTextWidth(run.text);
}

/**
 * `count` vélocités de 100 à 139, du plus ancien au plus récent sprint : à 300 sprints, la liste
 * ne tient pas dans l'encadré des hypothèses.
 */
function longHistory(
  count: number,
): Pick<ForecastReport, 'velocity' | 'velocityHeaders' | 'velocityTitle' | 'hypotheses'> {
  const velocity = Array.from({ length: count }, (_, i) => String(100 + ((i * 7) % 40)));
  const base = report();
  return {
    velocity,
    velocityHeaders: velocity.map((_, i) => `S${i + 1}`),
    velocityTitle: `Historique de vélocité — ${count} sprints, moyenne 119,5, écart-type 11,5`,
    hypotheses: base.hypotheses.map((hypothesis) =>
      hypothesis.abbreviated === undefined
        ? hypothesis
        : {
            text: `Historique : ${count} sprints (${velocity.join(' ; ')}), moyenne 119,5`,
            abbreviated: `Historique : ${count} sprints, moyenne 119,5 (détail page ${PDF_PAGE})`,
          },
    ),
  };
}

/** Haut de l'encadré des hypothèses, sous l'en-tête et les cartes, en mm. */
const BOX_TOP = 60;
/** Bas de l'encadré des hypothèses (et du graphique), en mm : au-dessus du pied. */
const BOX_BOTTOM = 192;
/** Bord gauche de la colonne des hypothèses, en mm. */
const HYPOTHESES_LEFT = 185;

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
    expect(summary).toContain(
      "Calculé sur le poste du PO avec l'outil Prévision de livraison. Exportez la prévision en JSON le même jour pour pouvoir la rejouer.",
    );
    expect(summary).not.toContain('fichier JSON de la même date');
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
        partialNotice: `Calculé sans 2 US et 1 sprint invalides : voir le détail page ${PDF_PAGE}.`,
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

  it('rend un « é » décomposé (NFD) comme le « é » composé (REQ-01)', async () => {
    const decomposed = 'Équipe Atlas — Démo';
    expect(decomposed).not.toBe('Équipe Atlas — Démo');
    expect(pdfText(decomposed)).toBe('Équipe Atlas - Démo');
    const { pages } = await pagesOf(
      report({
        title: decomposed,
        stories: [{ number: 'US 1', title: 'Résumé', points: '5', priority: 'Must' }],
      }),
    );
    expect(pages[0]).toContain('Équipe Atlas - Démo');
    expect(pages[1]).toContain('US 1 Résumé 5 Must');
    expect(pages.join(' ')).not.toContain('e?');
  });

  it('remplace tout caractère hors Latin-1 par « ? » (REQ-02)', async () => {
    expect(pdfText('Budget 5 k€')).toBe('Budget 5 k?');
    expect(pdfText('Équipe Ω')).toBe('Équipe ?');
    const { pages } = await pagesOf(report({ title: 'Budget 5 k€ · Équipe Ω' }));
    expect(pages[0]).toContain('Budget 5 k? · Équipe ?');
  });

  it('écrit la suite du P85 au plafond sans chevaucher les chances, P85 et chances compris (REQ-03, INV-1)', async () => {
    const capped = {
      p85: 'plus de 200',
      p85Label: 'sprints au P85 · P50 : plus de 200 sprints',
      chances: `<${NBSP}1${NBSP}%`,
      chancesLabel: 'de chances en 5 sprints',
    };
    const buffer = await bufferOf(
      report({
        forecast: {
          ...report().forecast!,
          monteCarlo: { name: 'Monte Carlo', ...capped },
          gauss: { name: 'Loi de Gauss — sans run, feedback ni équipe', ...capped },
        },
      }),
    );
    const runs = pdfTextRuns(buffer).filter((run) => run.page === 1);
    const p85Runs = runs.filter((run) => run.text === 'plus de 200' && run.size === 20);
    expect(p85Runs).toHaveLength(2);
    for (const p85 of p85Runs) {
      // Les morceaux de la carte, dans l'ordre du dessin : P85, suite du P85, chances, libellé.
      const start = runs.indexOf(p85);
      const chancesIndex = runs.findIndex(
        (run, index) => index > start && run.text === '< 1 %' && run.size === 14,
      );
      expect(chancesIndex).toBeGreaterThan(start + 1);
      const chances = runs[chancesIndex];
      const label = runs.slice(start + 1, chancesIndex);
      expect(
        label
          .map((run) => run.text)
          .join(' ')
          .replace(/\s+/g, ' '),
      ).toBe('sprints au P85 · P50 : plus de 200 sprints');
      for (const run of label) {
        expect(run.x).toBeGreaterThanOrEqual(p85.x + (await widthOf(p85)));
        expect(run.x + (await widthOf(run))).toBeLessThan(chances.x);
      }
      expect(runs[chancesIndex + 1].text).toBe('de chances en 5 sprints');
    }
  });

  it('borne l’encadré des hypothèses et abrège un historique de 300 sprints, détail complet (REQ-04, REQ-05, INV-6)', async () => {
    const history = longHistory(300);
    const buffer = await bufferOf(report(history));
    const pages = pdfPages(buffer);
    expect(pages[0]).toContain('Historique : 300 sprints, moyenne 119,5 (détail page 2)');
    expect(pages[0]).not.toContain('Historique : 300 sprints (');
    expect(pages[0]).toContain('Date de la prévision : 11/12/2026');
    expect(pages[0]).toContain('Paramètres du modèle : par défaut');
    // Rien de l'encadré ne descend sous son cadre.
    const boxRuns = pdfTextRuns(buffer).filter(
      (run) =>
        run.page === 1 && run.x >= HYPOTHESES_LEFT && run.y > BOX_TOP && run.y < BOX_BOTTOM + 4,
    );
    expect(boxRuns.length).toBeGreaterThan(0);
    for (const run of boxRuns) {
      expect(run.y).toBeLessThan(BOX_BOTTOM);
    }
    // Les 300 vélocités en page de détail, par rangées de 15.
    expect(pages[1]).toContain('Historique de vélocité - 300 sprints');
    const detail = pages.slice(1).join(' ');
    for (let start = 0; start < 300; start += 15) {
      const headers = history.velocityHeaders.slice(start, start + 15).join(' ');
      const values = history.velocity.slice(start, start + 15).join(' ');
      expect(detail).toContain(`${headers} ${values}`);
    }
  });

  it('garde l’historique complet quand il tient dans l’encadré (REQ-05)', async () => {
    const { pages } = await pagesOf(report());
    expect(pages[0]).toContain(
      'Historique : 10 sprints (28 ; 35 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29), moyenne 28,6',
    );
    expect(pages[0]).not.toContain('détail page');
  });

  it('coupe une hypothèse sans version abrégée à la hauteur du cadre, par « ... » (REQ-04, REQ-07)', async () => {
    const long = Array.from({ length: 400 }, (_, i) => `valeur ${i}`).join(' ; ');
    const buffer = await bufferOf(
      report({ hypotheses: [{ text: 'Cible : Must + Should' }, { text: `Équipe : ${long}` }] }),
    );
    const boxRuns = pdfTextRuns(buffer).filter(
      (run) =>
        run.page === 1 && run.x >= HYPOTHESES_LEFT && run.y > BOX_TOP && run.y < BOX_BOTTOM + 4,
    );
    for (const run of boxRuns) {
      expect(run.y).toBeLessThan(BOX_BOTTOM);
    }
    const texts = boxRuns.map((run) => run.text);
    // La dernière ligne gardée de l'hypothèse finit par « ... », puis viennent les paramètres.
    expect(texts.at(-1)).toBe('Paramètres du modèle : par défaut');
    expect(texts.at(-2)?.endsWith('...')).toBe(true);
  });

  it('renvoie à la page réelle des saisies ignorées et de l’historique (REQ-06)', async () => {
    const comparison = Array.from({ length: 40 }, (_, i) => ({
      target: `Les notes de 1 à ${i + 1}`,
      points: `${(i + 1) * 5} points`,
      p85: `${i + 1} sprints`,
      monteCarloChances: `50${NBSP}%`,
      gaussChances: `50${NBSP}%`,
      active: i === 9,
    }));
    const { pages } = await pagesOf(
      report({
        ...longHistory(300),
        comparison,
        partialNotice: `Calculé sans 2 US invalides : voir le détail page ${PDF_PAGE}.`,
        ignored: [
          { input: 'US 3', reason: 'le titre est vide.' },
          { input: 'US 7', reason: '« 3? » n’est pas un nombre de points.' },
        ],
      }),
    );
    const ignoredPage =
      pages.findIndex((page) => page.includes('Saisies ignorées Saisie Raison')) + 1;
    const velocityPage =
      pages.findIndex((page) => page.includes('Historique de vélocité - 300 sprints')) + 1;
    expect(velocityPage).toBeGreaterThan(2);
    expect(ignoredPage).toBeGreaterThan(velocityPage);
    expect(pages[0]).toContain(`Calculé sans 2 US invalides : voir le détail page ${ignoredPage}.`);
    expect(pages[0]).toContain(
      `Historique : 300 sprints, moyenne 119,5 (détail page ${velocityPage})`,
    );
    expect(pages.join(' ')).not.toContain(PDF_PAGE);
  });

  it('termine par « ... » un titre de plus de deux lignes et une sous-ligne trop longue (REQ-07)', async () => {
    const title = Array.from({ length: 40 }, (_, i) => `Équipe ${i + 1}`).join(' ');
    const answerDetail = `${report().forecast!.answerDetail} · ${'hypothèse longue '.repeat(30)}`;
    const buffer = await bufferOf(
      report({ title, forecast: { ...report().forecast!, answerDetail } }),
    );
    const runs = pdfTextRuns(buffer).filter((run) => run.page === 1);
    const titleRuns = runs.filter((run) => run.font === 'F2' && run.size >= 11 && run.y < 27);
    expect(titleRuns).toHaveLength(2);
    expect(titleRuns[1].text.endsWith('...')).toBe(true);
    expect(title.startsWith(titleRuns[0].text)).toBe(true);
    const detail = runs.filter((run) => run.size === 9.5 && run.font === 'F1');
    expect(detail).toHaveLength(1);
    expect(detail[0].text.endsWith('...')).toBe(true);
    expect(detail[0].text.startsWith('85 % de chances en 6 sprints')).toBe(true);
    // Les lignes gardées tiennent dans la largeur de la page.
    for (const run of [...titleRuns, ...detail]) {
      expect(run.x + (await widthOf(run))).toBeLessThan(297 - 14);
    }
  });

  it('donne une raison française quand le code de l’export ne se charge plus (REQ-08)', async () => {
    const browserError = new TypeError(
      'Failed to fetch dynamically imported module: https://exemple.test/chunk-ABC123.js',
    );
    const failing = buildForecastPdf(report(), PNG, () =>
      loadPdfLibraries(() => Promise.reject(browserError)),
    );
    await expect(failing).rejects.toThrow(PDF_TOOL_UPDATED);
    await expect(failing).rejects.toMatchObject({ cause: browserError });
    expect(PDF_TOOL_UPDATED).toBe("l'outil a été mis à jour : rechargez la page");
  });

  it('dessine l’image du graphique en page 1 (E05-REQ-20)', async () => {
    const buffer = await bufferOf(report());
    expect(pdfHasImage(buffer, 1)).toBe(true);
    expect(pdfHasImage(buffer, 2)).toBe(false);
  });

  it('trace l’échéance de la légende d’un trait Violine de 1 mm (E08-REQ-18)', async () => {
    const buffer = await bufferOf(report());
    let pdf = '';
    for (const byte of buffer) {
      pdf += String.fromCharCode(byte);
    }
    // Trait vertical Violine : couleur, épaisseur en points (1 mm = 2,83 pt), puis un segment.
    const strokes = [
      ...pdf.matchAll(
        /0\.32 0\.07 0\.15 RG\s+([\d.]+) w\s+([\d.]+) [\d.]+ m\s+([\d.]+) [\d.]+ l\s+S/g,
      ),
    ].filter(([, , fromX, toX]) => fromX === toX);
    expect(strokes).toHaveLength(1);
    expect(Number(strokes[0][1])).toBeCloseTo(72 / 25.4, 3);
  });

  it('finit chaque page par le pied, sans chevaucher la marque (REQ-12)', async () => {
    const buffer = await bufferOf(report({ stories: stories(45) }));
    const pages = pdfPages(buffer);
    expect(pages.length).toBeGreaterThanOrEqual(3);
    for (const page of pages) {
      expect(page.endsWith(`${pdfText(FOOTER)} OVIA · Pilotage agile`)).toBe(true);
    }
    const runs = pdfTextRuns(buffer).filter((run) => run.page === 1);
    const footer = runs.find((run) => run.text === pdfText(FOOTER))!;
    const brand = runs.find((run) => run.text === 'OVIA · Pilotage agile')!;
    expect(footer.x + (await widthOf(footer))).toBeLessThan(brand.x);
  });
});

describe('page 1 de l’affinage (E07, story 7.4)', () => {
  const announcement: PdfAnnouncement = {
    answer: [
      { text: "1 sprint de retard sur l'annonce du 14/11/2026", tone: 'alert' },
      { text: ': sprint 9 au P85 au lieu du sprint 8', tone: 'plain' },
      { text: `· chances de tenir le sprint 9 : 92${NBSP}% à l'annonce →`, tone: 'plain' },
      { text: `84${NBSP}%`, tone: 'alert' },
      { text: "aujourd'hui", tone: 'plain' },
    ],
    detail: "3 sprints passés depuis l'annonce · Les Must : 86 points restants sur 120",
    targetGap: "Cible : 120 → 128 points, +1 US depuis l'annonce",
    outOfTarget: "8 points faits hors cible depuis l'annonce · comptés dans la vélocité",
    headers: ['Annonce · 14/11/2026', "Aujourd'hui"],
    rows: [
      { label: 'P85', announcement: 'sprint 8', today: 'sprint 9 (3 + 6)' },
      { label: 'P50', announcement: 'sprint 7', today: 'sprint 7 (3 + 4)' },
      {
        label: 'Chances de tenir le sprint 9',
        announcement: `92${NBSP}%`,
        today: `84${NBSP}%`,
      },
      { label: 'Cible', announcement: 'Les Must, 120 points', today: 'Les Must, 128 points' },
    ],
  };

  it('met la comparaison à la place de la réponse et des cartes (E07-REQ-19, 21)', async () => {
    const { pages, count } = await pagesOf(report({ forecast: null, announcement }));
    expect(count).toBe(2);
    expect(pages[0]).toContain(
      "1 sprint de retard sur l'annonce du 14/11/2026 : sprint 9 au P85 au lieu du sprint 8 · " +
        "chances de tenir le sprint 9 : 92 % à l'annonce -> 84 % aujourd'hui 3 sprints passés",
    );
    expect(pages[0]).toContain("Cible : 120 -> 128 points, +1 US depuis l'annonce 8 points faits");
    expect(pages[0]).toContain(
      "Annonce · 14/11/2026 Aujourd'hui P85 sprint 8 sprint 9 (3 + 6) P50 sprint 7 sprint 7 (3 + 4) " +
        'Chances de tenir le sprint 9 92 % 84 % Cible Les Must, 120 points Les Must, 128 points',
    );
    expect(pages[0]).not.toContain('de chances de livrer');
    expect(pages[0]).not.toContain('Loi de Gauss - sans run');
  });

  it('ne coupe jamais « 92 % » et garde la phrase dans la page (E07-REQ-19)', async () => {
    const long = 'sprint plus de 200 au P85 au lieu du sprint plus de 200, '.repeat(4);
    const buffer = await bufferOf(
      report({
        forecast: null,
        announcement: {
          ...announcement,
          answer: [...announcement.answer, { text: long, tone: 'plain' }],
        },
      }),
    );
    const runs = pdfTextRuns(buffer).filter(({ page }) => page === 1);
    expect(runs.some(({ text }) => text.startsWith('%'))).toBe(false);
    expect(Math.max(...runs.map(({ x }) => x))).toBeLessThan(297 - 14);
    expect(pdfPageCount(buffer)).toBe(2);
  });

  it('n’a pas d’image pour une cible livrée, et nomme les sprints passés sinon', async () => {
    const value = report({ forecast: null, announcement });
    const blob = await buildForecastPdf(value, null);
    const buffer = new Uint8Array(await blob.arrayBuffer());
    expect(pdfHasImage(buffer, 1)).toBe(false);
    expect(pdfPages(buffer)[0]).not.toContain('Loi de Gauss');
    const { pages } = await pagesOf({
      ...value,
      chartLegend: { ...value.chartLegend, pastSprints: 'Sprints passés' },
    });
    expect(pages[0]).toContain('Sprints passés');
  });
});
