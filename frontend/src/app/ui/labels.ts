import { DeliveryTarget, NOTE_MAX, NOTE_MIN, PrioritizationTechnique, Priority } from '../model';

/** Textes d'interface liés aux techniques et aux cibles. */
export const TECHNIQUE_LABELS: Readonly<Record<PrioritizationTechnique, string>> = {
  moscow: 'MoSCoW',
  mvp: 'MVP',
  note: `Note ${NOTE_MIN} à ${NOTE_MAX}`,
};

export const PRIORITY_FORMATS: Readonly<Record<PrioritizationTechnique, string>> = {
  moscow: 'M, S, C ou W',
  mvp: 'oui ou non',
  note: `une note entière de ${NOTE_MIN} à ${NOTE_MAX}`,
};

export const PRIORITY_HEADERS: Readonly<Record<PrioritizationTechnique, string>> = {
  moscow: 'Priorité',
  mvp: 'MVP',
  note: 'Note',
};

const MOSCOW_LABELS = { M: 'Must', S: 'Should', C: 'Could', W: "Won't" } as const;

export function priorityLabel(priority: Priority): string {
  switch (priority.technique) {
    case 'moscow':
      return MOSCOW_LABELS[priority.value];
    case 'mvp':
      return priority.value ? 'MVP' : 'Hors MVP';
    case 'note':
      return String(priority.value);
  }
}

export function targetLabel(target: DeliveryTarget): string {
  switch (target.kind) {
    case 'must':
      return 'Les Must';
    case 'mustShould':
      return 'Must + Should';
    case 'mustShouldCould':
      return 'Must + Should + Could';
    case 'mvp':
      return 'Le MVP';
    case 'notesUpTo':
      return `Les notes de 1 à ${target.noteMax}`;
    case 'all':
      return 'Tout le backlog';
  }
}
