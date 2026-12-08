---
type: epic
title: "Run et sprint reviews"
parent: initiative-prevision-de-livraison
covers: [E03, CAP-2, CAP-4]
okrs: [OKR-1, OKR-2, OKR-4]
invariants: [INV-1, INV-2, INV-3, INV-4, INV-5]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md]
companions: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md]
after: [epic-premiere-prevision]
refined: false
risk: medium
---

# Run et sprint reviews

## Description

Monte Carlo intègre le run (début et fin de projet) et les US de feedback des sprint reviews qui entrent dans la cible livrée. Epic E03 de l'[Epic map du PRD](../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#epic-map).

## Outcome

Le PO voit l'effet du run et du feedback sur sa date, et combien de points le feedback ajoute.

## OKRs

Lignes OKR-1, OKR-2, OKR-4 du [ticket de l'initiative](../../initiative-prevision-de-livraison.md#okrs).

## Invariants

INV-1, INV-2, INV-3, INV-4, INV-5 : voir le [ticket de l'initiative](../../initiative-prevision-de-livraison.md#invariants).

## Done when

- Avec du run ou du feedback, Monte Carlo s'écarte de Gauss, et l'écran montre les points ajoutés par le feedback.
- Le tirage de Poisson utilise les seuils exp(-λ) précalculés (AD-1).

## Boundaries

- Non-goal: run et feedback dans la loi de Gauss (INV-2).

## References

- parent — _bmad-output/initiative-prevision-de-livraison/initiative-prevision-de-livraison.md, section Capabilities
- prd — _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, section Epic map
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, section Capability map

## Notes

- Open question: OQ-6 Valeur de E03 face à la marge de sécurité habituelle — le PO, avant E03.
