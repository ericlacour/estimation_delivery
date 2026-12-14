---
type: epic
title: "Évolution de l'équipe"
parent: initiative-prevision-de-livraison
covers: [E04, CAP-2, CAP-5]
okrs: [OKR-1, OKR-2, OKR-4, OKR-5]
invariants: [INV-1, INV-2, INV-3, INV-4, INV-5, INV-6, INV-7, INV-8, INV-9, INV-10]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, docs/ebauche/prevision-de-livraison.html]
companions: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md]
after: [epic-premiere-prevision]
refined: true
status: done
risk: medium
---

# Évolution de l'équipe

## Description

Le PO indique arrivées et départs, goulot, sprint du changement et montée en compétence ; Monte Carlo en tient compte. Epic E04 de l'[Epic map du PRD](../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#epic-map).

## Outcome

Le PO voit l'effet d'un renfort ou d'un départ sur sa date avant de le décider.

## OKRs

Lignes OKR-1, OKR-2, OKR-4 du [ticket de l'initiative](../../initiative-prevision-de-livraison.md#okrs).

## Invariants

INV-1 à INV-10 : voir le [ticket de l'initiative](../../initiative-prevision-de-livraison.md#invariants).

## Requirements

Saisie de l'équipe
- **E04-REQ-01 — Composition :** L'écran doit faire saisir les développeurs et les testeurs pendant l'historique, puis à venir.
- **E04-REQ-02 — Bornes :** L'outil doit accepter de 1 à 30 développeurs pendant l'historique, de 0 à 30 à venir, et de 0 à 15 testeurs.
- **E04-REQ-03 — Goulot :** L'écran doit faire choisir le goulot de l'historique : équilibré, les testeurs ou les développeurs.
- **E04-REQ-04 — Sprint du changement :** L'écran doit faire choisir le sprint de l'unique changement d'équipe, de 1 à 12.
- **E04-REQ-05 — Équipe inchangée :** SI la composition à venir égale celle de l'historique, ALORS Monte Carlo doit appliquer la vélocité historique telle quelle.
- **E04-REQ-06 — Valeurs par défaut :** L'outil doit proposer 4 développeurs et 1 testeur, avant et après, un goulot équilibré et le sprint 1.

Capacité de l'équipe
- **E04-REQ-07 — Montée en compétence :** Chaque arrivant doit valoir 30 %, 60 % puis 90 % d'un collègue sur ses trois premiers sprints, puis 100 %.
- **E04-REQ-08 — Accompagnement :** Chaque arrivant doit retirer à son rôle 0,2, 0,2 puis 0,1 personne sur ses trois premiers sprints.
- **E04-REQ-09 — Départ :** SI un rôle perd des personnes, ALORS sa capacité doit baisser dès le sprint du changement.
- **E04-REQ-10 — Goulot :** La capacité doit suivre le rôle le plus limitant ; le rôle qui n'était pas le goulot garde une réserve de 25 %.
- **E04-REQ-11 — Capacité plancher :** La capacité d'un sprint ne doit pas descendre sous 5 % de celle de l'historique.
- **E04-REQ-12 — Sans testeur :** SI l'équipe avait des testeurs et n'en a plus, ALORS l'écran doit dire que les développeurs devront tester eux-mêmes.
- **E04-REQ-13 — Incertitude :** Monte Carlo doit faire varier la capacité de ±20 % sur les trois sprints qui suivent le changement, puis de ±10 %.

Prévision
- **E04-REQ-14 — Monte Carlo avec l'équipe :** Le moteur doit multiplier la vélocité tirée par la capacité du sprint, avant d'en retirer le run.
- **E04-REQ-15 — Gauss sans l'équipe :** La loi de Gauss ne doit pas tenir compte du changement d'équipe (INV-2).
- **E04-REQ-16 — Comparaison avec l'équipe :** La comparaison des cibles doit calculer chaque ligne avec le changement d'équipe, comme la cible affichée.
- **E04-REQ-17 — Capacité sprint par sprint :** L'écran doit afficher la capacité par rapport à l'historique : avant le changement, ses trois premiers sprints, puis la suite.
- **E04-REQ-18 — Goulot à venir :** QUAND l'équipe change, l'écran doit dire quel rôle sera le goulot à terme.
- **E04-REQ-19 (OKR-4) — Effet sur le P85 :** QUAND l'équipe change, le bloc des ajouts au P85 doit afficher une ligne « équipe » à côté du run et du feedback.
- **E04-REQ-20 (OKR-5) — Temps de réponse :** La CI doit échouer si un calcul avec changement d'équipe dépasse les seuils de E03-REQ-27.

Hypothèses, export et aide
- **E04-REQ-21 — Hypothèses :** Les hypothèses de l'écran et du PDF doivent citer la composition, le goulot et le sprint du changement (INV-6).
- **E04-REQ-22 — Format v5 :** L'export JSON doit enregistrer l'équipe dans une nouvelle version du format (INV-8).
- **E04-REQ-23 — Ancien JSON :** QUAND le PO ouvre un JSON ou un brouillon v4, l'outil doit le convertir avec une équipe inchangée et les mêmes chiffres (INV-7, INV-10).
- **E04-REQ-24 — JSON hors bornes :** SI un JSON porte une équipe hors bornes, ALORS l'outil doit refuser tout le fichier et dire pourquoi (INV-9).
- **E04-REQ-25 — Brouillon :** QUAND la page se recharge, l'outil doit restituer l'équipe saisie.
- **E04-REQ-26 — PDF :** QUAND l'équipe change, le PDF doit montrer la capacité sprint par sprint et le P85 avec et sans le changement.
- **E04-REQ-27 — Aide :** L'aide doit afficher l'encadré « Et si l'équipe change ? », avec les paramètres lus dans le modèle et l'exemple chiffré.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Indiquer un changement d'équipe et lire une prévision Monte Carlo qui en tient compte ; exporter et rouvrir le JSON v5 | E04-REQ-01 à 16, 20, 22 à 25 | INV-2, INV-3, INV-4, INV-7, INV-8, INV-9, INV-10 | OKR-1, OKR-2, OKR-5 |
| **S2** | Voir la capacité sprint par sprint, le goulot à venir et le P85 avec et sans le changement, à l'écran, dans le PDF et dans l'aide | E04-REQ-17 à 19, 21, 26, 27 | INV-1, INV-4, INV-5, INV-6 | OKR-4 |

## Done when

- L'écran montre la capacité sprint par sprint et le P85 avec et sans le changement d'équipe.
- Un développeur qui arrive dans une équipe de 4 développeurs et 1 testeur, dont les développeurs étaient le goulot, donne une capacité de 100 %, 102 %, 110 %, 120 %, puis 125 %.
- Avec un changement d'équipe, le P85 Monte Carlo bouge et Gauss ne bouge pas (INV-2).
- Un JSON v4 s'ouvre avec une équipe inchangée et les mêmes P50, P85 et probabilités qu'avant (INV-7, INV-10).
- Un JSON v5 exporté puis réimporté redonne la même équipe et les mêmes chiffres (INV-8).
- Le test de performance de la CI passe sous les seuils de E03-REQ-27, avec un changement d'équipe.

## Boundaries

- Non-goal: évolution de l'équipe dans Gauss (INV-2).
- Non-goal: modifier à l'écran la rampe, l'accompagnement, la réserve ou l'incertitude (« plus tard » dans le PRD) ; INV-5 reste sans paramètre modifié.
- Non-goal: d'autres rôles que développeurs et testeurs.
- Non-goal: plusieurs changements d'équipe successifs ; un seul changement par prévision.
- Touch point: format Prévision (`contract/forecast.schema.json`) — passe en v5 ; owner: epic-export-reimport (AD-5).

## References

- parent — _bmad-output/initiative-prevision-de-livraison/initiative-prevision-de-livraison.md, section Capabilities
- prd — _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, sections Epic map, Journeys (UJ-1, UJ-2)
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, section Capability map (AD-4, AD-5, AD-6, AD-11)
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md (aide, « Et si l'équipe change ? »)
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md (fenêtre d'aide)
- ébauche — docs/ebauche/prevision-de-livraison.html, fonctions readTeam et simulate (règles de calcul)

## Notes

- Decision: 2026-12-08 — l'aide « Comment ça marche ? » reçoit l'encadré « Et si l'équipe change ? » (EXPERIENCE.md, esquisse de l'écran principal) : arrivée, départ, goulot, incertitude et un exemple chiffré. Il entre avec cet epic.
- Decision: 2026-12-13 — OQ-6 tranchée pour E04 : E04 complet (arrivées et départs, goulot, sprint du changement, montée en compétence), et l'écran montre le P85 avec et sans le changement, pour comparer à la marge habituelle comme pour E03. Écartées : E04 réduit à un coefficient de capacité, E04 reporté derrière E06 et E07, E04 retiré. Choix du PO.
- Decision: 2026-12-13 — pas de PRD d'epic ni de passage par Winston : l'ébauche fixe les règles du calcul, EXPERIENCE.md l'aide, AGENTS.md la règle de `schemaVersion`.
- Parked: OKR-1 — calibration du P85, mesurée hors de l'outil à la revue trimestrielle (UJ-3) ; E04 la sert par un modèle d'équipe plus juste, sans exigence propre.
- Parked: OKR-2 — écart au P50, même relevé que OKR-1 ; E04 le sert de la même façon.
- Assumption: les règles de calcul sont celles de l'ébauche (`readTeam`, `simulate`) : capacité par rôle rapportée à l'historique, plancher de 5 %, incertitude tirée avec le générateur à graine.
- Assumption: la composition de l'équipe est une saisie du PO, pas un paramètre du modèle : la changer ne signale rien au titre d'INV-5. Rampe, accompagnement, réserve de 25 %, incertitude et plancher sont définis une fois dans `model`.
- Assumption: E04-REQ-19 porte sur la cible affichée seulement, comme les ajouts du run et du feedback (décision E03 du 2026-12-11).
- Decision: 2026-12-13 — un seul changement d'équipe par prévision, comme l'ébauche. Écartés : plusieurs changements successifs. Choix du PO.
- Decision: 2026-12-13 — l'effet de l'équipe sur le P85 est une ligne de plus dans le bloc des ajouts du run et du feedback, dont la ligne « ensemble » compte aussi l'équipe. Écarté : un bloc à part. Choix du PO.
- Decision: 2026-12-13 — découpe en deux stories dans un seul couloir de code (S1 puis S2), comme E03 : toutes deux touchent `engine`, `model`, `forecast` et `ui`.
- Decision: 2026-12-14 — epic clos à la demande du PO, après la rétrospective ([epic-evolution-equipe-retrospective.md](epic-evolution-equipe-retrospective.md), verdict accepted-with-open-items validé par le PO). Stories 4.1 et 4.2 fusionnées (PR #39, #40), retours du PO (PR #41), rétrospective et specs (PR #42). Points ouverts suivis dans la rétrospective : leçon de mise en page à porter dans AGENTS.md, extraction du bloc de l'équipe de `velocity-card` reportée.
