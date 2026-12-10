---
id: 1
type: story
title: "Le PO exporte sa prévision en JSON et la réimporte à l'identique"
parent: epic-export-reimport
covers: [E05-REQ-01, E05-REQ-02, E05-REQ-03, E05-REQ-04, E05-REQ-05, E05-REQ-06, E05-REQ-07, E05-REQ-08, E05-REQ-09, E05-REQ-10]
okrs: [OKR-1]
invariants: [INV-6, INV-7, INV-8, INV-9, INV-10, INV-12]
context: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, contract/forecast.schema.json, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html]
after: [epic-premiere-prevision]
refined: true
hitl: false
risk: high
---

# Le PO exporte sa prévision en JSON et la réimporte à l'identique

## Description

Le PO exporte la prévision en cours dans un fichier JSON daté, puis la réimporte et retrouve les mêmes saisies et les mêmes résultats. Un fichier abîmé ou d'une version inconnue est refusé avec sa raison. C'est la preuve que chaque prévision annoncée est rejouable (OKR-1).

## Requirements

Export
- **E05-REQ-01 — Bouton :** Le bandeau doit afficher un bouton « Exporter » qui propose le JSON.
- **E05-REQ-01 — Fichier :** QUAND le PO choisit le JSON, l'outil doit enregistrer un fichier `prevision-AAAA-MM-JJ.json` daté du jour de l'export.
- **E05-REQ-01 — Contenu :** Le fichier doit contenir la Prévision en cours au format courant, validable par `contract/forecast.schema.json`.
- **E05-REQ-02 — Hypothèses (INV-6) :** Le fichier doit contenir la date de l'export et le nombre de tirages, en plus des saisies et de la graine.
- **E05-REQ-02 — Version 2 :** Le format Prévision doit passer en `schemaVersion` 2 pour porter la date de l'export et le nombre de tirages (AD-5).
- **E05-REQ-03 — Sur le poste (INV-12) :** L'outil doit exporter et importer sans aucun appel réseau.

Import
- **E05-REQ-04 — Boutons :** Le bandeau et l'encart du premier lancement doivent afficher un bouton « Importer un JSON ».
- **E05-REQ-04 — Remplacement :** QUAND le PO choisit un fichier valide, l'outil doit remplacer la Prévision en cours par celle du fichier.
- **E05-REQ-05 — Confirmation :** SI la Prévision en cours n'est pas vide, ALORS l'outil doit demander « Remplacer la prévision en cours ? » avant de la remplacer.
- **E05-REQ-05 — Choix :** La confirmation doit proposer « Remplacer » et « Annuler » ; « Annuler » doit laisser la Prévision en cours inchangée.
- **E05-REQ-06 — Aller-retour (INV-8) :** QUAND le PO réimporte un fichier exporté, l'outil doit restituer à l'identique backlog, technique, cible, historique, échéance et graine.
- **E05-REQ-07 (OKR-1) — Rejouable (INV-7) :** QUAND le PO réimporte un fichier exporté, l'outil doit afficher les mêmes P50, P85 et chances, Monte Carlo et Gauss, qu'à l'export.
- **E05-REQ-07 — Comparaison :** QUAND le PO réimporte un fichier exporté, la comparaison des cibles doit afficher les mêmes chances qu'à l'export.

