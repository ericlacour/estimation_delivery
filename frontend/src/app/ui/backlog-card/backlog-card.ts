import { Component, computed, inject } from '@angular/core';
import { ForecastService } from '../../forecast/forecast.service';
import { parsePriority } from '../../backlog-import';
import { PrioritizationTechnique, TECHNIQUES } from '../../model';
import { formatPoints } from '../format';
import { PRIORITY_FORMATS, PRIORITY_HEADERS, TECHNIQUE_LABELS, priorityLabel } from '../labels';

/** Ligne du tableau en lecture seule, dans l'ordre du collage. */
interface BacklogRow {
  readonly number: number;
  readonly title: string;
  readonly points: string;
  readonly priority: string;
  readonly inTarget: boolean;
  readonly invalidFields: ReadonlySet<string>;
}

/** Une US ignorée, avec ses raisons. */
interface IgnoredStory {
  readonly number: number;
  readonly reasons: string;
}

/** Carte 1 : technique de priorisation, zone de collage, tableau et US ignorées. */
@Component({
  selector: 'app-backlog-card',
  templateUrl: './backlog-card.html',
})
export class BacklogCard {
  private readonly service = inject(ForecastService);

  protected readonly techniques = TECHNIQUES.map((id) => ({ id, label: TECHNIQUE_LABELS[id] }));
  protected readonly technique = computed(() => this.service.forecast().technique);
  protected readonly priorityFormat = computed(() => PRIORITY_FORMATS[this.technique()]);
  protected readonly priorityHeader = computed(() => PRIORITY_HEADERS[this.technique()]);

  protected readonly rows = computed<BacklogRow[]>(() => {
    const technique = this.technique();
    const backlog = this.service.backlog();
    const inTarget = this.service.targetSummary().storyNumbers;
    const invalidFields = new Map<number, Set<string>>();
    for (const error of backlog.errors) {
      const fields = invalidFields.get(error.line) ?? new Set<string>();
      fields.add(error.field);
      invalidFields.set(error.line, fields);
    }
    return this.service.forecast().userStories.map((raw, index) => {
      const number = index + 1;
      const priority = parsePriority(raw.priority.trim(), technique);
      return {
        number,
        title: raw.title,
        points: raw.points,
        priority: priority ? priorityLabel(priority) : raw.priority,
        inTarget: inTarget.has(number),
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

  protected readonly subtitle = computed(() => {
    const stories = this.service.backlog().userStories;
    if (this.rows().length === 0) {
      return '';
    }
    const points = stories.reduce((sum, story) => sum + story.points, 0);
    return `${stories.length} US valides · ${formatPoints(points)} · en gras, les US de la cible livrée`;
  });

  protected selectTechnique(technique: PrioritizationTechnique): void {
    this.service.setTechnique(technique);
  }

  /** Collage : le backlog est remplacé tout de suite. */
  protected onPaste(event: ClipboardEvent): void {
    const pasted = event.clipboardData?.getData('text/plain');
    if (pasted === undefined) {
      return;
    }
    event.preventDefault();
    const area = event.target as HTMLTextAreaElement;
    const start = area.selectionStart ?? area.value.length;
    const end = area.selectionEnd ?? area.value.length;
    area.value = area.value.slice(0, start) + pasted + area.value.slice(end);
    const caret = start + pasted.length;
    area.setSelectionRange(caret, caret);
    this.service.replaceBacklogFromPaste(area.value);
  }

  /** Saisie au clavier : le backlog est remplacé quand on quitte la zone. */
  protected onChange(text: string): void {
    this.service.replaceBacklogFromPaste(text);
  }
}
