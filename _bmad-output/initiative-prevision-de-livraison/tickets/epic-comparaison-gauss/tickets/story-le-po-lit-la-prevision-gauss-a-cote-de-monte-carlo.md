---
id: 1
type: story
title: "Le PO lit la prévision Gauss à côté de Monte Carlo"
parent: epic-comparaison-gauss
covers: [E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09, E02-REQ-10, E02-REQ-11, E02-REQ-12, E02-REQ-16, E02-REQ-17, E02-REQ-18]
okrs: [OKR-4, OKR-5]
invariants: [INV-1, INV-2]
context: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html, docs/ebauche/prevision-de-livraison.html]
after: [epic-premiere-prevision]
refined: true
hitl: false
risk: medium
---

# Le PO lit la prévision Gauss à côté de Monte Carlo

## Description

Le PO lit le P85, le P50 et les chances Gauss dans leur carte, voit la courbe pointillée sur l'histogramme et la note qui rappelle que Gauss ignore les aléas. Le calcul vit dans le moteur pur.

## Requirements

Calcul (moteur pur)
- **E02-REQ-01 — Paramètres :** Le moteur doit calculer la loi de Gauss avec la moyenne et l'écart-type d'échantillon (n − 1) de l'historique de vélocité.
- **E02-REQ-02 — Probabilité en N sprints :** Le moteur doit donner la probabilité de livrer la cible en N sprints par 1 − Φ((points − N·μ) / (σ·√N)).
- **E02-REQ-02 — Approximation de erf :** Le moteur doit calculer Φ avec l'approximation de erf de l'ébauche, aux mêmes coefficients.
- **E02-REQ-02 — Zéro sprint :** Le moteur doit donner une probabilité nulle pour zéro sprint.
- **E02-REQ-03 — P50 :** Le moteur doit rendre comme P50 Gauss le plus petit nombre de sprints dont la probabilité atteint 50 %.
- **E02-REQ-03 — P85 :** Le moteur doit rendre comme P85 Gauss le plus petit nombre de sprints dont la probabilité atteint 85 %.
- **E02-REQ-04 — Chances :** Le moteur doit rendre la probabilité Gauss de livrer la cible en un nombre de sprints inférieur ou égal à l'échéance.
- **E02-REQ-05 — Écart-type nul :** SI toutes les vélocités sont égales, ALORS le moteur doit rendre des P50, P85 et chances finis, sans division par zéro.
- **E02-REQ-06 — Plafond :** SI la probabilité Gauss n'atteint pas 50 % ou 85 % en 200 sprints, ALORS l'écran doit afficher « plus de 200 sprints ».
- **E02-REQ-06 — Même règle d'affichage :** L'écran doit afficher le plafond Gauss par les règles d'affichage de `model`, déjà utilisées pour Monte Carlo.
- **E02-REQ-07 — Sans aléas :** Le moteur doit calculer la loi de Gauss à partir de l'historique, des points de la cible et de l'échéance seulement.
- **E02-REQ-08 — Même résultat :** À saisies égales, le moteur doit rendre les mêmes P50, P85 et chances Gauss, sans tirage aléatoire.

Affichage
- **E02-REQ-09 — Carte Gauss :** La carte Gauss doit remplacer l'emplacement vide laissé par E01, à côté de la carte Monte Carlo.
- **E02-REQ-09 — Contenu de la carte :** La carte Gauss doit afficher le P85 en gros, le P50 à côté, et les chances de tenir l'échéance.
- **E02-REQ-09 — Barre des chances :** La carte Gauss doit afficher les chances en pourcentage et en barre, en Cavalier `#82072A`.
- **E02-REQ-10 — Courbe :** Le graphique doit afficher, pour chaque sprint de l'axe, la probabilité Gauss de finir en N sprints, en courbe pointillée Cavalier avec des points.
- **E02-REQ-10 — Axe commun :** L'axe des sprints du graphique doit couvrir le P85 Gauss, le P85 Monte Carlo et l'échéance.
- **E02-REQ-10 — Légende :** La légende du graphique doit nommer « Monte Carlo » et « Loi de Gauss », chacune dans sa couleur.
- **E02-REQ-11 — Texte de remplacement :** Le texte de remplacement du graphique doit donner le P50, le P85 et les chances Gauss.
- **E02-REQ-12 — Note sur les aléas :** Les hypothèses doivent rappeler que la loi de Gauss est calculée sans run, feedback ni équipe.

