---
type: epic
title: "Importer le backlog (CSV et export Jira)"
parent: initiative-prevision-de-livraison
covers: [E06, CAP-1]
okrs: [OKR-3]
invariants: [INV-11]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md]
companions: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md]
after: [epic-premiere-prevision]
refined: false
risk: medium
---

# Importer le backlog (CSV et export Jira)

## Description

Le PO importe un fichier CSV ou un export Jira, en plus du copier-coller, par le même validateur (AD-9). Epic E06 de l'[Epic map du PRD](../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#epic-map).

## Outcome

Le PO charge son backlog sans retouche manuelle depuis l'outil de son équipe.

## OKRs

Lignes OKR-3 du [ticket de l'initiative](../../initiative-prevision-de-livraison.md#okrs).

## Invariants

INV-11 : voir le [ticket de l'initiative](../../initiative-prevision-de-livraison.md#invariants).

## Done when

- Un export Jira de l'équipe donne le même backlog que son copier-coller Excel.
- Chaque ligne invalide du fichier est montrée avec sa raison (INV-11).

## Boundaries

- Touch point: validateur commun du backlog — créé par epic-premiere-prevision (AD-9).

## References

- parent — _bmad-output/initiative-prevision-de-livraison/initiative-prevision-de-livraison.md, section Capabilities
- prd — _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, section Epic map
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, section Capability map

## Notes

- Open question: OQ-5 Correspondance entre la priorité Jira et MoSCoW, MVP ou note — avant E06.
- Decision: 2026-12-14 — epic placé en dernier, après E07 : le sujet Jira n'est pas encore d'actualité. Choix du PO.
- Open question: quelles règles de confidentialité et de sécurité s'appliquent à un export Jira chargé dans l'outil (contenu des US, données personnelles) — à investiguer avant de raffiner l'epic.
