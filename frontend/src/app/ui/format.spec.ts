import { TeamOutlook } from '../forecast/forecast-calculation';
import { DEFAULT_TEAM, TeamComposition } from '../model';
import {
  formatCapacity,
  hazardContributionsShortText,
  hazardContributionsText,
  refinedTeamTag,
  shortHistoryText,
  sinceAnnouncementText,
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
