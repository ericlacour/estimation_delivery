import { ARITHMETIC_TOLERANCE, pointsThreshold } from './points-threshold';

const TWO_POW_32 = 4294967296;

/** Pas de l'état du générateur entre deux tirages (mulberry32, comme `createSeededRandom`). */
const STATE_INCREMENT = 0x6d2b79f5;

/**
 * Tirage de mulberry32 à partir de l'état déjà avancé : mêmes entiers que `createSeededRandom`
 * (vérifié par la spec, qui rejoue l'ébauche avec lui). Copie privée et non partagée : la boucle
 * chaude garde l'état dans une variable locale, sans fermeture, et V8 l'optimise quels que soient
 * les autres appelants du générateur (OKR-5, E03-REQ-27).
 */
function mulberry32(state: number): number {
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return (t ^ (t >>> 14)) >>> 0;
}

/**
 * Run d'une simulation : part de la vélocité prise par les correctifs et le support, interpolée du
 * départ à la fin selon l'avancement, multipliée par un facteur tiré, plafonnée (E03-REQ-05, 06).
 */
export interface MonteCarloRun {
  /** Part de run au départ, de 0 à 1. */
  readonly start: number;
  /** Part de run en fin de projet, de 0 à 1. */
  readonly end: number;
  /** Bornes du facteur de variation tiré à chaque sprint. */
  readonly variationMin: number;
  readonly variationMax: number;
  /** Part de run maximale d'un sprint. */
  readonly cap: number;
}

/**
 * US de feedback tirées après chaque sprint qui ne livre pas la cible (E03-REQ-07 à 10).
 */
export interface MonteCarloFeedback {
  /** Moyenne λ de la loi de Poisson : US de feedback par sprint review. */
  readonly mean: number;
  /** Seuil exp(−λ) précalculé de la loi de Poisson ; 1 pour λ = 0, sans aucun tirage (AD-1). */
  readonly poissonThreshold: number;
  /** Probabilité qu'une US de feedback entre dans la cible : part des US valides dans la cible. */
  readonly targetShare: number;
  /** Tailles possibles d'une US de feedback, en points, tirées au hasard. */
  readonly sizes: readonly number[];
}

/**
 * Changement d'équipe d'une simulation (E04-REQ-07 à 14) : à partir du sprint du changement, la
 * vélocité tirée est multipliée par la capacité du sprint et par un facteur d'incertitude tiré.
 */
export interface MonteCarloTeam {
  /** Premier sprint de la nouvelle équipe, à partir de 1 ; avant lui, capacité 1 sans tirage. */
  readonly changeSprint: number;
  /**
   * Capacités de la nouvelle équipe (`teamCapacities`) : une par sprint depuis le changement, la
   * dernière valant pour tous les sprints suivants.
   */
  readonly capacities: readonly number[];
  /** Nombre de sprints, à partir du changement compris, tirés avec l'incertitude « tôt ». */
  readonly earlySprints: number;
  /** Incertitude relative : facteur tiré entre 1 − u et 1 + u, « tôt » puis ensuite. */
  readonly uncertaintyEarly: number;
  readonly uncertaintyLate: number;
}

/**
 * Capacité, sans incertitude, du sprint `sprint` (à partir de 1) : 1 sans changement d'équipe ou
 * avant le sprint du changement (E04-REQ-09).
 */
export function teamCapacityAt(team: MonteCarloTeam | null, sprint: number): number {
  if (team === null || sprint < team.changeSprint) {
    return 1;
  }
  const { capacities } = team;
  return capacities[Math.min(sprint - team.changeSprint, capacities.length - 1)];
}

/** Entrée d'une simulation : tout est fourni par l'appelant, le moteur n'a aucune valeur par défaut. */
export interface MonteCarloInput {
  /** Vélocités valides de l'historique, toutes strictement positives. */
  readonly velocities: readonly number[];
  /** Points de la cible à livrer. */
  readonly targetPoints: number;
  /** Nombre de tirages. */
  readonly trials: number;
  /** Plafond d'un tirage, en sprints. */
  readonly maxSprints: number;
  readonly seed: number;
  /** Run ; à zéro au départ et en fin de projet, aucun tirage de plus. */
  readonly run: MonteCarloRun;
  /** Feedback ; avec un seuil de 1 (λ = 0), aucun tirage de plus. */
  readonly feedback: MonteCarloFeedback;
  /** Changement d'équipe ; `null` pour une équipe inchangée, sans aucun tirage de plus. */
  readonly team: MonteCarloTeam | null;
}

export interface MonteCarloOutput {
  readonly trials: number;
  /** `sprintCounts[n]` : nombre de tirages finis en `n` sprints (0 à `maxSprints`). */
  readonly sprintCounts: readonly number[];
  /** Valeur de rang ⌊0,50 × N⌋ des tirages triés. */
  readonly p50: number;
  /** Valeur de rang ⌊0,85 × N⌋ des tirages triés. */
  readonly p85: number;
  /** Tirages arrêtés au plafond sans avoir atteint les points de la cible. */
  readonly cappedTrials: number;
  /** US de feedback tirées, sur tous les tirages. */
  readonly feedbackStories: number;
  /** Parmi elles, US classées dans la cible. */
  readonly feedbackStoriesInTarget: number;
  /** Points ajoutés à la cible par ces US. */
  readonly feedbackPoints: number;
}

