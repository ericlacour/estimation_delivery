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
- Open question: OQ-7 Tenir l'annonce en réduisant le périmètre (US sorties de la cible, feedback gelé) — le PO, avec la direction de programme, avant E07. Esquisse : `ux-system-prevision-de-livraison/esquisses/suivi-en-cours.html`.
