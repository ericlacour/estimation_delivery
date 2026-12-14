/**
 * Capacité de la nouvelle équipe par rapport à l'historique (E04-REQ-07 à 11), règles de la
 * fonction `readTeam` de l'ébauche. Pure : les paramètres du modèle viennent de l'appelant, le
 * moteur n'importe aucun autre module (AD-4).
 */

/** Goulot de l'historique : aucun rôle n'attendait l'autre, les testeurs ou les développeurs. */
export type TeamBottleneck = 'balanced' | 'testers' | 'developers';

/** Effectifs pendant l'historique et à venir, et goulot de l'historique. */
export interface TeamChange {
  readonly developersBefore: number;
  readonly testersBefore: number;
  readonly developersAfter: number;
  readonly testersAfter: number;
  readonly bottleneck: TeamBottleneck;
}

/** Paramètres du modèle d'équipe, fournis par l'appelant (`model`, INV-4). */
export interface TeamCapacityParameters {
  /** Part d'un collègue que vaut un arrivant, sur chacun de ses premiers sprints. */
  readonly ramp: readonly number[];
  /** Personnes retirées à son rôle par arrivant, sur chacun de ses premiers sprints. */
  readonly mentoring: readonly number[];
  /** Majoration de la capacité du rôle qui n'était pas le goulot (1,25 : 25 % de réserve). */
  readonly slack: number;
  /** Capacité minimale d'un sprint, par rapport à l'historique. */
  readonly floor: number;
}

/**
 * Capacités de la nouvelle équipe, par rapport à l'historique : une par sprint de la rampe
 * (le sprint du changement, puis les suivants), puis celle de la suite, en dernier. `null` si
 * l'équipe à venir égale celle de l'historique : aucun facteur, aucun tirage (E04-REQ-05).
 *
 * Pour chaque rôle, `role(h0, h1, j)` vaut `h1` s'il n'y a pas d'arrivant ; sinon les présents,
 * moins l'accompagnement des arrivants, plus les arrivants à leur part de la rampe, puis `h1`
 * après la rampe. Développeurs `d = role(D)/D0`, testeurs `t = role(T)/T0` (∞ sans testeur dans
 * l'historique) ; capacité `min(d, t)`, le rôle qui n'était pas le goulot majoré de la réserve,
 * relevée au plancher.
 */
export function teamCapacities(
  team: TeamChange,
  parameters: TeamCapacityParameters,
): number[] | null {
  const { developersBefore, testersBefore, developersAfter, testersAfter } = team;
  if (developersAfter === developersBefore && testersAfter === testersBefore) {
    return null;
  }
  const { ramp, mentoring, slack, floor } = parameters;
  const role = (before: number, after: number, sprint: number): number => {
    if (after <= before) {
      return after;
    }
    if (sprint > ramp.length) {
      return after;
    }
    const arrivals = after - before;
    return Math.max(0, before - mentoring[sprint - 1] * arrivals) + arrivals * ramp[sprint - 1];
  };
  const capacityOf = (sprint: number): number => {
    const developers = role(developersBefore, developersAfter, sprint) / developersBefore;
    const testers =
      testersBefore > 0
        ? role(testersBefore, testersAfter, sprint) / testersBefore
        : Number.POSITIVE_INFINITY;
    const capacity =
      team.bottleneck === 'developers'
        ? Math.min(developers, testers * slack)
        : team.bottleneck === 'testers'
          ? Math.min(developers * slack, testers)
          : Math.min(developers, testers);
    return Math.max(floor, capacity);
  };
  return Array.from({ length: ramp.length + 1 }, (_, index) => capacityOf(index + 1));
}

/** Rôle qui limitera la capacité à terme (E04-REQ-18). */
export type TeamLimitingRole = 'developers' | 'testers';

/**
 * Goulot à terme de la nouvelle équipe (E04-REQ-18), règles `lim` de l'ébauche : une fois la
 * rampe passée, chaque rôle vaut son effectif à venir (`role(…) = h1`). Développeurs
 * `d = D1/D0`, testeurs `t = T1/T0` (∞ sans testeur dans l'historique). Les développeurs limitent
 * si `d ≤ t·slack` quand ils étaient le goulot, si `d·slack ≤ t` quand c'étaient les testeurs, si
 * `d ≤ t` pour une équipe équilibrée ; sinon les testeurs.
 */
export function teamBottleneckAfter(
  team: TeamChange,
  parameters: Pick<TeamCapacityParameters, 'slack'>,
): TeamLimitingRole {
  const { slack } = parameters;
  const developers = team.developersAfter / team.developersBefore;
  const testers =
    team.testersBefore > 0 ? team.testersAfter / team.testersBefore : Number.POSITIVE_INFINITY;
  const developersLimit =
    team.bottleneck === 'developers'
      ? developers <= testers * slack
      : team.bottleneck === 'testers'
        ? developers * slack <= testers
        : developers <= testers;
  return developersLimit ? 'developers' : 'testers';
}
