---
type: epic
title: "Exporter et réimporter une prévision"
parent: initiative-prevision-de-livraison
covers: [E05, CAP-6]
okrs: [OKR-1, OKR-3]
invariants: [INV-6, INV-7, INV-8, INV-9, INV-10, INV-5, INV-12]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-premiere-prevision/epic-premiere-prevision-retrospective.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-comparaison-gauss/epic-comparaison-gauss-retrospective.md]
companions: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, contract/forecast.schema.json, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md]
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

## Requirements

Export JSON
- **E05-REQ-01 — Export JSON :** QUAND le PO choisit d'exporter en JSON, l'outil doit enregistrer sur son poste un fichier contenant la Prévision en cours, au format courant.
- **E05-REQ-02 — Hypothèses jointes (INV-6) :** Le fichier JSON doit contenir les saisies, la graine, le nombre de tirages et la date de l'export.
- **E05-REQ-03 — Sur le poste (INV-12) :** L'outil doit exporter et importer les fichiers sans aucun appel réseau.

Réimport JSON
- **E05-REQ-04 — Import :** QUAND le PO choisit « Importer un JSON » puis un fichier valide, l'outil doit remplacer la Prévision en cours par celle du fichier.
- **E05-REQ-05 — Confirmation :** SI la Prévision en cours n'est pas vide, ALORS l'outil doit demander « Remplacer la prévision en cours ? » avant l'import, avec « Remplacer » ou « Annuler ».
- **E05-REQ-06 — Aller-retour sans perte (INV-8) :** QUAND le PO réimporte un JSON exporté, l'outil doit restituer toutes ses saisies et tous ses réglages à l'identique.
- **E05-REQ-07 (OKR-1) — Prévision rejouable (INV-7) :** QUAND le PO réimporte un JSON exporté, l'outil doit afficher les mêmes P50, P85 et probabilités, Monte Carlo et Gauss, qu'à l'export.
- **E05-REQ-08 — Refus du fichier (INV-9) :** SI le fichier est illisible, hors schéma ou de version inconnue, ALORS l'outil doit le refuser entier, sans rien changer, avec la raison.
- **E05-REQ-09 — Version plus récente :** SI le fichier vient d'une version plus récente de l'outil, ALORS la raison du refus doit le dire.
- **E05-REQ-10 — Conversion (INV-10) :** QUAND le PO importe un JSON d'une version antérieure prise en charge, l'outil doit le convertir au format courant.

Brouillon local
- **E05-REQ-11 — Même lecture :** L'outil doit lire le brouillon local avec la même validation et les mêmes conversions que l'import (AD-5).
- **E05-REQ-12 — Brouillon plus récent gardé :** SI le brouillon local vient d'une version plus récente de l'outil, ALORS l'outil doit le garder, démarrer vide et prévenir le PO.
- **E05-REQ-13 — Brouillon plus récent remplacé :** QUAND le PO fait sa première saisie après cet avertissement, l'outil doit remplacer le brouillon de version plus récente.
- **E05-REQ-14 — Rappel de l'export :** La confirmation de « Nouvelle prévision » doit dire « Exportez-la en JSON si vous voulez la garder. »

Export PDF : exigences à écrire après OQ-4 (Sally) et le choix de la technique (Winston).

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Exporter la prévision en JSON puis la réimporter à l'identique, ou voir le fichier refusé avec sa raison | E05-REQ-01 à 10 | INV-6, INV-7, INV-8, INV-9, INV-10, INV-12 | OKR-1 |
| **S2** | Retrouver un brouillon lu comme un import, gardé s'il vient d'une version plus récente, et le rappel d'exporter avant d'effacer | E05-REQ-11 à 14 | INV-9, INV-10, INV-12 | OKR-1 |
| **S3** | Exporter le PDF pour la direction de programme (à affiner après OQ-4) | à écrire | INV-5, INV-6, INV-12 | OKR-3 |

## Done when

- Un JSON exporté puis réimporté redonne les mêmes saisies et les mêmes P50, P85 et probabilités (INV-7, INV-8).
- Un JSON abîmé ou d'une version inconnue est refusé en entier, avec la raison (INV-9).
- Le PDF contient le résultat et toutes les hypothèses (INV-6).
- Un fichier exporté avant le passage du format en version 2 se réimporte et redonne les mêmes résultats (INV-10).
- Sur le site Render, l'export puis le réimport de l'exemple redonnent les mêmes P50, P85 et probabilités (INV-7).

## Boundaries

- Non-goal: sauvegarde côté serveur et partage par lien.
- Touch point: format Prévision v1 — créé par epic-premiere-prevision, versionné ici (AD-5).
- Touch point: `ForecastStore.load` — créé par le découpage AD-11, il reçoit la Prévision réimportée, déjà validée et convertie.
- Non-goal: avertir quand un autre onglet modifie le brouillon (R11 de la rétrospective E01).

## References

- parent — _bmad-output/initiative-prevision-de-livraison/initiative-prevision-de-livraison.md, section Capabilities
- prd — _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, section Epic map
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, AD-2, AD-5, AD-6, AD-11, section Capability map
- contract — contract/forecast.schema.json et contract/examples/
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, bandeau et State Patterns
- retrospective — epic-premiere-prevision-retrospective.md (R4, D2) et epic-comparaison-gauss-retrospective.md (R10, D2)

## Notes

- Decision: 2026-12-10 — OQ-3 réglée par AD-5 et `contract/forecast.schema.json` : pas de PRD d'epic ni de passage par Winston pour la partie JSON. Choix du PO.
- Decision: 2026-12-10 — affiner et découper la partie JSON maintenant ; le PDF attend OQ-4 (Sally) et le choix de sa technique (Winston). Choix du PO.
- Decision: 2026-12-10 — un import sur une prévision non vide demande confirmation (« Remplacer la prévision en cours ? »). Choix du PO.
- Decision: 2026-12-10 — un brouillon de version plus récente est gardé, l'outil démarre vide et prévient le PO ; la première saisie le remplace (D2 de la rétrospective E01). Choix du PO.
- Decision: 2026-12-10 — découpe en trois stories : S1 (aller-retour JSON, le chemin le plus risqué : INV-7 à INV-10), S2 (brouillon), S3 (PDF, mince jusqu'à OQ-4). S1 et S2 touchent `model` et le store : un seul couloir, S1 puis S2.
- Decision: 2026-12-10 — (hypothèse confirmée par le PO) la date de l'export et le nombre de tirages entrent au format Prévision en version 2, avec une conversion depuis la version 1 ; c'est ce qui rend INV-10 vérifiable dès cet epic.
- Decision: 2026-12-10 — (hypothèse confirmée par le PO) le fichier s'appelle `prevision-AAAA-MM-JJ.json`, d'après la date de l'export.
- Decision: 2026-12-10 — (hypothèse confirmée par le PO) « Exporter » ouvre le choix entre PDF et JSON ; tant que S3 n'est pas livrée, il n'exporte que le JSON.
- Decision: 2026-12-10 — (hypothèse confirmée par le PO) le réimport passe par la même validation des saisies que l'écran, donc le moteur reçoit des entrées déjà contrôlées ; D2 de la rétrospective E02 (contrôles de `computeGauss`) est clos sans changement du moteur.
- Parked: OKR-3 (remplacement de l'Excel) n'a pas encore d'exigence : il passera par le PDF de S3, écrit après OQ-4.
- Open question: OQ-4 Contenu et mise en page du PDF — avec Sally, avant S3.
- Open question: technique du PDF (impression du navigateur ou bibliothèque intégrée au build) — avec Winston, avant S3.
