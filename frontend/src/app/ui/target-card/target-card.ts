import { Component, computed, inject, signal } from '@angular/core';
import { ForecastService } from '../../forecast/forecast.service';
import { DeliveryTargetKind, NOTE_MAX, NOTE_MIN } from '../../model';
import { formatPercent, formatPoints } from '../format';
import { targetLabel } from '../labels';

/** Carte 2 : choix de la cible livrée et résumé (points, US, part du backlog). */
@Component({
  selector: 'app-target-card',
  templateUrl: './target-card.html',
})
export class TargetCard {
  private readonly service = inject(ForecastService);

  protected readonly noteMin = NOTE_MIN;
  protected readonly noteMax = NOTE_MAX;
  protected readonly hasStories = computed(() => this.service.backlog().userStories.length > 0);
  protected readonly target = computed(() => this.service.forecast().target);
  protected readonly options = computed(() =>
    this.service.targetOptions().map((option) => ({
      kind: option.target.kind,
      label: `${targetLabel(option.target)} · ${formatPoints(option.points)}`,
    })),
  );
  protected readonly summary = computed(() => {
    const summary = this.service.targetSummary();
    return {
      points: formatPoints(summary.points),
      detail: `${summary.storyCount} US sur ${summary.backlogStoryCount} · ${formatPercent(summary.pointsShare)} des points du backlog`,
      share: summary.pointsShare * 100,
    };
  });

  /** N refusé, montré tel que saisi avec sa raison. */
  protected readonly noteMaxError = signal<string | null>(null);

  protected onTargetChange(kind: string): void {
    this.noteMaxError.set(null);
    this.service.setTarget({ kind: kind as DeliveryTargetKind });
  }

  protected onNoteMaxChange(text: string): void {
    const value = Number(text.trim());
    if (/^\d+$/.test(text.trim()) && this.service.setNoteMax(value)) {
      this.noteMaxError.set(null);
      return;
    }
    this.noteMaxError.set(`« ${text} » n'est pas une note entière de ${NOTE_MIN} à ${NOTE_MAX}`);
  }
}
