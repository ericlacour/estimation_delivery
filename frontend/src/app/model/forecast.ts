/**
 * Types de la Prévision (format v3, `contract/forecast.schema.json`) et du Résultat.
 */

/** Technique de priorisation du backlog. */
export type PrioritizationTechnique = 'moscow' | 'mvp' | 'note';

export const TECHNIQUES: readonly PrioritizationTechnique[] = ['moscow', 'mvp', 'note'];

/**
 * US telle que saisie : la Prévision garde les saisies brutes pour ne rien corriger
 * en silence (INV-11) et pour relire les priorités au changement de technique.
 */
export interface RawUserStory {
  readonly title: string;
  readonly points: string;
  readonly priority: string;
}

export type MoscowPriority = 'M' | 'S' | 'C' | 'W';

/** Priorité lue selon la technique : lettre MoSCoW, appartenance au MVP ou note. */
export type Priority =
  | { readonly technique: 'moscow'; readonly value: MoscowPriority }
  | { readonly technique: 'mvp'; readonly value: boolean }
  | { readonly technique: 'note'; readonly value: number };

/** US validée, prête pour le calcul. */
export interface UserStory {
  /** Numéro de l'US dans le backlog, à partir de 1 (« US k »). */
  readonly number: number;
  readonly title: string;
  readonly points: number;
  readonly priority: Priority;
}

export type DeliveryTargetKind =
  'must' | 'mustShould' | 'mustShouldCould' | 'mvp' | 'notesUpTo' | 'all';

/** Cible livrée ; `noteMax` (1 à 100) n'existe que pour `notesUpTo`. */
export interface DeliveryTarget {
  readonly kind: DeliveryTargetKind;
  readonly noteMax?: number;
}

/** Prévision en cours, au format v3. */
export interface Forecast {
  readonly schemaVersion: 3;
  /**
   * Date locale de l'export (AAAA-MM-JJ) ; `null` dans la Prévision vide et dans un brouillon jamais
   * importé. Une Prévision réimportée garde la date de son fichier jusqu'au prochain export.
   */
  readonly exportedAt: string | null;
  /** Nombre de tirages Monte Carlo : toujours `TRIAL_COUNT` (INV-3, INV-6). */
  readonly trials: number;
  readonly seed: number;
  readonly technique: PrioritizationTechnique;
  readonly userStories: readonly RawUserStory[];
  readonly target: DeliveryTarget;
  /** Historique de vélocité tel que saisi, du plus ancien au plus récent. */
  readonly velocityHistory: string;
  readonly deadline: number;
  /** Run au départ, en pourcentage entier de la vélocité (0 à 30, par pas de 5). */
  readonly runStartPercent: number;
  /** Run en fin de projet, en pourcentage entier de la vélocité (0 à 60, par pas de 5). */
  readonly runEndPercent: number;
  /** US de feedback par sprint review, en moyenne (0 à 3, par pas de 0,5). */
  readonly feedbackPerReview: number;
}

/** Erreur de saisie, montrée à l'utilisateur (INV-11). */
export interface InputError {
  /** Numéro de l'US ou du sprint, à partir de 1. */
  readonly line: number;
  readonly field: 'title' | 'points' | 'priority' | 'velocity';
  /** Raison, en français. */
  readonly reason: string;
}

/** Part des tirages finis en `sprints` sprints. */
export interface SprintShare {
  readonly sprints: number;
  readonly share: number;
}

/** Moyennes du feedback sur les tirages d'une simulation Monte Carlo (E03-REQ-18). */
export interface FeedbackAverages {
  /** US de feedback tirées, par tirage. */
  readonly stories: number;
  /** Parmi elles, US classées dans la cible, par tirage. */
  readonly storiesInTarget: number;
  /** Points ajoutés à la cible par ces US, par tirage. */
  readonly points: number;
}

/** Résultat d'une prévision : recalculé, jamais stocké. */
export interface ForecastResult {
  readonly targetPoints: number;
  readonly deadline: number;
  readonly seed: number;
  readonly trials: number;
  readonly monteCarlo: {
    readonly p50: number;
    readonly p85: number;
    /** Part des tirages finis en un nombre de sprints inférieur ou égal à l'échéance. */
    readonly chancesWithinDeadline: number;
    /** Distribution, du plus petit au plus grand nombre de sprints tiré. */
    readonly distribution: readonly SprintShare[];
    /** Tirages arrêtés au plafond sans avoir livré la cible. */
    readonly cappedTrials: number;
    /** Moyennes du feedback par tirage (E03-REQ-18) ; toutes à 0 sans feedback. */
    readonly feedback: FeedbackAverages;
  };
  /** Loi de Gauss de l'ébauche, sans run, feedback ni équipe (INV-2). */
  readonly gauss: {
    readonly p50: number;
    readonly p85: number;
    /** Probabilité F(échéance) d'avoir livré la cible dans l'échéance. */
    readonly chancesWithinDeadline: number;
    /** Moyenne μ de l'historique. */
    readonly mean: number;
    /** Écart-type d'échantillon σ (n − 1) de l'historique. */
    readonly standardDeviation: number;
    /** `cumulative[n]` : probabilité F(n) d'avoir livré la cible en `n` sprints (0 au plafond). */
    readonly cumulative: readonly number[];
    /**
     * Probabilité 1 − F(plafond) de ne pas avoir livré au plafond. Le graphique la place dans la
     * barre du plafond ; « plus de 200 sprints » se lit sur `p50Capped` et `p85Capped`.
     */
    readonly beyondCap: number;
    /**
     * 1 si F(plafond) < 0,5 (P50 non atteint, « plus de 200 sprints »), 0 sinon : à passer à
     * `formatSprintCount`. Seule règle du plafond Gauss, pour la carte, l'aide et le graphique.
     */
    readonly p50Capped: number;
    /** 1 si F(plafond) < 0,85 (P85 non atteint), 0 sinon. */
    readonly p85Capped: number;
  };
}
