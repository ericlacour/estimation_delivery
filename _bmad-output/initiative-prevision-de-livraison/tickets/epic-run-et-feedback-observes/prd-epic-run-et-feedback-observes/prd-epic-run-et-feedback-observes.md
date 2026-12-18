---
title: "PRD d'epic — Run et feedback observés (E09)"
template: prd-epic
label: "Epic PRD"
version: 1.2.0
status: final
created: "2026-12-15"
updated: "2026-12-15"
parent: _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md
covers: [E09, CAP-4]
okrs: [OKR-2]
invariants: [INV-2, INV-4, INV-5, INV-6, INV-7, INV-8, INV-9, INV-10, INV-11]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-run-et-sprint-reviews/epic-run-et-sprint-reviews.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md, AGENTS.md]
---
# PRD d'epic — Run et feedback observés (E09)

## Table of Contents

- [Context](#context) — objectif, décisions du PO, OKR visé, invariants, hors périmètre
- [Journeys and flows](#journeys-and-flows) — rapprocher les hypothèses du réel, un seul sprint, lecture en revue
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes) — run invalide, sprint sans livraison, bornes, réannonce
- [Requirements](#requirements) — E09-REQ-01 à E09-REQ-23
- [Instrumentation](#instrumentation) — comment OKR-2 se lit
- [Seams](#seams) — E07, E03, E05, Winston, Sally
- [Changes to the parent](#changes-to-the-parent) — PRD d'initiative, ticket, contrat UX E07
- [Chunky story slice map](#chunky-story-slice-map) — deux stories, matrice de couverture
- [Open questions](#open-questions) — E09-OQ-1 et E09-OQ-2 tranchées

## Context

Parent : [PRD d'initiative](../../../prd-prevision-de-livraison/prd-prevision-de-livraison.md). Suite d'[E07](../../epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet.md), qui renvoie ici le calcul du run et du feedback observés (décision du PO du 2026-12-15).

**Objectif :** rapprocher les hypothèses de run et de feedback de la réalité de l'équipe, en les comparant à ce que les sprints finis ont observé.

Décisions du PO (2026-12-15) :
- **Vélocité saisie = capacité totale** de l'équipe sur le sprint, projet et run compris. Le moteur a donc raison d'en retirer le run (E03-REQ-05) : il n'y a pas de double compte, à condition que le PO saisisse bien la capacité totale.
- **Part de run en points** : pour chaque sprint fini, le PO indique les points passés en run, compris dans la vélocité du sprint.
- **US de feedback marquées** : chaque US ajoutée au backlog est marquée « vient du feedback » ou non.
- **Feedback observé** : nombre d'US de feedback par sprint review et leurs points réels.
- **Observé dès le premier sprint fini**, avec un avertissement : un ou deux sprints ne suffisent pas pour juger ; il en faut deux à trois pour savoir si la simulation tient.
- **Saisie pendant l'affinage seulement** : la part de run se saisit pour les sprints ajoutés depuis l'annonce (bloc « Sprints depuis l'annonce » d'E07), pas pour l'historique d'avant l'annonce. Sans annonce, rien n'est observé.
- **Comparer, puis le PO décide** : run et feedback observés à côté des hypothèses, bouton « Reprendre les valeurs observées », changement signalé (INV-5). Recalage automatique écarté.
- **Reprendre le run = décaler la rampe** : l'écart entre l'observé et l'hypothèse s'ajoute au run au départ et au run en fin de projet ; la forme de la rampe est gardée.
- **US de feedback rattachée au dernier sprint fini** au moment de son ajout.
- **Points réels du feedback affichés seulement** : le bouton reprend le nombre d'US de feedback par sprint, pas les tailles 3, 5, 8, 13 (INV-4).

Capability : CAP-4 (Aléas : run et feedback). OKR visé : écart au P50 (OKR-2 → Bon : ≤ 1 sprint), par des hypothèses plus proches de la réalité.

Invariants hérités : Gauss sans aléas (INV-2), paramètres par défaut (INV-4), paramètre modifié signalé (INV-5), hypothèses jointes (INV-6), prévision rejouable (INV-7), aller-retour sans perte (INV-8), format versionné (INV-9), conversion des anciennes versions (INV-10), aucune erreur avalée (INV-11).

Hors périmètre :
- part de run des sprints d'avant l'annonce (historique de la première prévision) ;
- recalage automatique des hypothèses ;
- changement des tailles d'US de feedback ;
- toute donnée d'usage collectée par l'outil (INV-12).

## Journeys and flows
### E09-UJ-1 — Lina rapproche ses hypothèses de ce que l'équipe vit

Lina, PO, a annoncé le sprint 8 au P85 avec un run de 10 % → 30 % et 1 US de feedback par sprint review. Trois sprints ont passé.

1. À la fin de chaque sprint, elle ajoute la vélocité et sa part de run : « 26, dont 6 de run », puis « 24, dont 7 », puis « 25, dont 6 » (E09-REQ-01, E09-REQ-02, E09-REQ-03).
2. Après chaque revue, elle ajoute au backlog les US nées du feedback et coche « vient du feedback » : 2 US au sprint 1 (13 points), 1 au sprint 2 (8 points), 2 au sprint 3 (11 points). Chaque US est rattachée au dernier sprint fini (E09-REQ-05, E09-REQ-06).
3. L'écran montre, à côté des hypothèses : « Run observé : 25 % sur 3 sprints · hypothèse à l'avancement actuel : 16 % » et « Feedback observé : 1,7 US et 10,7 points par sprint review · hypothèse : 1 US, environ 7 points » (E09-REQ-07 à E09-REQ-10).
4. **Moment de valeur.** Elle clique « Reprendre les valeurs observées » : la rampe passe à 20 % → 40 %, le feedback à 1,5 US par sprint. La prévision se recalcule : sprint 9 au P85 au lieu du sprint 8. Les deux paramètres sont signalés modifiés (E09-REQ-12 à E09-REQ-16).
5. Elle exporte le JSON et le PDF ; les hypothèses donnent l'observé, l'ancienne et la nouvelle valeur (E09-REQ-17 à E09-REQ-19).

Résolution : Lina présente une prévision dont les aléas viennent de son équipe, pas de l'ébauche.

### E09-UJ-2 — Un seul sprint, pas encore décisif

Après le premier sprint, Lina voit « Run observé : 23 % sur 1 sprint ». L'écran ajoute : « Observé sur 1 sprint : pas encore décisif, il en faut 2 à 3 pour juger. » Elle garde ses hypothèses (E09-REQ-11).

### E09-UJ-3 — La direction de programme lit l'écart

Dans le PDF, la direction lit, dans les hypothèses, le run et le feedback observés et ce que le PO en a repris. Elle comprend pourquoi la date a bougé (E09-REQ-19).

## Requirements
Saisie
- **E09-REQ-01 — Vélocité = capacité totale :** L'aide de la vélocité doit dire que la vélocité d'un sprint compte les points de projet et les points de run.
- **E09-REQ-02 — Champ de run :** WHEN le PO ajoute un sprint fini depuis l'annonce, l'outil doit proposer un champ facultatif « dont run », en points.
- **E09-REQ-03 — Part de run gardée :** L'outil doit garder la part de run de chaque sprint ajouté, vide quand le PO ne l'a pas saisie.
- **E09-REQ-04 — Run invalide :** IF la part de run est négative, non numérique ou dépasse la vélocité du sprint, THEN l'outil doit la refuser avec sa raison.
- **E09-REQ-05 — Marque de feedback :** WHILE au moins un sprint fini a été ajouté depuis l'annonce, l'outil doit proposer de marquer chaque US « vient du feedback », même présente avant le premier sprint fini (choix du PO du 2026-12-18).
- **E09-REQ-06 — Rattachement :** L'outil doit rattacher chaque US de feedback au dernier sprint fini au moment de son ajout ; une US ajoutée avant le premier sprint fini, au dernier sprint fini au moment où elle est cochée (choix du PO du 2026-12-18).

Observé
- **E09-REQ-07 — Affichage :** WHILE au moins un sprint observé existe, l'écran doit afficher le run et le feedback observés à côté des hypothèses.
- **E09-REQ-08 — Run observé :** L'outil doit diviser la somme des parts de run par la somme des vélocités des sprints qui ont une part de run.
- **E09-REQ-23 — Hors cible à part :** L'écran doit afficher les points des US hors cible réalisées depuis l'annonce, à côté du run et du feedback observés, hors du run observé.
- **E09-REQ-09 — Feedback observé :** L'outil doit calculer le nombre moyen d'US de feedback et leurs points moyens par sprint review depuis l'annonce.
- **E09-REQ-10 — Comparaison :** L'écran doit afficher, à côté de chaque observé, la valeur de l'hypothèse et le nombre de sprints observés.
- **E09-REQ-22 — Après une réannonce :** WHEN le PO réannonce, l'outil doit garder dans l'observé tous les sprints qui ont une part de run.
- **E09-REQ-11 — Pas encore décisif :** WHILE moins de trois sprints sont observés, l'écran doit dire que l'observé n'est pas encore décisif.

Reprendre les valeurs observées
- **E09-REQ-12 — Bouton :** WHILE au moins un sprint observé existe, l'outil doit proposer le bouton « Reprendre les valeurs observées ».
- **E09-REQ-13 — Rampe décalée :** WHEN le PO clique le bouton, l'outil doit ajouter aux deux bornes du run l'écart entre run observé et hypothèse, arrondi au pas du curseur.
- **E09-REQ-14 — Bornes du run :** IF une borne décalée sort de son curseur, THEN l'outil doit la ramener à la borne du curseur et le dire.
- **E09-REQ-15 — Feedback repris :** WHEN le PO clique le bouton, l'outil doit régler le feedback sur le nombre moyen observé, arrondi au pas du curseur, plafonné à 3.
- **E09-REQ-16 — Signalement :** WHEN le PO reprend les valeurs observées, l'écran et chaque export doivent signaler le run et le feedback modifiés (INV-5).

Exports et format
- **E09-REQ-17 — JSON :** L'export JSON doit contenir la part de run de chaque sprint ajouté et la marque de feedback de chaque US.
- **E09-REQ-18 — Conversion :** WHEN l'outil lit un JSON ou un brouillon de version antérieure, il doit le convertir sans part de run ni marque de feedback.
- **E09-REQ-19 — PDF :** Les hypothèses du PDF doivent donner le run et le feedback observés, avec le nombre de sprints observés.
- **E09-REQ-20 — Gauss :** La loi de Gauss ne doit utiliser ni le run observé ni le feedback observé (INV-2).

Mesure
- **E09-REQ-21 (OKR-2) — Écart lisible :** Le PDF doit montrer, pour le run et le feedback, l'hypothèse de l'annonce, l'observé et la valeur d'aujourd'hui.

## Rules, edge cases and failure modes
| Cas | Ce que fait l'outil | REQ |
|---|---|---|
| Part de run plus grande que la vélocité du sprint | Refuse la saisie et dit pourquoi ; rien n'est ajouté | E09-REQ-04 |
| Part de run vide, négative ou non numérique | Vide : sprint sans part de run, hors du run observé. Négative ou texte : refusée, raison affichée | E09-REQ-03, E09-REQ-04 |
| US hors cible réalisée depuis l'annonce | Affichée à part (« Hors cible : 8 points sur 3 sprints »), ni dans le run observé ni reprise par le bouton : ni run ni feedback, faite par nécessité ou avec du temps restant en fin de sprint ; le PO juge (décision du PO du 2026-12-15) | E09-REQ-23 |
| Part de run à 0 | Acceptée : sprint sans run, compté dans le run observé | E09-REQ-03 |
| Sprint fini sans livraison | Hors du run observé (sa capacité n'est pas dans l'historique) ; sa revue compte pour le feedback | E09-REQ-08, E09-REQ-09 |
| Aucun sprint fini depuis l'annonce | Case « vient du feedback » indisponible : aucune revue n'a encore eu lieu | E09-REQ-05 |
| US présente avant le premier sprint fini, cochée ensuite | Rattachée au dernier sprint fini au moment où elle est cochée | E09-REQ-06 |
| US de feedback supprimée ou décochée | Sort du feedback observé | E09-REQ-06 |
| Valeur reprise hors des bornes du curseur | Ramenée à la borne, arrondie au pas du curseur ; l'écran le dit | E09-REQ-14, E09-REQ-15 |
| Aucun sprint observé | Ni observé ni bouton | E09-REQ-07 |
| JSON v6 sans part de run ni marque de feedback | Converti : sprints sans part de run, US non marquées ; aucun observé | E09-REQ-18 |
| Réannonce | L'observé garde tous les sprints qui ont une part de run, depuis la première annonce | E09-REQ-22 |
| Gauss | Inchangée : sans run ni feedback (INV-2) | E09-REQ-20 |

## Instrumentation
| Mesure | Signal | Où | Qui | REQ |
|---|---|---|---|---|
| Écart au P50 (OKR-2 → Bon) | P50 annoncé comparé au sprint de livraison réel, comme pour E07 | PDF et JSON de la Prévision affinée, revue trimestrielle | Direction de programme | E09-REQ-21 |
| Hypothèses plus proches du réel | Hypothèse, observé et valeur reprise du run et du feedback | Hypothèses du PDF | Direction de programme, PO | E09-REQ-19, E09-REQ-21 |

L'outil ne collecte aucune donnée d'usage (INV-12) : la mesure se fait en revue, sur les exports.

## Seams
| Autre côté | Ce qu'E09 en attend ou lui donne | Responsable | Si absent |
|---|---|---|---|
| E07 — Affiner en cours de projet | Annonce, bloc « Sprints depuis l'annonce », US ajoutées pendant l'affinage | E07 | E09 ne peut pas démarrer : il dépend d'E07 livré |
| E03 — Run et sprint reviews | Curseurs de run et de feedback, bornes et pas, moteur inchangé | E03 (livré) | — |
| E05 — Export et réimport | Format Prévision : nouvelle version avec part de run et marque de feedback, conversion | Winston | Pas de story sans le format |
| Winston — `arch-epic` E09 | Format, calcul de l'hypothèse « à l'avancement actuel », décalage de rampe | Winston | — |
| Sally — `ux-epic` E09 | Champ « dont run », case « vient du feedback », bloc d'observé, bouton | Sally | — |

## Changes to the parent
Appliqués au [PRD d'initiative](../../../prd-prevision-de-livraison/prd-prevision-de-livraison.md) le 2026-12-15, avec l'accord du PO :
- Epic map : nouvelle entrée E09 ; ordre de livraison E01, E05, E03, E02, E08, E04, E07, **E09**, E06.
- Capabilities Matrix : E09 ajouté à CAP-4.
- OKR-2 : E09 ajouté aux epics qui le font bouger.
- `tickets.toml` : epic 9, après E07.

À reporter :
- Ticket de l'initiative (tableau des epics, CAP-4, décision datée) : à synchroniser par Sofia (`bmad-agent-po`).
- Contrat UX E07 : la phrase sur un double compte du run est fausse quand la vélocité est la capacité totale ; elle devient un rappel de saisie. Fait dans l'ux-epic E07.
- Architecture : aucun AD remis en cause ; le format Prévision prend une nouvelle version (AD-5), à décrire par Winston dans l'arch-epic E09.

## Chunky story slice map
| Story | Tranche | Parcours |
|---|---|---|
| **S1 — Le PO saisit le réel et le voit** | Champ « dont run », marque de feedback, run et feedback observés à l'écran, avertissement, JSON et conversion | E09-UJ-1 (étapes 1 à 3), E09-UJ-2 |
| **S2 — Le PO reprend l'observé et l'explique** | Bouton, rampe décalée, feedback repris, signalement, PDF | E09-UJ-1 (étapes 4 et 5), E09-UJ-3 |

**Matrice de couverture**

| Élément | Story |
|---|---|
| E09-REQ-01 à E09-REQ-11, E09-REQ-17, E09-REQ-18, E09-REQ-20, E09-REQ-22, E09-REQ-23 | S1 |
| E09-REQ-12 à E09-REQ-16, E09-REQ-19, E09-REQ-21 (OKR-2) | S2 |
| INV-2, INV-7, INV-8, INV-9, INV-10, INV-11 | S1 |
| INV-4, INV-5, INV-6 | S2 |

Aucun élément non couvert.

## Open questions
- **E09-OQ-1 — Observé après une réannonce** : tranchée le 2026-12-15, l'observé garde tous les sprints qui ont une part de run (E09-REQ-22).
- **E09-OQ-2 — Hypothèse de référence** : tranchée le 2026-12-16 par le PO, l'observé est comparé au run estimé à l'avancement actuel, pas à la moyenne de la rampe sur les sprints observés (E09-REQ-10, E09-REQ-13).

