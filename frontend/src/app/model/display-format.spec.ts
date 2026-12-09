import {
  formatPercent,
  formatSprintCount,
  formatSprintNumber,
  formatSprints,
  gaussCapFlag,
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

  it('ne dit « plus de 200 » pour un percentile Gauss que s’il n’est pas atteint au plafond (E02-REQ-06)', () => {
    // F atteint 0,85 juste au plafond sans valoir 1 : P85 = 200 sprints, pas « plus de 200 ».
    const reached = [0, ...new Array<number>(MAX_SPRINTS - 1).fill(0.2), 0.86];
    expect(formatSprintCount(MAX_SPRINTS, gaussCapFlag(reached, 0.85))).toBe('200 sprints');
    const notReached = [0, ...new Array<number>(MAX_SPRINTS - 1).fill(0.2), 0.6];
    expect(formatSprintCount(MAX_SPRINTS, gaussCapFlag(notReached, 0.5))).toBe('200 sprints');
    expect(formatSprintCount(MAX_SPRINTS, gaussCapFlag(notReached, 0.85))).toBe(
      'plus de 200 sprints',
    );
  });
});
