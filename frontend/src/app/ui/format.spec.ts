import {
  AnnouncementComparison,
  ComparedForecast,
  TeamOutlook,
} from '../forecast/forecast-calculation';
import { DEFAULT_TEAM, TeamComposition } from '../model';
import {
  announcementDateText,
  announcementGapText,
  changedHazardsLabel,
  changedSinceAnnouncement,
  comparedChances,
  comparedP85,
  formatCapacity,
  hazardContributionsShortText,
  hazardContributionsText,
  historyReliability,
  observedAdoptionText,
  observedFeedbackHypothesis,
  observedFeedbackText,
  observedRunHypothesis,
  observedRunText,
  outOfTargetText,
  outOfTargetWorkText,
  refinedTeamCapacityText,
  refinedTeamTag,
  shortHistoryText,
  sinceAnnouncementText,
  targetGapText,
  teamCapacityShortText,
  teamCapacityText,
  teamHypothesis,
  teamTag,
} from './format';

const NBSP = ' ';
const pct = (value: number) => `${value}${NBSP}%`;

/** Un développeur de plus dans une équipe de 4 dont ils étaient le goulot. */
const PLUS_ONE_OUTLOOK: TeamOutlook = {
  changeSprint: 1,
  capacities: [1.025, 1.1, 1.2, 1.25],
  bottleneck: 'developers',
};

describe('capacité de l’équipe (E04-REQ-17, 18)', () => {
  it('écrit la capacité en pourcentage entier, comme l’ébauche', () => {
    expect(formatCapacity(1.025)).toBe(pct(102));
    expect(formatCapacity(1)).toBe(pct(100));
    expect(formatCapacity(0.05)).toBe(pct(5));
  });

  it('donne la capacité sprint par sprint et le goulot à venir, changement au sprint 1', () => {
    expect(teamCapacityText(PLUS_ONE_OUTLOOK)).toBe(
      `Capacité par rapport à l'historique, avant le changement : ${pct(100)} · sprint 1 : ${pct(102)} · ` +
        `sprint 2 : ${pct(110)} · sprint 3 : ${pct(120)} · à partir du sprint 4 : ${pct(125)}. ` +
        'À terme, le goulot sera les développeurs.',
    );
  });

  it('dit les sprints d’avant le changement quand il vient plus tard', () => {
    expect(teamCapacityText({ ...PLUS_ONE_OUTLOOK, changeSprint: 3 })).toBe(
      `Capacité par rapport à l'historique, avant le changement (sprints 1 à 2) : ${pct(100)} · ` +
        `sprint 3 : ${pct(102)} · sprint 4 : ${pct(110)} · sprint 5 : ${pct(120)} · ` +
        `à partir du sprint 6 : ${pct(125)}. À terme, le goulot sera les développeurs.`,
    );
    expect(teamCapacityText({ ...PLUS_ONE_OUTLOOK, changeSprint: 2 })).toContain(
      `avant le changement (sprint 1) : ${pct(100)} · sprint 2 : ${pct(102)}`,
    );
  });

  it('dit les testeurs quand ils limiteront à terme', () => {
    expect(
      teamCapacityText({
        changeSprint: 1,
        capacities: [0.05, 0.05, 0.05, 0.05],
        bottleneck: 'testers',
      }),
    ).toMatch(/À terme, le goulot sera les testeurs\.$/);
  });

  it('dit que la vélocité historique s’applique pour une équipe inchangée', () => {
    expect(teamCapacityText(null)).toBe(
      "Équipe inchangée : la vélocité historique s'applique telle quelle.",
    );
  });

  it('donne une forme courte pour l’encadré du PDF (E04-REQ-26)', () => {
    expect(teamCapacityShortText({ ...PLUS_ONE_OUTLOOK, changeSprint: 2 })).toBe(
      `Capacité dès le sprint 2 : ${pct(102)}, ${pct(110)}, ${pct(120)}, puis ${pct(125)} ; ` +
        'goulot à terme : les développeurs',
    );
  });
});

