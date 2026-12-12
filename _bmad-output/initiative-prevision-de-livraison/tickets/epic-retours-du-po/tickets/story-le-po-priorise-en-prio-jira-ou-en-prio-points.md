---
id: 1
type: story
title: "Le PO priorise en Prio Jira ou en Prio Points"
parent: epic-retours-du-po
covers: [E08-REQ-01, E08-REQ-02, E08-REQ-03, E08-REQ-04, E08-REQ-05, E08-REQ-06, E08-REQ-07, E08-REQ-08, E08-REQ-09, E08-REQ-10, E08-REQ-11, E08-REQ-12]
okrs: [OKR-4]
invariants: [INV-6, INV-7, INV-8, INV-9, INV-10, INV-11]
context: [_bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, contract/forecast.schema.json, _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md]
after: [epic-run-et-sprint-reviews]
refined: true
hitl: false
risk: high
---

# Le PO priorise en Prio Jira ou en Prio Points

## Description

Le PO choisit MoSCoW, Prio Jira ou Prio Points, comme dans ses outils ; Prio Jira donne cinq cibles cumulées, comparées à l'écran et dans le PDF. Les fichiers enregistrés en MVP ou en Note s'ouvrent sans perte, convertis.

## Requirements

- **E08-REQ-01 — Trois techniques :** L'outil doit proposer trois techniques de priorisation : MoSCoW, Prio Jira et Prio Points.
- **E08-REQ-02 — Priorités Jira :** WHEN le PO choisit Prio Jira, l'outil doit accepter les priorités Critique, Haute, Moyenne, Faible et Mineure.
- **E08-REQ-03 — Saisie Jira tolérante :** L'outil doit reconnaître une priorité Jira sans tenir compte des majuscules ni des accents.
- **E08-REQ-04 — Priorité Jira inconnue :** IF une US porte une autre priorité en Prio Jira, THEN l'outil doit la marquer comme priorité non reconnue, avec son numéro et la raison.
- **E08-REQ-05 — Cibles Jira cumulées :** WHEN le PO choisit Prio Jira, l'outil doit proposer cinq cibles cumulées : Critique, jusqu'à Haute, jusqu'à Moyenne, jusqu'à Faible, tout le backlog.
- **E08-REQ-06 (OKR-4) — Comparaison Jira :** WHEN le PO choisit Prio Jira, la comparaison des cibles doit montrer ces cinq cibles.
- **E08-REQ-07 — Prio Points :** L'outil doit nommer « Prio Points » la technique des notes de 1 à 100, avec les mêmes cibles qu'avant.
- **E08-REQ-08 — Format v4 :** L'export JSON doit enregistrer la technique Prio Jira et ses priorités dans une nouvelle version du format.
- **E08-REQ-09 — Ancien MVP converti :** WHEN le PO ouvre un JSON ou un brouillon en MVP, l'outil doit convertir « Oui » en Must et « Non » en Won't.
- **E08-REQ-10 — Cible MVP convertie :** WHEN l'outil convertit un fichier en MVP, il doit remplacer la cible MVP par « Les Must ».
- **E08-REQ-11 — Conversion signalée :** WHEN l'outil convertit un fichier en MVP, il doit afficher un message qui le dit.
- **E08-REQ-12 — Ancienne Note :** WHEN le PO ouvre un JSON ou un brouillon en Note, l'outil doit l'ouvrir en Prio Points, avec les mêmes notes.

## Invariants & Boundaries

- Binding invariants: `INV-6` (hypothèses jointes), `INV-7` (prévision rejouable), `INV-8` (aller-retour sans perte), `INV-9` (format versionné), `INV-10` (conversion des anciennes versions), `INV-11` (aucune erreur avalée)
- Must not change: les P50, P85 et probabilités d'une prévision MoSCoW ou Note existante, une fois rouverte.
- Must not change: le test de performance (E03-REQ-27), qui reste en Prio Points avec cinq cibles.
- Hors story : l'import CSV ou Jira (E06), la correspondance Jira → MoSCoW (OQ-5).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E08-REQ-01 | Sélecteur de technique | MoSCoW, Prio Jira, Prio Points ; pas de MVP ni de Note | Playwright |
| E08-REQ-02, 03 | Collage « critique », « HAUTE », « Moyenne », « faible », « Mineure » | Cinq US valides | Vitest |
| E08-REQ-04 | Collage « Bloquante » en Prio Jira | Case rouge, numéro de l'US et raison | Vitest + Playwright |
| E08-REQ-05, 06 | Backlog Prio Jira | Cinq cibles cumulées, cinq lignes de comparaison | Playwright |
| E08-REQ-07 | Backlog en notes de 1 à 100 | Technique « Prio Points », mêmes cibles et chiffres qu'en Note | Vitest |
| E08-REQ-08 | Export puis réimport en Prio Jira | Mêmes saisies et chiffres, nouvelle version du format | Vitest + Playwright |
| E08-REQ-09, 10, 11 | JSON v3 en MVP, cible MVP | Ouvert en MoSCoW, cible « Les Must », mêmes P50 et P85, message | Vitest + Playwright |
| E08-REQ-09 | Brouillon en MVP | Même conversion | Vitest |
| E08-REQ-12 | JSON v3 en Note | Ouvert en Prio Points, mêmes notes et chiffres | Vitest |
| INV-9 | JSON v4 avec une priorité Jira inconnue | Fichier refusé, raison | Vitest |

Verify: Avec `npm run preview`, coller un backlog en Prio Jira : cinq cibles cumulées s'affichent et se comparent ; un JSON v3 en MVP s'ouvre en MoSCoW avec les mêmes chiffres et un message.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-retours-du-po/epic-retours-du-po.md, section Requirements
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#component-patterns
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md (AD-5, AD-9)
- contract — contract/forecast.schema.json
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md (encadré des hypothèses)

## Notes

- La conversion d'un MVP garde les mêmes US dans la cible : P50, P85 et probabilités restent identiques (INV-7).
- Contrôle au-delà des critères (risque élevé) : rouvrir les exemples v1, v2 et v3 de `contract/examples/` et comparer leurs chiffres avant et après.
- Assumption: le message de conversion s'affiche comme les autres messages d'import (EXPERIENCE.md) ; son texte se décide à la construction.
