import { COMPARISON_NOTE_MAXES, DEFAULT_NOTE_MAX } from './model-parameters';
import {
  DeliveryTarget,
  DeliveryTargetKind,
  JiraPriority,
  MoscowPriority,
  PrioritizationTechnique,
  UserStory,
} from './forecast';

/** Cibles proposées par technique, dans l'ordre d'affichage ; la première est celle par défaut. */
export const TARGET_KINDS: Readonly<
  Record<PrioritizationTechnique, readonly DeliveryTargetKind[]>
> = {
  moscow: ['must', 'mustShould', 'mustShouldCould', 'all'],
  jira: ['critical', 'upToHigh', 'upToMedium', 'upToLow', 'all'],
  note: ['notesUpTo', 'all'],
};

const MOSCOW_TARGETS: Partial<Record<DeliveryTargetKind, readonly MoscowPriority[]>> = {
  must: ['M'],
  mustShould: ['M', 'S'],
  mustShouldCould: ['M', 'S', 'C'],
};

/** Rang Jira le plus bas de chaque cible cumulée : Critique (1) jusqu'à Faible (4). */
const JIRA_TARGET_RANKS: Partial<Record<DeliveryTargetKind, JiraPriority>> = {
  critical: 1,
  upToHigh: 2,
  upToMedium: 3,
  upToLow: 4,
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
    case 'critical':
    case 'upToHigh':
    case 'upToMedium':
    case 'upToLow':
      return (
        priority.technique === 'jira' && priority.value <= (JIRA_TARGET_RANKS[target.kind] ?? 0)
      );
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
 * 10, 25 et 50, le N de la cible affichée et le N saisi à garder (`keptNoteMax`) s'ils en
 * diffèrent, triés par N croissant, puis tout le backlog.
 */
export function comparisonTargetsFor(
  technique: PrioritizationTechnique,
  current: DeliveryTarget,
  keptNoteMax: number | null = null,
): DeliveryTarget[] {
  if (technique !== 'note') {
    return TARGET_KINDS[technique].map((kind) => ({ kind }));
  }
  const noteMaxes = new Set(COMPARISON_NOTE_MAXES);
  if (current.kind === 'notesUpTo' && current.noteMax !== undefined) {
    noteMaxes.add(current.noteMax);
  }
  if (keptNoteMax !== null) {
    noteMaxes.add(keptNoteMax);
  }
  return [
    ...[...noteMaxes]
      .sort((a, b) => a - b)
      .map((noteMax): DeliveryTarget => ({ kind: 'notesUpTo', noteMax })),
    { kind: 'all' },
  ];
}

/** Les deux cibles sont-elles la même ? */
export function isSameTarget(a: DeliveryTarget, b: DeliveryTarget): boolean {
  return a.kind === b.kind && (a.kind !== 'notesUpTo' || a.noteMax === b.noteMax);
}
