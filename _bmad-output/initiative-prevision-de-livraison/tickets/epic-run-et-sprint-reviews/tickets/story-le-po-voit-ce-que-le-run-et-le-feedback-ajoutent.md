---
id: 2
type: story
title: "Le PO voit ce que le run et le feedback ajoutent"
parent: epic-run-et-sprint-reviews
covers: [E03-REQ-14, E03-REQ-15, E03-REQ-16, E03-REQ-17, E03-REQ-18, E03-REQ-19, E03-REQ-20, E03-REQ-25, E03-REQ-26, E03-REQ-27]
okrs: [OKR-4, OKR-5]
invariants: [INV-1, INV-2, INV-6]
context: [_bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html, _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# Le PO voit ce que le run et le feedback ajoutent

## Description

Le PO lit, sous la prévision, les sprints que le run seul, le feedback seul, puis les deux ensemble ajoutent au P85 de sa cible, et les points du feedback ; le PDF et l'aide le disent aussi. Il compare ainsi à sa marge de sécurité habituelle, au lieu de l'ajouter par-dessus.

## Requirements

Ajouts au P85 de la cible affichée
- **E03-REQ-14 — Ajout du run :** SI un run est réglé, ALORS l'écran doit afficher les sprints que le run seul ajoute au P85 Monte Carlo de la cible affichée.
- **E03-REQ-15 — Ajout du feedback :** SI un feedback est réglé, ALORS l'écran doit afficher les sprints que le feedback seul ajoute au P85 Monte Carlo de la cible affichée.
- **E03-REQ-16 — Ajout des deux :** SI un run et un feedback sont réglés, ALORS l'écran doit afficher les sprints qu'ils ajoutent ensemble au P85 de la cible affichée.
- **E03-REQ-16 — P85 sans aléas :** QUAND l'écran affiche un ajout, il doit aussi afficher le P85 Monte Carlo sans run ni feedback.
- **E03-REQ-17 — Renforcement :** SI le run et le feedback sont réglés tous les deux et que l'ajout de l'ensemble dépasse la somme des ajouts seuls, ALORS l'écran doit dire « ils se renforcent » (décisions du PO du 2026-12-12 et du 2026-12-14).
- **E03-REQ-18 — US de feedback :** SI un feedback est réglé, ALORS l'écran doit afficher le nombre moyen d'US de feedback par tirage.
- **E03-REQ-18 — US dans la cible :** SI un feedback est réglé, ALORS l'écran doit afficher le nombre moyen d'US de feedback classées dans la cible.
- **E03-REQ-18 — Points du feedback :** SI un feedback est réglé, ALORS l'écran doit afficher le nombre moyen de points que le feedback ajoute à la cible.
- **E03-REQ-19 — Même graine :** Le moteur doit calculer les P85 sans aléas, avec le run seul et avec le feedback seul, avec la graine de la Prévision.
- **E03-REQ-20 — Sans aléas :** SI le run et le feedback sont à zéro, ALORS l'écran ne doit afficher aucun ajout.
- **E03-REQ-20 — Plafond :** SI un P85 compté dans un ajout dépasse 200 sprints, ALORS l'écran doit dire « plus de 200 sprints » au lieu d'un nombre d'ajout.

PDF et aide
- **E03-REQ-25 — Ajouts dans le PDF :** SI un run ou un feedback est réglé, ALORS les hypothèses du PDF doivent donner les sprints ajoutés, comme l'écran.
- **E03-REQ-26 — Aide sur le run :** QUAND le PO ouvre « Comment ça marche ? », l'aide doit expliquer le run avec les réglages de la prévision en cours.
- **E03-REQ-26 — Aide sur le feedback :** QUAND le PO ouvre « Comment ça marche ? », l'aide doit expliquer le feedback avec les réglages de la prévision en cours.

Performance
- **E03-REQ-27 (OKR-5) — Temps de réponse :** La CI doit échouer si le meilleur de cinq calculs dépasse 500 ms avec un run de 20 → 40 % et un feedback de 2. Elle doit échouer s'il dépasse 1 500 ms avec le run et le feedback au maximum (décision du PO du 2026-12-11). Chaque calcul porte sur la technique Note et cinq cibles, ajouts et comparaison compris.

## Invariants & Boundaries

- Binding invariants: `INV-1` (jamais une date sans probabilité), `INV-2` (Gauss sans aléas), `INV-6` (hypothèses jointes)
- Must not change: les chiffres de la prévision, de la comparaison et de Gauss calculés par la story 1 ; le format Prévision (v3).
- Hors story : les ajouts dans la comparaison des cibles et sur les chances de tenir l'échéance (décision du 2026-12-11).
- Les textes de l'aide et des ajouts lisent les paramètres dans `model` (AD-6) ; ils ne recopient aucune valeur.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-14 à 16 | Exemple, run 10 % → 30 %, feedback 1 | P85 sans aléas, ajout du run, ajout du feedback, ajout des deux, en sprints | Vitest + Playwright |
| E03-REQ-17 | Cas où l'ajout des deux dépasse la somme | Phrase « ils se renforcent » | Vitest |
| E03-REQ-17 | Cas où l'ajout des deux égale la somme | Pas de phrase de renforcement | Vitest |
| E03-REQ-17 | Run et changement d'équipe sans feedback, ensemble au-delà de la somme | Pas de phrase de renforcement | Vitest |
| E03-REQ-14 | Run seul réglé | Ajout du run seul ; ni ajout du feedback ni phrase des deux | Playwright |
| E03-REQ-18 | Feedback 1 | US de feedback par tirage, celles de la cible, leurs points | Playwright |
| E03-REQ-19 | Mêmes saisies, deux calculs | Mêmes ajouts au chiffre près | Vitest |
| E03-REQ-20 | Run et feedback à 0 | Aucun ajout affiché | Playwright |
| E03-REQ-20 | Ajout au-delà du plafond de 200 sprints | « plus de 200 sprints » | Vitest |
| E03-REQ-25 | Exemple, run et feedback réglés, puis PDF | Hypothèses du PDF : mêmes ajouts que l'écran | Playwright |
| E03-REQ-26 | Exemple, run et feedback réglés, ouvrir l'aide | Explication du run et du feedback avec les réglages en cours | Playwright |
| E03-REQ-27 | Meilleur de cinq calculs, ajouts compris, Note, run 20 → 40 % et feedback 2 | ≤ 500 ms | Vitest (perf) |
| E03-REQ-27 | Meilleur de cinq calculs, ajouts compris, Note, run et feedback au maximum | ≤ 1 500 ms | Vitest (perf) |

Verify: Sur l'exemple avec 10 % de run au départ, 30 % en fin de projet et 1 US de feedback, l'écran donne le P85 sans aléas, l'ajout du run, celui du feedback, celui des deux, et les points du feedback ; le PDF dit la même chose ; à zéro, l'écran n'affiche aucun ajout.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-run-et-sprint-reviews/epic-run-et-sprint-reviews.md, section Requirements
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#component-patterns
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md (encadré des hypothèses)

## Notes

- Assumption: les ajouts s'affichent en une ou deux phrases sous la carte Monte Carlo ; le texte exact se décide à la construction, selon EXPERIENCE.md (décision de l'epic).
- E03-REQ-27 a deux seuils (décision du PO du 2026-12-11) : 500 ms avec run 20 → 40 % et feedback 2, 1 500 ms curseurs au maximum ; le moteur rend déjà feedbackStories, feedbackStoriesInTarget et feedbackPoints pour E03-REQ-18.
- Decision: 2026-12-11 — graphique de l'écran et du PDF : l'axe des sprints s'arrête au 99e percentile des tirages Monte Carlo (et couvre toujours l'échéance et la courbe de Gauss), avec une mention de la part des tirages au-delà, par exemple « 0,4 % des tirages au-delà de 12 sprints ». Raison : avec du feedback, quelques tirages rares vont jusqu'à 16 sprints et tassent la partie utile du graphique. Choix du PO.
