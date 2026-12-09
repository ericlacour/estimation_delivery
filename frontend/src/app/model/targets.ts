import { COMPARISON_NOTE_MAXES, DEFAULT_NOTE_MAX } from './model-parameters';
import {
  DeliveryTarget,
  DeliveryTargetKind,
  MoscowPriority,
  PrioritizationTechnique,
  UserStory,
} from './forecast';

/** Cibles proposées par technique, dans l'ordre d'affichage ; la première est celle par défaut. */
export const TARGET_KINDS: Readonly<
  Record<PrioritizationTechnique, readonly DeliveryTargetKind[]>
> = {
  moscow: ['must', 'mustShould', 'mustShouldCould', 'all'],
  mvp: ['mvp', 'all'],
  note: ['notesUpTo', 'all'],
};

const MOSCOW_TARGETS: Partial<Record<DeliveryTargetKind, readonly MoscowPriority[]>> = {
  must: ['M'],
  mustShould: ['M', 'S'],
  mustShouldCould: ['M', 'S', 'C'],
};

/** Première cible de la technique, proposée quand on change de technique. */
export function defaultTargetFor(technique: PrioritizationTechnique): DeliveryTarget {
  const kind = TARGET_KINDS[technique][0];
  return kind === 'notesUpTo' ? { kind, noteMax: DEFAULT_NOTE_MAX } : { kind };
}

/** La cible fait-elle partie de celles de la technique ? */
export function isTargetOf(technique: PrioritizationTechnique, target: DeliveryTarget): boolean {
  return TARGET_KINDS[technique].includes(target.kind);
}

/** L'US fait-elle partie de la cible ? */
export function isInTarget(story: UserStory, target: DeliveryTarget): boolean {
  const priority = story.priority;
  switch (target.kind) {
    case 'all':
      return true;
    case 'mvp':
      return priority.technique === 'mvp' && priority.value;
    case 'notesUpTo':
      return (
        priority.technique === 'note' && priority.value <= (target.noteMax ?? DEFAULT_NOTE_MAX)
      );
    default:
      return (
        priority.technique === 'moscow' &&
        (MOSCOW_TARGETS[target.kind] ?? []).includes(priority.value)
      );
  }
}

/**
 * Cibles de la comparaison, dans l'ordre d'affichage. Pour la technique Note : les notes de 1 à
 * 10, 25 et 50, puis le N de la cible affichée s'il diffère, puis tout le backlog.
 */
export function comparisonTargetsFor(
  technique: PrioritizationTechnique,
  current: DeliveryTarget,
): DeliveryTarget[] {
  if (technique !== 'note') {
    return TARGET_KINDS[technique].map((kind) => ({ kind }));
  }
  const noteMaxes = [...COMPARISON_NOTE_MAXES];
  const currentMax = current.kind === 'notesUpTo' ? current.noteMax : undefined;
  if (currentMax !== undefined && !noteMaxes.includes(currentMax)) {
    noteMaxes.push(currentMax);
  }
  return [
    ...noteMaxes.map((noteMax): DeliveryTarget => ({ kind: 'notesUpTo', noteMax })),
    { kind: 'all' },
  ];
}

/** Les deux cibles sont-elles la même ? */
export function isSameTarget(a: DeliveryTarget, b: DeliveryTarget): boolean {
  return a.kind === b.kind && (a.kind !== 'notesUpTo' || a.noteMax === b.noteMax);
}
