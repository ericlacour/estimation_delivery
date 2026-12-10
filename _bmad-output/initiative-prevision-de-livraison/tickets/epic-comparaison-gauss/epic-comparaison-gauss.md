---
type: epic
title: "Comparaison avec Gauss"
parent: initiative-prevision-de-livraison
covers: [E02, CAP-3]
okrs: [OKR-4, OKR-5]
invariants: [INV-1, INV-2]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-premiere-prevision/epic-premiere-prevision-retrospective.md, docs/ebauche/prevision-de-livraison.html]
companions: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html]
after: [epic-premiere-prevision]
refined: true
risk: medium
status: done
---

# Comparaison avec Gauss

## Description

La courbe et les indicateurs de la loi de Gauss s'affichent à côté de Monte Carlo, avec la colonne Gauss de la comparaison des cibles et la partie Gauss de l'aide. Epic E02 de l'[Epic map du PRD](../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#epic-map). Il reprend aussi l'action D3 de la [rétrospective E01](../epic-premiere-prevision/epic-premiere-prevision-retrospective.md), car il retouche la comparaison et ajoute un calcul à chaque cran de l'échéance.

## Outcome

Le PO compare les deux méthodes et explique leur écart en revue de programme.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-4 | Part des arbitrages de périmètre où au moins deux cibles ou deux scénarios ont été comparés | 0 % | 30 % | 60 % | 90 % | Déclaration du PO en revue de programme | S1 (Gauss à côté de Monte Carlo), S2 (colonne Gauss de la comparaison) |
| OKR-5 | Temps entre un changement de réglage et l'affichage de la prévision (10 000 tirages) | ≤ 500 ms depuis E01 | ≤ 2 s | ≤ 500 ms | ≤ 200 ms | Test automatisé dans la CI, à chaque livraison | S1 |

## Invariants

- **INV-1 — Jamais une date sans probabilité :** L'outil doit afficher chaque nombre de sprints avec sa probabilité (P50, P85 ou chances de tenir l'échéance).
- **INV-2 — Gauss sans aléas :** La loi de Gauss doit exclure le run, le feedback des sprint reviews et l'évolution de l'équipe.

## Requirements

Calcul de la loi de Gauss
- **E02-REQ-01 — Paramètres :** Le moteur doit calculer la loi de Gauss avec la moyenne et l'écart-type d'échantillon (n − 1) de l'historique de vélocité.
- **E02-REQ-02 — Probabilité en N sprints :** Le moteur doit donner la probabilité de livrer la cible en N sprints par 1 − Φ((points − N·μ) / (σ·√N)), avec l'approximation de erf de l'ébauche.
- **E02-REQ-03 — P50 et P85 :** Le moteur doit rendre comme P50 et P85 Gauss le plus petit nombre de sprints dont la probabilité atteint 50 % et 85 %.
- **E02-REQ-04 — Chances dans l'échéance :** Le moteur doit rendre la probabilité Gauss de livrer la cible en un nombre de sprints inférieur ou égal à l'échéance.
- **E02-REQ-05 — Écart-type nul :** SI toutes les vélocités de l'historique sont égales, ALORS le moteur doit rendre un résultat Gauss fini, sans division par zéro.
- **E02-REQ-06 — Plafond :** SI la probabilité Gauss n'atteint pas 50 % ou 85 % en 200 sprints, ALORS l'écran doit afficher « plus de 200 sprints », comme pour Monte Carlo.
- **E02-REQ-07 — Sans aléas :** Le moteur doit calculer la loi de Gauss sans run, sans feedback et sans évolution de l'équipe.
- **E02-REQ-08 — Même résultat :** À saisies égales, le moteur doit rendre les mêmes P50, P85 et chances Gauss.