Refus et conversion
- **E05-REQ-08 — Refus (INV-9) :** SI le fichier n'est pas du JSON, ALORS l'outil doit le refuser en disant que ce n'est pas du JSON.
- **E05-REQ-08 — Hors schéma (INV-9) :** SI le fichier sort du schéma, ALORS l'outil doit le refuser en nommant le premier champ fautif.
- **E05-REQ-08 — Rien ne change :** SI l'outil refuse un fichier, ALORS la Prévision en cours et le brouillon local doivent rester inchangés.
- **E05-REQ-09 — Version plus récente :** SI le fichier porte une `schemaVersion` supérieure à la version courante, ALORS la raison doit dire qu'il vient d'une version plus récente de l'outil.
- **E05-REQ-09 — Version avant les champs :** L'outil doit contrôler la `schemaVersion` avant les champs, pour qu'un fichier plus récent ne soit pas refusé pour un champ inconnu.
- **E05-REQ-10 — Conversion (INV-10) :** QUAND le PO importe un fichier en `schemaVersion` 1, l'outil doit le convertir en version 2 et l'accepter.
- **E05-REQ-10 — Valeurs converties :** La conversion depuis la version 1 doit garder toutes les saisies et la graine, donc les mêmes résultats.

## Invariants & Boundaries

- Binding invariants: `INV-6` (hypothèses jointes), `INV-7` (prévision rejouable), `INV-8` (aller-retour sans perte), `INV-9` (format versionné), `INV-10` (conversion des anciennes versions), `INV-12` (rien ne quitte le poste)
- La Prévision réimportée passe par `ForecastStore.load`, après validation et conversion dans `model` ; le module `export` ne dépend que de `model` (AD-11).
- Le brouillon local garde son comportement actuel ; sa lecture par l'import et le brouillon de version plus récente arrivent avec la story 2.
- Pas de PDF : « Exporter » ne propose que le JSON jusqu'à la story 3.
- Le schéma de `contract/` et le validateur écrit à la main de `model` rendent le même verdict sur chaque exemple, nouveaux exemples v2 compris.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-01, 02 | Exemple chargé, « Exporter » puis JSON | Fichier `prevision-<date du jour>.json`, `schemaVersion` 2, date de l'export, 10 000 tirages, graine | Playwright (téléchargement) |
| E05-REQ-06, 07 | Export de l'exemple, « Nouvelle prévision », import du fichier | Mêmes saisies ; Monte Carlo P85 6, P50 5, 83 % ; Gauss P85 6, P50 5, 81 % ; même comparaison | Playwright |
| E05-REQ-05 | Prévision à l'écran, import d'un fichier valide, « Annuler » | Prévision inchangée | Playwright |
| E05-REQ-05 | Écran vide, import d'un fichier valide | Remplacement sans confirmation | Playwright |
| E05-REQ-08 | Fichier texte non JSON | Refus « ce n'est pas du JSON », rien ne change | Playwright |
| E05-REQ-08 | `contract/examples/invalide-*.json` | Refus avec le champ fautif, rien ne change, brouillon inchangé | Vitest + Playwright |
| E05-REQ-09 | `schemaVersion` 9 avec un champ inconnu | Refus « version plus récente de l'outil » | Vitest |
| E05-REQ-10 | `contract/examples/valide-moscow.json` (v1) | Accepté, converti en v2, mêmes résultats qu'avant la conversion | Vitest + Playwright |
| E05-REQ-03 | Export puis import | Aucune requête réseau | Playwright (écoute des requêtes) |

Verify: Avec `npm run preview`, charger l'exemple, exporter le JSON, cliquer « Nouvelle prévision », réimporter le fichier : les saisies reviennent, avec P85 6 sprints pour Monte Carlo et pour Gauss, 83 % et 81 % de chances. Importer `contract/examples/invalide-version-inconnue.json` : refusé avec sa raison, rien ne change.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/epic-export-reimport.md, section Requirements
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md (AD-5, AD-6, AD-11)
- contract — contract/forecast.schema.json et contract/examples/
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#state-patterns
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html

## Notes

- Risque élevé : une Prévision réimportée qui donne d'autres résultats casse la mesure d'OKR-1. Contrôle au-delà des critères : réimporter, dans Chromium puis dans Firefox (CI), un même fichier exporté et comparer P50, P85 et chances.
- Decision: 2026-12-10 — la confirmation de remplacement suit celle de « Nouvelle prévision » (même fenêtre, mêmes boutons de forme). Choix du PO.