describe('hypothèse et pastille de l’équipe (E04-REQ-21)', () => {
  const plusOne: TeamComposition = {
    ...DEFAULT_TEAM,
    developersAfter: 5,
    bottleneck: 'developers',
    changeSprint: 2,
  };

  it('cite la composition seule pour une équipe inchangée', () => {
    expect(teamHypothesis(DEFAULT_TEAM)).toBe('Équipe inchangée : 4 développeurs et 1 testeur');
    expect(teamHypothesis({ ...DEFAULT_TEAM, bottleneck: 'testers', changeSprint: 4 })).toBe(
      'Équipe inchangée : 4 développeurs et 1 testeur',
    );
    expect(teamTag(DEFAULT_TEAM)).toBe('Équipe 4 + 1 inchangée');
  });

  it('cite la composition avant et après, le sprint du changement et le goulot', () => {
    expect(teamHypothesis(plusOne)).toBe(
      'Équipe : 4 développeurs et 1 testeur, puis 5 développeurs et 1 testeur dès le sprint 2 ; ' +
        "goulot de l'historique : les développeurs",
    );
    expect(teamTag(plusOne)).toBe('Équipe 4 + 1 → 5 + 1 dès le sprint 2');
    expect(teamHypothesis({ ...DEFAULT_TEAM, testersAfter: 0 })).toBe(
      'Équipe : 4 développeurs et 1 testeur, puis 4 développeurs et 0 testeur dès le sprint 1 ; ' +
        "goulot de l'historique : aucun, équipe équilibrée",
    );
  });
});

describe('ajouts au P85 avec le changement d’équipe (E04-REQ-19, 26)', () => {
  const base = { baseP85: 6, baseCappedTrials: 0, reinforce: false };
  const minusOne = { sprints: -1, capped: false };

  it('dit ce que retire le changement d’équipe seul', () => {
    const contributions = { ...base, run: null, feedback: null, team: minusOne, both: null };
    expect(hazardContributionsText(contributions)).toBe(
      "Sans changement d'équipe : P85 6 sprints. Le changement d'équipe retire 1 sprint.",
    );
    expect(hazardContributionsShortText(contributions)).toBe(
      "Ajouts au P85 (6 sprints sans changement d'équipe) : équipe −1",
    );
  });

  it('nomme les trois facteurs, l’équipe qui retire et les trois ensemble', () => {
    const contributions = {
      ...base,
      baseP85: 7,
      run: { sprints: 1, capped: false },
      feedback: { sprints: 1, capped: false },
      team: minusOne,
      both: { sprints: 1, capped: false },
    };
    expect(hazardContributionsText(contributions)).toBe(
      "Sans run, feedback ni changement d'équipe : P85 7 sprints. Le run ajoute 1 sprint, le " +
        "feedback 1 sprint, le changement d'équipe retire 1 sprint, les trois ensemble ajoutent 1 sprint.",
    );
    expect(hazardContributionsShortText(contributions)).toBe(
      'Ajouts au P85 (7 sprints sans run, feedback ni équipe) : run +1, feedback +1, équipe −1, les trois +1',
    );
    // Pendant l'affinage, le P85 de base se dit au numéro de sprint, comme les cartes (AD-20).
    expect(hazardContributionsText(contributions, true)).toBe(
      "Sans run, feedback ni changement d'équipe : P85 au sprint 7. Le run ajoute 1 sprint, le " +
        "feedback 1 sprint, le changement d'équipe retire 1 sprint, les trois ensemble ajoutent 1 sprint.",
    );
    expect(hazardContributionsShortText(contributions, true)).toBe(
      'Ajouts au P85 (sprint 7 sans run, feedback ni équipe) : run +1, feedback +1, équipe −1, les trois +1',
    );
  });

  it('dit « retirent » pour un ensemble qui compte l’équipe, jamais pour le run seul', () => {
    const contributions = {
      ...base,
      run: { sprints: -1, capped: false },
      feedback: null,
      team: { sprints: -2, capped: false },
      both: { sprints: -2, capped: false },
    };
    expect(hazardContributionsText(contributions)).toBe(
      "Sans run ni changement d'équipe : P85 6 sprints. Le run n'ajoute aucun sprint, le " +
        "changement d'équipe retire 2 sprints, les deux ensemble retirent 2 sprints.",
    );
    expect(hazardContributionsShortText(contributions)).toBe(
      'Ajouts au P85 (6 sprints sans run ni équipe) : run +0, équipe −2, les deux −2',
    );
  });

  it('dit le feedback et l’équipe, et « aucun sprint » pour un changement sans effet', () => {
    const contributions = {
      ...base,
      run: null,
      feedback: { sprints: 2, capped: false },
      team: { sprints: 0, capped: false },
      both: { sprints: 2, capped: false },
    };
    expect(hazardContributionsText(contributions)).toBe(
      "Sans feedback ni changement d'équipe : P85 6 sprints. Le feedback ajoute 2 sprints, le " +
        "changement d'équipe n'ajoute aucun sprint, les deux ensemble ajoutent 2 sprints.",
    );
  });

  it('garde le texte de la story 3.2 sans changement d’équipe', () => {
    const contributions = {
      ...base,
      run: { sprints: 1, capped: false },
      feedback: { sprints: 1, capped: false },
      team: null,
      both: { sprints: 3, capped: false },
      reinforce: true,
    };
    expect(hazardContributionsText(contributions)).toBe(
      'Sans run ni feedback : P85 6 sprints. Le run ajoute 1 sprint, le feedback 1 sprint, ' +
        'les deux ensemble 3 sprints : ils se renforcent.',
    );
    expect(hazardContributionsShortText(contributions)).toBe(
      'Ajouts au P85 (6 sprints sans run ni feedback) : run +1, feedback +1, les deux +3',
    );
  });
});

