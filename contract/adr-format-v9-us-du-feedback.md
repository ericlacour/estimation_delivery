# Le format Prévision v9 porte les US nées du feedback

Le format Prévision passe en `schemaVersion` 9. Deux champs de plus dans chaque US, et un dans l'annonce :

- `addedAfterSprint` (US) : rang du dernier sprint fini quand l'US a été ajoutée, à partir de 1 ; `null` si aucun sprint n'était fini.
- `feedback` (US) : `true` quand le PO a coché « vient du feedback ». Refusé par le schéma si `addedAfterSprint` est `null` : sans sprint fini, aucune revue n'a eu lieu (E09-REQ-05).
- `firstAnnouncedSprints` (annonce) : après une réannonce, nombre de valeurs de l'historique à la première annonce ; `null` tant que l'annonce est la première, et son propre historique fait alors foi.

## Pourquoi garder le sprint de l'ajout, et pas celui de la marque

E09-REQ-06 rattache l'US au dernier sprint fini au moment de son **ajout**. Le PO peut cocher la case deux sprints plus tard : sans trace de l'ajout, l'US serait rattachée au mauvais sprint, et rien ne dirait si elle date d'avant la première revue. Le store écrit donc `addedAfterSprint` à chaque ajout (ligne vide ou collage), que l'US vienne du feedback ou non.

## Comment se comptent les sprints

Le rang compte les sprints finis depuis la **première** annonce : valeurs ajoutées à l'historique, plus sprints sans livraison, dont la revue compte aussi (E09-REQ-09). Les sprints sans livraison ne se saisissent que pendant l'affinage : `sprintsWithoutDelivery` les compte tous depuis la première annonce, et n'a pas besoin d'un second champ.

L'observé garde tous les sprints après une réannonce (E09-REQ-22), mais la réannonce remplace l'annonce (AD-18) : `firstAnnouncedSprints` garde le point de départ. Écarté : le déduire des parts de run ou des US marquées, qui oublierait les revues sans feedback et gonflerait la moyenne.

## Feedback observé

`observedFeedbackOf` divise les US valides marquées, et leurs points (réels s'ils sont saisis), par le nombre de sprint reviews. Il rend `null` sans aucune part de run ni US marquée : le PO n'a rien observé, et « 0 US » serait un constat qu'il n'a pas fait. Ni Monte Carlo ni Gauss ne le lisent (E09-REQ-20).

## Conversion

Un fichier ou un brouillon v8 est validé contre `forecast.schema.v8.json`, figé, puis chaque US reçoit `feedback: false` et `addedAfterSprint: null`, et l'annonce `firstAnnouncedSprints: null` ; les versions 1 à 7 finissent de la même façon. Aucun message : les chiffres ne changent pas (INV-10). Une US ajoutée pendant l'affinage dans une version antérieure n'a pas de sprint d'ajout : elle ne peut pas être marquée, sauf à la supprimer et à l'ajouter de nouveau.

`valide-v9-feedback-observe.json` : l'exemple du PRD d'epic, 5 US de feedback et 32 points en 3 revues, soit 1,7 US et 10,7 points par revue, face à une hypothèse de 1 US ; 3 points réalisés hors cible.
