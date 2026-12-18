import { Injectable, Signal, computed, effect, inject, signal } from '@angular/core';
import {
  NO_DETAIL,
  parseFinishedSprintVelocity,
  parseRunPoints,
  parseVelocityHistory,
  pasteToRawUserStories,
  realignSprintDetails,
  trimSprintDetails,
} from '../backlog-import';
import {
  Announcement,
  COMPARISON_NOTE_MAXES,
  DEADLINE_MAX,
  DEADLINE_MIN,
  DEFAULT_NOTE_MAX,
  DeliveryTarget,
  FEEDBACK_MAX,
  FEEDBACK_STEP,
  Forecast,
  ForecastHazards,
  NOTE_MAX,
  NOTE_MIN,
  PrioritizationTechnique,
  RUN_END_MAX,
  RUN_START_MAX,
  RUN_STEP,
  RawUserStory,
  SPRINTS_WITHOUT_DELIVERY_MAX,
  SprintDetail,
  TEAM_CHANGE_SPRINT_FORMAT_MIN,
  TEAM_CHANGE_SPRINT_MAX,
  TEAM_CHANGE_SPRINT_MIN,
  TeamComposition,
  TeamCountField,
  UserStoryText,
  announcementOf,
  createEmptyForecast,
  createExampleForecast,
  defaultTargetFor,
  isSameForecast,
  isBottleneck,
  isTargetOf,
  localIsoDate,
  parseForecastText,
  teamFieldError,
} from '../model';
import { replaceBacklog } from './backlog-replacement';
import { DRAFT_KEY, DRAFT_STORAGE } from './draft-storage';
import {
  finishedSprintsOf,
  firstAnnouncedSprintsOf,
  refinementOf,
  teamChangeOf,
} from './forecast-calculation';

/** Import refusé : sa raison, et un numéro propre à chaque refus. */
export interface ImportRefusal {
  readonly id: number;
  readonly reason: string;
}

/** Case modifiable d'une US ; ses marques et ses points réels ont leur propre mutation. */
export type UserStoryField = keyof UserStoryText;

/**
 * Seul code qui modifie la Prévision (AD-11) : mutations nommées, mémoire des N, brouillon local
 * (AD-2) et chargement d'une Prévision entière. Les composants la lisent par `ForecastService`.
 */
@Injectable({ providedIn: 'root' })
export class ForecastStore {
  private readonly storage = inject(DRAFT_STORAGE);

  private readonly notice = signal<string | null>(null);

  /**
   * Message sur un brouillon écarté ou gardé au démarrage, ou sur une Prévision convertie à la
   * lecture (MVP → MoSCoW, E08-REQ-11) ; effacé à la première saisie.
   */
  readonly draftNotice: Signal<string | null> = this.notice.asReadonly();

  private readonly saveError = signal<string | null>(null);

  /** Message quand le brouillon ne peut pas être enregistré (INV-11 : rien n'est avalé). */
  readonly draftSaveError: Signal<string | null> = this.saveError.asReadonly();

  private readonly refusal = signal<ImportRefusal | null>(null);

  /** Numéro du dernier refus : deux refus de même raison restent deux valeurs distinctes. */
  private refusalCount = 0;

  /**
   * Dernier import refusé, avec sa raison (INV-9) ; effacé au prochain changement de la Prévision.
   * Le refus ne touche ni la Prévision ni le brouillon (E05-REQ-08). Chaque refus a un nouvel `id`,
   * pour que l'alerte soit recréée et annoncée de nouveau.
   */
  readonly importRefusal: Signal<ImportRefusal | null> = this.refusal.asReadonly();

  /**
   * Brouillon d'une version plus récente gardé au démarrage (E05-REQ-12) : rien n'est écrit dans le
   * brouillon tant que la Prévision n'a pas changé. Levé par `update` et `load`, avant le changement.
   * Déclaré avant `state`, dont l'initialisation lit le brouillon.
   */
  private keepNewerDraft = false;