Vérification et performance
- **E02-REQ-16 — Résultats proches :** Pour chaque cible MoSCoW de l'exemple, la CI doit échouer si le P85 Gauss et le P85 Monte Carlo diffèrent de plus de 2 sprints.
- **E02-REQ-17 (OKR-5) — Temps de réponse :** La CI doit échouer si le meilleur de cinq calculs, Gauss et comparaison de cinq cibles compris, dépasse 500 ms.
- **E02-REQ-18 — Échéance sans nouveau tirage :** QUAND seule l'échéance change, l'outil doit réutiliser les tirages Monte Carlo déjà faits.
- **E02-REQ-18 — Chances recalculées :** QUAND seule l'échéance change, l'outil doit recalculer les chances Monte Carlo et Gauss de chaque cible.

## Invariants & Boundaries

- Binding invariants: `INV-1` (jamais une date sans probabilité), `INV-2` (Gauss sans aléas)
- Must not change: les résultats Monte Carlo à saisies et graine égales ; le format Prévision (`schemaVersion` inchangé, le résultat Gauss n'est pas stocké).
- Le module `engine` reste pur : ni Angular, ni DOM, ni Chart.js (AD-4) ; seul le composant d'histogramme de `charts` importe Chart.js (AD-3).
- Pas de colonne Gauss dans la comparaison, ni de partie Gauss dans l'aide : elles arrivent avec la story 2.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01, 02 | Historique 28 ; 35 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29, 128 points | μ = 28,6 ; σ ≈ 7,63 ; probabilités égales à celles de l'ébauche à 1e-9 près | Vitest |
| E02-REQ-03, 04 | Même historique, 128 points, échéance 5 | P50 Gauss 5, P85 Gauss 6 ; chances égales à pG de l'ébauche | Vitest |
| E02-REQ-05 | Historique 20 ; 20 ; 20, 100 points | P50 = P85 = 5 ; aucun NaN ni Infinity | Vitest |
| E02-REQ-06 | Historique 1 ; 1 ; 2, 1 000 points | Carte Gauss : « plus de 200 sprints » pour P50 et P85 | Vitest + Playwright |
| E02-REQ-07 | Lint et revue du module `engine` | La fonction Gauss ne reçoit que l'historique, les points et l'échéance | Vitest (signature) |
| E02-REQ-08 | Deux calculs, mêmes saisies, graines différentes | Mêmes P50, P85 et chances Gauss | Vitest |
| E02-REQ-09, 12 | Exemple chargé | Carte Gauss avec P85, P50, chances et barre Cavalier ; note sur les aléas dans les hypothèses | Playwright |
| E02-REQ-10, 11 | Exemple chargé | Courbe pointillée sur l'histogramme ; texte de remplacement avec P50, P85 et chances Gauss | Playwright |
| E02-REQ-16 | Exemple, quatre cibles MoSCoW | \|P85 Gauss − P85 Monte Carlo\| ≤ 2 pour chacune | Vitest |
| E02-REQ-17 | 5 calculs avec 5 cibles, Gauss compris | Meilleur temps ≤ 500 ms | Test CI |
| E02-REQ-18 | Échéance 5 puis 6 | Aucun nouveau tirage Monte Carlo ; chances Monte Carlo et Gauss mises à jour | Vitest (espion sur la simulation) |

Verify: Avec `npm run preview`, charger l'exemple (Must + Should, échéance 5) : la carte Gauss donne P85 6 sprints et ses chances, la courbe pointillée Cavalier suit l'histogramme, et la note rappelle que Gauss ignore run, feedback et équipe.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-comparaison-gauss/epic-comparaison-gauss.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#component-patterns
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md (AD-3, AD-4)
- ébauche — docs/ebauche/prevision-de-livraison.html, fonctions erf, Phi et le calcul de g50, g85 et pG

## Notes

- Decision: 2026-12-09 — « résultats proches » : P85 Gauss à ±2 sprints du P85 Monte Carlo. Choix du PO.
- Decision: 2026-12-09 — R15 (rétrospective E01) traité ici : Gauss ajoute un calcul à chaque cran de l'échéance.
- Assumption: la recherche du P50 et du P85 Gauss s'arrête à 200 sprints, comme Monte Carlo (voir les Notes de l'epic).
