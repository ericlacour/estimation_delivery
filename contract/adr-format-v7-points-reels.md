# Le format Prévision v7 porte les points réels des US réestimées

Le format Prévision passe en `schemaVersion` 7. Un seul changement, dans le corps commun à la Prévision et à son annonce (`$defs.forecastBody`) : chaque US porte `actualPoints`, requis, après `done`. Sa valeur est soit un texte, les points réels tels que saisis dans l'onglet « Suivi », soit `null` tant qu'ils n'ont pas été modifiés.

Décision du PO du 2026-12-15 :

- `points` est la macro-estimation, saisie dans « Nouvelle prévision » ;
- `actualPoints` est une réestimation, modifiable dans « Suivi » seulement ;
- la prévision et le reste à faire se calculent sur les points réels quand ils sont saisis, sinon sur l'estimé ;
- un réel non modifié suit l'estimé : il n'est pas copié, il vaut `null`.

Ordre des clés d'une US : `title`, `points`, `priority`, `done`, `actualPoints`. Le reste de l'ordre est celui de la v6 (`adr-format-v6-affinage.md`).

## Saisie

`ForecastStore.setActualPoints` écrit le texte tel que saisi (INV-11). Un champ vide, ou égal aux points estimés, remet `null` : l'US revaut son estimé et le suit de nouveau.

Comme une marque « réalisée », une réestimation affine la Prévision. Sans annonce, la Prévision d'avant est d'abord gardée entière comme annonce (AD-14), avec ses propres `actualPoints`.

## Validation

Le validateur commun (`validateBacklog`) lit les points réels comme les points. Une US aux points réels illisibles est ignorée, avec la raison « points réels : … » (champ `actualPoints`). `UserStory.points` vaut les points réels, sinon l'estimé ; `UserStory.estimatedPoints` garde l'estimé. `TargetSummary.estimatedPoints` totalise l'estimé de la cible, US réalisées comprises.

## Conversion

`parseForecast` lit `schemaVersion` avant les champs. Un fichier ou un brouillon v6 est validé contre `forecast.schema.v6.json`, figé. Il reçoit `actualPoints: null` sur chaque US, dans la Prévision comme dans son annonce. Les versions 1 à 5 passent par leurs conversions existantes et finissent de la même façon. Aucun point réel, aucun message : les chiffres ne changent pas (INV-10). Une annonce est toujours dans la version de son fichier : une annonce v6 dans un fichier v7 est refusée, et l'inverse aussi.

## Refus

Le fichier est refusé en entier, avec sa raison, s'il contient :

- un `actualPoints` qui n'est ni un texte ni `null` : « US k : les points réels doivent être du texte ou null » ;
- un `actualPoints` manquant en v7 ;
- un `actualPoints` présent en v6.

## Affichage

- **Tableau du backlog, onglet « Suivi »** : deux colonnes, « Estimé » et « Réel ». Le réel est en retrait tant qu'il suit l'estimé, et en Cavalier une fois l'US réestimée.
- **Résumé de la cible** : « Réestimée : 135 points au réel, 120 estimés », dès qu'un réel diffère de l'estimé.
- **PDF** : le total « N US, 135 points au réel (120 estimés) », et les points réels dans le tableau des US.

## Chiffres

`valide-v7-reestimee.json` reprend la Prévision de `valide-v6-affinee.json`, avec deux US réestimées : l'US 3 passe de 13 à 21 points et l'US 9 de 13 à 20 points. Son annonce n'a aucun point réel et redonne les chiffres de la v6. Aujourd'hui :

| Prévision | Points restants | Monte Carlo P50 | Monte Carlo P85 | Chances Monte Carlo en 8 sprints | Gauss P50 | Gauss P85 |
|---|---|---|---|---|---|---|
| v6, sans réel | 99 | 8 | 10 | 64,4 % | 5 | 6 |
| v7, US 3 et 9 réestimées | 114 | 9 | 11 | 39,73 % | 6 | 6 |

Ces chiffres sont vérifiés par `contract-examples.spec.ts`.
