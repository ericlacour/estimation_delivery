import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { ScreenTabService } from '../screen-tabs/screen-tab.service';
import { firstAnnouncedSprintsOf, progressOf } from '../../forecast/forecast-calculation';
import {
  DEADLINE_MAX,
  DEADLINE_MIN,
  FEEDBACK_MAX,
  FEEDBACK_STEP,
  Forecast,
  MIN_VELOCITY_SPRINTS,
  RUN_END_MAX,
  RUN_START_MAX,
  RUN_STEP,
  TEAM_CHANGE_SPRINT_MAX,
  TEAM_CHANGE_SPRINT_MIN,
  TeamComposition,
  TeamCountField,
  isBottleneck,
  teamFieldError,
} from '../../model';
import {
  HistorySprint,
  parseFinishedSprintVelocity,
  parseRunPoints,
  parseVelocityHistory,
} from '../../backlog-import';
import {
  ANNOUNCED_SPRINTS_MOVED_TEXT,
  TEAM_CHANGE_PASSED_NOTE,
  VELOCITY_CAPACITY_NOTE,
  changedSinceAnnouncement,
  feedbackTag,
  formatFeedback,
  formatNumber,
  formatPercent,
  formatRunPercent,
  formatSprints,
  historyReliability,
  ObservedText,
  observedAdoptionText,
  observedFeedbackText,
  observedRunText,
  outOfTargetWorkText,
  refinedTeamTag,
  runProgressTag,
  runRange,
  runTag,
  shortHistoryText,
  sinceAnnouncementText,
  spellOut,
  teamCapacityText,
  teamTag,
} from '../format';

/** Repère d'un curseur, sous le centre de la poignée (24 px) pour cette valeur. */
interface Tick {
  readonly value: number;
  readonly left: string;
}

/**
 * Un curseur réglé comme l'échéance : le feedback (E03-REQ-03, 04) et le sprint du changement
 * d'équipe (E04-REQ-04).
 */
interface HazardSlider {
  readonly id: string;
  readonly label: string;
  /** Aide sous le curseur. */
  readonly hint: string | null;
  /** Id de l'aide qui décrit le curseur (`aria-describedby`). */
  readonly describedBy: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly value: number;
  readonly text: string;
  readonly valueText: string;
  readonly fill: string;
  readonly lessLabel: string;
  readonly moreLabel: string;
  readonly ticks: readonly Tick[];
  /** Curseur désactivé : changement d'équipe déjà passé (E07-REQ-28). */
  readonly disabled: boolean;
  readonly set: (value: number) => void;
}

/** Morceau du champ d'historique, surligné s'il a été ajouté depuis l'annonce (E07-REQ-08). */
interface HistorySegment {
  readonly text: string;
  readonly added: boolean;
}

/** Un observé face à son hypothèse : le run ou le feedback (E09-REQ-07). */
interface ObservedBlock {
  readonly id: 'run' | 'feedback';
  readonly title: string;
  readonly text: ObservedText;
  /** L'écart mérite un réglage : fond rosé et lien vers le curseur. */
  readonly gap: boolean;
  readonly settingsLabel: string;
  /** Curseur que le lien ouvre. */
  readonly settingsId: string;
}

/** Ligne de la liste des sprints de l'historique. */
interface SprintRow extends HistorySprint {
  /** Sprint ajouté depuis l'annonce. */
  readonly added: boolean;
  /**
   * Part de run saisissable : sprint ajouté depuis l'annonce, ou qui a déjà une part de run, gardée
   * après une réannonce (E09-REQ-22).
   */
  readonly runEditable: boolean;
  /** « 23 % » de la vélocité ; vide sans part de run. */
  readonly runShare: string;
}

/**
 * Découpe l'historique tel que tapé en valeurs et séparateurs, comme `parseVelocityHistory` :
 * les valeurs de rang `announcedEntries` et au-delà sont celles ajoutées depuis l'annonce.
 */
