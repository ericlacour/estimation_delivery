---
type: epic
title: "Run et sprint reviews"
parent: initiative-prevision-de-livraison
covers: [E03, CAP-2, CAP-4]
okrs: [OKR-1, OKR-2, OKR-4, OKR-5]
invariants: [INV-1, INV-2, INV-3, INV-4, INV-6, INV-7, INV-8, INV-10]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md]
companions: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md]
after: [epic-premiere-prevision, epic-export-reimport]
refined: true
status: done
risk: medium
---

# Run et sprint reviews

## Description

Monte Carlo intègre le run (début et fin de projet) et les US de feedback des sprint reviews qui entrent dans la cible livrée. Epic E03 de l'[Epic map du PRD](../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#epic-map).

## Outcome

Le PO voit l'effet du run et du feedback sur sa date, et combien de points le feedback ajoute.

## OKRs

Lignes OKR-1, OKR-2, OKR-4 et OKR-5 du [ticket de l'initiative](../../initiative-prevision-de-livraison.md#okrs).

## Invariants

INV-1, INV-2, INV-3, INV-4, INV-6, INV-7, INV-8, INV-10 : voir le [ticket de l'initiative](../../initiative-prevision-de-livraison.md#invariants).

## Requirements

Saisies
- **E03-REQ-01 — Run au départ :** L'outil doit proposer un curseur « Run au départ », de 0 à 30 % par pas de 5 %, à 0 % par défaut.
- **E03-REQ-02 — Run en fin de projet :** L'outil doit proposer un curseur « Run en fin de projet », de 0 à 60 % par pas de 5 %, à 0 % par défaut.
- **E03-REQ-03 — Feedback :** L'outil doit proposer un curseur « US de feedback par sprint review », de 0 à 3 par pas de 0,5, à 0 par défaut.
- **E03-REQ-04 — Réglage :** Les trois curseurs doivent se régler comme le curseur d'échéance, dans la section « Vélocité et échéance ».

Calcul Monte Carlo
- **E03-REQ-05 — Run par sprint :** À chaque sprint, le moteur doit retirer de la vélocité tirée la part de run, interpolée du départ à la fin selon l'avancement.
- **E03-REQ-06 — Variation du run :** Le moteur doit multiplier la part de run d'un sprint par un facteur tiré entre 0,5 et 1,5, puis la plafonner à 90 %.
- **E03-REQ-07 — US de feedback :** QUAND un sprint finit sans livrer la cible, le moteur doit tirer les US de feedback par une loi de Poisson de moyenne le réglage.
- **E03-REQ-08 — Seuils de Poisson :** Le moteur doit tirer la loi de Poisson avec les seuils exp(−λ) précalculés pour chaque valeur du curseur, sans `Math.exp` (AD-1).
- **E03-REQ-09 — Feedback dans la cible :** Le moteur doit classer chaque US de feedback dans la cible avec une probabilité égale à la part des US valides dans la cible.
- **E03-REQ-10 — Taille du feedback :** Le moteur doit ajouter aux points à livrer chaque US de feedback de la cible, de taille tirée parmi 3, 5, 8 et 13.
- **E03-REQ-11 — Paramètres :** `model` doit définir une seule fois le plafond du run, la variation du run et les tailles des US de feedback (INV-4).
- **E03-REQ-12 — Comparaison des cibles :** La comparaison doit calculer chaque cible avec le run et le feedback réglés, et sa propre part de feedback.
- **E03-REQ-13 — Même résultat :** À saisies et graine égales, le moteur doit rendre les mêmes P50, P85 et chances, run et feedback compris (INV-7).

Ce que le run et le feedback ajoutent (décision du PO du 2026-12-11, option B)
- **E03-REQ-14 — Ajout du run :** SI un run est réglé, ALORS l'écran doit afficher les sprints que le run seul ajoute au P85 Monte Carlo de la cible affichée.
- **E03-REQ-15 — Ajout du feedback :** SI un feedback est réglé, ALORS l'écran doit afficher les sprints que le feedback seul ajoute au P85 Monte Carlo de la cible affichée.
- **E03-REQ-16 — Ajout des deux :** SI un run et un feedback sont réglés, ALORS l'écran doit afficher les sprints qu'ils ajoutent ensemble au P85 Monte Carlo de la cible affichée.
- **E03-REQ-17 — Renforcement :** SI le run et le feedback sont réglés tous les deux et que l'ajout de l'ensemble dépasse la somme des ajouts seuls, ALORS l'écran doit dire « ils se renforcent ».
- **E03-REQ-18 — Points du feedback :** SI un feedback est réglé, ALORS l'écran doit afficher le nombre moyen d'US de feedback par tirage, celles classées dans la cible, et leurs points.
- **E03-REQ-19 — Même graine :** Le moteur doit calculer les P85 sans aléas, avec le run seul et avec le feedback seul, avec la graine de la Prévision.
- **E03-REQ-20 — Sans aléas :** SI le run et le feedback sont à zéro, ALORS l'écran ne doit afficher aucun ajout.

Hypothèses et exports (INV-6, INV-8, INV-10)
- **E03-REQ-21 — Hypothèses à l'écran :** Les hypothèses doivent rappeler le run au départ, le run en fin de projet et le feedback.
- **E03-REQ-22 — JSON :** L'export JSON doit contenir le run au départ, le run en fin de projet et le feedback, en `schemaVersion` 3.
- **E03-REQ-23 — Conversion :** QUAND l'outil lit un JSON ou un brouillon de version 1 ou 2, il doit le convertir en version 3, run et feedback à zéro.
- **E03-REQ-24 — PDF :** Les hypothèses du PDF doivent donner le run au départ, le run en fin de projet et le feedback.
- **E03-REQ-25 — Ajouts dans le PDF :** SI un run ou un feedback est réglé, ALORS les hypothèses du PDF doivent donner les sprints ajoutés, comme l'écran.

Aide
- **E03-REQ-26 — Aide :** QUAND le PO ouvre « Comment ça marche ? », l'aide doit expliquer le run et le feedback avec les réglages de la prévision en cours.

Vérification
- **E03-REQ-27 (OKR-5) — Temps de réponse :** La CI doit échouer si le meilleur de cinq calculs dépasse 500 ms avec un run de 20 → 40 % et un feedback de 2. Elle doit échouer s'il dépasse 1 500 ms avec le run et le feedback au maximum. Chaque calcul porte sur la technique Note et cinq cibles, run, feedback, comparaison et ajouts compris.
- **E03-REQ-28 — Écart avec Gauss :** Avec le backlog d'exemple, un run ou un feedback réglé, la CI doit échouer si le P85 Monte Carlo n'augmente pas.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Régler le run et le feedback, les voir dans la prévision Monte Carlo, les hypothèses et les exports JSON et PDF | E03-REQ-01 à 13, 21 à 24, 27, 28 | INV-1, INV-2, INV-3, INV-4, INV-6, INV-7, INV-8, INV-10 | OKR-1, OKR-2, OKR-5 |
| **S2** | Lire ce que le run et le feedback ajoutent au P85, chacun puis ensemble, et l'aide qui l'explique | E03-REQ-14 à 20, 25, 26, 27 | INV-1, INV-2, INV-6 | OKR-4, OKR-5 |

## Done when

- Avec du run ou du feedback, Monte Carlo s'écarte de Gauss, et l'écran montre les points ajoutés par le feedback.
- Le tirage de Poisson utilise les seuils exp(-λ) précalculés (AD-1).
- Sur l'exemple, avec un run et un feedback réglés, l'écran dit ce que chacun ajoute au P85, puis les deux ensemble.
- Un JSON exporté avec run et feedback, réimporté, redonne les mêmes réglages et les mêmes P50, P85 et probabilités (INV-7, INV-8) ; un JSON v2 s'ouvre avec run et feedback à zéro.

## Boundaries

- Non-goal: run et feedback dans la loi de Gauss (INV-2).
- Non-goal: ajouts du run et du feedback dans la comparaison des cibles, ou sur les chances de tenir l'échéance (décision du 2026-12-11).
- Non-goal: régler à l'écran le plafond du run, sa variation ou les tailles des US de feedback (réglages avancés, hors V1).

## References

- parent — _bmad-output/initiative-prevision-de-livraison/initiative-prevision-de-livraison.md, section Capabilities
- prd — _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, section Epic map
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, section Capability map

## Notes

- Decision: 2026-12-11 — OQ-6 tranchée pour E03 : l'écran montre ce que le run et le feedback ajoutent au P85, chacun seul puis ensemble, pour que le PO compare à sa marge habituelle et ne la rajoute pas (option B). Écartées : rien à l'écran (A), marge saisie par le PO (C), report d'E03 (D). Choix du PO.
- Decision: 2026-12-11 — les deux ajouts ne s'additionnent pas : l'écran donne chacun seul, puis les deux ensemble, et dit qu'ils se renforcent (a2). Choix du PO.
- Decision: 2026-12-11 — ajouts sur le P85 seulement, pour la cible affichée seulement (pas dans la comparaison : trois simulations de plus par ligne). Choix du PO.
- Decision: 2026-12-11 — run et feedback à 0 par défaut, comme l'ébauche : l'exemple et les brouillons existants gardent leurs chiffres. Choix du PO.
- Decision: 2026-12-11 — pas de PRD d'epic ni de passage par Winston : l'ébauche fixe les règles du calcul, AD-1 le tirage de Poisson, AGENTS.md la règle de `schemaVersion`. Une seule montée de version (v3) porte run et feedback ensemble.
- Decision: 2026-12-11 — découpe en deux stories dans un seul couloir de code (S1 puis S2) : toutes deux touchent `engine`, `forecast` et `ui`.
- Decision: 2026-12-11 — E03-REQ-27 a deux seuils : 500 ms dans un cas réaliste (run 20 → 40 %, feedback 2), 1 500 ms curseurs au maximum, où le feedback ajoute plus de points que l'équipe n'en livre et presque tous les tirages vont jusqu'au plafond de 200 sprints. Le cas extrême relève du palier Passable d'OKR-5 (≤ 2 s). Choix du PO.
- Decision: 2026-12-12 — E03-REQ-17 : la phrase de renforcement est « ils se renforcent », à l'écran, dans le PDF et dans l'aide. « le run et le feedback se renforcent » faisait défiler la prévision de 11 px à 1160 × 630. Choix du PO.
- Decision: 2026-12-14 — E03-REQ-17 : « ils se renforcent » ne se dit que si le run et le feedback sont réglés tous les deux, même quand l'ensemble compte un changement d'équipe (E04). Livré par la PR #41 (`c56edb3`). Choix du PO, après la story 4.2.
- Decision: 2026-12-11 — l'axe des sprints du graphique, à l'écran et dans le PDF, s'arrête au 99e percentile des tirages Monte Carlo (échéance et courbe de Gauss toujours couvertes), avec la part des tirages au-delà. Choix du PO, livré par la story 3.2.
- Assumption: les règles de calcul sont celles de l'ébauche (`docs/ebauche/prevision-de-livraison.html`, fonction `simulate`) : run interpolé sur les points de la cible initiale, feedback tiré après chaque sprint non final, part de la cible comptée en nombre d'US.
- Assumption: la comparaison des cibles calcule chaque ligne avec le run et le feedback (E03-REQ-12), comme la cible affichée, pour que la ligne de la cible et sa carte gardent les mêmes chiffres.
- Assumption: le run et le feedback sont des saisies du PO, pas des paramètres du modèle : régler un curseur ne déclenche pas INV-5. Le point reporté de la story du PDF (paramètres modifiés qui débordent de l'encadré) reste sans objet dans E03.
- Assumption: l'emplacement et le texte des ajouts (sous la carte Monte Carlo, une phrase) se décident à la construction de S2 selon EXPERIENCE.md ; pas de passage par Sally.
- Decision: 2026-12-11 — stories 1 et 2 approuvées par le PO, avec les précisions ajoutées au détail (réglages gardés au rechargement, JSON hors bornes refusé, chiffres inchangés à zéro ; P85 sans aléas affiché, plafond de 200 sprints). Story 1 à risque élevé, story 2 à risque moyen.
- Decision: 2026-12-12 — epic clos à la demande du PO, sans rétrospective. Stories 3.1 et 3.2 fusionnées (PR #25 et #26). Done when vérifié sur le code fusionné : Monte Carlo s'écarte de Gauss avec run ou feedback (tests de forecast-calculation et e2e run-feedback), seuils exp(-λ) précalculés comparés à Math.exp (model-parameters.spec), ajouts au P85 à l'écran (e2e E03-REQ-14 à 18), aller-retour JSON v3 et ouverture d'un JSON v2 à zéro (e2e E03-REQ-23).
- Decision: 2026-12-13 — dépendance à epic-export-reimport (E05) déclarée au niveau de l'epic : la story 3.1 l'attendait déjà (format JSON v2 converti en v3, PDF). Rangement du board, sans effet sur le livré.