/**
 * Simulation Monte Carlo, règles de la fonction `simulate` de l'ébauche : chaque tirage ajoute des
 * vélocités tirées au hasard dans l'historique, multipliées par la capacité de l'équipe, moins la
 * part de run, jusqu'à atteindre les points de la cible, agrandie par les US de feedback, ou
 * jusqu'au plafond de sprints. L'échéance n'y entre pas : ses chances se lisent ensuite sur les
 * décomptes par `chancesWithin`, sans refaire les tirages (R15).
 *
 * Ordre des tirages d'un sprint : facteur de run (si un run est réglé), facteur d'équipe (si
 * l'équipe change et que le sprint du changement est atteint), indice de vélocité ; puis, si la
 * cible n'est pas livrée et λ > 0 : un tirage pour la loi de Poisson (`drawPoisson`), et un tirage
 * par US de feedback, qui la classe dans la cible et, si elle y entre, choisit sa taille. Sans run,
 * feedback ni changement d'équipe, seuls les indices de vélocité sont tirés : mêmes chiffres
 * qu'avant le run, le feedback et l'équipe (E03-REQ-13, E04-REQ-05). Le sprint livre
 * `vélocité × facteur d'équipe × (1 − run)` (E04-REQ-14).
 */
export function simulateMonteCarlo(input: MonteCarloInput): MonteCarloOutput {
  const { velocities, targetPoints, trials, maxSprints, seed, run, feedback, team } = input;
  if (velocities.length === 0) {
    throw new Error('simulateMonteCarlo : historique de vélocité vide');
  }
  if (trials < 1) {
    throw new Error('simulateMonteCarlo : il faut au moins un tirage');
  }
  const counts = new Array<number>(maxSprints + 1).fill(0);
  // Tableaux typés : la boucle chaude reste monomorphe, que les vélocités soient entières ou
  // décimales (OKR-5). Mêmes valeurs, donc mêmes calculs.
  const velocityValues = Float64Array.from(velocities);
  const count = velocityValues.length;
  let cappedTrials = 0;
  const initialThreshold = pointsThreshold(targetPoints);

  // Réglages lus une fois, hors de la boucle des tirages (OKR-5).
  const { start: runStart, cap: runCap, variationMin } = run;
  const withRun = run.start > 0 || run.end > 0;
  const runSlope = run.end - run.start;
  const variationRange = run.variationMax - run.variationMin;
  const { targetShare } = feedback;
  const sizes = Float64Array.from(feedback.sizes);
  const withFeedback = feedback.poissonThreshold < 1;
  const cumulative = poissonCumulative(feedback.poissonThreshold, feedback.mean);
  const lastStories = cumulative.length - 1;
  const sizeCount = sizes.length;
  let feedbackStories = 0;
  let feedbackStoriesInTarget = 0;
  let feedbackPoints = 0;
  const withTeam = team !== null;
  if (withTeam && team.capacities.length === 0) {
    throw new Error('simulateMonteCarlo : capacités de l’équipe vides');
  }
  const teamCapacities = Float64Array.from(withTeam ? team.capacities : [1]);
  const lastCapacity = teamCapacities.length - 1;
  // Sprint déjà fait (`sprints`) à partir duquel le facteur d'équipe s'applique.
  const teamFrom = withTeam ? team.changeSprint - 1 : maxSprints;
  const teamEarlySprints = withTeam ? team.earlySprints : 0;
  const uncertaintyEarly = withTeam ? team.uncertaintyEarly : 0;
  const uncertaintyLate = withTeam ? team.uncertaintyLate : 0;

  // Générateur de `createSeededRandom`, son état gardé ici : sans fermeture, la boucle est deux
  // fois plus rapide quand le run et le feedback empêchent de livrer (OKR-5). Chaque tirage :
  // `state = (state + STATE_INCREMENT) >>> 0`, puis `mulberry32(state)`.
  let state = seed >>> 0;

  for (let trial = 0; trial < trials; trial++) {
    let done = 0;
    let sprints = 0;
    let threshold = initialThreshold;
    let scope = targetPoints;
    while (done < threshold && sprints < maxSprints) {
      let runShare = 0;
      if (withRun) {
        // Avancement sur les points de la cible initiale, comme l'ébauche.
        const progress = done < targetPoints ? done / targetPoints : 1;
        state = (state + STATE_INCREMENT) >>> 0;
        const factor = variationMin + (variationRange * mulberry32(state)) / TWO_POW_32;
        const share = (runStart + runSlope * progress) * factor;
        runShare = share < runCap ? share : runCap;
      }
      let teamFactor = 1;
      if (sprints >= teamFrom) {
        // Rang du sprint dans la nouvelle équipe : 0 pour le sprint du changement.
        const rank = sprints - teamFrom;
        state = (state + STATE_INCREMENT) >>> 0;
        const spread = (2 * mulberry32(state)) / TWO_POW_32 - 1;
        teamFactor =
          teamCapacities[rank < lastCapacity ? rank : lastCapacity] *
          (1 + spread * (rank < teamEarlySprints ? uncertaintyEarly : uncertaintyLate));
      }
      state = (state + STATE_INCREMENT) >>> 0;
      let velocity = velocityValues[Math.floor((mulberry32(state) * count) / TWO_POW_32)];
      if (withTeam) {
        velocity *= teamFactor;
      }
      done += withRun ? velocity * (1 - runShare) : velocity;
      sprints++;
      if (withFeedback && done < threshold) {
        // Loi de Poisson de `drawPoisson`, en ligne : un seul tirage (OKR-5).
        state = (state + STATE_INCREMENT) >>> 0;
        const uniform = mulberry32(state) / TWO_POW_32;
        let stories = 0;
        while (stories < lastStories && uniform >= cumulative[stories]) {
          stories++;
        }
        feedbackStories += stories;
        for (let story = 0; story < stories; story++) {
          // Un tirage par US : sous la part de la cible, elle y entre, et le même tirage, ramené
          // sur [0, 1[, choisit sa taille (uniforme sachant qu'elle y entre).
          state = (state + STATE_INCREMENT) >>> 0;
          const draw = mulberry32(state) / TWO_POW_32;
          if (draw < targetShare) {
            const index = Math.floor((draw / targetShare) * sizeCount);
            const size = sizes[index < sizeCount ? index : sizeCount - 1];
            scope += size;
            feedbackStoriesInTarget++;
            feedbackPoints += size;
            // Le seuil d'arrêt suit le périmètre agrandi : `pointsThreshold(scope)`, écrit ici pour
            // ne pas partager la fonction avec les autres appelants (OKR-5).
            threshold = scope - ARITHMETIC_TOLERANCE * (scope > 1 ? scope : 1);
          }
        }
      }
    }
    if (done < threshold) {
      cappedTrials++;
    }
    counts[sprints]++;
  }

  return {
    trials,
    sprintCounts: counts,
    p50: percentileFromCounts(counts, trials, 0.5),
    p85: percentileFromCounts(counts, trials, 0.85),
    cappedTrials,
    feedbackStories,
    feedbackStoriesInTarget,
    feedbackPoints,
  };
}