  private readonly state = signal<Forecast>(this.readDraft());

  /** Prévision en cours, en lecture seule. */
  readonly forecast: Signal<Forecast> = this.state.asReadonly();

  private readonly typed = signal<number | null>(rememberedNoteMax(this.state(), true));

  /**
   * N saisi dans le champ et absent de 10, 25, 50 : sa ligne reste dans la comparaison quand on
   * choisit une autre cible. En mémoire seulement, hors Prévision (décision du PO du 2026-12-09).
   */
  readonly typedNoteMax: Signal<number | null> = this.typed.asReadonly();

  private readonly loadCount = signal(0);

  /**
   * Nombre de Prévisions chargées entières (« Effacer », exemple, réimport) : l'écran y oublie les
   * saisies refusées qu'il garde telles que tapées (effectifs de l'équipe, E04-REQ-02).
   */
  readonly loads: Signal<number> = this.loadCount.asReadonly();

  /** Dernier N d'une cible Note, saisi ou choisi, repris au retour sur les notes. En mémoire seulement. */
  private readonly last = signal<number | null>(rememberedNoteMax(this.state(), false));

  /** N de la cible Note : le dernier N connu, sinon 10. */
  readonly currentNoteMax: Signal<number> = computed(() => this.last() ?? DEFAULT_NOTE_MAX);

  constructor() {
    // Chaque changement de la Prévision est enregistré dans le brouillon local (AD-2).
    effect(() => this.writeDraft(this.state()));
  }

  /** Efface la prévision en cours et le brouillon : retour au premier lancement. */
  reset(): void {
    this.load(createEmptyForecast());
  }

  /** Remplace la prévision en cours par l'exemple intégré au build. */
  loadExample(): void {
    this.load(createExampleForecast());
  }

  /**
   * Remplace toute la Prévision, déjà validée et convertie par `model` (« Effacer », exemple,
   * réimport) : les messages de brouillon écarté et d'import refusé s'effacent, et la mémoire des N
   * repart de sa cible. `notice` est le message de conversion du fichier réimporté (E08-REQ-11),
   * affiché jusqu'à la première saisie.
   */
  load(forecast: Forecast, notice: string | null = null): void {
    this.keepNewerDraft = false;
    this.notice.set(notice);
    this.refusal.set(null);
    this.state.set(forecast);
    this.typed.set(rememberedNoteMax(forecast, true));
    this.last.set(rememberedNoteMax(forecast, false));
    this.loadCount.update((count) => count + 1);
  }

  /** US suivies qui perdraient leurs marques si le collage remplaçait le backlog : à confirmer. */
  storiesLostByReplacement(text: string): readonly RawUserStory[] {
    return replaceBacklog(this.state().userStories, pasteToRawUserStories(text)).lost;
  }

  /**
   * Remplace le backlog par le collage, dans l'ordre du collage ; les US de même titre gardent leurs
   * marques du suivi. Nouveau backlog (au moins une US
   * collée) : la mémoire des N (saisi et dernier) est oubliée, et une cible « 1 à N » repart à 10 (décision du PO du
   * 2026-12-10). L'ajout de lignes collées, lui, la garde.
   */
  replaceBacklogFromPaste(text: string): void {
    const { userStories } = replaceBacklog(
      this.state().userStories,
      this.attachToLastSprint(pasteToRawUserStories(text)),
    );
    if (userStories.length === 0) {
      // Aucune US collée : pas de nouveau backlog, la mémoire des N reste.
      this.update({ userStories });
      return;
    }
    this.typed.set(null);
    this.last.set(null);
    const { target } = this.state();
    this.update({
      userStories,
      ...(target.kind === 'notesUpTo'
        ? { target: { kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX } as const }
        : {}),
    });
  }

