import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { ForecastService } from '../../forecast/forecast.service';
import { HelpDialog } from '../help-dialog/help-dialog';
import { PARAMETERS_LABEL } from '../labels';

/**
 * Bandeau : logo OVIA, titre, pastille des paramètres, « Comment ça marche ? » et
 * « Nouvelle prévision » avec sa confirmation (E01-REQ-26, 28, 29).
 */
@Component({
  selector: 'app-header',
  imports: [HelpDialog],
  templateUrl: './app-header.html',
  host: { class: 'app-header' },
})
export class AppHeader {
  private readonly service = inject(ForecastService);
  private readonly confirmDialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('confirmDialog');
  private readonly newButton = viewChild.required<ElementRef<HTMLButtonElement>>('newButton');

  protected readonly parametersLabel = PARAMETERS_LABEL;

  protected askNewForecast(): void {
    this.confirmDialog().nativeElement.showModal();
  }

  /** « Effacer » : la prévision et le brouillon local sont effacés. */
  protected erase(): void {
    this.service.reset();
    this.confirmDialog().nativeElement.close();
  }

  protected cancel(): void {
    this.confirmDialog().nativeElement.close();
  }

  protected onConfirmClick(event: MouseEvent): void {
    if (event.target === this.confirmDialog().nativeElement) {
      this.cancel();
    }
  }

  /** Le focus revient au bouton « Nouvelle prévision ». */
  protected onConfirmClosed(): void {
    this.newButton().nativeElement.focus();
  }
}
