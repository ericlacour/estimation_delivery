import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { ForecastStore, UserStoryField } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { ScreenTabService } from '../screen-tabs/screen-tab.service';
import { parsePriority, pasteToRawUserStories } from '../../backlog-import';
import { JIRA_PRIORITY_NAMES, Priority, TECHNIQUES } from '../../model';
import { formatPoints, pluralize } from '../format';
import {
  PRIORITY_CHOICES,
  PRIORITY_FORMATS,
  PRIORITY_HEADERS,
  PriorityChoice,
  TECHNIQUE_LABELS,
} from '../labels';

/** Ligne du tableau éditable, dans l'ordre du backlog. */
interface BacklogRow {
  readonly number: number;
  readonly title: string;
  readonly points: string;
  /** Points réels montrés dans « Suivi » : ceux saisis, sinon les points estimés. */
  readonly actualPoints: string;
  /** Points réels saisis : l'US est réestimée. */
  readonly actualSet: boolean;
  /** Priorité telle que saisie. */
  readonly priority: string;
  /** Valeur choisie dans la liste de priorités (MoSCoW, Prio Jira). */
  readonly priorityChoice: string;
  /** Choix de la liste, dont la valeur saisie non reconnue, gardée avec « ? » (INV-11). */
  readonly priorityChoices: readonly PriorityChoice[];
  readonly inTarget: boolean;
  /** US cochée « réalisée » (E07-REQ-04) : barrée, estompée, à sa place. */
  readonly done: boolean;
  /**
   * Marque « vient du feedback » (E09-REQ-05) ; `null` quand la case n'est pas proposée : aucun sprint
   * fini depuis l'annonce, ou US ajoutée avant le premier.
   */
  readonly feedback: boolean | null;
  /** Sprint fini auquel l'US est rattachée (E09-REQ-06), compté depuis la première annonce. */
  readonly addedAfterSprint: number | null;
  readonly invalidFields: ReadonlySet<string>;
}

/** Une US ignorée, avec ses raisons. */
interface IgnoredStory {
  readonly number: number;
  readonly reasons: string;
}

/**
 * Carte 1 : technique de priorisation, tableau éditable du backlog, ajout, suppression,
 * collage depuis Excel et US ignorées. Une case modifiée est prise en compte quand on la quitte.
 */
