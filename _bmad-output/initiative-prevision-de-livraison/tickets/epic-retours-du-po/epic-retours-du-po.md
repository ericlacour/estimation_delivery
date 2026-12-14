---
type: epic
title: "Retours du PO"
parent: initiative-prevision-de-livraison
covers: [CAP-1, CAP-2, CAP-3, CAP-4]
okrs: [OKR-4]
invariants: [INV-1, INV-6, INV-7, INV-8, INV-9, INV-10, INV-11]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md]
companions: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md]
after: [epic-run-et-sprint-reviews]
refined: true
status: done
risk: high
---

# Retours du PO

## Description

Corrige ce que le PO a relevé en utilisant l'outil après E03 : des chances affichées qui contredisent le P85, des US à 0 point refusées, des techniques de priorisation qui ne collent pas à Jira, une échéance peu visible sur le graphique et deux jauges pour un seul run. Les retours datent du 2026-12-12.

## Outcome

Le PO priorise comme dans Jira, colle tout son backlog sans rejet, et lit une prévision dont les chiffres et le graphique ne se contredisent pas.

## OKRs

Ligne OKR-4 du [ticket de l'initiative](../../initiative-prevision-de-livraison.md#okrs).

## Invariants

INV-1, INV-6, INV-7, INV-8, INV-9, INV-10 et INV-11 : voir le [ticket de l'initiative](../../initiative-prevision-de-livraison.md#invariants).

## Requirements

Techniques de priorisation

- **E08-REQ-01 — Trois techniques :** L'outil doit proposer trois techniques de priorisation : MoSCoW, Prio Jira et Points Jira.
- **E08-REQ-02 — Priorités Jira :** WHEN le PO choisit Prio Jira, l'outil doit accepter les priorités Critique, Haute, Moyenne, Faible et Mineure.
- **E08-REQ-03 — Saisie Jira tolérante :** L'outil doit reconnaître une priorité Jira sans tenir compte des majuscules ni des accents.
- **E08-REQ-04 — Priorité Jira inconnue :** IF une US porte une autre priorité en Prio Jira, THEN l'outil doit la marquer comme priorité non reconnue, avec son numéro et la raison.
- **E08-REQ-05 — Cibles Jira cumulées :** WHEN le PO choisit Prio Jira, l'outil doit proposer cinq cibles cumulées : Critique, jusqu'à Haute, jusqu'à Moyenne, jusqu'à Faible, tout le backlog.
- **E08-REQ-06 (OKR-4) — Comparaison Jira :** WHEN le PO choisit Prio Jira, la comparaison des cibles doit montrer ces cinq cibles.
- **E08-REQ-07 — Points Jira :** L'outil doit nommer « Points Jira » la technique des notes de 1 à 100, avec les mêmes cibles qu'avant.
- **E08-REQ-08 — Format v4 :** L'export JSON doit enregistrer la technique Prio Jira et ses priorités dans une nouvelle version du format.
- **E08-REQ-09 — Ancien MVP converti :** WHEN le PO ouvre un JSON ou un brouillon en MVP, l'outil doit convertir « Oui » en Must et « Non » en Won't.
- **E08-REQ-10 — Cible MVP convertie :** WHEN l'outil convertit un fichier en MVP, il doit remplacer la cible MVP par « Les Must ».
- **E08-REQ-11 — Conversion signalée :** WHEN l'outil convertit un fichier en MVP, il doit afficher un message qui le dit.
- **E08-REQ-12 — Ancienne Note :** WHEN le PO ouvre un JSON ou un brouillon en Note, l'outil doit l'ouvrir en Points Jira, avec les mêmes notes.

Chances et points

- **E08-REQ-13 — Chances arrondies vers le bas :** L'écran et le PDF doivent arrondir chaque pourcentage de chances à l'entier inférieur.
- **E08-REQ-14 — Chances cohérentes avec le P85 :** IF le P85 dépasse l'échéance, THEN l'outil doit afficher des chances de tenir l'échéance inférieures à 85 %.
- **E08-REQ-15 — US à 0 point :** L'outil doit accepter une US à 0 point.
- **E08-REQ-16 — Points négatifs :** IF une US a des points négatifs, THEN l'outil doit marquer la case en rouge, avec son numéro et la raison.
- **E08-REQ-17 — Cible sans points :** IF la cible compte 0 point au total, THEN l'outil doit afficher un message à la place de la prévision.

Graphique et run

- **E08-REQ-18 — Échéance visible :** Le graphique de l'écran et du PDF doit dessiner l'échéance d'un trait plus épais, avec une étiquette en gras.
- **E08-REQ-19 — Jauge unique du run :** L'écran doit régler le run sur une seule jauge de 0 à 60 %, avec deux poignées Début et Fin.
- **E08-REQ-20 — Bornes du run :** La jauge doit limiter la poignée Début à 30 %.
- **E08-REQ-21 — Poignées croisées :** La jauge doit laisser la poignée Début passer devant la poignée Fin.
- **E08-REQ-22 — Jauge au clavier :** Chaque poignée doit se régler au clavier, par pas de 5 %, et porter son propre nom lu par les lecteurs d'écran.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Prioriser en MoSCoW, Prio Jira ou Points Jira, comparer les cibles, exporter et rouvrir les anciens fichiers | E08-REQ-01 à 12 | INV-6, INV-7, INV-8, INV-9, INV-10, INV-11 | OKR-4 |
| **S2** | Lire des chances qui collent au P85 et chiffrer des US à 0 point | E08-REQ-13 à 17 | INV-1, INV-11 | — |
| **S3** | Repérer l'échéance sur le graphique et régler le run d'une seule jauge | E08-REQ-18 à 22 | INV-1 | — |

## Done when

- Un backlog collé en Prio Jira donne cinq cibles cumulées, comparées à l'écran et dans le PDF.
- Un JSON v3 en MVP s'ouvre en MoSCoW, avec les mêmes P50, P85 et probabilités qu'avant, et un message signale la conversion (INV-7, INV-10).
- Sur la prévision du PO du 2026-12-11 (les Must, 79 points), Gauss affiche 84 % de chances en 6 sprints et un P85 de 7 sprints.
- Une US à 0 point est acceptée ; une US à −1 point est marquée en rouge (INV-11).
- Le trait de l'échéance ressort sur le graphique de l'écran et du PDF, et une seule jauge règle le run au départ et en fin de projet.
- Le test de performance de la CI passe toujours sous les seuils de E03-REQ-27, en Points Jira.

## Boundaries

- Non-goal: import d'un fichier CSV ou d'un export Jira (E06) ; cet epic ne change que le backlog collé.
- Non-goal: correspondance entre les priorités Jira et MoSCoW (OQ-5, E06).
- Non-goal: changer le calcul des chances, du P50 ou du P85 ; seul leur affichage change.
- Touch point: priorités Jira — reprises par l'import Jira ; owner: epic-import-backlog.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/initiative-prevision-de-livraison.md, section Capabilities
- prd — _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, sections Shared nouns and seams, Journeys
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md (AD-3, AD-5, AD-6, AD-9)
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#component-patterns

## Notes

- Decision: 2026-12-12 — trois techniques : MoSCoW, Prio Jira (Critique, Haute, Moyenne, Faible, Mineure) et Prio Points (l'ancienne Note de 1 à 100, renommée). MVP est retiré. Choix du PO.
- Decision: 2026-12-12 — cibles Prio Jira cumulées, comme MoSCoW. Choix du PO.
- Decision: 2026-12-12 — un JSON ou un brouillon en MVP est converti en MoSCoW (« Oui » → Must, « Non » → Won't, cible MVP → Les Must), avec un message. Choix du PO.
- Decision: 2026-12-12 — priorités Jira acceptées : les cinq libellés français, sans tenir compte des majuscules ni des accents ; pas de noms anglais. Choix du PO.
- Decision: 2026-12-12 — chances arrondies vers le bas : 84,96 % s'affiche « 84 % », pour qu'un pourcentage affiché d'au moins 85 % veuille toujours dire un P85 au plus égal à l'échéance. Choix du PO.
- Decision: 2026-12-12 — une seule jauge du run, poignées Début et Fin, qui peuvent se croiser (run qui baisse, comme aujourd'hui). Choix du PO.
- Decision: 2026-12-12 — découpe en trois stories : S1 (techniques, la plus risquée : format v4), puis S2 (même couloir : validation du backlog), S3 en parallèle (graphique et carte vélocité). Pas de passage par Sally : DESIGN.md et la charte suffisent. Choix du PO.
- Decision: 2026-12-12 — cet epic passe avant les epics E04, E06 et E07. Choix du PO.
- Source conflict: le PRD (Shared nouns and seams, « Technique de priorisation », UJ-1 « Annoncer la date du MVP ») et E01-REQ-09 à 11 citent MVP et Note ; le PO les remplace par Prio Jira et Prio Points le 2026-12-12. Mise à jour du PRD à faire par John (`bmad-agent-pm`).
- Source conflict: E01-REQ-03 refuse les points non positifs ; E08-REQ-15 accepte 0 point (décision du PO du 2026-12-12).
- Assumption: une US à 0 point compte comme une US dans la part de la cible qui sert au feedback (E03).
- Assumption: une cible à 0 point affiche un message comme une cible vide, sans prévision.
- Decision: 2026-12-13 — trait de l'échéance validé sur l'écran par le PO (E08-REQ-18).
- Decision: 2026-12-13 — Source conflict sur le PRD résolu : le PRD 1.7.0 (PR #32) cite MoSCoW, Prio Jira et Prio Points, les US à 0 point et E08 dans l'Epic map.
- Decision: 2026-12-13 — Source conflicts sur E01 résolus : E01-REQ-03 (points négatifs seulement), 09, 11 et 12 (MoSCoW, Prio Jira, Prio Points) réécrites (PR #34).
- Decision: 2026-12-13 — epic clos à la demande du PO, sans rétrospective. Stories 8.1, 8.2 et 8.3 fusionnées (PR #29, #30, #31), CI verte ; Done when vérifié par leurs tests et par la validation du PO.
- Decision: 2026-12-14 — « Prio Points » renommée « Points Jira » : les techniques sont MoSCoW, Prio Jira et Points Jira. L'identifiant `note` du format Prévision ne change pas. Livré par la PR #41 (`c56edb3`) ; exigences, PRD 1.9.0 et tickets mis à jour le même jour. Les décisions datées gardent l'ancien nom. Choix du PO.
