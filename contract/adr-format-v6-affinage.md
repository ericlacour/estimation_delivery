# Le format Prévision v6 garde l'annonce entière et porte les US réalisées

Le format Prévision passe en `schemaVersion` 6. Le schéma définit une fois le corps d'une Prévision, `$defs.forecastBody`, et s'en sert deux fois : pour la Prévision en cours et pour son annonce. Trois changements dans le corps :

- chaque US porte `done` (booléen, requis), après `priority` : la marque « réalisée » ;
- `sprintsWithoutDelivery` (entier de 0 à 200, requis) vient après `team` : les sprints finis sans livraison. La story 7.1 l'écrit toujours à 0 ; la story 7.2 le règle ;
- `team.changeSprint` va de −200 à 12 : un changement d'équipe déjà passé reste lisible (AD-17). L'écran garde la saisie de 1 à 12.

Après le corps vient `announcement`, requis : `null`, ou la copie entière de la Prévision d'avant la première marque (AD-13, AD-14). Cette copie est un corps v6, suivi de `announcedAt`, la date de la copie (AAAA-MM-JJ). Elle n'a jamais de champ `announcement` : une annonce ne s'imbrique pas.

Ordre des clés, celui que l'outil écrit et que `parseForecast` rend quel que soit l'ordre du fichier : `schemaVersion`, `exportedAt`, `trials`, `seed`, `technique`, `userStories` (chaque US : `title`, `points`, `priority`, `done`), `target`, `velocityHistory`, `deadline`, `runStartPercent`, `runEndPercent`, `feedbackPerReview`, `team`, `sprintsWithoutDelivery`, `announcement`. Dans l'annonce, les mêmes clés jusqu'à `sprintsWithoutDelivery`, puis `announcedAt`.

L'annonce garde sa propre date d'export : celle du fichier dont elle vient, ou `null` pour un brouillon jamais exporté. Dans la Prévision en cours, `exportedAt` est effacé au premier vrai changement : une saisie qui ne change rien le garde. `isSameForecast` compare donc deux Prévisions sans leur date d'export.

## Conversion

`parseForecast` lit `schemaVersion` avant les champs. Un fichier ou un brouillon v1 à v5 est validé contre son schéma figé (`forecast.schema.v1.json` à `forecast.schema.v5.json`) et passe par ses conversions existantes. En fin de chaîne, il reçoit :

- `done: false` sur chaque US ;
- `sprintsWithoutDelivery: 0` ;
- `announcement: null`.

Aucune US cochée, aucune annonce, aucun message : la prévision convertie redonne exactement les chiffres d'avant (E07-REQ-16, INV-10). `contract-examples.spec.ts` vérifie chaque exemple valide v1 à v5 contre les chiffres relevés avant cette version.

## Refus

Le fichier est refusé en entier, avec sa raison, et la Prévision en cours ne change pas (E07-REQ-17, INV-9). C'est le cas :

- d'un `done` qui n'est pas un booléen, ou qui manque en v6 ;
- d'un `sprintsWithoutDelivery` hors de 0 à 200 ;
- d'un `changeSprint` hors de −200 à 12 ;
- d'un champ en trop ou en moins.

L'annonce passe par la même lecture que la Prévision. Ses raisons de refus sont préfixées « annonce : ». Elle doit être en version 6, avoir une date de copie AAAA-MM-JJ, et ne pas contenir d'annonce : « annonce : une annonce ne peut pas contenir d'annonce ». Exemples : `invalide-v6-annonce-abimee.json` (« annonce : le run au départ doit valoir de 0 à 30 %, par pas de 5 % ») et `invalide-v6-annonce-imbriquee.json`.

## Calcul sur le reste à faire

Le format ne stocke aucun résultat : l'annonce se rejoue par ses saisies, sa graine et ses paramètres (INV-7), avec la fonction pure `forecastResultOf`.

La Prévision en cours se calcule sur le reste à faire. Chaque cible compte ses points moins ceux de ses US cochées. Le run de départ est recalé sur l'avancement de la cible : `start + (end − start) × points réalisés / points de la cible` (AD-16). La part de feedback ne compte que les US non cochées. Sans US cochée, les entrées et la clé de simulation restent celles d'E03.

Chiffres de `valide-v6-affinee.json` : cible Les Must de 120 points, graine 20261215, échéance 8 sprints, run 10 % → 30 %, feedback 1 US par sprint, équipe 4 + 1 → 5 + 1 au sprint 3. Ils sont vérifiés par `contract-examples.spec.ts`.

| Prévision | Points | Monte Carlo P50 | Monte Carlo P85 | Chances Monte Carlo en 8 sprints | Gauss P50 | Gauss P85 | Chances Gauss |
|---|---|---|---|---|---|---|---|
| Annonce du 2026-12-01 (aucune US cochée) | 120 | 9 | 12 | 31,16 % | 6 | 7 | > 99 % |
| Aujourd'hui (US 1 et 2 cochées, 21 points) | 99 restants | 8 | 10 | 64,4 % | 5 | 6 | 100 % |

Aujourd'hui, le run de départ est recalé à 10 % + 20 % × 21/120, soit 13,5 % (avancement 18 %).

Plan : `_bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/tickets/story-le-po-marque-les-us-realisees-et-l-annonce-est-gardee-plan.md` ; E07-REQ-01 à 06, 14 à 18, 22 à 24, 27, 31, 34, 38, 39 ; INV-7 à INV-10 ; AD-13 à AD-17.