function splitHistory(text: string, announcedEntries: number): HistorySegment[] {
  const segments: HistorySegment[] = [];
  let entry = 0;
  for (const part of text.split(/([;\s]+)/)) {
    if (part === '') {
      continue;
    }
    const separator = /^[;\s]+$/.test(part);
    segments.push({ text: part, added: !separator && entry >= announcedEntries });
    if (!separator) {
      entry++;
    }
  }
  return segments;
}

/** 0, un tiers, deux tiers et le maximum du curseur. */
function quarterTicks(max: number): number[] {
  return [0, 1, 2, 3].map((third) => (max * third) / 3);
}

function ticksFor(values: readonly number[], min: number, max: number): Tick[] {
  return values.map((value) => ({
    value,
    left: `calc(12px + (100% - 24px) * ${(value - min) / (max - min)})`,
  }));
}

/** Un champ d'effectif de l'équipe (E04-REQ-01, 02). */
interface TeamCountInput {
  readonly field: TeamCountField;
  /** Libellé complet, lu par un lecteur d'écran. */
  readonly label: string;
}

/** Une ligne de la grille de l'équipe : pendant l'historique, puis à venir. */
interface TeamRow {
  readonly label: string;
  readonly inputs: readonly TeamCountInput[];
}

/** Grille 2 × 2 des effectifs, dans l'ordre de lecture. */
const TEAM_ROWS: readonly TeamRow[] = [
  {
    label: "Pendant l'historique",
    inputs: [
      { field: 'developersBefore', label: "Développeurs pendant l'historique" },
      { field: 'testersBefore', label: "Testeurs pendant l'historique" },
    ],
  },
  {
    label: 'À venir',
    inputs: [
      { field: 'developersAfter', label: 'Développeurs à venir' },
      { field: 'testersAfter', label: 'Testeurs à venir' },
    ],
  },
];

/** Goulot de l'historique, avec son explication (E04-REQ-03), comme l'ébauche. */
const BOTTLENECK_OPTIONS: readonly { readonly value: string; readonly label: string }[] = [
  { value: 'balanced', label: "Équilibré : aucun rôle n'attendait l'autre" },
  { value: 'testers', label: "Les testeurs : des US attendaient d'être testées" },
  { value: 'developers', label: 'Les développeurs : les testeurs avaient de la marge' },
];

/** Nombre décimal écrit simplement : chiffres, puis une partie décimale après « , » ou « . ». */
const PLAIN_DECIMAL = /^\d+(?:[.,]\d+)?$/;

/**
 * Effectif saisi : un nombre décimal simple (« 2,5 » est lu, puis refusé comme non entier) ; `NaN`
 * pour tout autre texte (vide, « 0x5 », « 1e1 », « +5 », « 1,000,0 »), que `teamFieldError` refuse.
 */
function readTeamCount(text: string): number {
  const trimmed = text.trim();
  return PLAIN_DECIMAL.test(trimmed) ? Number(trimmed.replace(',', '.')) : Number.NaN;
}

/**
 * Carte 3 : historique de vélocité, curseur d'échéance, jauge du run et feedback (E03, E08), puis
 * composition de l'équipe (E04).
 */
