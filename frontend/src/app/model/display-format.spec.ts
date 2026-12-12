import {
  formatFinePercent,
  formatPercent,
  formatSprintCount,
  formatSprintNumber,
  formatSprints,
  isBeyondCap,
} from './display-format';
import { MAX_SPRINTS } from './model-parameters';

describe('règles d’affichage', () => {
  it('borne les parts presque certaines ou presque nulles', () => {
    expect(formatPercent(0.8317)).toBe('83 %');
    expect(formatPercent(0.996)).toBe('> 99 %');
    expect(formatPercent(0.004)).toBe('< 1 %');
    expect(formatPercent(1)).toBe('100 %');
    expect(formatPercent(0)).toBe('0 %');
  });

  it('donne une petite part au dixième de pourcent, « < 0,1 % » si elle s’arrondit à zéro', () => {
    expect(formatFinePercent(0.004)).toBe('0,4\u00a0%');
    expect(formatFinePercent(0.0022)).toBe('0,2\u00a0%');
    expect(formatFinePercent(0.0004)).toBe('<\u00a00,1\u00a0%');
    expect(formatFinePercent(0)).toBe('0\u00a0%');
  });

  it('accorde « sprint » au pluriel à partir de 2', () => {
    expect(formatSprints(1)).toBe('1 sprint');
    expect(formatSprints(6)).toBe('6 sprints');
  });

  it('dit « plus de 200 » au plafond seulement si des tirages se sont arrêtés (INV-1)', () => {
    expect(isBeyondCap(MAX_SPRINTS, 0)).toBe(false);
    expect(isBeyondCap(MAX_SPRINTS - 1, 5)).toBe(false);
    expect(isBeyondCap(MAX_SPRINTS, 5)).toBe(true);
    expect(formatSprintCount(MAX_SPRINTS, 5)).toBe('plus de 200 sprints');
    expect(formatSprintCount(6, 5)).toBe('6 sprints');
    expect(formatSprintNumber(MAX_SPRINTS, 5)).toBe('plus de 200');
    expect(formatSprintNumber(6, 0)).toBe('6');
  });
});
