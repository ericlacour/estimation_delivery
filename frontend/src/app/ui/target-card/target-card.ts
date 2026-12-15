import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { DeliveryTargetKind, NOTE_MAX, NOTE_MIN, defaultTargetFor } from '../../model';
import { formatNumber, formatPercent, formatPoints, pluralize } from '../format';
import { targetLabel } from '../labels';

/**
 * Carte 2 : choix de la cible livrée et résumé (points, US, part du backlog) ; pendant l'affinage,
 * points restants et US réalisées, ou « Cible livrée » (E07-REQ-05, 06).
 */
@Component({
  selector: 'app-target-card',
  templateUrl: './target-card.html',
})
export class TargetCard {
  private readonly service = inject(ForecastService);
  private readonly store = inject(ForecastStore);
  private readonly noteMaxInput = viewChild<ElementRef<HTMLInputElement>>('noteMaxInput');

  protected readonly noteMin = NOTE_MIN;
  protected readonly noteMax = NOTE_MAX;
  protected readonly hasStories = computed(() => this.service.backlog().userStories.length > 0);
  protected readonly target = computed(() => this.service.forecast().target);
  /** Libellé de la cible par défaut de la technique, montré tant que le backlog est vide. */
  protected readonly defaultTargetLabel = computed(() =>
    targetLabel(defaultTargetFor(this.service.forecast().technique)),
  );
  protected readonly options = computed(() =>
    this.service.targetOptions().map((option) => ({
      kind: option.target.kind,
      label: `${targetLabel(option.target)} · ${formatPoints(option.points)}`,
    })),
  );
  protected readonly summary = computed(() => {
    const summary = this.service.targetSummary();
    const share = summary.pointsShare * 100;
    if (summary.delivered) {
      return {
        points: 'Cible livrée',
        detail: `${formatPoints(summary.points)} sur ${formatNumber(summary.points)} · ${pluralize(summary.doneStoryCount, 'US réalisée', 'US réalisées')}`,
        share,
      };
    }
    if (this.service.announcement() !== null) {
      return {
        points: pluralize(summary.remainingPoints, 'point restant', 'points restants'),
        detail: `sur ${formatNumber(summary.points)} · ${pluralize(summary.doneStoryCount, 'US réalisée', 'US réalisées')} (${formatPoints(summary.donePoints)})`,
        share,
      };
    }
    return {
      points: formatPoints(summary.points),
      detail: `${summary.storyCount} US sur ${summary.backlogStoryCount} · ${formatPercent(summary.pointsShare)} des points du backlog`,
      share,
    };
  });

  /**
   * Cible réestimée dans « Suivi » : ses points réels et ses points estimés, réalisées comprises
   * (décision du PO du 2026-12-15) ; `null` tant qu'aucune US de la cible n'a de points réels.
   */
  protected readonly reestimate = computed(() => {
    const { points, estimatedPoints } = this.service.targetSummary();
    return points === estimatedPoints
      ? null
      : `Réestimée : ${formatPoints(points)} au réel, ${formatNumber(estimatedPoints)} estimés`;
  });

  /** N refusé, montré tel que saisi avec sa raison ; effacé quand la cible ou la technique change. */
  protected readonly noteMaxError = linkedSignal<unknown, string | null>({
    source: () => this.service.forecast().target,
    computation: () => null,
  });

  constructor() {
    // Le champ N reprend le N de la cible à chaque changement de cible, même quand N ne change
    // pas : `[value]` ne réécrit pas un texte refusé resté dans le champ (R14).
    effect(() => {
      const target = this.target();
      const input = this.noteMaxInput()?.nativeElement;
      if (input && target.kind === 'notesUpTo' && target.noteMax !== undefined) {
        input.value = String(target.noteMax);
      }
    });
  }

  protected onTargetChange(kind: string): void {
    this.noteMaxError.set(null);
    this.store.setTarget({ kind: kind as DeliveryTargetKind });
  }

  protected onNoteMaxChange(text: string): void {
    const value = Number(text.trim());
    if (/^\d+$/.test(text.trim()) && this.store.setNoteMax(value)) {
      this.noteMaxError.set(null);
      return;
    }
    this.noteMaxError.set(`« ${text} » n'est pas une note entière de ${NOTE_MIN} à ${NOTE_MAX}`);
  }
}