describe('affinage depuis l’annonce (E07, story 7.2)', () => {
  const CHANGE: TeamComposition = { ...DEFAULT_TEAM, developersAfter: 5, changeSprint: 5 };

  it('rappelle l’équipe en sprints de l’annonce, à venir ou déjà passée (E07-REQ-28)', () => {
    expect(refinedTeamTag(CHANGE, 3)).toBe(
      "Équipe 4 + 1 → 5 + 1 dès le sprint 5 de l'annonce (dans 2 sprints)",
    );
    expect(refinedTeamTag({ ...CHANGE, changeSprint: 2 }, 3)).toBe(
      "Équipe 4 + 1 → 5 + 1 au sprint 2 de l'annonce (déjà passé depuis 2 sprints)",
    );
    // Après une réannonce : jamais un numéro de sprint nul ou négatif.
    expect(refinedTeamTag({ ...CHANGE, changeSprint: -1 }, 2)).toBe(
      'Équipe 4 + 1 → 5 + 1, changement déjà passé depuis 4 sprints',
    );
    expect(refinedTeamTag(DEFAULT_TEAM, 3)).toBe(teamTag(DEFAULT_TEAM));
  });

  it('compte les sprints depuis l’annonce et dit l’historique raccourci (E07-REQ-25, 26)', () => {
    expect(sinceAnnouncementText(3, 0)).toBe("3 sprints depuis l'annonce, dont 0 sans livraison");
    expect(sinceAnnouncementText(1, 1)).toBe("1 sprint depuis l'annonce, dont 1 sans livraison");
    expect(shortHistoryText(1)).toBe(
      "L'historique a 1 sprint de moins que celui de l'annonce : remettez-les pour compter les sprints passés.",
    );
  });
});

