import {
  DeliveryTarget,
  JIRA_PRIORITY_NAMES,
  MIN_VELOCITY_SPRINTS,
  NOTE_MAX,
  NOTE_MIN,
  PrioritizationTechnique,
  Priority,
} from '../model';
import { spellOut } from './format';

/** État des paramètres du modèle : aucun n'est modifiable en E01 (INV-4). */
export const PARAMETERS_LABEL = 'Paramètres par défaut';

/** Ce qui manque pour calculer, en une phrase ; `null` quand il ne manque aucune saisie. */
export function missingInputsText(
  missing: {
    readonly backlog: boolean;
    readonly target: boolean;
    readonly targetHasStories: boolean;
    readonly velocity: boolean;
  },
  hasRawStories: boolean,
): string | null {
  const parts: string[] = [];
  if (missing.backlog && hasRawStories) {
    parts.push('corrigez les US en rouge pour les inclure');
  } else if (missing.backlog) {
    parts.push('collez votre backlog depuis Excel');
  } else if (missing.target && missing.targetHasStories) {
    // Seulement des US à 0 point : rien à livrer, donc ni P50, ni P85, ni chances (INV-1).
    parts.push('la cible ne compte que des US à 0 point : choisissez une cible qui a des points');
  } else if (missing.target) {
    parts.push('choisissez une cible qui contient des US');
  }
  if (missing.velocity) {
    parts.push(`saisissez au moins ${spellOut(MIN_VELOCITY_SPRINTS)} sprints de vélocité`);
  }
  if (parts.length === 0) {
    return null;
  }
  const sentence = parts.join(' et ');
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + '.';
}

/** Textes d'interface liés aux techniques et aux cibles. */
export const TECHNIQUE_LABELS: Readonly<Record<PrioritizationTechnique, string>> = {
  moscow: 'MoSCoW',
  jira: 'Prio Jira',
  note: 'Points Jira',
};

export const PRIORITY_FORMATS: Readonly<Record<PrioritizationTechnique, string>> = {
  moscow: 'M, S, C ou W',
  jira: JIRA_PRIORITY_NAMES.slice(0, -1).join(', ') + ' ou ' + JIRA_PRIORITY_NAMES.at(-1),
  note: `une note entière de ${NOTE_MIN} à ${NOTE_MAX}`,
};

export const PRIORITY_HEADERS: Readonly<Record<PrioritizationTechnique, string>> = {
  moscow: 'Priorité',
  jira: 'Prio Jira',
  note: 'Points Jira',
};

const MOSCOW_LABELS = { M: 'Must', S: 'Should', C: 'Could', W: "Won't" } as const;

/** Choix d'une liste de priorités : valeur enregistrée telle quelle, et libellé. */
export interface PriorityChoice {
  readonly value: string;
  readonly label: string;
}

/**
 * Listes de priorités du tableau éditable ; Points Jira se saisit dans un champ. Prio Jira écrit
 * son libellé (« Critique », « Haute »…) dans la Prévision.
 */
export const PRIORITY_CHOICES: Readonly<Record<'moscow' | 'jira', readonly PriorityChoice[]>> = {
  moscow: (['M', 'S', 'C', 'W'] as const).map((value) => ({ value, label: MOSCOW_LABELS[value] })),
  jira: JIRA_PRIORITY_NAMES.map((name) => ({ value: name, label: name })),
};

export function priorityLabel(priority: Priority): string {
  switch (priority.technique) {
    case 'moscow':
      return MOSCOW_LABELS[priority.value];
    case 'jira':
      return JIRA_PRIORITY_NAMES[priority.value - 1];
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
    case 'critical':
      return 'Critique';
    case 'upToHigh':
      return "Jusqu'à Haute";
    case 'upToMedium':
      return "Jusqu'à Moyenne";
    case 'upToLow':
      return "Jusqu'à Faible";
    case 'notesUpTo':
      return `Les notes de 1 à ${target.noteMax}`;
    case 'all':
      return 'Tout le backlog';
  }
}
