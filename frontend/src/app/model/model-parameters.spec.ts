import {
  FEEDBACK_MAX,
  FEEDBACK_SIZES,
  FEEDBACK_STEP,
  POISSON_THRESHOLDS,
  RUN_CAP,
  RUN_VARIATION_MAX,
  RUN_VARIATION_MIN,
  TEAM_CAPACITY_FLOOR,
  TEAM_CHANGE_SPRINT_MAX,
  TEAM_CHANGE_SPRINT_MIN,
  TEAM_DEVELOPERS_BEFORE_MIN,
  TEAM_DEVELOPERS_MAX,
  TEAM_EARLY_SPRINTS,
  TEAM_MENTORING,
  TEAM_RAMP,
  TEAM_SLACK,
  TEAM_TESTERS_MAX,
  TEAM_UNCERTAINTY_EARLY,
  TEAM_UNCERTAINTY_LATE,
  poissonThreshold,
} from './model-parameters';

describe('paramètres du run et du feedback (E03-REQ-08, E03-REQ-11, INV-4)', () => {
  it('donne un seuil exp(−λ) par cran du curseur de feedback, égal à Math.exp(−λ)', () => {
    expect(POISSON_THRESHOLDS).toHaveLength(FEEDBACK_MAX / FEEDBACK_STEP + 1);
    POISSON_THRESHOLDS.forEach((threshold, step) => {
      // Math.exp n'est appelé qu'ici, en test : le moteur lit les littéraux (AD-1).
      expect(threshold).toBeCloseTo(Math.exp(-step * FEEDBACK_STEP), 15);
    });
    expect(poissonThreshold(0)).toBe(1);
    expect(poissonThreshold(1.5)).toBe(POISSON_THRESHOLDS[3]);
    expect(poissonThreshold(3)).toBe(POISSON_THRESHOLDS[6]);
  });

  it('refuse un feedback hors du curseur', () => {
    expect(() => poissonThreshold(3.5)).toThrow();
  });

  it('reprend les valeurs de l’ébauche : plafond 90 %, variation 0,5 à 1,5, tailles 3, 5, 8, 13', () => {
    expect(RUN_CAP).toBe(0.9);
    expect([RUN_VARIATION_MIN, RUN_VARIATION_MAX]).toEqual([0.5, 1.5]);
    expect(FEEDBACK_SIZES).toEqual([3, 5, 8, 13]);
  });
});

describe('paramètres de l’évolution de l’équipe (E04-REQ-02, 04, 07 à 13, INV-4)', () => {
  it('reprend les valeurs de l’ébauche : rampe 30/60/90 %, accompagnement 0,2/0,2/0,1, réserve 25 %, plancher 5 %, incertitude ±20 % puis ±10 %', () => {
    expect(TEAM_RAMP).toEqual([0.3, 0.6, 0.9]);
    expect(TEAM_MENTORING).toEqual([0.2, 0.2, 0.1]);
    expect(TEAM_SLACK).toBe(1.25);
    expect(TEAM_CAPACITY_FLOOR).toBe(0.05);
    expect([TEAM_UNCERTAINTY_EARLY, TEAM_UNCERTAINTY_LATE]).toEqual([0.2, 0.1]);
    expect(TEAM_EARLY_SPRINTS).toBe(TEAM_RAMP.length);
    expect(TEAM_MENTORING).toHaveLength(TEAM_EARLY_SPRINTS);
  });

  it('borne les effectifs et le sprint du changement comme l’ébauche', () => {
    expect([TEAM_DEVELOPERS_BEFORE_MIN, TEAM_DEVELOPERS_MAX, TEAM_TESTERS_MAX]).toEqual([
      1, 30, 15,
    ]);
    expect([TEAM_CHANGE_SPRINT_MIN, TEAM_CHANGE_SPRINT_MAX]).toEqual([1, 12]);
  });
});