  /** Ajoute les lignes collées après les US existantes. */
  appendBacklogFromPaste(text: string): void {
    const added = this.attachToLastSprint(pasteToRawUserStories(text));
    if (added.length === 0) {
      return;
    }
    this.update({ userStories: [...this.state().userStories, ...added] });
  }

  /** Modifie une case d'une US, telle que saisie : le validateur la relit (INV-11). */
  updateUserStory(index: number, field: UserStoryField, value: string): void {
    const stories = this.state().userStories;
    if (!stories[index] || stories[index][field] === value) {
      return;
    }
    this.update({
      userStories: stories.map((story, i) => (i === index ? { ...story, [field]: value } : story)),
    });
  }

  /**
   * Ajoute une US vide, non cochée (E07-REQ-18), en bas du backlog ; elle est ignorée sans message
   * tant qu'elle est vide.
   */
  addUserStory(): void {
    this.update({
      userStories: [
        ...this.state().userStories,
        ...this.attachToLastSprint([
          {
            title: '',
            points: '',
            priority: '',
            done: false,
            actualPoints: null,
            feedback: false,
            addedAfterSprint: null,
          },
        ]),
      ],
    });
  }

  /**
   * US ajoutées, rattachées au dernier sprint fini (E09-REQ-06) ; sans sprint fini depuis la
   * première annonce, aucune revue n'a eu lieu : elles ne peuvent pas venir du feedback.
   */
  private attachToLastSprint(added: readonly RawUserStory[]): readonly RawUserStory[] {
    const addedAfterSprint = finishedSprintsOf(this.state()) || null;
    return added.map((story) => ({ ...story, addedAfterSprint }));
  }

  /**
   * Marque l'US `index` « vient du feedback », ou la décoche (E09-REQ-05). Toute US peut l'être dès
   * un sprint fini depuis la première annonce (choix du PO du 2026-12-18) ; une US qui n'était
   * rattachée à aucun sprint l'est au dernier sprint fini, au moment où elle est cochée. Aucune
   * prévision ne lit cette marque.
   */
  setStoryFeedback(index: number, feedback: boolean): void {
    const stories = this.state().userStories;
    const story = stories[index];
    const finished = finishedSprintsOf(this.state());
    if (!story || story.feedback === feedback || (feedback && finished === 0)) {
      return;
    }
    const addedAfterSprint = story.addedAfterSprint ?? (feedback ? finished : null);
    this.update({
      userStories: stories.map((item, i) =>
        i === index ? { ...item, feedback, addedAfterSprint } : item,
      ),
    });
  }

  /**
   * Coche ou décoche l'US `index` (E07-REQ-04, 34). Sans annonce, la Prévision d'avant la marque
   * est d'abord gardée entière comme annonce, datée du jour (E07-REQ-01, AD-14) : la copie précède
   * la marque et l'effacement de la date d'export (E07-REQ-24). Une annonce présente, gardée ou
   * réimportée, n'est jamais remplacée (E07-REQ-03, 31).
   */
  setStoryDone(index: number, done: boolean): void {
    const current = this.state();
    const story = current.userStories[index];
    if (!story || story.done === done) {
      return;
    }
    this.update({
      announcement: this.keptAnnouncement(),
      userStories: current.userStories.map((item, i) => (i === index ? { ...item, done } : item)),
    });
  }

  /**
   * Réestime l'US `index` dans l'onglet « Suivi » : ses points réels, tels que saisis (INV-11). Un
   * champ vide, ou égal aux points estimés, les efface : l'US revaut ses points estimés et les suit
   * de nouveau (décision du PO du 2026-12-15). Comme une marque, une réestimation affine la
   * Prévision : sans annonce, la Prévision d'avant est d'abord gardée comme annonce (E07-REQ-01,
   * AD-14).
   */
  setActualPoints(index: number, value: string): void {
    const current = this.state();
    const story = current.userStories[index];
    if (!story) {
      return;
    }
    const text = value.trim();
    const actualPoints = text === '' || text === story.points.trim() ? null : value;
    if (story.actualPoints === actualPoints) {
      return;
    }
    this.update({
      announcement: this.keptAnnouncement(),
      userStories: current.userStories.map((item, i) =>
        i === index ? { ...item, actualPoints } : item,
      ),
    });
  }