Affichage
- **E02-REQ-09 — Carte Gauss :** La carte Gauss doit afficher le P85, le P50 et les chances de tenir l'échéance, en pourcentage et en barre.
- **E02-REQ-10 — Courbe :** Le graphique doit afficher, sur les mêmes sprints que l'histogramme, la probabilité Gauss de finir en N sprints, en courbe pointillée.
- **E02-REQ-11 — Texte de remplacement :** Le texte de remplacement du graphique doit donner le P50, le P85 et les chances Gauss.
- **E02-REQ-12 — Note sur les aléas :** Les hypothèses doivent rappeler que la loi de Gauss est calculée sans run, feedback ni équipe.
- **E02-REQ-13 (OKR-4) — Colonne Gauss :** La comparaison des cibles doit afficher, pour chaque cible, ses chances Gauss de tenir l'échéance.
- **E02-REQ-14 — Aide Gauss :** QUAND le PO ouvre « Comment ça marche ? », l'aide doit expliquer Gauss avec la moyenne, l'écart-type et la courbe en cloche de la prévision en cours.
- **E02-REQ-15 — Aide sur l'écart :** L'aide doit expliquer pourquoi Monte Carlo et Gauss peuvent donner des résultats différents.

Vérification
- **E02-REQ-16 — Résultats proches :** Sans run, feedback ni changement d'équipe, la CI doit échouer si le P85 Gauss et le P85 Monte Carlo d'une cible de l'exemple diffèrent de plus de 2 sprints.
- **E02-REQ-17 (OKR-5) — Temps de réponse :** La CI doit échouer si le meilleur de cinq calculs, Gauss et comparaison des cibles compris, dépasse 500 ms.

Reprise de la rétrospective E01 (action D3)
- **E02-REQ-18 — Échéance sans nouveau tirage :** QUAND seule l'échéance change, l'outil doit réutiliser les tirages Monte Carlo déjà faits (R15).
- **E02-REQ-19 — Ordre des lignes Note :** En Note, la comparaison doit classer les lignes « 1 à N » par N croissant, avant Tout le backlog (R13).
- **E02-REQ-20 — N saisi conservé :** QUAND le PO choisit une autre ligne de la comparaison, la comparaison doit garder la ligne du N saisi par le PO (R13).
- **E02-REQ-21 — Retour à la technique Note :** QUAND le PO revient à une cible Note après « Tout le backlog », l'outil doit reprendre le dernier N choisi (R13).
- **E02-REQ-22 — Champ N synchronisé :** QUAND le PO choisit une ligne Note de la comparaison, le champ N doit afficher le N de cette ligne (R14).

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Lire la prévision Gauss (carte, courbe, note) à côté de Monte Carlo, calculée par le moteur pur | E02-REQ-01 à 12, 16 à 18 | INV-1, INV-2 | OKR-4, OKR-5 |
| **S2** | Comparer les cibles avec les chances Gauss, et comprendre l'écart dans l'aide | E02-REQ-13 à 15, 19 à 22 | INV-1, INV-2 | OKR-4 |

## Done when

- Sur le site Render, avec le backlog d'exemple, la carte Gauss, la courbe pointillée et la colonne Gauss s'affichent à côté de Monte Carlo (INV-1).
- Pour chaque cible de l'exemple, le P85 Gauss est à 2 sprints au plus du P85 Monte Carlo (E02-REQ-16).
- La loi de Gauss utilise l'écart-type d'échantillon (n − 1) et l'approximation de erf de l'ébauche (AD-4), sans run, feedback ni équipe (INV-2).
- L'aide explique Gauss avec les chiffres de la prévision en cours, et pourquoi les deux méthodes peuvent s'écarter.
- Le test de performance de la CI passe sous 500 ms, Gauss et comparaison compris (OKR-5, Bon).

## Boundaries

- Non-goal: run, feedback ou équipe dans Gauss (INV-2).
- Non-goal: bouton « Monte Carlo / Gauss / Les deux » de l'ébauche : le système UX ne le prévoit pas ; les deux méthodes restent toujours affichées.
- Non-goal: nouveau champ dans le format Prévision : le résultat Gauss est recalculé, jamais stocké ; `schemaVersion` ne change pas.
- Touch point: service `forecast` — il expose le résultat Gauss ; son découpage (action D4 de la rétrospective E01) reste à décider, sans bloquer cet epic.
- Touch point: composant d'histogramme de `charts` — créé par epic-premiere-prevision, il reçoit la courbe Gauss (AD-3).

## References

