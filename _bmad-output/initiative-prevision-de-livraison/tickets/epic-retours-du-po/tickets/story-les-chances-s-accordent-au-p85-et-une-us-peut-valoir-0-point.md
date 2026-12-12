---
id: 2
type: story
title: "Les chances s'accordent au P85, et une US peut valoir 0 point"
parent: epic-retours-du-po
covers: [E08-REQ-13, E08-REQ-14, E08-REQ-15, E08-REQ-16, E08-REQ-17]
okrs: []
invariants: [INV-1, INV-11]
context: [_bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# Les chances s'accordent au P85, et une US peut valoir 0 point

## Description

Les chances de tenir l'échéance s'arrondissent vers le bas, à l'écran et dans le PDF, pour ne plus afficher « 85 % » avec un P85 au-delà de l'échéance. Le PO colle des US à 0 point, qui ne coûtent rien à faire, sans rejet.

## Requirements

- **E08-REQ-13 — Chances arrondies vers le bas :** L'écran et le PDF doivent arrondir chaque pourcentage de chances à l'entier inférieur.
- **E08-REQ-14 — Chances cohérentes avec le P85 :** IF le P85 dépasse l'échéance, THEN l'outil doit afficher des chances de tenir l'échéance inférieures à 85 %.
- **E08-REQ-15 — US à 0 point :** L'outil doit accepter une US à 0 point.
- **E08-REQ-16 — Points négatifs :** IF une US a des points négatifs, THEN l'outil doit marquer la case en rouge, avec son numéro et la raison.
- **E08-REQ-17 — Cible sans points :** IF la cible compte 0 point au total, THEN l'outil doit afficher un message à la place de la prévision.

## Invariants & Boundaries

- Binding invariants: `INV-1` (jamais une date sans probabilité), `INV-11` (aucune erreur avalée)
- Must not change: le calcul des chances, du P50 et du P85 ; seul leur affichage change.
- Must not change: « < 1 % » pour des chances non nulles sous 1 %.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E08-REQ-13, 14 | Prévision du PO du 2026-12-11 : les Must (79 points), historique 10, 12, 15, 16, 15, 18, 17, 12, 15, 13, 15, 12, échéance 6 | Gauss : 84 % en 6 sprints, P85 7 sprints | Vitest + Playwright |
| E08-REQ-13 | Monte Carlo, 8 496 tirages sur 10 000 dans l'échéance | « 84 % » | Vitest |
| E08-REQ-13 | Mêmes chances dans le PDF | « 84 % » | Vitest |
| E08-REQ-15 | Collage d'une US à 0 point | US valide, comptée dans la cible | Vitest + Playwright |
| E08-REQ-16 | Collage d'une US à −1 point | Case rouge, numéro de l'US et raison | Vitest |
| E08-REQ-17 | Cible dont toutes les US valent 0 point | Message à la place de la prévision | Playwright |

Verify: Ouvrir le JSON du PO du 2026-12-11 : la carte Gauss affiche 84 % de chances en 6 sprints et un P85 de 7 sprints ; coller une US à 0 point : elle est acceptée.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-retours-du-po/epic-retours-du-po.md, section Requirements
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#component-patterns
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md

## Notes

- Mesure du 2026-12-12 : sur la prévision du PO, Gauss donne 84,96 % en 6 sprints, arrondi aujourd'hui à « 85 % », et un P85 de 7 sprints.
- Assumption: une US à 0 point compte comme une US dans la part de la cible qui sert au feedback (E03).
- Assumption: le message d'une cible à 0 point suit celui d'une cible vide ; son texte se décide à la construction.