  /**
   * Ajoute la vélocité d'un sprint fini à la fin de l'historique, telle que tapée, après « ; »
   * (E07-REQ-07, 08). Sans annonce, la Prévision d'avant l'ajout est d'abord gardée entière comme
   * annonce (E07-REQ-01, AD-14). Une vélocité refusée (vide, nulle, négative, non numérique ou
   * plusieurs valeurs) n'écrit rien (E07-REQ-09) : rend `false`. `detail` : le nom du sprint et sa
   * part de run ; une part de run refusée n'écrit rien non plus (E09-REQ-04).
   */
  addFinishedSprint(velocity: string, detail: SprintDetail = NO_DETAIL): boolean {
    const parsed = parseFinishedSprintVelocity(velocity);
    if (
      !parsed.ok ||
      !parseRunPoints(detail.runPoints ?? '', Number(parsed.velocity.replace(',', '.'))).ok
    ) {
      return false;
    }
    const current = this.state();
    // Séparateurs en fin de champ retirés : les valeurs de l'historique restent les mêmes.
    const history = current.velocityHistory.replace(/[;\s]+$/, '');
    this.update({
      announcement: this.keptAnnouncement(),
      velocityHistory: history === '' ? parsed.velocity : `${history} ; ${parsed.velocity}`,
      sprintDetails: this.withSprintDetail(
        parseVelocityHistory(history).entryCount,
        cleanSprintDetail(detail),
      ),
    });
    return true;
  }

  /** Nomme le sprint `index` de l'historique ; un nom vide l'efface. */
  setSprintName(index: number, name: string): void {
    this.updateSprintDetail(index, { name });
  }

  /**
   * Règle la part de run du sprint `index`, en points, telle que saisie (INV-11) : une valeur
   * refusée reste à l'écran avec sa raison, hors du run observé. Vide, elle n'est plus saisie.
   */
  setSprintRun(index: number, runPoints: string): void {
    this.updateSprintDetail(index, { runPoints });
  }

  private updateSprintDetail(index: number, changes: Partial<SprintDetail>): void {
    const { velocityHistory, sprintDetails } = this.state();
    if (index < 0 || index >= parseVelocityHistory(velocityHistory).entryCount) {
      return;
    }
    const detail = cleanSprintDetail({ ...(sprintDetails[index] ?? NO_DETAIL), ...changes });
    this.update({ sprintDetails: this.withSprintDetail(index, detail) });
  }

  /** Noms et parts de run avec `detail` au rang `index`, complétés par des sprints sans nom. */
  private withSprintDetail(index: number, detail: SprintDetail): readonly SprintDetail[] {
    const { sprintDetails } = this.state();
    const length = Math.max(sprintDetails.length, index + 1);
    return trimSprintDetails(
      Array.from({ length }, (_, i) => (i === index ? detail : (sprintDetails[i] ?? NO_DETAIL))),
    );
  }

  /**
   * Compte un sprint fini sans rien de livré, sans toucher l'historique (E07-REQ-35). Sans
   * annonce, la Prévision d'avant est d'abord gardée comme annonce (E07-REQ-01, AD-14).
   */
  addSprintWithoutDelivery(): void {
    const current = this.state();
    if (current.sprintsWithoutDelivery >= SPRINTS_WITHOUT_DELIVERY_MAX) {
      return;
    }
    this.update({
      announcement: this.keptAnnouncement(),
      sprintsWithoutDelivery: current.sprintsWithoutDelivery + 1,
    });
  }

