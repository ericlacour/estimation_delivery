import {
  formatChances,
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

  it('arrondit les chances à l’entier inférieur, sans erreur binaire (E08-REQ-13, 14)', () => {
    // 84,96 % : le P85 dépasse l'échéance, les chances ne peuvent pas s'afficher « 85 % ».
    expect(formatChances(0.8496)).toBe('84\u00a0%');
    expect(formatChances(0.849999)).toBe('84\u00a0%');
    expect(formatChances(0.85)).toBe('85\u00a0%');
    // 2 900 tirages sur 10 000 : 0,29 × 100 vaut 28,999… en binaire.
    expect(formatChances(2900 / 10000)).toBe('29\u00a0%');
    expect(formatChances(0.29)).toBe('29\u00a0%');
    expect(formatChances(0.57)).toBe('57\u00a0%');
    expect(formatChances(0.004)).toBe('<\u00a01\u00a0%');
    expect(formatChances(0.0001)).toBe('<\u00a01\u00a0%');
    expect(formatChances(0.01)).toBe('1\u00a0%');
    expect(formatChances(0.996)).toBe('>\u00a099\u00a0%');
    expect(formatChances(0.99)).toBe('99\u00a0%');
    expect(formatChances(0)).toBe('0\u00a0%');
    expect(formatChances(1)).toBe('100\u00a0%');
  });

  it('plafonne les chances à 84 % quand le P85 de la méthode dépasse l’échéance (E08-REQ-14)', () => {
    expect(formatChances(0.85, true)).toBe('84\u00a0%');
    expect(formatChances(0.85, false)).toBe('85\u00a0%');
    expect(formatChances(0.8500000001, true)).toBe('84\u00a0%');
    expect(formatChances(0.8499999996, true)).toBe('84\u00a0%');
    expect(formatChances(0.8496, true)).toBe('84\u00a0%');
    expect(formatChances(0.5, true)).toBe('50\u00a0%');
    expect(formatChances(0.004, true)).toBe('<\u00a01\u00a0%');
  });

  it('efface l’erreur binaire au milliardième, pas au-delà', () => {
    // Gauss juste sous 0,85 : sans arrondi au milliardième, 0,8499995 deviendrait « 85 % ».
    expect(formatChances(0.8499995)).toBe('84\u00a0%');
    expect(formatChances(0.8499999999)).toBe('85\u00a0%');
  });

  it('garde l’arrondi au plus proche pour les parts qui ne sont pas des chances', () => {
    expect(formatPercent(0.8496)).toBe('85\u00a0%');
    expect(formatPercent(0.699)).toBe('70\u00a0%');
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
