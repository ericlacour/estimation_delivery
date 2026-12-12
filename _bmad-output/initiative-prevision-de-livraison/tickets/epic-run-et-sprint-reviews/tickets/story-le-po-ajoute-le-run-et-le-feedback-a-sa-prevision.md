---
id: 1
type: story
title: "Le PO ajoute le run et le feedback à sa prévision"
parent: epic-run-et-sprint-reviews
covers: [E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-08, E03-REQ-09, E03-REQ-10, E03-REQ-11, E03-REQ-12, E03-REQ-13, E03-REQ-21, E03-REQ-22, E03-REQ-23, E03-REQ-24, E03-REQ-27, E03-REQ-28]
okrs: [OKR-1, OKR-2, OKR-5]
invariants: [INV-1, INV-2, INV-3, INV-4, INV-6, INV-7, INV-8, INV-10]
context: [_bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html, _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, docs/ebauche/prevision-de-livraison.html, contract/forecast.schema.json, _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md]
after: [epic-premiere-prevision, epic-export-reimport]
refined: true
hitl: false
risk: high
---

# Le PO ajoute le run et le feedback à sa prévision

## Description

Le PO règle le run au départ, le run en fin de projet et le feedback des sprint reviews ; Monte Carlo et la comparaison des cibles en tiennent compte, Gauss non. Les réglages entrent dans les hypothèses, le JSON (version 3) et le PDF.

## Requirements

Réglages
- **E03-REQ-01 — Run au départ :** L'outil doit proposer un curseur « Run au départ », de 0 à 30 % par pas de 5 %, à 0 % par défaut.
- **E03-REQ-02 — Run en fin de projet :** L'outil doit proposer un curseur « Run en fin de projet », de 0 à 60 % par pas de 5 %, à 0 % par défaut.
- **E03-REQ-03 — Feedback :** L'outil doit proposer un curseur « US de feedback par sprint review », de 0 à 3 par pas de 0,5, à 0 par défaut.
- **E03-REQ-04 — Réglage au clavier :** Chaque curseur doit se régler par glissement, par les boutons − et + et par les flèches du clavier, comme l'échéance.
- **E03-REQ-04 — Place :** Les trois curseurs doivent se trouver dans la section « Vélocité et échéance », sous le curseur d'échéance.
- **E03-REQ-04 — Valeur en clair :** Chaque curseur doit afficher sa valeur en clair au-dessus de lui.
- **E03-REQ-04 — Brouillon :** QUAND le PO recharge la page, l'outil doit restituer les trois réglages.

Calcul Monte Carlo
- **E03-REQ-05 — Run par sprint :** À chaque sprint, le moteur doit retirer de la vélocité tirée la part de run, interpolée du départ à la fin selon l'avancement.
- **E03-REQ-06 — Variation du run :** Le moteur doit multiplier la part de run d'un sprint par un facteur tiré entre 0,5 et 1,5.
- **E03-REQ-06 — Plafond du run :** Le moteur doit plafonner la part de run d'un sprint à 90 %.
- **E03-REQ-07 — US de feedback :** QUAND un sprint finit sans livrer la cible, le moteur doit tirer les US de feedback par une loi de Poisson de moyenne le réglage.
- **E03-REQ-08 — Seuils de Poisson :** Le moteur doit tirer la loi de Poisson avec les seuils exp(−λ) précalculés pour chaque valeur du curseur.
- **E03-REQ-09 — Feedback dans la cible :** Le moteur doit classer chaque US de feedback dans la cible avec une probabilité égale à la part des US valides dans la cible.
- **E03-REQ-10 — Taille du feedback :** Le moteur doit ajouter aux points à livrer chaque US de feedback de la cible, de taille tirée parmi 3, 5, 8 et 13.
- **E03-REQ-11 — Paramètres :** `model` doit définir une seule fois le plafond du run, sa variation et les tailles des US de feedback.
- **E03-REQ-12 — Comparaison des cibles :** La comparaison doit calculer chaque cible avec le run et le feedback réglés, et sa propre part de feedback.
- **E03-REQ-12 — Ligne de la cible :** La ligne de la cible affichée doit donner le même P85 et les mêmes chances que la carte Monte Carlo.
- **E03-REQ-13 — Même résultat :** À saisies et graine égales, le moteur doit rendre les mêmes P50, P85 et chances, run et feedback compris.
- **E03-REQ-13 — Sans aléas inchangé :** SI le run et le feedback sont à zéro, ALORS le moteur doit rendre exactement les chiffres d'avant cette story.
- **E03-REQ-28 — Effet visible :** Avec l'exemple et un run ou un feedback réglé, la CI doit échouer si le P85 Monte Carlo n'augmente pas.

Hypothèses et exports
- **E03-REQ-21 — Hypothèses à l'écran :** Les hypothèses doivent rappeler le run au départ, le run en fin de projet et le feedback.
- **E03-REQ-22 — JSON :** L'export JSON doit contenir le run au départ, le run en fin de projet et le feedback, en `schemaVersion` 3.
- **E03-REQ-22 — Aller-retour :** QUAND le PO réimporte ce JSON, l'outil doit redonner les mêmes réglages et les mêmes P50, P85 et chances.
- **E03-REQ-22 — Réglage hors bornes :** SI un JSON porte un run ou un feedback hors des curseurs, ALORS l'outil doit refuser tout le fichier avec sa raison.
- **E03-REQ-23 — Conversion :** QUAND l'outil lit un JSON ou un brouillon de version 1 ou 2, il doit le convertir en version 3, run et feedback à zéro.
- **E03-REQ-24 — PDF :** Les hypothèses du PDF doivent donner le run au départ, le run en fin de projet et le feedback.

