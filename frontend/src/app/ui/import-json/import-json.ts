import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { readForecastFile } from '../../export';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { Forecast } from '../../model';

/** Numéro de l'instance, pour des identifiants uniques (bandeau et encart du premier lancement). */
let nextInstance = 0;

/**
 * « Importer un JSON » (E05-REQ-04, 05, 08) : choisit un fichier sur le poste, le lit sans appel
 * réseau (`File.text()`, INV-12), le fait valider et convertir par `model`, puis remplace la
 * Prévision par `ForecastStore.load` (AD-11). Une Prévision non vide demande confirmation. Un
 * fichier refusé passe par `ForecastStore.refuseImport` : une seule alerte, sous le bandeau.
 */
@Component({
  selector: 'app-import-json',
  templateUrl: './import-json.html',
  host: { class: 'import-json' },
})
export class ImportJson {
  private readonly store = inject(ForecastStore);
  private readonly service = inject(ForecastService);
  private readonly confirmDialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('confirmDialog');
  private readonly importButton = viewChild.required<ElementRef<HTMLButtonElement>>('importButton');

  protected readonly textId = `import-confirm-text-${++nextInstance}`;

  /** Prévision lue, en attente de « Remplacer ». */
  private pending: Forecast | null = null;

  protected async onFileChosen(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    // Vidé tout de suite : le même fichier, choisi de nouveau, est relu (E05-REQ-04).
    input.value = '';
    if (!file) {
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      this.store.refuseImport('le fichier ne peut pas être lu');
      return;
    }
    const parsed = readForecastFile(text);
    if (!parsed.ok) {
      this.store.refuseImport(parsed.reason);
      return;
    }
    if (this.service.isBlank()) {
      this.store.load(parsed.forecast);
      return;
    }
    this.pending = parsed.forecast;
    this.confirmDialog().nativeElement.showModal();
  }

  /** « Remplacer » : la Prévision du fichier remplace la prévision en cours. */
  protected replace(): void {
    if (this.pending) {
      this.store.load(this.pending);
    }
    this.confirmDialog().nativeElement.close();
  }

  /** « Annuler » : rien ne change. */
  protected cancel(): void {
    this.confirmDialog().nativeElement.close();
  }

  protected onConfirmClick(event: MouseEvent): void {
    if (event.target === this.confirmDialog().nativeElement) {
      this.cancel();
    }
  }

  /** Le fichier en attente est oublié ; le focus revient au bouton « Importer un JSON ». */
  protected onConfirmClosed(): void {
    this.pending = null;
    this.importButton().nativeElement.focus();
  }
}