@Component({
  selector: 'app-velocity-card',
  templateUrl: './velocity-card.html',
  imports: [NgTemplateOutlet],
})
export class VelocityCard {
  private readonly service = inject(ForecastService);
  private readonly tabs = inject(ScreenTabService);
  private readonly store = inject(ForecastStore);
  private readonly injector = inject(Injector);
  private readonly historyBackdrop = viewChild<ElementRef<HTMLElement>>('historyBackdrop');
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);

  private readonly sprintList = viewChild<ElementRef<HTMLElement>>('sprintList');

  constructor() {
    // Dans « Suivi », la liste des sprints montre les derniers : ceux ajoutés depuis l'annonce.
    effect(() => {
      const list = this.sprintList()?.nativeElement;
      const count = this.service.historySprints().length;
      if (list && count > 0 && this.tabs.tab() === 'tracking' && this.sprintsOpen()) {
        afterNextRender(() => (list.scrollTop = list.scrollHeight), { injector: this.injector });
      }
    });
  }

  protected readonly placeholder = `28 ; 35 ; 22 ; 31 (au moins ${spellOut(MIN_VELOCITY_SPRINTS)} sprints)`;
  protected readonly deadlineMin = DEADLINE_MIN;
  protected readonly deadlineMax = DEADLINE_MAX;
  protected readonly ticks = ticksFor([2, 5, 10, 15, 20], DEADLINE_MIN, DEADLINE_MAX);

  /** Sections repliables, fermées au chargement (décision du PO du 2026-12-14) ; l'état n'est pas enregistré. */
  protected readonly hazardsOpen = signal(false);
  protected readonly teamOpen = signal(false);

  /** Réglages rappelés dans le titre d'une section repliée : « Run 10 % → 30 % · Feedback 1 US par sprint ». */
  protected readonly hazardsSummary = computed(() => {
    const forecast = this.service.forecast();
    // Run recalé sur l'avancement de la cible affichée (E07-REQ-27, AD-16) :
    // « Run 10 % → 30 % · recalé à 28 % d'avancement · Feedback 1 US par sprint ». Un réglage
    // changé depuis l'annonce le dit, avec sa valeur d'alors (INV-5).
    const summary = this.service.targetSummary();
    const progress = progressOf(summary);
    const hasRun = forecast.runStartPercent > 0 || forecast.runEndPercent > 0;
    const { run, feedback } = this.service.changedHazards();
    const parts = [runTag(forecast)];
    if (run !== null) {
      parts.push(changedSinceAnnouncement(runRange(run)));
    }
    // Cible livrée : plus rien n'est calculé, donc pas de run recalé.
    if (hasRun && progress > 0 && !summary.delivered) {
      parts.push(runProgressTag(progress));
    }
    parts.push(feedbackTag(forecast.feedbackPerReview));
    if (feedback !== null) {
      parts.push(changedSinceAnnouncement(formatNumber(feedback)));
    }
    return parts.join(' · ');
  });

  /**
   * « Équipe 4 + 1 → 5 + 1 dès le sprint 2 », dans le titre de la section repliée ; pendant
   * l'affinage, en sprints de l'annonce : « … dès le sprint 5 de l'annonce (dans 2 sprints) »
   * (E07-REQ-28).
   */
  protected readonly teamSummary = computed(() => {
    const { team } = this.service.forecast();
    return this.service.announcement() === null
      ? teamTag(team)
      : refinedTeamTag(team, this.service.refinement().pastSprints);
  });

  /**
   * Bloc « Sprints depuis l'annonce » : dans l'onglet « Suivi », visible dès qu'un historique
   * existe (E07-REQ-07).
   */
  protected readonly showSinceAnnouncement = computed(
    () => this.tabs.tab() === 'tracking' && this.service.velocity().entryCount > 0,
  );
  protected readonly hasAnnouncement = computed(() => this.service.announcement() !== null);
  protected readonly refinement = this.service.refinement;
  protected readonly velocityCapacityNote = VELOCITY_CAPACITY_NOTE;
  /** « 3 sprints depuis l'annonce, dont 0 sans livraison » (E07-REQ-26). */
  protected readonly sinceAnnouncement = computed(() => {
    const { pastSprints, withoutDelivery } = this.refinement();
    return sinceAnnouncementText(pastSprints, withoutDelivery);
  });

  /** Liste des sprints repliable, ouverte au chargement ; l'état n'est pas enregistré. */
  protected readonly sprintsOpen = signal(true);

  /** Sprints de l'historique : nom, vélocité et part de run (format v8). */
  protected readonly sprintRows = computed((): SprintRow[] => {
    const announced = this.announcedEntries();
    const announcement = this.service.announcement();
    // Le run observé compte depuis la première annonce : ses sprints gardent leur champ après une
    // réannonce, même vidé (E09-REQ-22).
    const first = announcement === null ? null : firstAnnouncedSprintsOf(announcement);
    return this.service.historySprints().map((sprint) => {
      const added = announced !== null && sprint.number > announced;
      return {
        ...sprint,
        added,
        runEditable: (first !== null && sprint.number > first) || sprint.runText !== '',
        runShare:
          sprint.runPoints === null || sprint.velocity === null
            ? ''
            : formatPercent(sprint.runPoints / sprint.velocity),
      };
    });
  });

  /** Colonnes du run : dans « Suivi », dès qu'un sprint peut en avoir une part. */
  protected readonly showRunColumn = computed(
    () => this.tabs.tab() === 'tracking' && this.sprintRows().some((row) => row.runEditable),
  );

  /** Parts de run refusées, dites avec leur raison (INV-11), là où elles se corrigent. */
  protected readonly runErrors = computed(() =>
    this.showRunColumn()
      ? this.sprintRows().flatMap(({ number, runError }) =>
          runError === null ? [] : [{ number, reason: runError }],
        )
      : [],
  );

  /** Run puis feedback observés, face à leur hypothèse ; vide tant que rien n'est observé (E09-REQ-07). */
  protected readonly observedBlocks = computed((): ObservedBlock[] => {
    const run = this.service.observedRun();
    const feedback = this.service.observedFeedback();
    const blocks: ObservedBlock[] = [];
    if (run !== null) {
      blocks.push({
        id: 'run',
        title: 'Part de run : observée et estimée',
        text: observedRunText(run),
        gap: run.advice !== 'same',
        settingsLabel: 'Régler la part de run',
        settingsId: 'run-start',
      });
    }
    if (feedback !== null) {
      blocks.push({
        id: 'feedback',
        title: 'Feedback : observé et estimé',
        text: observedFeedbackText(feedback),
        gap: feedback.advice !== 'same' && feedback.storyCount > 0,
        settingsLabel: 'Régler le feedback',
        settingsId: 'feedback',
      });
    }
    return blocks;
  });

  /** Dernière reprise et la Prévision qu'elle a donnée : le message s'efface au changement suivant. */
  private readonly adopted = signal<{ readonly forecast: Forecast; readonly text: string } | null>(
    null,
  );

  /** « Valeurs reprises : run 20 % → 40 % au lieu de 10 % → 30 %… » ; vide hors d'une reprise. */
  protected readonly adoptedText = computed(() => {
    const adopted = this.adopted();
    return adopted !== null && adopted.forecast === this.service.forecast() ? adopted.text : '';
  });

  /**
   * Bouton « Reprendre les valeurs observées » (E09-REQ-12) et ce qu'il changerait, bornes
   * comprises (E09-REQ-14) ; `null` tant que rien n'est observé.
   */
  protected readonly adoption = computed(() => {
    const adoption = this.service.observedAdoption();
    if (adoption === null) {
      return null;
    }
    const { changes, notes } = observedAdoptionText(adoption);
    const preview =
      changes === null
        ? "Rien à reprendre : le run et le feedback sont déjà au plus près de l'observé."
        : `Donnerait : ${changes}.`;
    return { changes: adoption.changes, preview: `${preview} ${notes}`.trim() };
  });

  /** « Hors cible : 8 points sur 3 sprints », à part de l'observé (E09-REQ-23) ; `null` sans. */
  protected readonly outOfTargetWork = computed(() => {
    const work = this.service.outOfTargetWork();
    return work === null ? null : outOfTargetWorkText(work);
  });

  /** Raison du refus de la part de run du sprint fini (E09-REQ-04) ; effacée à la frappe suivante. */
  protected readonly finishedRunError = signal<string | null>(null);

  /** Raison du refus de la vélocité saisie (E07-REQ-09) ; effacée à la frappe suivante. */
  protected readonly finishedSprintError = signal<string | null>(null);

  /**
   * Historique plus court que celui de l'annonce (E07-REQ-25) : la raison, sous le champ ; `null`
   * sinon.
   */
  protected readonly shortHistory = computed(() => {
    const missing = this.service.shortHistory();
    return missing > 0 ? shortHistoryText(missing) : null;
  });

  /** Sprints d'avant l'annonce déplacés : dit sous le champ ; `null` sinon. */
  protected readonly announcedSprintsMoved = computed(() =>
    this.service.announcedSprintsMoved() ? ANNOUNCED_SPRINTS_MOVED_TEXT : null,
  );

  /** Historique tel que tapé, pour le calque qui surligne les valeurs ajoutées (E07-REQ-08). */
  protected readonly typedHistory = linkedSignal(() => this.history());

  /** Valeurs de l'historique de l'annonce : celles d'après sont surlignées. */
  private readonly announcedEntries = computed(() => {
    const announcement = this.service.announcement();
    return announcement === null
      ? null
      : parseVelocityHistory(announcement.velocityHistory).entryCount;
  });

  /** Calque sous le champ d'historique ; `null` sans annonce, rien n'est surligné. */
  protected readonly historySegments = computed(() => {
    const announced = this.announcedEntries();
    return announced === null ? null : splitHistory(this.typedHistory(), announced);
  });

  protected readonly runMax = RUN_END_MAX;
  protected readonly runStep = RUN_STEP;
  protected readonly runStartMax = RUN_START_MAX;
  /** Repères de la jauge du run, de 15 en 15 % ; « 30 » marque la limite de Début (E08-REQ-20). */
  protected readonly runTicks = ticksFor([0, 15, 30, 45, 60], 0, RUN_END_MAX).map((tick) => ({
    ...tick,
    startLimit: tick.value === RUN_START_MAX,
  }));
  /** Position du repère de la limite de Début sur la piste. */
  protected readonly runStartLimit = RUN_START_MAX / RUN_END_MAX;
  // Quatre repères, de 0 au maximum de `model` : 0, 1, 2, 3.
  private readonly feedbackTicks = ticksFor(quarterTicks(FEEDBACK_MAX), 0, FEEDBACK_MAX);

  protected readonly history = computed(() => this.service.forecast().velocityHistory);
  protected readonly errors = computed(() => this.service.velocity().errors);
  protected readonly errorTitle = computed(() => {
    const count = this.errors().length;
    return count > 1 ? `${count} sprints ignorés` : '1 sprint ignoré';
  });
  /** Moins de 10 sprints valides : la prévision est dite fragile (choix du PO du 2026-12-18). */
  protected readonly reliability = computed(() =>
    historyReliability(this.service.velocityStats().count),
  );

  protected readonly statsText = computed(() => {
    const stats = this.service.velocityStats();
    if (stats.count === 0) {
      return `Au moins ${MIN_VELOCITY_SPRINTS} sprints, séparés par « ; » ou des espaces.`;
    }
    const parts = [formatSprints(stats.count), `moyenne ${formatNumber(stats.mean)} points`];
    if (stats.count >= 2) {
      parts.push(`écart-type ${formatNumber(stats.standardDeviation)}`);
    }
    if (stats.count < MIN_VELOCITY_SPRINTS) {
      parts.push(`au moins ${MIN_VELOCITY_SPRINTS} sprints`);
    }
    if (this.service.refinement().addedSprints > 0) {
      parts.push("en rose, les sprints ajoutés depuis l'annonce");
    }
    return parts.join(' · ');
  });

  protected readonly deadline = computed(() => this.service.forecast().deadline);
  protected readonly deadlineText = computed(() => formatSprints(this.deadline()));
  protected readonly deadlineFill = computed(
    () => `${((this.deadline() - DEADLINE_MIN) / (DEADLINE_MAX - DEADLINE_MIN)) * 100}%`,
  );

  /**
   * Jauge du run (E08-REQ-19 à 22) : une piste de 0 à 60 %, deux poignées Début et Fin qui
   * peuvent se croiser. Ce sont des saisies du PO, pas des paramètres du modèle : seul un
   * écart avec l'annonce, pendant l'affinage, les signale (INV-5).
   */
  protected readonly runGauge = computed(() => {
    const { runStartPercent, runEndPercent } = this.service.forecast();
    return {
      startText: formatRunPercent(runStartPercent),
      endText: formatRunPercent(runEndPercent),
      startValue: runStartPercent,
      endValue: runEndPercent,
      // Début partage la piste de 0 à 60 % : sa borne de 30 % est dite (E08-REQ-20).
      startValueText:
        `${formatRunPercent(runStartPercent)} de run au départ` +
        (runStartPercent >= RUN_START_MAX ? ', le maximum' : ''),
      // Poignées confondues : celle qui peut encore aller à droite passe dessus, pour rester
      // saisissable à la souris (Début sous 30 %, Fin au-delà).
      startOnTop: runStartPercent === runEndPercent && runStartPercent < RUN_START_MAX,
      endOnTop: runStartPercent === runEndPercent && runStartPercent >= RUN_START_MAX,
      endValueText: `${formatRunPercent(runEndPercent)} de run en fin de projet`,
      // Écart rempli entre les deux poignées, qu'elles soient croisées ou non (part de la piste).
      from: Math.min(runStartPercent, runEndPercent) / RUN_END_MAX,
      to: Math.max(runStartPercent, runEndPercent) / RUN_END_MAX,
    };
  });

  /** Curseur du feedback, sous la jauge du run (E03-REQ-03, 04). */
  protected readonly hazardSliders = computed((): HazardSlider[] => {
    const { feedbackPerReview } = this.service.forecast();
    return [
      {
        id: 'feedback',
        label: 'US de feedback par sprint review',
        hint: 'Nouvelles US en moyenne par sprint review.',
        describedBy: 'feedback-hint',
        min: 0,
        max: FEEDBACK_MAX,
        step: FEEDBACK_STEP,
        value: feedbackPerReview,
        text: formatFeedback(feedbackPerReview),
        valueText: `${formatFeedback(feedbackPerReview)} de feedback par sprint review`,
        fill: fill(feedbackPerReview, 0, FEEDBACK_MAX),
        lessLabel: `${formatNumber(FEEDBACK_STEP)} US de feedback en moins`,
        moreLabel: `${formatNumber(FEEDBACK_STEP)} US de feedback en plus`,
        ticks: this.feedbackTicks,
        disabled: false,
        set: (value) => this.store.setFeedback(value),
      },
    ];
  });

  protected readonly teamRows = TEAM_ROWS;
  protected readonly bottleneckOptions = BOTTLENECK_OPTIONS;
  private readonly teamSprintTicks = ticksFor(
    [1, 3, 6, 9, 12],
    TEAM_CHANGE_SPRINT_MIN,
    TEAM_CHANGE_SPRINT_MAX,
  );

  /** Équipe enregistrée : la dernière équipe valide, celle de Monte Carlo. */
  protected readonly team = computed(() => this.service.forecast().team);

  /**
   * Effectifs refusés, gardés tels que tapés jusqu'à leur correction (E04-REQ-02, INV-11) ; oubliés
   * quand une Prévision entière est chargée (« Effacer », exemple, réimport).
   */
  private readonly teamDrafts = linkedSignal<number, Partial<Record<TeamCountField, string>>>({
    source: () => this.service.loads(),
    computation: () => ({}),
  });

  /** Texte et raison du refus de chaque champ d'effectif. */
  protected readonly teamInputs = computed(() => {
    const team = this.team();
    const drafts = this.teamDrafts();
    const states = {} as Record<TeamCountField, { text: string; error: string | null }>;
    for (const row of TEAM_ROWS) {
      for (const { field } of row.inputs) {
        const draft = drafts[field];
        const reason = draft === undefined ? null : teamFieldError(field, readTeamCount(draft));
        states[field] = {
          text: draft ?? String(team[field]),
          error: reason === null ? null : `${reason.charAt(0).toUpperCase()}${reason.slice(1)}.`,
        };
      }
    }
    return states;
  });

  /**
   * Capacité sprint par sprint et goulot à venir, sous le curseur du sprint (E04-REQ-17, 18) ;
   * équipe inchangée : la vélocité historique s'applique.
   */
  protected readonly teamCapacity = computed(() => teamCapacityText(this.service.teamOutlook()));

  /** L'équipe avait des testeurs et n'en a plus (E04-REQ-12). */
  protected readonly withoutTesters = computed(() => {
    const { testersBefore, testersAfter } = this.team();
    return testersBefore > 0 && testersAfter === 0;
  });

  /** Changement d'équipe déjà passé (E07-REQ-28) : la limite d'AD-19 est dite sous le rappel. */
  protected readonly teamChangePassed = computed(
    () => this.service.teamChangePassedSince() !== null,
  );
  protected readonly teamChangePassedNote = TEAM_CHANGE_PASSED_NOTE;

  /**
   * Curseur du sprint du changement, de 1 à 12, réglé comme l'échéance (E04-REQ-04), compté depuis
   * l'annonce pendant l'affinage. Changement déjà passé : « passé », désactivé ; une nouvelle
   * composition le réactive (E07-REQ-28).
   */
  protected readonly teamSprintSlider = computed((): HazardSlider => {
    const { changeSprint } = this.team();
    const passed = this.teamChangePassed();
    const shown = Math.min(TEAM_CHANGE_SPRINT_MAX, Math.max(TEAM_CHANGE_SPRINT_MIN, changeSprint));
    return {
      id: 'team-change-sprint',
      label: 'Nouvelle équipe à partir du sprint n°',
      hint: passed
        ? 'Changement déjà passé : saisissez une nouvelle composition pour en prévoir un autre.'
        : this.service.announcement() !== null
          ? "Compté depuis l'annonce : le sprint 1 est le premier sprint après l'annonce."
          : 'Le sprint 1 est le premier sprint à venir.',
      describedBy: 'team-change-sprint-hint',
      min: TEAM_CHANGE_SPRINT_MIN,
      max: TEAM_CHANGE_SPRINT_MAX,
      step: 1,
      value: shown,
      text: passed ? 'passé' : String(changeSprint),
      valueText: passed
        ? "Changement d'équipe déjà passé"
        : `Nouvelle équipe à partir du sprint ${changeSprint}`,
      fill: fill(shown, TEAM_CHANGE_SPRINT_MIN, TEAM_CHANGE_SPRINT_MAX),
      disabled: passed,
      lessLabel: 'Changement un sprint plus tôt',
      moreLabel: 'Changement un sprint plus tard',
      ticks: this.teamSprintTicks,
      set: (value) => this.store.setTeam({ changeSprint: value }),
    };
  });

  /**
   * Effectif : enregistré s'il est valide, quand on quitte le champ ; sinon gardé tel que tapé,
   * en rouge avec sa raison, et Monte Carlo garde la dernière équipe valide (E04-REQ-02).
   */
  protected onTeamCountChange(field: TeamCountField, input: HTMLInputElement): void {
    const text = input.value;
    const value = readTeamCount(text);
    if (teamFieldError(field, value) !== null) {
      this.teamDrafts.set({ ...this.teamDrafts(), [field]: text });
      return;
    }
    // Le champ montre la valeur enregistrée (« 04 » devient « 4 ») : `[value]` ne le réécrit pas
    // quand la valeur enregistrée ne change pas.
    input.value = String(value);
    const others = { ...this.teamDrafts() };
    delete others[field];
    this.teamDrafts.set(others);
    this.store.setTeam({ [field]: value } as Partial<TeamComposition>);
  }

  protected onBottleneckChange(value: string): void {
    if (isBottleneck(value)) {
      this.store.setTeam({ bottleneck: value });
    }
  }

  /**
   * Poignée Début : elle partage la piste de 0 à 60 % mais ne dépasse pas 30 % (E08-REQ-20).
   * La valeur de l'entrée est ramenée à 30 avant d'être enregistrée, à la souris comme au
   * clavier ; `setRunStart` la borne de toute façon.
   */
  protected onRunStartInput(input: HTMLInputElement): void {
    if (Number(input.value) > RUN_START_MAX) {
      input.value = String(RUN_START_MAX);
    }
    this.store.setRunStart(Number(input.value));
  }

  /** Poignée Fin : recalcul pendant le glissement. */
  protected onRunEndInput(value: string): void {
    this.store.setRunEnd(Number(value));
  }

  /** Curseur du feedback : recalcul pendant le glissement. */
  protected onHazardInput(slider: HazardSlider, value: string): void {
    slider.set(Number(value));
  }

  protected stepHazard(slider: HazardSlider, direction: number): void {
    slider.set(slider.value + direction * slider.step);
  }

  /** Historique : recalcul quand on quitte le champ. */
  protected onHistoryChange(text: string): void {
    this.store.setVelocityHistory(text);
  }

  /** Frappe dans l'historique : le calque suit le texte et son défilement (E07-REQ-08). */
  protected onHistoryInput(input: HTMLInputElement): void {
    this.typedHistory.set(input.value);
    this.syncHistoryScroll(input);
    // Le calque est redessiné après la frappe : son défilement suit au prochain rendu.
    afterNextRender(() => this.syncHistoryScroll(input), { injector: this.injector });
  }

  /** Le calque défile avec le champ : chaque surlignage reste sous sa valeur. */
  protected syncHistoryScroll(input: HTMLInputElement): void {
    const backdrop = this.historyBackdrop()?.nativeElement;
    if (backdrop) {
      backdrop.scrollLeft = input.scrollLeft;
    }
  }

  protected onSprintNameChange(index: number, name: string): void {
    this.store.setSprintName(index, name);
  }

  protected onSprintRunChange(index: number, runPoints: string): void {
    this.store.setSprintRun(index, runPoints);
  }

  /**
   * « Ajouter » ou Entrée : le sprint est ajouté à la fin de l'historique, avec son nom et sa part
   * de run ; les champs se vident et le focus revient au premier, prêt pour le sprint suivant
   * (E07-REQ-07, E09-REQ-02). Une vélocité ou une part de run refusée passe en rouge avec sa raison,
   * et rien n'est ajouté (E07-REQ-09, E09-REQ-04).
   */
  protected addFinishedSprint(
    name: HTMLInputElement,
    velocity: HTMLInputElement,
    run: HTMLInputElement,
  ): void {
    this.finishedRunError.set(null);
    const parsed = parseFinishedSprintVelocity(velocity.value);
    if (!parsed.ok) {
      this.finishedSprintError.set(parsed.reason);
      velocity.focus();
      return;
    }
    this.finishedSprintError.set(null);
    const parsedRun = parseRunPoints(run.value, Number(parsed.velocity.replace(',', '.')));
    if (!parsedRun.ok) {
      const { reason } = parsedRun;
      this.finishedRunError.set(`${reason.charAt(0).toUpperCase()}${reason.slice(1)}.`);
      run.focus();
      return;
    }
    this.store.addFinishedSprint(parsed.velocity, { name: name.value, runPoints: run.value });
    for (const input of [name, velocity, run]) {
      input.value = '';
    }
    name.focus();
  }

  /** « Régler la part de run », « Régler le feedback » : ouvre « Run et feedback » sur le curseur. */
  protected openHazardSettings(sliderId: string): void {
    this.hazardsOpen.set(true);
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLElement>(`#${sliderId}`)?.focus(),
      { injector: this.injector },
    );
  }

  /** Reprend les valeurs observées et dit ce qui a changé, anciennes valeurs comprises. */
  protected adoptObserved(): void {
    const adoption = this.service.observedAdoption();
    if (!adoption?.changes) {
      return;
    }
    const { changes, notes } = observedAdoptionText(adoption);
    this.store.setHazards(adoption.hazards);
    this.adopted.set({
      forecast: this.service.forecast(),
      text: `Valeurs reprises : ${changes}. ${notes}`.trim(),
    });
  }

  /** « Fini sans livraison » : un sprint passé de plus, historique inchangé (E07-REQ-35). */
  protected addSprintWithoutDelivery(input: HTMLInputElement): void {
    this.store.addSprintWithoutDelivery();
    // La vélocité 0 refusée est remplacée par le sprint sans livraison qu'elle proposait.
    if (this.finishedSprintError() !== null) {
      this.finishedSprintError.set(null);
      input.value = '';
    }
  }

  protected removeSprintWithoutDelivery(): void {
    this.store.removeSprintWithoutDelivery();
  }

  /** Curseur : recalcul pendant le glissement. */
  protected onDeadlineInput(value: string): void {
    this.store.setDeadline(Number(value));
  }

  protected stepDeadline(step: number): void {
    this.store.setDeadline(this.deadline() + step);
  }
}

/** Part remplie de la piste d'un curseur de `min` à `max`. */
function fill(value: number, min: number, max: number): string {
  return `${((value - min) / (max - min)) * 100}%`;
}