describe('écart à l’annonce (E07, story 7.3)', () => {
  const figures = (p85: number, p50: number, cappedTrials = 0): ComparedForecast => ({
    p85,
    p50,
    cappedTrials,
    chancesWithinDeadline: 0.9,
  });
  const comparison = (changes: Partial<AnnouncementComparison>): AnnouncementComparison => ({
    announcedOn: '2026-11-14',
    exported: true,
    deadline: 9,
    pastSprints: 3,
    delivered: false,
    initial: figures(8, 7),
    current: figures(8, 7),
    gap: { kind: 'held', sprints: 0 },
    targetGap: null,
    outOfTargetPoints: 0,
    ...changes,
  });

  it('dit l’annonce tenue, le retard et l’avance (E07-REQ-29)', () => {
    expect(announcementGapText(comparison({}))).toEqual({
      headline: 'Annonce tenue',
      detail: 'sprint 8 au P85, comme annoncé',
      late: false,
    });
    expect(
      announcementGapText(
        comparison({ current: figures(9, 8), gap: { kind: 'late', sprints: 1 } }),
      ),
    ).toEqual({
      headline: "1 sprint de retard sur l'annonce",
      detail: 'sprint 9 au P85 au lieu du sprint 8',
      late: true,
    });
    expect(
      announcementGapText(
        comparison({ current: figures(6, 5), gap: { kind: 'early', sprints: 2 } }),
      ),
    ).toEqual({
      headline: "2 sprints d'avance sur l'annonce",
      detail: 'sprint 6 au P85 au lieu du sprint 8',
      late: false,
    });
  });

  it('ne chiffre pas l’écart d’un P85 au plafond (INV-1)', () => {
    const capped = figures(200, 150, 4000);
    expect(comparedP85(capped)).toBe('sprint plus de 200');
    const late = announcementGapText(
      comparison({ current: capped, gap: { kind: 'late', sprints: null } }),
    );
    expect(late.headline).toBe("Retard sur l'annonce");
    expect(late.detail).toBe('sprint plus de 200 au P85 au lieu du sprint 8');
    expect(
      announcementGapText(comparison({ initial: capped, gap: { kind: 'early', sprints: null } }))
        .headline,
    ).toBe("Avance sur l'annonce");
    expect(
      announcementGapText(
        comparison({ initial: capped, current: capped, gap: { kind: 'unknown', sprints: null } }),
      ).headline,
    ).toBe('Écart impossible à chiffrer');
  });

  it('dit la cible livrée, et l’annonce sans prévision (E07-REQ-06, 11)', () => {
    const delivered = comparison({ delivered: true, current: null, gap: null });
    expect(announcementGapText(delivered)).toEqual({
      headline: 'Cible livrée',
      detail: 'annoncée au sprint 8 au P85, sprint 7 au P50 · 3 sprints passés',
      late: false,
    });
    // Le PDF dit les sprints passés sur sa ligne de détail.
    expect(announcementGapText(delivered, true).detail).toBe(
      'annoncée au sprint 8 au P85, sprint 7 au P50',
    );
    expect(announcementGapText({ ...delivered, initial: null }).detail).toBe('3 sprints passés');
    expect(announcementGapText(comparison({ initial: null, gap: null })).headline).toBe(
      'Annonce sans prévision',
    );
  });

  it('date la phrase d’écart pour le PDF (E07-REQ-19)', () => {
    const headline = (changes: Partial<AnnouncementComparison>) =>
      announcementGapText(comparison(changes), true).headline;
    expect(headline({})).toBe('Annonce du 14/11/2026 tenue');
    expect(headline({ exported: false })).toBe('Annonce gardée le 14/11/2026 tenue');
    expect(headline({ gap: { kind: 'late', sprints: 1 } })).toBe(
      "1 sprint de retard sur l'annonce du 14/11/2026",
    );
    expect(headline({ gap: { kind: 'early', sprints: null } })).toBe(
      "Avance sur l'annonce du 14/11/2026",
    );
    expect(headline({ initial: null, gap: null })).toBe('Annonce du 14/11/2026 sans prévision');
    expect(headline({ gap: { kind: 'unknown', sprints: null } })).toBe(
      "Écart impossible à chiffrer avec l'annonce du 14/11/2026",
    );
  });

  it('dit la capacité sans numéro de sprint après une réannonce (AD-18)', () => {
    const outlook = { ...PLUS_ONE_OUTLOOK, changeSprint: 2 };
    expect(refinedTeamCapacityText(outlook).text).toBe(teamCapacityText(outlook));
    const passed = refinedTeamCapacityText({ ...outlook, changeSprint: -1 });
    expect(passed.text).toMatch(/^Capacité de la nouvelle équipe à terme : \d+/);
    expect(passed.text).not.toContain('sprint');
    expect(passed.short).toBe(passed.text);
  });

  it('date l’annonce, exportée ou non (E07-REQ-20)', () => {
    expect(announcementDateText(comparison({}))).toBe('du 14/11/2026');
    expect(announcementDateText(comparison({ exported: false }))).toBe(
      'non exportée · gardée le 14/11/2026',
    );
  });

  it('dit l’écart de cible et le travail hors cible (E07-REQ-30, 37)', () => {
    const gap = (fromPoints: number, toPoints: number, stories: number) =>
      targetGapText(comparison({ targetGap: { fromPoints, toPoints, stories } }));
    expect(targetGapText(comparison({}))).toBeNull();
    expect(gap(120, 128, 1)).toBe("Cible : 120 → 128 points, +1 US depuis l'annonce");
    expect(gap(120, 107, -2)).toBe("Cible : 120 → 107 points, −2 US depuis l'annonce");
    expect(gap(120, 125, 0)).toBe("Cible : 120 → 125 points depuis l'annonce");
    expect(gap(120, 120, 1)).toBe("Cible : 120 points, +1 US depuis l'annonce");
    expect(outOfTargetText(comparison({}))).toBeNull();
    expect(outOfTargetText(comparison({ outOfTargetPoints: 8 }))!.points).toBe(
      '8 points faits hors cible',
    );
    expect(outOfTargetText(comparison({ outOfTargetPoints: 1 }))!.points).toBe(
      '1 point fait hors cible',
    );
  });

  it('accorde les chances au P85 de la même ligne (E08-REQ-14)', () => {
    expect(comparedChances(figures(8, 7), 9)).toBe(pct(90));
  });

  it('nomme le run et le feedback modifiés depuis l’annonce (INV-5)', () => {
    const run = { runStartPercent: 10, runEndPercent: 30 };
    expect(changedHazardsLabel({ run: null, feedback: null })).toBeNull();
    expect(changedHazardsLabel({ run, feedback: null })).toBe('Paramètres modifiés : run');
    // Aucun feedback dans l'annonce : 0 compte comme une ancienne valeur.
    expect(changedHazardsLabel({ run: null, feedback: 0 })).toBe('Paramètres modifiés : feedback');
    expect(changedHazardsLabel({ run, feedback: 1 })).toBe('Paramètres modifiés : run et feedback');
    expect(changedSinceAnnouncement('1')).toBe("modifié depuis l'annonce (était 1)");
  });
});

