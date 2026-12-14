---
type: epic
title: "Affiner une prévision en cours de projet"
parent: initiative-prevision-de-livraison
covers: [E07, CAP-7]
okrs: [OKR-2, OKR-3]
invariants: [INV-1, INV-7, INV-8]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md]
companions: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md]
after: [epic-export-reimport]
refined: false
risk: medium
---

# Affiner une prévision en cours de projet

## Description

À partir d'un JSON réimporté, le PO marque les US réalisées, ajoute la vélocité des sprints finis et compare la nouvelle prévision à l'initiale. Epic E07 de l'[Epic map du PRD](../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#epic-map).

## Outcome

Le PO sait en cours de projet si le délai annoncé tient toujours.

## OKRs

Lignes OKR-2, OKR-3 du [ticket de l'initiative](../../initiative-prevision-de-livraison.md#okrs).

## Invariants

INV-1, INV-7, INV-8 : voir le [ticket de l'initiative](../../initiative-prevision-de-livraison.md#invariants).

## Done when

- Le PO voit la nouvelle prévision à côté de la prévision initiale.
- L'historique de vélocité garde tous les sprints, anciens et nouveaux.

## Boundaries

- Non-goal: plusieurs prévisions initiales comparées en même temps.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/initiative-prevision-de-livraison.md, section Capabilities
- prd — _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, section Epic map
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, section Capability map

## Notes

- Open question: comment E07 garde la prévision initiale pour la comparaison — avec l'architecte, avant E07.
- Decision: 2026-12-14 — la prévision initiale est gardée entière dans le JSON et reste rejouable (saisies, graine et paramètres), pas seulement ses résultats. Conséquence : nouvelle version du format Prévision (v6) avec conversion depuis la v5 (AGENTS.md, AD-5) ; le détail du format revient à Winston (`arch-epic`). Écartée : ne garder que les résultats (P50, P85, chances, date). Choix du PO.
- Decision: 2026-12-14 — E07-OQ-1 : sprints comptés depuis l'annonce (sprints passés + restants) ; l'outil déduit les sprints passés de l'historique de vélocité ; l'échéance reste celle de l'annonce ; l'avancement du run continue, le changement d'équipe est recalé. Écartées : sprints restants seuls, les deux unités, sprints passés saisis par le PO. Choix du PO.
- Decision: 2026-12-14 — E07-OQ-2 : US réalisée gardée dans le tableau, barrée ; démarquage permis ; US livrée en partie non comptée. Choix du PO.
- Decision: 2026-12-14 — E07-OQ-3 : comparaison Monte Carlo seule, côte à côte avec l'écart en tête, sans graphique superposé ; même contenu dans le PDF, sur une page. Choix du PO.
- Decision: 2026-12-14 — E07-OQ-4 : JSON v1 à v5 ouvert sans message de plus ; cible changée pendant l'affinage acceptée, écart de cible affiché. Choix du PO.
- Decision: 2026-12-14 — E07-OQ-5 : la prévision initiale reste la première annonce ; l'action « Réannoncer » la remplace. Choix du PO.
- Decision: 2026-12-14 — E07-OQ-6 : un sprint fini sans rien de livré se saisit comme « fini sans livraison » ; il compte dans les sprints passés, pas dans l'historique de vélocité. Écartées : vélocité 0 acceptée dans l'historique ; ne rien changer. Choix du PO.
- Decision: 2026-12-14 — échéance déjà passée et cible non livrée : l'outil affiche « échéance passée depuis N sprints » à la place des chances ; une prévision au-delà de l'échéance de un ou deux sprints n'a rien de plus que la baisse des chances. Hypothèses du PRD d'epic confirmées (bandes Bon, début de l'affinage, cible livrée, équipe d'après le changement, date d'export). Écarté : 0 % avec « échéance dépassée ». Choix du PO.
