import { TeamChange, teamBottleneckAfter } from './team-capacity';

// Valeur de `model`, recopiée : le moteur et sa spec n'importent aucun autre module (AD-4).
const SLACK = { slack: 1.25 };

/** 4 développeurs et 1 testeur, avant et après, équilibré. */
const UNCHANGED: TeamChange = {
  developersBefore: 4,
  testersBefore: 1,
  developersAfter: 4,
  testersAfter: 1,
  bottleneck: 'balanced',
};

describe('teamBottleneckAfter, goulot à terme (E04-REQ-18)', () => {
  it('donne les développeurs quand un dév arrive dans une équipe dont ils étaient le goulot', () => {
    expect(
      teamBottleneckAfter({ ...UNCHANGED, developersAfter: 5, bottleneck: 'developers' }, SLACK),
    ).toBe('developers');
  });

  it('donne les testeurs quand le dernier testeur part, équipe équilibrée', () => {
    expect(teamBottleneckAfter({ ...UNCHANGED, testersAfter: 0 }, SLACK)).toBe('testers');
  });

  it('suit la réserve du rôle qui n’était pas le goulot, comme `lim` de l’ébauche', () => {
    // d = 6/4 = 1,5 ; t = 1 : développeurs goulot, 1,5 > 1 × 1,25 → les testeurs limitent.
    expect(
      teamBottleneckAfter({ ...UNCHANGED, developersAfter: 6, bottleneck: 'developers' }, SLACK),
    ).toBe('testers');
    // d = 5/4 = 1,25 ≤ 1,25 : les développeurs limitent encore.
    expect(
      teamBottleneckAfter({ ...UNCHANGED, developersAfter: 5, bottleneck: 'developers' }, SLACK),
    ).toBe('developers');
    // Testeurs goulot : d·1,25 ≤ t. d = 1, t = 1 → les testeurs restent le goulot.
    expect(teamBottleneckAfter({ ...UNCHANGED, bottleneck: 'testers' }, SLACK)).toBe('testers');
    // d = 3/4 : 0,9375 ≤ 1 → les développeurs.
    expect(
      teamBottleneckAfter({ ...UNCHANGED, developersAfter: 3, bottleneck: 'testers' }, SLACK),
    ).toBe('developers');
    // d = 5/4 : 1,5625 > 1 → les testeurs.
    expect(
      teamBottleneckAfter({ ...UNCHANGED, developersAfter: 5, bottleneck: 'testers' }, SLACK),
    ).toBe('testers');
    // Équilibré : d ≤ t.
    expect(teamBottleneckAfter({ ...UNCHANGED, developersAfter: 5 }, SLACK)).toBe('testers');
    expect(teamBottleneckAfter({ ...UNCHANGED, developersAfter: 3 }, SLACK)).toBe('developers');
  });

  it('donne les développeurs sans testeur dans l’historique (t = ∞)', () => {
    for (const bottleneck of ['balanced', 'testers', 'developers'] as const) {
      expect(
        teamBottleneckAfter(
          { ...UNCHANGED, testersBefore: 0, testersAfter: 2, developersAfter: 9, bottleneck },
          SLACK,
        ),
      ).toBe('developers');
    }
  });
});