/** Au-delà de ce nombre d'US de feedback, la probabilité restante est négligeable. */
const POISSON_MAX_STORIES = 40;

/**
 * Fonction de répartition de la loi de Poisson, `cumulative[k]` = P(X ≤ k), construite par
 * multiplications à partir du seuil exp(−λ) précalculé : jamais `Math.exp` à l'exécution (AD-1),
 * mêmes chiffres dans tous les navigateurs. La dernière valeur vaut 1.
 */
export function poissonCumulative(threshold: number, mean: number): Float64Array {
  const values: number[] = [];
  let probability = threshold;
  let total = threshold;
  for (let k = 0; k < POISSON_MAX_STORIES && 1 - total > 1e-15; k++) {
    values.push(total);
    probability = (probability * mean) / (k + 1);
    total += probability;
  }
  values.push(1);
  return Float64Array.from(values);
}

/**
 * Loi de Poisson par inversion de sa fonction de répartition (`poissonCumulative`) : un seul
 * tirage par appel. Avec un seuil de 1 (λ = 0), rend toujours 0.
 */
export function drawPoisson(nextUint32: () => number, cumulative: Float64Array): number {
  const uniform = nextUint32() / TWO_POW_32;
  let k = 0;
  while (k < cumulative.length - 1 && uniform >= cumulative[k]) {
    k++;
  }
  return k;
}

/** Valeur de rang ⌊p × N⌋ (bornée à N − 1) des tirages triés, lue sur leur décompte. */
export function percentileFromCounts(counts: readonly number[], trials: number, p: number): number {
  const rank = Math.min(trials - 1, Math.floor(p * trials));
  let seen = 0;
  for (let sprints = 0; sprints < counts.length; sprints++) {
    seen += counts[sprints];
    if (seen > rank) {
      return sprints;
    }
  }
  return counts.length - 1;
}

/** Part des tirages finis en un nombre de sprints inférieur ou égal à l'échéance. */
export function chancesWithin(output: MonteCarloOutput, deadline: number): number {
  return cumulativeCount(output.sprintCounts, deadline) / output.trials;
}

function cumulativeCount(counts: readonly number[], upTo: number): number {
  let total = 0;
  const last = Math.min(upTo, counts.length - 1);
  for (let sprints = 0; sprints <= last; sprints++) {
    total += counts[sprints];
  }
  return total;
}