  /**
   * Retire un sprint sans livraison compté depuis l'annonce (E07-REQ-35) ; jamais un de ceux de
   * l'annonce. Sans annonce, rien à retirer.
   */
  removeSprintWithoutDelivery(): void {
    const { announcement, sprintsWithoutDelivery } = this.state();
    if (announcement === null || sprintsWithoutDelivery <= announcement.sprintsWithoutDelivery) {
      return;
    }
    this.update({ sprintsWithoutDelivery: sprintsWithoutDelivery - 1 });
  }

  /**
   * Annonce de la Prévision : la sienne, gardée ou réimportée, jamais remplacée (E07-REQ-03,
   * 31) ; sinon la copie entière de la Prévision en cours, datée du jour, faite avant la mutation
   * qui la demande (AD-14).
   */
  private keptAnnouncement(): Announcement {
    const current = this.state();
    return current.announcement ?? announcementOf(current, localIsoDate(new Date()));
  }

  /**
   * Note le jour où la Prévision en cours part dans un fichier JSON : gardée ensuite comme annonce,
   * elle est datée de son export (E07-REQ-20). Toute modification l'efface, sauf le nom d'un sprint.
   */
  markExported(date: string): void {
    this.state.update((current) => ({ ...current, exportedAt: date }));
  }

  /**
   * Réannonce (E07-REQ-32, AD-18) : la Prévision en cours, recalée sur aujourd'hui, remplace
   * l'annonce. `deadline` est la nouvelle échéance, comptée à partir d'aujourd'hui ; le sprint du
   * changement d'équipe perd les sprints passés, 0 ou moins pour un changement déjà passé. La copie
   * est datée du jour et garde l'historique de la première annonce, d'où se compte le feedback
   * observé (E09-REQ-22). Rend `false` sans rien changer : pas d'annonce, échéance hors bornes ou
   * historique plus court que celui de l'annonce.
   */
  reannounce(deadline: number): boolean {
    const current = this.state();
    const { pastSprints, missingSprints } = refinementOf(
      current,
      parseVelocityHistory(current.velocityHistory),
    );
    if (current.announcement === null || missingSprints > 0 || !isValidDeadline(deadline)) {
      return false;
    }
    const { team } = current;
    // Équipe inchangée : son sprint est sans effet, il reste un sprint à venir.
    const earliest =
      teamChangeOf(team) === null ? TEAM_CHANGE_SPRINT_MIN : TEAM_CHANGE_SPRINT_FORMAT_MIN;
    const today = localIsoDate(new Date());
    const changes = {
      deadline,
      team: { ...team, changeSprint: Math.max(earliest, team.changeSprint - pastSprints) },
    };
    this.update({
      ...changes,
      announcement: announcementOf(
        { ...current, ...changes, exportedAt: today },
        today,
        firstAnnouncedSprintsOf(current.announcement),
      ),
    });
    return true;
  }

  removeUserStory(index: number): void {
    const stories = this.state().userStories;
    if (!stories[index]) {
      return;
    }
    this.update({ userStories: stories.filter((_, i) => i !== index) });
  }

  /**
   * Change de technique : les priorités sont relues et la première cible est proposée. Au retour
   * sur la technique Note, la cible reprend le dernier N (10 s'il n'y en a pas), comme après
   * « Tout le backlog » (E02-REQ-21, décision du PO du 2026-12-10).
   */
  setTechnique(technique: PrioritizationTechnique): void {
    if (technique === this.state().technique) {
      return;
    }
    const target: DeliveryTarget =
      technique === 'note'
        ? { kind: 'notesUpTo', noteMax: this.currentNoteMax() }
        : defaultTargetFor(technique);
    this.update({ technique, target });
  }

  setTarget(target: DeliveryTarget): void {
    if (!isTargetOf(this.state().technique, target)) {
      return;
    }
    if (target.kind === 'notesUpTo') {
      const noteMax = target.noteMax ?? this.currentNoteMax();
      if (!isValidNoteMax(noteMax)) {
        return;
      }
      this.update({ target: { kind: 'notesUpTo', noteMax } });
      return;
    }
    this.update({ target: { kind: target.kind } });
  }

