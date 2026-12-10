import { Component, inject } from '@angular/core';
import { ForecastService } from './forecast/forecast.service';
import { AppHeader } from './ui/app-header/app-header';
import { BacklogCard } from './ui/backlog-card/backlog-card';
import { ForecastPanel } from './ui/forecast-panel/forecast-panel';
import { TargetCard } from './ui/target-card/target-card';
import { VelocityCard } from './ui/velocity-card/velocity-card';

/**
 * Écran principal : saisies à gauche, prévision à droite ; sous le bandeau, la raison d'un import
 * refusé (E05-REQ-08), jusqu'au prochain changement de la Prévision.
 * Aucun style de composant : toute la feuille de style est dans `styles.css`, pour respecter
 * la CSP sans `'unsafe-inline'`.
 */
@Component({
  selector: 'app-root',
  imports: [AppHeader, BacklogCard, TargetCard, VelocityCard, ForecastPanel],
  templateUrl: './app.html',
})
export class App {
  protected readonly importRefusal = inject(ForecastService).importRefusal;
}