describe('observedRunText (E09-REQ-07, 10, 11)', () => {
  const plain = (text: string | null) => text?.replace(/\u00a0/g, ' ');
  const run = {
    sprintCount: 3,
    runPoints: 19,
    velocity: 75,
    share: 19 / 75,
    estimatedShare: 0.16,
    progress: 0.3,
    gapPercent: 10,
    advice: 'raise',
  } as const;

  it('donne les deux chiffres et la question ; l’écart est celui des pourcentages affichés', () => {
    const text = observedRunText(run);
    expect(plain(text.observed)).toBe('25 %');
    expect(text.observedDetail).toBe('19 points de run sur 75, en 3 sprints');
    expect(plain(text.estimated)).toBe('16 %');
    expect(plain(text.estimatedDetail)).toBe("à 30 % d'avancement");
    expect(text.question).toBe(
      "Le run observé dépasse l'estimation de 9 points de pourcentage : faut-il augmenter la part de run ?",
    );
    expect(text.notDecisive).toBeNull();
    expect(plain(observedRunHypothesis(run))).toBe('observé : 25 % sur 3 sprints');
  });

  it('propose de réduire sous l’estimation, et prévient sous trois sprints', () => {
    const text = observedRunText({ ...run, sprintCount: 1, share: 0.06, advice: 'lower' });
    expect(text.question).toContain('faut-il réduire la part de run ?');
    expect(text.notDecisive).toBe(
      'Observé sur 1 sprint : pas encore décisif, il en faut 2 à 3 pour juger.',
    );
    expect(observedRunText({ ...run, advice: 'same' }).question).toContain('rien à ajuster');
  });
});

describe('observedAdoptionText (E09-REQ-12 à 15)', () => {
  const plain = (text: string | null) => text?.replace(/\u00a0/g, ' ');
  const before = { runStartPercent: 10, runEndPercent: 30, feedbackPerReview: 1 };

  it('donne les nouvelles valeurs et celles qu’elles remplacent', () => {
    const text = observedAdoptionText({
      hazards: { runStartPercent: 20, runEndPercent: 40, feedbackPerReview: 1.5 },
      before,
      changes: true,
      clamped: [],
      feedbackKept: false,
    });
    expect(plain(text.changes)).toBe(
      'run 20 % → 40 % au lieu de 10 % → 30 % ; feedback 1,5 US au lieu de 1 US',
    );
    expect(text.notes).toBe('');
  });

  it('dit les valeurs ramenées à une borne, et le feedback gardé', () => {
    const text = observedAdoptionText({
      hazards: before,
      before,
      changes: false,
      clamped: [
        { field: 'runStartPercent', limit: 0 },
        { field: 'runEndPercent', limit: 60 },
        { field: 'feedbackPerReview', limit: 3 },
      ],
      feedbackKept: true,
    });
    expect(text.changes).toBeNull();
    expect(plain(text.notes)).toBe(
      'Run au départ ramené à 0 %, le minimum du curseur. ' +
        'Run en fin de projet ramené à 60 %, le maximum du curseur. ' +
        'Feedback ramené à 3 US par sprint, le maximum du curseur. ' +
        'Feedback gardé : aucune US valide cochée « vient du feedback ».',
    );
  });
});

