import {
  FEEDBACK_MAX,
  FEEDBACK_SIZES,
  FEEDBACK_STEP,
  POISSON_THRESHOLDS,
  RUN_CAP,
  RUN_VARIATION_MAX,
  RUN_VARIATION_MIN,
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
