import { Component, inject } from '@angular/core';
import { ScreenTab, ScreenTabService } from './screen-tab.service';

interface TabItem {
  readonly id: ScreenTab;
  readonly label: string;
}

const TABS: readonly TabItem[] = [
  { id: 'forecast', label: 'Nouvelle prévision' },
  { id: 'tracking', label: 'Suivi' },
];

/**
 * Onglets « Nouvelle prévision » et « Suivi », en tête de la colonne des saisies : la colonne de
 * prévision est la même dans les deux. Motif d'onglets WAI-ARIA, activation automatique : les
 * flèches, Début et Fin changent d'onglet.
 */
@Component({
  selector: 'app-screen-tabs',
  templateUrl: './screen-tabs.html',
})
export class ScreenTabs {
  private readonly tabs = inject(ScreenTabService);

  protected readonly items = TABS;

  protected readonly tab = this.tabs.tab;

  protected select(tab: ScreenTab, focus = false, list?: HTMLElement): void {
    this.tabs.select(tab);
    if (focus && list) {
      list.querySelector<HTMLElement>(`#screen-tab-${tab}`)?.focus();
    }
  }

  protected onKeydown(event: KeyboardEvent, list: HTMLElement): void {
    const index = TABS.findIndex((item) => item.id === this.tab());
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = (index + 1) % TABS.length;
        break;
      case 'ArrowLeft':
        next = (index - 1 + TABS.length) % TABS.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = TABS.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.select(TABS[next].id, true, list);
  }
}