@Component({
  selector: 'app-backlog-card',
  templateUrl: './backlog-card.html',
})
export class BacklogCard {
  private readonly service = inject(ForecastService);
  private readonly tabs = inject(ScreenTabService);
  private readonly store = inject(ForecastStore);
  private readonly injector = inject(Injector);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);

  /** Onglet « Suivi » : seul à montrer la colonne « réalisée » et son aide (E07-REQ-04). */
  protected readonly tracking = computed(() => this.tabs.tab() === 'tracking');

  protected readonly techniques = TECHNIQUES.map((id) => ({ id, label: TECHNIQUE_LABELS[id] }));
  protected readonly technique = computed(() => this.service.forecast().technique);
  protected readonly priorityFormat = computed(() => PRIORITY_FORMATS[this.technique()]);
  protected readonly priorityHeader = computed(() => PRIORITY_HEADERS[this.technique()]);
  protected readonly hasRows = computed(() => this.service.forecast().userStories.length > 0);

  /** Liste des US repliable, ouverte au chargement ; l'état n'est pas enregistré. */
  protected readonly listOpen = signal(true);

  /**
   * Message sur un brouillon écarté au démarrage (E01-REQ-25) ou sur une Prévision MVP convertie en
   * MoSCoW (E08-REQ-11) ; effacé à la première saisie.
   */
  protected readonly draftNotice = this.service.draftNotice;

  protected readonly isBlank = this.service.isBlank;

  /** Texte de la zone du premier collage, et son nombre d'US. */
  protected readonly firstPasteText = signal('');
  protected readonly firstPasteCount = computed(
    () => pasteToRawUserStories(this.firstPasteText()).length,
  );

  /** Zone « Coller depuis Excel » ouverte, et son texte. */
  protected readonly pasteOpen = signal(false);
  protected readonly pasteText = signal('');
  /** Nombre d'US du texte à coller, ligne d'en-tête ignorée : à zéro, rien à ajouter ni remplacer. */
  protected readonly pasteCount = computed(() => pasteToRawUserStories(this.pasteText()).length);

  constructor() {
    // Backlog redevenu vide (« Effacer », dernière US supprimée) : la zone « Coller depuis
    // Excel » n'a plus lieu d'être et ne doit pas revenir avec un ancien texte.
    effect(() => {
      if (!this.hasRows()) {
        this.pasteOpen.set(false);
        this.setPasteText('');
      }
    });
  }

  /**
   * US suivies, absentes du collage, dont « Remplacer le backlog » perdrait les marques : demandées
   * au premier clic, perdues au second. Vide tant que rien n'est à confirmer.
   */
  protected readonly lostStories = signal<readonly string[]>([]);

  protected readonly rows = computed<BacklogRow[]>(() => {
    const technique = this.technique();
    const backlog = this.service.backlog();
    const inTarget = this.service.targetSummary().storyNumbers;
    const finishedSprints = this.service.finishedSprints();
    const reviewed = finishedSprints > 0;
    const invalidFields = new Map<number, Set<string>>();
    for (const error of backlog.errors) {
      const fields = invalidFields.get(error.line) ?? new Set<string>();
      fields.add(error.field);
      invalidFields.set(error.line, fields);
    }
    const choices = technique === 'note' ? [] : PRIORITY_CHOICES[technique];
    return this.service.forecast().userStories.map((raw, index) => {
      const number = index + 1;
      const parsed = parsePriority(raw.priority.trim(), technique);
      const choice = parsed ? choiceValue(parsed) : raw.priority;
      return {
        number,
        title: raw.title,
        points: raw.points,
        actualPoints: raw.actualPoints ?? raw.points,
        actualSet: raw.actualPoints !== null,
        priority: raw.priority,
        priorityChoice: choice,
        priorityChoices: parsed
          ? choices
          : [
              ...choices,
              {
                value: raw.priority,
                label: raw.priority.trim() === '' ? '—' : `${raw.priority} ?`,
              },
            ],
        inTarget: inTarget.has(number),
        done: raw.done,
        // Toute US peut venir du feedback dès un sprint fini (choix du PO du 2026-12-18).
        feedback: reviewed ? raw.feedback : null,
        // Un sprint sans livraison retiré depuis : jamais plus que les sprints finis.
        addedAfterSprint:
          raw.addedAfterSprint === null ? null : Math.min(raw.addedAfterSprint, finishedSprints),
        invalidFields: invalidFields.get(number) ?? new Set<string>(),
      };
    });
  });

  protected readonly ignoredStories = computed<IgnoredStory[]>(() => {
    const reasons = new Map<number, string[]>();
    for (const error of this.service.backlog().errors) {
      reasons.set(error.line, [...(reasons.get(error.line) ?? []), error.reason]);
    }
    return [...reasons.entries()].map(([number, list]) => ({ number, reasons: list.join(' ; ') }));
  });

  protected readonly ignoredTitle = computed(() => {
    const count = this.ignoredStories().length;
    return count > 1
      ? `${count} US ignorées tant qu'elles ne sont pas corrigées`
      : `${count} US ignorée tant qu'elle n'est pas corrigée`;
  });

  /** Au moins une US cochée « réalisée » : le sous-titre le signale (contrat UX E07). */
  protected readonly refining = computed(() =>
    this.service.forecast().userStories.some((story) => story.done),
  );

  protected readonly subtitle = computed(() => {
    const stories = this.service.backlog().userStories;
    if (!this.hasRows()) {
      return '';
    }
    const points = stories.reduce((sum, story) => sum + story.points, 0);
    const done = this.refining() ? ' · barrées, les US réalisées' : '';
    return `${stories.length} US valides · ${formatPoints(points)} · en gras, les US de la cible livrée${done}`;
  });

  /**
   * Rappel de la liste repliée pendant l'affinage (E07-REQ-05) : « 12 US · 2 réalisées (21 points)
   * · 99 points restants dans la cible ». Les US réalisées hors de la cible y comptent ; le reste à
   * faire est celui de la cible.
   */
  protected readonly listRecap = computed(() => {
    if (this.service.announcement() === null) {
      return '';
    }
    const stories = this.service.backlog().userStories;
    const done = stories.filter((story) => story.done);
    const donePoints = done.reduce((sum, story) => sum + story.points, 0);
    const remaining = this.service.targetSummary().remainingPoints;
    return [
      `${stories.length} US`,
      `${pluralize(done.length, 'réalisée')} (${formatPoints(donePoints)})`,
      `${pluralize(remaining, 'point restant', 'points restants')} dans la cible`,
    ].join(' · ');
  });

  protected selectTechnique(value: string): void {
    const technique = TECHNIQUES.find((id) => id === value);
    if (technique !== undefined) {
      this.store.setTechnique(technique);
    }
  }

  /**
   * Premier collage : le backlog est créé tout de suite par le texte collé. Un texte saisi au
   * clavier attend « Créer le tableau ».
   */
  protected onFirstPaste(event: ClipboardEvent): void {
    const pasted = event.clipboardData?.getData('text/plain');
    if (pasted === undefined) {
      return;
    }
    event.preventDefault();
    // Le texte reste visible si le collage ne donne aucune US ; sinon la zone disparaît et se
    // vide, pour ne pas revenir avec l'ancien backlog après « Effacer ».
    this.firstPasteText.set(pasteToRawUserStories(pasted).length > 0 ? '' : pasted);
    this.store.replaceBacklogFromPaste(pasted);
    this.focusAfterRender('#us-title-1');
  }

  /** « Créer le tableau » : le texte de la zone devient le backlog. */
  protected createTable(): void {
    this.store.replaceBacklogFromPaste(this.firstPasteText());
    this.firstPasteText.set('');
    this.focusAfterRender('#us-title-1');
  }

  protected loadExample(): void {
    this.firstPasteText.set('');
    this.store.loadExample();
  }

  /**
   * Case « réalisée » : la première marque garde l'annonce, puis la prévision porte sur le reste à
   * faire (E07-REQ-01, 04).
   */
  protected onDoneChange(index: number, done: boolean): void {
    this.store.setStoryDone(index, done);
  }

  /** Case « vient du feedback » : le feedback observé suit, la prévision ne change pas. */
  protected onFeedbackChange(index: number, feedback: boolean): void {
    this.store.setStoryFeedback(index, feedback);
  }

  /** Case quittée après modification (Tab, Entrée, clic ailleurs) : la prévision suit. */
  protected onCellChange(index: number, field: UserStoryField, value: string): void {
    this.store.updateUserStory(index, field, value);
  }

  /**
   * Réestime l'US : le champ montre ensuite ce que le store a gardé (les points estimés si le champ
   * est vidé ou leur est égal), même quand la Prévision ne change pas.
   */
  protected onActualChange(index: number, input: HTMLInputElement): void {
    this.store.setActualPoints(index, input.value);
    const story = this.service.forecast().userStories[index];
    if (story) {
      input.value = story.actualPoints ?? story.points;
    }
  }

  protected addUserStory(): void {
    // La nouvelle US doit se voir : la liste repliée s'ouvre.
    this.listOpen.set(true);
    this.store.addUserStory();
    const id = `us-title-${this.service.forecast().userStories.length}`;
    this.focusAfterRender(`#${id}`);
  }

  /** Supprime l'US ; le focus passe au bouton de suppression suivant, sinon au précédent. */
  protected removeUserStory(index: number): void {
    this.store.removeUserStory(index);
    const count = this.service.forecast().userStories.length;
    this.focusAfterRender(
      count === 0 ? '#backlog-paste' : `#us-delete-${Math.min(index + 1, count)}`,
    );
  }

  protected openPaste(): void {
    this.setPasteText('');
    this.pasteOpen.set(true);
    this.focusAfterRender('#backlog-paste-more');
  }

  protected appendPaste(): void {
    this.store.appendBacklogFromPaste(this.pasteText());
    this.closePaste();
  }

  /** Texte à coller ; modifié, il faut redemander la confirmation. */
  protected setPasteText(text: string): void {
    this.pasteText.set(text);
    this.lostStories.set([]);
  }

  /** Remplace le backlog ; si des marques du suivi seraient perdues, demande d'abord (INV-11). */
  protected replacePaste(): void {
    // Relu à chaque clic : le tableau reste modifiable pendant la demande.
    const { userStories } = this.service.forecast();
    const lost = this.store
      .storiesLostByReplacement(this.pasteText())
      .map((story) => `US ${userStories.indexOf(story) + 1} ${story.title.trim()}`.trim());
    if (lost.length > 0 && lost.join('\n') !== this.lostStories().join('\n')) {
      this.lostStories.set(lost);
      return;
    }
    this.store.replaceBacklogFromPaste(this.pasteText());
    this.closePaste();
  }

  /** Ferme la zone de collage ; le focus revient au bouton qui l'a ouverte. */
  protected closePaste(): void {
    this.pasteOpen.set(false);
    this.setPasteText('');
    // Si le backlog a été vidé, la zone du premier collage remplace le bouton.
    this.focusAfterRender('#paste-open, #backlog-paste');
  }

  private focusAfterRender(selector: string): void {
    afterNextRender(
      { write: () => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus() },
      { injector: this.injector },
    );
  }
}

/** Valeur de la liste pour une priorité reconnue. */
function choiceValue(priority: Priority): string {
  switch (priority.technique) {
    case 'moscow':
      return priority.value;
    case 'jira':
      return JIRA_PRIORITY_NAMES[priority.value - 1];
    case 'note':
      return String(priority.value);
  }
}
