import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it("affiche le titre et l'encart vide au premier lancement", async () => {
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain('Prévision de livraison');
    expect(element.querySelector('[data-testid="empty-state"]')?.textContent).toContain(
      'La prévision apparaîtra ici',
    );
  });
});