Performance
- **E03-REQ-27 (OKR-5) — Temps de réponse :** La CI doit échouer si le meilleur de cinq calculs dépasse 500 ms avec un run de 20 → 40 % et un feedback de 2. Elle doit échouer s'il dépasse 1 500 ms avec le run et le feedback au maximum (décision du PO du 2026-12-11). Chaque calcul porte sur la technique Note et cinq cibles, run, feedback et comparaison des cibles compris.

## Invariants & Boundaries

- Binding invariants: `INV-1` (jamais une date sans probabilité), `INV-2` (Gauss sans aléas), `INV-3` (10 000 tirages), `INV-4` (paramètres par défaut), `INV-6` (hypothèses jointes), `INV-7` (prévision rejouable), `INV-8` (aller-retour sans perte), `INV-10` (conversion des anciennes versions)
- Must not change: la loi de Gauss, ses chiffres et sa carte ; les chiffres de l'exemple quand run et feedback sont à zéro ; le PDF de l'exemple hors des lignes d'hypothèses ajoutées.
- Le run et le feedback sont des saisies du PO, pas des paramètres du modèle : régler un curseur ne signale aucun paramètre modifié (INV-5).
- Hors story : ce que le run et le feedback ajoutent au P85, et l'aide (story 2).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-01 à 04 | Premier lancement | Trois curseurs à 0 %, 0 % et 0, sous l'échéance ; réglables au clavier ; restitués au rechargement | Playwright |
| E03-REQ-05, 06 | Run 30 % → 60 %, graine fixe | P85 plus grand que sans run ; aucune part de run au-delà de 90 % | Vitest (moteur) |
| E03-REQ-07, 08 | Feedback 1,5, graine fixe | Moyenne des tirages de Poisson ≈ 1,5 ; aucun appel à `Math.exp` (lint) | Vitest + lint |
| E03-REQ-09, 10 | Backlog où la cible a 12 US sur 18, feedback 2 | US de feedback dans la cible ≈ 2/3 ; tailles dans {3, 5, 8, 13} | Vitest |
| E03-REQ-12 | Exemple, run et feedback réglés | Ligne « Must + Should » = carte Monte Carlo (P85, chances) | Playwright |
| E03-REQ-13 | Exemple, run et feedback à 0 | P85 6, P50 5, 83 % ; Gauss 81 % (chiffres d'avant) | Vitest + Playwright |
| E03-REQ-28 | Exemple, run 10 % → 30 %, puis feedback 1 | P85 Monte Carlo > 6 dans chaque cas ; Gauss inchangé | Vitest |
| E03-REQ-21, 24 | Exemple, run et feedback réglés, puis PDF | Hypothèses de l'écran et du PDF : run au départ, en fin de projet, feedback | Playwright |
| E03-REQ-22 | Export JSON, « Nouvelle prévision », réimport | `schemaVersion` 3 ; mêmes réglages, P50, P85, chances | Playwright |
| E03-REQ-22 | JSON v3 avec run au départ à 35 % | Fichier refusé, raison affichée, prévision inchangée | Vitest + exemple invalide dans `contract/examples/` |
| E03-REQ-23 | `contract/examples/valide-v2-export.json`, brouillon v2 | Converti en v3, run et feedback à 0, mêmes chiffres | Vitest + Playwright |
| E03-REQ-27 | Meilleur de cinq calculs, Note, run 20 → 40 % et feedback 2 | ≤ 500 ms | Vitest (perf) |
| E03-REQ-27 | Meilleur de cinq calculs, Note, run et feedback au maximum | ≤ 1 500 ms | Vitest (perf) |

Verify: Avec `npm run preview`, charger l'exemple, régler 10 % de run au départ, 30 % en fin de projet et 1 US de feedback : le P85 Monte Carlo augmente, Gauss ne bouge pas, la comparaison suit ; un JSON exporté puis réimporté redonne les mêmes chiffres.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-run-et-sprint-reviews/epic-run-et-sprint-reviews.md, section Requirements
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#component-patterns
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md (encadré des hypothèses)
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md (AD-1, AD-4, AD-5, AD-6, AD-11, AD-12)
- contract — contract/forecast.schema.json
- draft — docs/ebauche/prevision-de-livraison.html (fonction `simulate`)

## Notes

- Decision: 2026-12-11 — risque élevé : la story change le moteur, le format Prévision (v3) et le temps de calcul de la comparaison. Contrôle au-delà des critères : le build terminé, mesurer le temps de réponse sur le site de preview avec run et feedback au maximum et la technique Note (15 lignes de comparaison).
- Decision: 2026-12-11 — une seule montée de version (v3) porte le run et le feedback ensemble, pour ne pas en faire une seconde dans la story 2.
