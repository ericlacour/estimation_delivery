import { missingInputsText } from './labels';

const READY = { backlog: false, target: false, targetHasStories: true, velocity: false };

describe('missingInputsText', () => {
  it('distingue la cible vide de la cible qui ne compte que des US à 0 point (E08-REQ-17)', () => {
    expect(missingInputsText({ ...READY, target: true, targetHasStories: false }, true)).toBe(
      'Choisissez une cible qui contient des US.',
    );
    expect(missingInputsText({ ...READY, target: true }, true)).toBe(
      'La cible ne compte que des US à 0 point : choisissez une cible qui a des points.',
    );
  });

  it('ajoute l’historique manquant à la cible sans points', () => {
    expect(missingInputsText({ ...READY, target: true, velocity: true }, true)).toBe(
      'La cible ne compte que des US à 0 point : choisissez une cible qui a des points et ' +
        'saisissez au moins trois sprints de vélocité.',
    );
  });

  it('demande d’abord le backlog, avant la cible', () => {
    expect(
      missingInputsText(
        { backlog: true, target: true, targetHasStories: false, velocity: false },
        false,
      ),
    ).toBe('Collez votre backlog depuis Excel.');
  });
});
