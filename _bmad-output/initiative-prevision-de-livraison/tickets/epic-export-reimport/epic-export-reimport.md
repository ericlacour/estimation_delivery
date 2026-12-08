---
type: epic
title: "Exporter et réimporter une prévision"
parent: initiative-prevision-de-livraison
covers: [E05, CAP-6]
okrs: [OKR-1, OKR-3]
invariants: [INV-6, INV-7, INV-8, INV-9, INV-10, INV-5, INV-12]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md]
companions: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md]
after: [epic-premiere-prevision]
refined: false
risk: medium
---

# Exporter et réimporter une prévision

## Description

Le PO exporte la prévision en PDF pour la direction de programme et en JSON versionné avec la graine ; le réimport du JSON redonne toutes les saisies et les mêmes résultats. Epic E05 de l'[Epic map du PRD](../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#epic-map).

## Outcome

Le PO garde chaque prévision annoncée et la rejoue à l'identique, ce qui rend OKR-1 et OKR-2 mesurables.

## OKRs

Lignes OKR-1, OKR-3 du [ticket de l'initiative](../../initiative-prevision-de-livraison.md#okrs).

## Invariants

INV-6, INV-7, INV-8, INV-9, INV-10, INV-5, INV-12 : voir le [ticket de l'initiative](../../initiative-prevision-de-livraison.md#invariants).

## Done when

- Un JSON exporté puis réimporté redonne les mêmes saisies et les mêmes P50, P85 et probabilités (INV-7, INV-8).
- Un JSON abîmé ou d'une version inconnue est refusé en entier, avec la raison (INV-9).
- Le PDF contient le résultat et toutes les hypothèses (INV-6).

## Boundaries

- Non-goal: sauvegarde côté serveur et partage par lien.
- Touch point: format Prévision v1 — créé par epic-premiere-prevision, versionné ici (AD-5).

## References

- parent — _bmad-output/initiative-prevision-de-livraison/initiative-prevision-de-livraison.md, section Capabilities
- prd — _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, section Epic map
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, section Capability map

## Notes

- Open question: OQ-3 Format JSON — structure, versions à convertir ; avec l'architecte, avant E05.
- Open question: OQ-4 Mise en page du PDF — avec Sally, avant E05.
