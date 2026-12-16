import {
  Component,
  DOCUMENT,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { ForecastService } from './forecast/forecast.service';
import { AppHeader } from './ui/app-header/app-header';
import { BacklogCard } from './ui/backlog-card/backlog-card';
import { PdfExportService } from './ui/export-pdf/pdf-export.service';
import { ForecastPanel } from './ui/forecast-panel/forecast-panel';
import { ScreenTabService } from './ui/screen-tabs/screen-tab.service';
import { ScreenTabs } from './ui/screen-tabs/screen-tabs';
import { TargetCard } from './ui/target-card/target-card';
import { VelocityCard } from './ui/velocity-card/velocity-card';

/**
 * Écran principal : saisies à gauche, sous les onglets « Nouvelle prévision » et « Suivi »,
 * prévision à droite ; sous le bandeau, la raison d'un import
 * refusé (E05-REQ-08), jusqu'au prochain changement de la Prévision, et celle d'un export PDF
 * échoué (E05-REQ-26), jusqu'au prochain export.
 * Aucun style de composant : toute la feuille de style est dans `styles.css`, pour respecter
 * la CSP sans `'unsafe-inline'`.
 */
@Component({
  selector: 'app-root',
  imports: [AppHeader, ScreenTabs, BacklogCard, TargetCard, VelocityCard, ForecastPanel],
  templateUrl: './app.html',
  host: { '[class.refining]': 'refining()' },
})
export class App {
  protected readonly tab = inject(ScreenTabService).tab;

  private readonly service = inject(ForecastService);

  private readonly importRefusal = this.service.importRefusal;

  /**
   * Pendant l'affinage, la page ne défile plus : seule la colonne des saisies défile, la prévision
   * reste entière à l'écran.
   */
  protected readonly refining = computed(() => this.service.announcement() !== null);

  private readonly inputsColumn = viewChild.required<ElementRef<HTMLElement>>('inputsColumn');

  constructor() {
    const document = inject(DOCUMENT);
    const injector = inject(Injector);
    // La première marque fait passer le défilement de la page à la colonne : la colonne défile
    // jusqu'à remettre le contrôle utilisé là où il était à l'écran.
    effect(() => {
      const used = document.activeElement;
      if (!this.refining() || !used || !this.inputsColumn().nativeElement.contains(used)) {
        return;
      }
      const top = used.getBoundingClientRect().top;
      afterNextRender(
        () => {
          this.inputsColumn().nativeElement.scrollTop += used.getBoundingClientRect().top - top;
        },
        { injector },
      );
    });
  }

  private readonly pdfExportError = inject(PdfExportService).error;

  /** Zéro ou un échec d'export PDF, suivi par son `id` : l'alerte est recréée à chaque échec. */
  protected readonly pdfExportErrors = computed(() => {
    const error = this.pdfExportError();
    return error ? [error] : [];
  });

  /** Zéro ou un refus : suivi par son `id`, l'alerte est recréée à chaque refus, même raison comprise. */
  protected readonly importRefusals = computed(() => {
    const refusal = this.importRefusal();
    return refusal ? [refusal] : [];
  });
}
