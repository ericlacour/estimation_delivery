import { Injectable, Signal, effect, inject, signal, untracked } from '@angular/core';
import { ForecastService } from '../../forecast/forecast.service';

/**
 * Onglet de l'écran : « Nouvelle prévision » pour bâtir la prévision, « Suivi » pour l'affiner en
 * cours de projet (cocher les US réalisées, ajouter les sprints finis). Les deux montrent la même
 * Prévision ; seul le suivi en propose les contrôles (décision du PO du 2026-12-15).
 */
export type ScreenTab = 'forecast' | 'tracking';

/**
 * Onglet ouvert, en mémoire seulement : hors Prévision, il ne part ni dans le brouillon ni dans
 * le JSON. À chaque Prévision chargée (brouillon au lancement, « Effacer », exemple, réimport),
 * l'écran ouvre « Suivi » si elle a une annonce, sinon « Nouvelle prévision ».
 */
@Injectable({ providedIn: 'root' })
export class ScreenTabService {
  private readonly service = inject(ForecastService);

  private readonly current = signal<ScreenTab>('forecast');

  readonly tab: Signal<ScreenTab> = this.current.asReadonly();

  constructor() {
    effect(() => {
      this.service.loads();
      const announced = untracked(() => this.service.announcement() !== null);
      this.current.set(announced ? 'tracking' : 'forecast');
    });
  }

  select(tab: ScreenTab): void {
    this.current.set(tab);
  }
}
