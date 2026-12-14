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
- Open question: comptage des sprints entre la prévision initiale et la nouvelle (depuis le début du projet ou restants), devenir de l'échéance ; devenir d'une US réalisée (sortie de la cible ou barrée, démarquage, US partielle) ; contenu de la comparaison (Monte Carlo seul ou avec Gauss, forme, PDF) ; cas limites (JSON d'une version antérieure, cible changée) — confié à John (`bmad-agent-pm`, `prd-epic`) le 2026-12-14.
