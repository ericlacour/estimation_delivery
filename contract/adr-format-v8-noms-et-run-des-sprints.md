# Le format Prévision v8 porte le nom et la part de run des sprints

Le format Prévision passe en `schemaVersion` 8. Un seul changement, dans le corps commun à la Prévision et à son annonce (`$defs.forecastBody`) : `sprintDetails`, requis, après `sprintsWithoutDelivery`. C'est une liste de `{ name, runPoints }`, dont l'élément k décrit la k-ième valeur de `velocityHistory`.

- `name` : nom du sprint, vide s'il n'est pas nommé.
- `runPoints` : points passés en run, compris dans la vélocité du sprint, tels que saisis ; `null` tant qu'ils n'ont pas été saisis. « 0 » est un sprint sans run, compté dans le run observé.

## Pourquoi une liste à côté de l'historique

`velocityHistory` reste le texte tapé (`adr-saisies-brutes-dans-la-prevision.md`) : la saisie rapide « 28 ; 35 ; 22 », le surlignage des sprints ajoutés et le décompte des sprints passés (AD-15) ne changent pas. Écarté : remplacer l'historique par une liste d'objets, qui aurait touché tous ces usages sans rien apporter au calcul.

La liste peut être plus courte que l'historique : les sprints suivants n'ont ni nom ni part de run. Le store retire les derniers éléments vides. Les éléments au-delà de l'historique sont ignorés.

## Garder l'alignement

`ForecastStore.setVelocityHistory` réaligne la liste (`realignSprintDetails`) : les valeurs inchangées du début et de la fin gardent leur nom ; entre elles, une valeur corrigée garde le sien, un sprint ajouté n'en a pas, un sprint retiré emporte le sien. Un historique sans aucune valeur commune avec l'ancien repart sans nom.

## Validation

Une part de run négative, non numérique ou plus grande que la vélocité du sprint est refusée à l'ajout, avec sa raison (E09-REQ-04). Corrigée dans la liste, elle est gardée telle quelle, en rouge avec sa raison, hors du run observé (INV-11). Le fichier n'est refusé que si `sprintDetails` manque, n'est pas une liste, ou contient autre chose qu'un texte et un texte ou `null`.

## Conversion

Un fichier ou un brouillon v7 est validé contre `forecast.schema.v7.json`, figé, puis reçoit `sprintDetails: []`, dans la Prévision comme dans son annonce ; les versions 1 à 6 finissent de la même façon. Aucun message : les chiffres ne changent pas (INV-10).

## Run observé

`observedRunOf` divise la somme des parts de run par la somme des vélocités des sprints qui en ont une, réannonces comprises (E09-REQ-08, 22). Il est comparé au run estimé à l'avancement actuel de la cible, celui que le moteur prend comme départ (AD-16). Ni Monte Carlo ni Gauss ne le lisent : l'outil compare, le PO décide.

`valide-v8-run-observe.json` : 6, 7 et 6 points de run sur 26, 24 et 25 points, soit 25 % observés, contre 14 % estimés à 18 % d'avancement.