- parent — _bmad-output/initiative-prevision-de-livraison/initiative-prevision-de-livraison.md, section Capabilities
- prd — _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, section Epic map
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, AD-3, AD-4, AD-6, section Capability map
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
- retrospective — _bmad-output/initiative-prevision-de-livraison/tickets/epic-premiere-prevision/epic-premiere-prevision-retrospective.md, actions D3 et D4
- ébauche — docs/ebauche/prevision-de-livraison.html, fonctions erf, Phi et le calcul de g50, g85 et pG (règles de calcul)

## Notes

- Decision: 2026-12-09 — pas de PRD d'epic : le PRD, l'architecture (AD-3, AD-4), le système UX et l'ébauche fixent déjà le calcul et l'affichage de Gauss.
- Decision: 2026-12-09 — pas de passage par Sally (UX) : EXPERIENCE.md décrit déjà la carte, la colonne, la courbe, la note et l'aide Gauss. Choix du PO.
- Decision: 2026-12-09 — pas de passage par Winston avant cet epic : le calcul Gauss va dans `engine`, et le service `forecast` ne fait que l'exposer. Le découpage du service (D4) reste ouvert. Choix du PO.
- Decision: 2026-12-09 — « résultats proches » veut dire un P85 Gauss à ±2 sprints du P85 Monte Carlo. Choix du PO. Contrôle fait au découpage sur l'exemple : P85 identiques pour les quatre cibles MoSCoW (4, 6, 7, 8 sprints).
- Decision: 2026-12-09 — découpe en deux stories dans un seul couloir de code (S1 puis S2) : toutes deux touchent `forecast` et `ui`.
- Decision: 2026-12-09 — exigences écrites en français (« doit », QUAND, SI … ALORS), comme E01 et selon AGENTS.md.
- Decision: 2026-12-09 — OKR-5 ajouté : Gauss ajoute un calcul à chaque réglage, le test de performance doit l'inclure.
- Assumption: la recherche du P50 et du P85 Gauss s'arrête à 200 sprints, comme Monte Carlo, pour que l'écran affiche partout la même règle « plus de 200 sprints » (l'ébauche cherchait jusqu'à 500).
- Decision: 2026-12-09 — l'approximation de erf n'appelle pas `Math.exp` : la règle de lint du moteur l'interdit, et `engine/gauss.ts` calcule l'exponentielle par une série. Les coefficients de l'ébauche sont gardés, les valeurs sont identiques à 1e-9 près. Remplace l'hypothèse écrite au découpage.
- Decision: 2026-12-09 — epic clos à la demande du PO, sans rétrospective. Les deux stories sont terminées (commits 7e8cde9 et 4cddea7), et E02-REQ-01 à 22 sont couvertes. Done when vérifiés : P85 Gauss à ±2 sprints du P85 Monte Carlo (test du service), écart-type n − 1, test de performance sous 500 ms avec Gauss et comparaison, aide avec les chiffres de la prévision en cours. Réserve : l'affichage sur le site Render n'est vérifié qu'en local (Playwright), car la branche `claude/funny-dijkstra-un3jri` n'est pas encore fusionnée sur `main`.
- Decision: 2026-12-10 — mémoire du N (action A2 de la rétrospective, choix du PO) : revenir à la technique Note reprend le dernier N (10 s'il n'y en a pas), avec la ligne du N saisi dans la comparaison ; coller un nouveau backlog (« Remplacer le backlog ») oublie le N saisi et le dernier N, et une cible « 1 à N » repart à 10 ; l'ajout de lignes collées garde la mémoire. Les N restent en mémoire seulement, hors format Prévision.
- Decision: 2026-12-10 — palier σ = 0 (action A3 de la rétrospective) : quand toutes les vélocités sont égales, même décimales, σ vaut exactement 0 et F(n) = 1 dès que n·μ atteint les points de la cible (palier inclusif, à une tolérance d'arrondi relative de 1e-9 près, la même que Monte Carlo). L'ébauche remplace σ par 1e-9 et rend F(n) = 0,5 à l'égalité : pour 10 ; 10 ; 10 et 60 points, P85 Gauss 6 ici, 7 dans l'ébauche. Choix gardé, cohérent avec Monte Carlo.
