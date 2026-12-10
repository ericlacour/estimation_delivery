import { pointsThreshold } from './points-threshold';
import { computeVelocityStats } from './velocity-stats';

/**
 * Entrée de la loi de Gauss : seulement l'historique, la cible, l'échéance et le plafond. Ni run,
 * ni feedback, ni équipe, ni graine (INV-2) : l'écart avec Monte Carlo est le résultat attendu.
 */
export interface GaussInput {
  /** Vélocités valides de l'historique, toutes strictement positives. */
  readonly velocities: readonly number[];
  /** Points de la cible à livrer. */
  readonly targetPoints: number;
  /** Échéance, en sprints. */
  readonly deadline: number;
  /** Plafond de la recherche du P50 et du P85, en sprints. */
  readonly maxSprints: number;
}

export interface GaussOutput {
  /** Moyenne μ de l'historique. */
  readonly mean: number;
  /** Écart-type d'échantillon σ (n − 1) de l'historique. */
  readonly standardDeviation: number;
  /** `cumulative[n]` : probabilité F(n) d'avoir livré la cible en `n` sprints (0 à `maxSprints`). */
  readonly cumulative: readonly number[];
  /** Plus petit n tel que F(n) ≥ 0,5 ; `maxSprints` si F ne l'atteint jamais. */
  readonly p50: number;
  /** Plus petit n tel que F(n) ≥ 0,85 ; `maxSprints` si F ne l'atteint jamais. */
  readonly p85: number;
  /** F(échéance). */
  readonly chancesWithinDeadline: number;
  /** 1 − F(maxSprints) : probabilité de ne pas avoir livré au plafond. */
  readonly beyondCap: number;
  /**
   * 1 si F(maxSprints) < 0,5 : le P50 n'est pas atteint au plafond (« plus de 200 sprints ») ;
   * 0 sinon. Seule règle du plafond Gauss, lue par la carte, l'aide et le graphique.
   */
  readonly p50Capped: number;
  /** 1 si F(maxSprints) < 0,85 : le P85 n'est pas atteint au plafond ; 0 sinon. */
  readonly p85Capped: number;
}

/**
 * Loi de Gauss de l'ébauche : les points livrés en n sprints suivent une loi normale de moyenne
 * n·μ et d'écart-type σ·√n, d'où F(n) = 1 − Φ((points − n·μ) / (σ·√n)), avec F(0) = 0.
 */
export function computeGauss(input: GaussInput): GaussOutput {
  const { velocities, targetPoints, deadline, maxSprints } = input;
  if (velocities.length === 0) {
    throw new Error('computeGauss : historique de vélocité vide');
  }
  const { mean, standardDeviation } = computeVelocityStats(velocities);
  const cumulative = new Array<number>(maxSprints + 1);
  cumulative[0] = 0;
  // σ = 0 : palier inclusif, F(n) = 1 dès que n·μ atteint les points (tolérance d'arrondi
  // comprise), comme Monte Carlo ; l'ébauche, qui remplace σ par 1e-9, rend 0,5 à l'égalité.
  const threshold = pointsThreshold(targetPoints);
  for (let n = 1; n <= maxSprints; n++) {
    cumulative[n] =
      standardDeviation === 0
        ? n * mean >= threshold
          ? 1
          : 0
        : 1 - normalCdf((targetPoints - n * mean) / (standardDeviation * Math.sqrt(n)));
  }
  const atCap = cumulative[maxSprints];
  return {
    mean,
    standardDeviation,
    cumulative,
    p50: firstReaching(cumulative, 0.5),
    p85: firstReaching(cumulative, 0.85),
    chancesWithinDeadline: cumulative[Math.min(Math.max(deadline, 0), maxSprints)],
    beyondCap: 1 - atCap,
    p50Capped: atCap < 0.5 ? 1 : 0,
    p85Capped: atCap < 0.85 ? 1 : 0,
  };
}

/** Plus petit n ≥ 1 tel que F(n) ≥ `level`, ou le plafond. */
function firstReaching(cumulative: readonly number[], level: number): number {
  for (let n = 1; n < cumulative.length; n++) {
    if (cumulative[n] >= level) {
      return n;
    }
  }
  return cumulative.length - 1;
}

/** Φ(z) = ½ (1 + erf(z / √2)). */
export function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

/**
 * Approximation de erf de l'ébauche (Abramowitz et Stegun 7.1.26), mêmes coefficients.
 * Au-delà de |x| = 6, le terme correctif est sous la précision d'un double : erf vaut ±1.
 */
export function erf(x: number): number {
  const sign = Math.sign(x);
  const a = Math.abs(x);
  if (a >= 6) {
    return sign;
  }
  const t = 1 / (1 + 0.3275911 * a);
  const polynomial =
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  return sign * (1 - polynomial * expNegative(a * a));
}

/** e^−1, en double. */
const EXP_MINUS_ONE = 0.36787944117144233;

/**
 * e^−y pour 0 ≤ y < 36, en additions et multiplications seulement : `Math.exp` est interdit dans
 * le moteur, sa précision n'étant pas fixée par la norme (AD-1). On écrit y = k + f, avec k entier
 * et 0 ≤ f < 1 : e^−y = (e^−1)^k · e^−f, e^−f par sa série de Taylor (25 termes, erreur < 1e-25).
 */
function expNegative(y: number): number {
  const k = Math.floor(y);
  const f = y - k;
  let term = 1;
  let series = 1;
  for (let i = 1; i <= 25; i++) {
    term *= -f / i;
    series += term;
  }
  let power = 1;
  for (let i = 0; i < k; i++) {
    power *= EXP_MINUS_ONE;
  }
  return power * series;
}
