/**
 * Types de la Prévision (format v9, `contract/forecast.schema.json`) et du Résultat.
 */

/**
 * Technique de priorisation du backlog : MoSCoW, Prio Jira (`jira`) ou Points Jira (`note`, notes
 * de 1 à 100). Points Jira garde l'identifiant `note` des versions 1 à 3 : seul son libellé change.
 */
export type PrioritizationTechnique = 'moscow' | 'jira' | 'note';

export const TECHNIQUES: readonly PrioritizationTechnique[] = ['moscow', 'jira', 'note'];

/**
 * US telle que saisie : la Prévision garde les saisies brutes pour ne rien corriger
 * en silence (INV-11) et pour relire les priorités au changement de technique.
 */
export interface RawUserStory {
  readonly title: string;
  readonly points: string;
  readonly priority: string;
  /**
   * US marquée réalisée par le PO (E07-REQ-04, format v6). La marque tient à la ligne, pas à sa
   * priorité : elle reste quand la technique change.
   */
  readonly done: boolean;
  /**
   * Points réels de l'US réestimée dans l'onglet « Suivi » (format v7), tels que saisis ; `null`
   * tant qu'ils n'ont pas été modifiés : l'US vaut alors ses points estimés, et les suit s'ils
   * changent (décision du PO du 2026-12-15).
   */
  readonly actualPoints: string | null;
  /**
   * US marquée « vient du feedback » par le PO (E09-REQ-05, format v9). Seule une US rattachée à un
   * sprint fini (`addedAfterSprint`) peut l'être : celle d'avant le premier sprint fini y est
   * rattachée quand on la coche.
   */
  readonly feedback: boolean;
  /**
   * Dernier sprint fini au moment de l'ajout de l'US, ou au moment où elle a été cochée « vient du
   * feedback » si elle n'en avait pas (E09-REQ-06, format v9) : son rang depuis la première annonce,
   * sprints sans livraison compris, à partir de 1 ; `null` si aucun sprint n'était fini.
   */
  readonly addedAfterSprint: number | null;
}

/**
 * Cases d'une US saisies au clavier ou collées : titre, points estimés et priorité, sans la marque
 * « réalisée », les points réels ni la marque de feedback.
 */
export type UserStoryText = Pick<RawUserStory, 'title' | 'points' | 'priority'>;

export type MoscowPriority = 'M' | 'S' | 'C' | 'W';

/**
 * Lecture MoSCoW d'une priorité déjà nettoyée de ses espaces : son initiale, sans tenir compte de
 * la casse ; `null` si elle n'est pas reconnue. Seule règle MoSCoW, lue par le validateur et par la
 * conversion des anciens fichiers MVP.
 */
export function readMoscowPriority(text: string): MoscowPriority | null {
  const initial = text.charAt(0).toUpperCase();
  return initial !== '' && 'MSCW'.includes(initial) ? (initial as MoscowPriority) : null;
}

/** Rang d'une priorité Jira, de 1 (Critique) à 5 (Mineure). */
export type JiraPriority = 1 | 2 | 3 | 4 | 5;

/**
 * Priorités Jira, de la plus haute à la plus basse : le rang est la position plus un. La saisie se
 * lit sans majuscules ni accents ; la liste déroulante écrit ces libellés tels quels.
 */
export const JIRA_PRIORITY_NAMES: readonly string[] = [
  'Critique',
  'Haute',
  'Moyenne',
  'Faible',
  'Mineure',
];

/** Priorité lue selon la technique : lettre MoSCoW, rang Jira ou note. */
export type Priority =
  | { readonly technique: 'moscow'; readonly value: MoscowPriority }
  | { readonly technique: 'jira'; readonly value: JiraPriority }
  | { readonly technique: 'note'; readonly value: number };

/** US validée, prête pour le calcul. */
export interface UserStory {
  /** Numéro de l'US dans le backlog, à partir de 1 (« US k »). */
  readonly number: number;
  readonly title: string;
  /**
   * Points de l'US pour le calcul : ses points réels s'ils sont saisis, sinon ses points estimés.
   * Le reste à faire et la prévision portent sur eux (décision du PO du 2026-12-15).
   */
  readonly points: number;
  /** Points estimés dans « Nouvelle prévision », la macro-estimation de l'US. */
  readonly estimatedPoints: number;
  readonly priority: Priority;
  /** US marquée réalisée (E07-REQ-04) : ses points sortent du reste à faire de sa cible. */
  readonly done: boolean;
  /** US marquée « vient du feedback » (E09-REQ-05) : comptée dans le feedback observé. */
  readonly feedback: boolean;
}