describe('observedFeedbackText (E09-REQ-07, 09, 10, 11)', () => {
  const feedback = {
    reviewCount: 3,
    storyCount: 5,
    ignoredCount: 0,
    storiesPerReview: 5 / 3,
    pointsPerReview: 32 / 3,
    estimatedStories: 1,
    estimatedPoints: 7.25,
    advice: 'raise',
  } as const;

  it('donne l’exemple du PRD : 1,7 US et 10,7 points face à 1 US, environ 7 points', () => {
    const text = observedFeedbackText(feedback);
    expect(text.observed).toBe('1,7 US');
    expect(text.observedDetail).toBe('10,7 points par sprint review, en 3 sprints');
    expect(text.estimated).toBe('1 US');
    expect(text.estimatedDetail).toBe('environ 7 points par sprint review');
    expect(text.question).toBe(
      "Le feedback observé dépasse l'estimation de 0,7 US par sprint review : faut-il augmenter le feedback ?",
    );
    expect(text.notDecisive).toBeNull();
  });

  it('sans US marquée, rappelle la case sans chiffre ni « 0 US » (choix du PO du 2026-12-18)', () => {
    const none = observedFeedbackText({
      ...feedback,
      reviewCount: 2,
      storyCount: 0,
      ignoredCount: 0,
      storiesPerReview: 0,
      pointsPerReview: 0,
      advice: 'lower',
    });
    expect(none).toMatchObject({ noFigures: true, observed: '', notDecisive: null });
    expect(none.question).toContain('Aucune US cochée « vient du feedback »');
    expect(observedFeedbackText({ ...feedback, reviewCount: 2 }).notDecisive).toContain(
      'Observé sur 2 sprints : pas encore décisif',
    );
    expect(observedFeedbackText({ ...feedback, advice: 'lower' }).question).toContain('réduire');
    expect(observedFeedbackText({ ...feedback, advice: 'same' }).question).toContain(
      'rien à ajuster',
    );
  });

  it('donne l’observé dans les hypothèses du PDF (E09-REQ-19)', () => {
    expect(observedFeedbackText({ ...feedback, storyCount: 0, ignoredCount: 1 }).question).toBe(
      "1 US cochée « vient du feedback » est ignorée tant qu'elle n'est pas corrigée dans le backlog.",
    );
    expect(observedFeedbackText({ ...feedback, ignoredCount: 2 }).question).toContain(
      '2 US cochées « vient du feedback » sont ignorées',
    );
    expect(observedFeedbackHypothesis(feedback)).toBe(
      'observé : 1,7 US et 10,7 points par sprint review sur 3 sprints',
    );
  });

  it('écrit le travail hors cible à part (E09-REQ-23)', () => {
    expect(outOfTargetWorkText({ points: 8, sprintCount: 3 })).toBe(
      'Hors cible : 8 points sur 3 sprints',
    );
  });
});

describe('historyReliability (choix du PO du 2026-12-18)', () => {
  it('dit très fragile sous 5 sprints, encore fragile sous 10, rien ensuite', () => {
    expect(historyReliability(2)).toBeNull();
    expect(historyReliability(4)).toEqual({
      veryFragile: true,
      text: "Historique de 4 sprints : prévision très fragile. Il en faut au moins 10 pour qu'elle soit fiable.",
      short: 'très fragile, moins de 10 sprints',
    });
    expect(historyReliability(5)).toMatchObject({
      veryFragile: false,
      short: 'encore fragile, moins de 10 sprints',
    });
    expect(historyReliability(9)?.veryFragile).toBe(false);
    expect(historyReliability(10)).toBeNull();
  });
});
