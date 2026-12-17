/**
 * Remplacement du backlog par un collage, en fonctions pures : un collage ne porte que titre, points
 * et priorité, les marques du suivi viennent du backlog remplacé.
 */
import { RawUserStory } from '../model';

/** Backlog collé, marques reprises, et ce que le remplacement perdrait. */
export interface BacklogReplacement {
  readonly userStories: readonly RawUserStory[];
  /** US marquées du backlog remplacé, absentes du collage : leurs marques seraient perdues. */
  readonly lost: readonly RawUserStory[];
}

/**
 * Chaque US collée reprend les marques (réalisée, points réels, feedback) et le rang d'ajout de l'US
 * de même titre. Une US n'a pas d'identifiant : à titre égal, la première va à la première. Une US
 * collée sans équivalent, ou sans titre, reste telle quelle.
 */
export function replaceBacklog(
  current: readonly RawUserStory[],
  pasted: readonly RawUserStory[],
): BacklogReplacement {
  const byTitle = new Map<string, RawUserStory[]>();
  for (const story of current) {
    const title = story.title.trim();
    byTitle.set(title, [...(byTitle.get(title) ?? []), story]);
  }
  byTitle.delete('');
  const kept = new Set<RawUserStory>();
  const userStories = pasted.map((story) => {
    const known = byTitle.get(story.title.trim())?.shift();
    if (known === undefined) {
      return story;
    }
    kept.add(known);
    return {
      ...story,
      done: known.done,
      // Des points réels égaux aux nouveaux points estimés ne réestiment plus rien.
      actualPoints: known.actualPoints === story.points.trim() ? null : known.actualPoints,
      feedback: known.feedback,
      addedAfterSprint: known.addedAfterSprint,
    };
  });
  return {
    userStories,
    lost: current.filter((story) => isMarked(story) && !kept.has(story)),
  };
}

function isMarked({ done, actualPoints, feedback }: RawUserStory): boolean {
  return done || actualPoints !== null || feedback;
}