export type DeliveryTargetKind =
  | 'must'
  | 'mustShould'
  | 'mustShouldCould'
  | 'critical'
  | 'upToHigh'
  | 'upToMedium'
  | 'upToLow'
  | 'notesUpTo'
  | 'all';

/** Cible livrée ; `noteMax` (1 à 100) n'existe que pour `notesUpTo`. */
export interface DeliveryTarget {
  readonly kind: DeliveryTargetKind;
  readonly noteMax?: number;
}

/**
 * Goulot de l'historique (E04-REQ-03) : aucun rôle n'attendait l'autre, des US attendaient d'être
 * testées, ou les testeurs avaient de la marge.
 */
export type Bottleneck = 'balanced' | 'testers' | 'developers';

export const BOTTLENECKS: readonly Bottleneck[] = ['balanced', 'testers', 'developers'];

/**
 * Composition de l'équipe (E04, format v5) : effectifs pendant l'historique et à venir, goulot de
 * l'historique et sprint de l'unique changement. Saisies du PO, Monte Carlo seulement (INV-2).
 */
export interface TeamComposition {
  readonly developersBefore: number;
  readonly testersBefore: number;
  readonly developersAfter: number;
  readonly testersAfter: number;
  readonly bottleneck: Bottleneck;
  /**
   * Premier sprint de la nouvelle équipe, compté depuis l'annonce : de 1 à 12 à l'écran ; le format
   * v6 accepte jusqu'à −200, un changement déjà passé après une réannonce (AD-17, AD-18).
   */
  readonly changeSprint: number;
}

/** Ce que le PO dit d'un sprint de l'historique, en plus de sa vélocité (format v8). */
export interface SprintDetail {
  /** Nom du sprint, vide s'il n'est pas nommé. */
  readonly name: string;
  /**
   * Points passés en run, compris dans la vélocité du sprint (E09-REQ-03), tels que saisis ; `null`
   * tant qu'ils n'ont pas été saisis. « 0 » est un sprint sans run.
   */
  readonly runPoints: string | null;
}

/**
 * Corps d'une Prévision au format v9 : commun à la Prévision en cours et à son annonce (AD-13).
 * Clés dans l'ordre du schéma.
 */
export interface ForecastBody {
  readonly schemaVersion: 9;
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
  /** Composition de l'équipe et son changement (E04) ; Monte Carlo seulement (INV-2). */
  readonly team: TeamComposition;
  /** Sprints finis sans rien de livré, ajoutés pendant l'affinage (E07-REQ-35), de 0 à 200. */
  readonly sprintsWithoutDelivery: number;
  /**
   * Nom et part de run des sprints de l'historique, dans le même ordre (format v8) ; la liste peut
   * être plus courte que l'historique.
   */
  readonly sprintDetails: readonly SprintDetail[];
}

/**
 * Annonce : copie entière de la Prévision gardée au premier affinage (AD-13, AD-14), sans annonce
 * imbriquée, avec la date locale de sa copie (AAAA-MM-JJ). Rejouable seule (INV-7).
 */
export interface Announcement extends ForecastBody {
  readonly announcedAt: string;
  /**
   * Après une réannonce, valeurs de l'historique à la première annonce : le feedback observé compte
   * les sprints finis depuis elle (E09-REQ-22, format v9). `null` tant que cette annonce est la
   * première.
   */
  readonly firstAnnouncedSprints: number | null;
}

/** Prévision en cours, au format v9 : son corps, puis son annonce, `null` avant l'affinage. */
export interface Forecast extends ForecastBody {
  readonly announcement: Announcement | null;
}

/** Erreur de saisie, montrée à l'utilisateur (INV-11). */
export interface InputError {
  /** Numéro de l'US ou du sprint, à partir de 1. */
  readonly line: number;
  readonly field: 'title' | 'points' | 'actualPoints' | 'priority' | 'velocity';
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

/**
 * Résultat d'une prévision : recalculé, jamais stocké. Pendant l'affinage (E07), ses P50, P85,
 * distributions et `gauss.cumulative` se comptent en sprints depuis l'annonce (AD-20) : les sprints
 * passés y sont ajoutés, et les chances portent sur `deadline − pastSprints`.
 */
export interface ForecastResult {
  /** Points restants de la cible, sur lesquels porte la simulation. */
  readonly targetPoints: number;
  /** Échéance de la Prévision, comptée depuis l'annonce pendant l'affinage (AD-18). */
  readonly deadline: number;
  /** Sprints passés depuis l'annonce (AD-15) ; 0 sans annonce. */
  readonly pastSprints: number;
  /**
   * Date de l'annonce (AAAA-MM-JJ) : son export, sinon le jour où elle a été gardée ; `null` sans
   * annonce. Titre l'axe du graphique (E07-REQ-12).
   */
  readonly announcedOn: string | null;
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