  /** Règle N de la cible « les notes de 1 à N » ; rend `false` si N est refusé. */
  setNoteMax(noteMax: number): boolean {
    if (this.state().technique !== 'note' || !isValidNoteMax(noteMax)) {
      return false;
    }
    if (!COMPARISON_NOTE_MAXES.includes(noteMax)) {
      this.typed.set(noteMax);
    }
    this.update({ target: { kind: 'notesUpTo', noteMax } });
    return true;
  }

  /** Change le texte de l'historique ; chaque sprint garde son nom et sa part de run. */
  setVelocityHistory(text: string): void {
    const { velocityHistory, sprintDetails } = this.state();
    this.update({
      velocityHistory: text,
      sprintDetails: realignSprintDetails(velocityHistory, text, sprintDetails),
    });
  }

  /** Règle l'échéance, ramenée entre ses bornes. */
  setDeadline(deadline: number): void {
    if (!Number.isFinite(deadline)) {
      return;
    }
    const clamped = Math.min(DEADLINE_MAX, Math.max(DEADLINE_MIN, Math.round(deadline)));
    this.update({ deadline: clamped });
  }

  /** Règle le run au départ, en %, ramené au cran le plus proche entre 0 et 30 (E03-REQ-01). */
  setRunStart(percent: number): void {
    const runStartPercent = snapToStep(percent, RUN_START_MAX, RUN_STEP);
    if (runStartPercent !== null) {
      this.update({ runStartPercent });
    }
  }

  /** Règle le run en fin de projet, en %, ramené au cran le plus proche entre 0 et 60 (E03-REQ-02). */
  setRunEnd(percent: number): void {
    const runEndPercent = snapToStep(percent, RUN_END_MAX, RUN_STEP);
    if (runEndPercent !== null) {
      this.update({ runEndPercent });
    }
  }

  /**
   * Règle les US de feedback par sprint review, ramenées au cran le plus proche entre 0 et 3
   * (E03-REQ-03).
   */
  setFeedback(perReview: number): void {
    const feedbackPerReview = snapToStep(perReview, FEEDBACK_MAX, FEEDBACK_STEP);
    if (feedbackPerReview !== null) {
      this.update({ feedbackPerReview });
    }
  }

  /**
   * Règle le run et le feedback d'un seul coup, aux mêmes crans que les curseurs : « Reprendre les
   * valeurs observées » (E09-REQ-12 à 15). Une valeur qui n'est pas un nombre n'écrit rien.
   */
  setHazards(hazards: ForecastHazards): void {
    const runStartPercent = snapToStep(hazards.runStartPercent, RUN_START_MAX, RUN_STEP);
    const runEndPercent = snapToStep(hazards.runEndPercent, RUN_END_MAX, RUN_STEP);
    const feedbackPerReview = snapToStep(hazards.feedbackPerReview, FEEDBACK_MAX, FEEDBACK_STEP);
    if (runStartPercent !== null && runEndPercent !== null && feedbackPerReview !== null) {
      this.update({ runStartPercent, runEndPercent, feedbackPerReview });
    }
  }

