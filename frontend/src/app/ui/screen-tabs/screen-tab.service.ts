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
 * le JSON. Une Prévision chargée (brouillon au lancement, exemple, réimport) ouvre « Suivi » si elle
 * a une annonce ; sinon l'onglet ouvert reste : importer un JSON depuis « Suivi » n'en fait pas
 * sortir (retour du PO du 2026-12-16). Une Prévision vide (« Effacer ») ouvre « Nouvelle
 * prévision ».
 */
@Injectable({ providedIn: 'root' })
export class ScreenTabService {
  private readonly service = inject(ForecastService);

  private readonly current = signal<ScreenTab>('forecast');

  readonly tab: Signal<ScreenTab> = this.current.asReadonly();

  constructor() {
    effect(() => {
      this.service.loads();
      untracked(() => {
        if (this.service.announcement() !== null) {
          this.current.set('tracking');
        } else if (this.service.isBlank()) {
          this.current.set('forecast');
        }
      });
    });
  }

  select(tab: ScreenTab): void {
    this.current.set(tab);
  }
}