  /**
   * Change la composition de l'équipe, son goulot ou son sprint (E04-REQ-01 à 04). Le sprint du
   * changement est ramené entre 1 et 12, comme l'échéance ; un effectif hors bornes ou non entier,
   * ou un goulot inconnu, laisse toute l'équipe telle quelle : Monte Carlo garde la dernière équipe
   * valide, et l'écran dit pourquoi (E04-REQ-02).
   */
  setTeam(changes: Partial<TeamComposition>): void {
    const { changeSprint, bottleneck, ...counts } = changes;
    const current = this.state();
    const next: { -readonly [K in keyof TeamComposition]: TeamComposition[K] } = {
      ...current.team,
    };
    let newComposition = false;
    for (const [field, value] of Object.entries(counts) as [TeamCountField, number][]) {
      if (teamFieldError(field, value) !== null) {
        return;
      }
      newComposition ||= next[field] !== value;
      next[field] = value;
    }
    if (bottleneck !== undefined) {
      if (!isBottleneck(bottleneck)) {
        return;
      }
      next.bottleneck = bottleneck;
    }
    if (changeSprint !== undefined) {
      if (!Number.isFinite(changeSprint)) {
        return;
      }
      next.changeSprint = Math.min(
        TEAM_CHANGE_SPRINT_MAX,
        Math.max(TEAM_CHANGE_SPRINT_MIN, Math.round(changeSprint)),
      );
    }
    if (newComposition || changeSprint !== undefined) {
      // Une composition ne s'applique jamais au passé (décision A du PO du 2026-12-15,
      // E07-REQ-28) : pendant l'affinage, le changement part au plus tôt du prochain sprint,
      // 12 au plus, qu'il vienne d'un nouvel effectif ou du curseur. Après une réannonce, un
      // changement passé vaut 0 ou moins (AD-18), même sans sprint passé.
      const { pastSprints } = refinementOf(current, parseVelocityHistory(current.velocityHistory));
      if (next.changeSprint <= pastSprints) {
        next.changeSprint = Math.min(TEAM_CHANGE_SPRINT_MAX, pastSprints + 1);
      }
    }
    // Copie de l'équipe en cours : ses clés restent dans l'ordre du schéma.
    this.update({ team: next });
  }

  /** Signale un import refusé, avec sa raison ; la Prévision et le brouillon restent tels quels. */
  refuseImport(reason: string): void {
    this.refusal.set({ id: ++this.refusalCount, reason });
  }

  /**
   * Seule écriture d'une mutation. Un vrai changement efface la date d'export de la Prévision en
   * cours, jamais celle de l'annonce (E07-REQ-24) : la Prévision n'est plus celle du fichier. Nommer
   * un sprint n'y change aucun chiffre : la date reste.
   */
  private update(changes: Partial<Forecast>): void {
    let next: Forecast = { ...this.state(), ...changes };
    // Une mutation sans effet garde le brouillon plus récent et son message (E05-REQ-12). L'état
    // reçoit quand même un nouvel objet : les champs de l'écran se resynchronisent (E02-REQ-22).
    if (!isSameForecast(next, this.state())) {
      if (!isSameForecast(withoutSprintNames(next), withoutSprintNames(this.state()))) {
        next = { ...next, exportedAt: null };
      }
      this.keepNewerDraft = false;
      this.notice.set(null);
    }
    this.refusal.set(null);
    this.state.set(next);
    const { target } = this.state();
    if (target.kind === 'notesUpTo' && target.noteMax !== undefined) {
      this.last.set(target.noteMax);
    }
  }

  /**
   * Lit le brouillon, par la même lecture que l'import (E05-REQ-11). Un brouillon d'une version plus
   * récente est gardé tel quel, avec un message, et la Prévision démarre vide (E05-REQ-12) ; un
   * brouillon hors schéma est écarté, avec un message (E01-REQ-25).
   */
  private readDraft(): Forecast {
    let text: string | null;
    try {
      text = this.storage?.getItem(DRAFT_KEY) ?? null;
    } catch {
      text = null;
    }
    if (text === null) {
      return createEmptyForecast();
    }
    const parsed = parseForecastText(text);
    if (parsed.ok) {
      // Brouillon MVP converti en MoSCoW : le message le dit (E08-REQ-11).
      this.notice.set(parsed.conversion ?? null);
      return parsed.forecast;
    }
    if (parsed.newerVersion !== undefined) {
      this.keepNewerDraft = true;
      this.notice.set(
        `Le brouillon enregistré vient d'une version plus récente de l'outil (version ${parsed.newerVersion}) : il est gardé, mais cette version ne sait pas le lire. Votre première saisie le remplacera.`,
      );
      return createEmptyForecast();
    }
    this.removeDraft();
    this.notice.set(`Le brouillon enregistré était illisible et a été écarté : ${parsed.reason}.`);
    return createEmptyForecast();
  }

  /**
   * Enregistre la Prévision ; une Prévision vide n'est pas un brouillon : la clé est retirée. Rien
   * n'est écrit tant qu'un brouillon plus récent est gardé (E05-REQ-12).
   */
  private writeDraft(forecast: Forecast): void {
    if (this.keepNewerDraft) {
      return;
    }
    try {
      if (!this.storage) {
        throw new Error('stockage local inaccessible');
      }
      if (JSON.stringify(forecast) === JSON.stringify(createEmptyForecast())) {
        this.storage.removeItem(DRAFT_KEY);
      } else {
        this.storage.setItem(DRAFT_KEY, JSON.stringify(forecast));
      }
      this.saveError.set(null);
    } catch {
      // Un ancien brouillon ne doit pas revenir au rechargement à la place de la prévision en cours.
      try {
        this.storage?.removeItem(DRAFT_KEY);
      } catch {
        // Stockage inaccessible : rien de plus à faire, le message ci-dessous reste vrai.
      }
      this.saveError.set(
        "Le brouillon n'a pas pu être enregistré dans ce navigateur : au rechargement, vous ne retrouverez pas la prévision en cours.",
      );
    }
  }

  private removeDraft(): void {
    try {
      this.storage?.removeItem(DRAFT_KEY);
    } catch {
      // Le brouillon illisible reste : il sera de nouveau écarté au prochain démarrage.
    }
  }
}

/** Nom et part de run sans espaces autour ; une part de run vide n'est pas saisie. */
function cleanSprintDetail({ name, runPoints }: SprintDetail): SprintDetail {
  const run = runPoints?.trim() ?? '';
  return { name: name.trim(), runPoints: run === '' ? null : run };
}

/**
 * N à garder en mémoire pour une Prévision chargée (brouillon, exemple) : celui de sa cible « 1 à
 * N » ; pour le N saisi, seulement s'il est absent de 10, 25, 50.
 */
function rememberedNoteMax(forecast: Forecast, typedOnly: boolean): number | null {
  const { target } = forecast;
  if (target.kind !== 'notesUpTo' || target.noteMax === undefined) {
    return null;
  }
  return typedOnly && COMPARISON_NOTE_MAXES.includes(target.noteMax) ? null : target.noteMax;
}

/**
 * Valeur d'un curseur ramenée au cran le plus proche entre 0 et `max` ; `null` si elle n'est pas
 * un nombre. Les pas (5 et 0,5) donnent des crans exacts en double.
 */
function snapToStep(value: number, max: number, step: number): number | null {
  if (!Number.isFinite(value)) {
    return null;
  }
  return Math.min(max, Math.max(0, Math.round(value / step) * step));
}

/** Échéance entière entre ses bornes, telle que la fenêtre « Réannoncer » la demande. */
function isValidDeadline(deadline: number): boolean {
  return Number.isInteger(deadline) && deadline >= DEADLINE_MIN && deadline <= DEADLINE_MAX;
}

function isValidNoteMax(noteMax: number): boolean {
  return Number.isInteger(noteMax) && noteMax >= NOTE_MIN && noteMax <= NOTE_MAX;
}

/** La même Prévision sans les noms de ses sprints, qui n'entrent dans aucun calcul. */
function withoutSprintNames(forecast: Forecast): Forecast {
  return {
    ...forecast,
    sprintDetails: trimSprintDetails(
      forecast.sprintDetails.map((detail) => ({ ...detail, name: '' })),
    ),
  };
}
