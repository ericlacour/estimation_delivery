---
id: 3
type: story
title: "Le PO repère l'échéance et règle le run d'une seule jauge"
parent: epic-retours-du-po
covers: [E08-REQ-18, E08-REQ-19, E08-REQ-20, E08-REQ-21, E08-REQ-22]
okrs: []
invariants: [INV-1]
context: [_bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html, _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, docs/charte-graphique-ovia.md]
after: [epic-run-et-sprint-reviews]
refined: true
hitl: false
risk: low
---

# Le PO repère l'échéance et règle le run d'une seule jauge

## Description

Le trait de l'échéance ressort sur le graphique de l'écran et du PDF. Une seule jauge, avec deux poignées Début et Fin, règle le run au départ et en fin de projet.

## Requirements

- **E08-REQ-18 — Échéance visible :** Le graphique de l'écran et du PDF doit dessiner l'échéance d'un trait plus épais, avec une étiquette en gras.
- **E08-REQ-19 — Jauge unique du run :** L'écran doit régler le run sur une seule jauge de 0 à 60 %, avec deux poignées Début et Fin.
- **E08-REQ-20 — Bornes du run :** La jauge doit limiter la poignée Début à 30 %.
- **E08-REQ-21 — Poignées croisées :** La jauge doit laisser la poignée Début passer devant la poignée Fin.
- **E08-REQ-22 — Jauge au clavier :** Chaque poignée doit se régler au clavier, par pas de 5 %, et porter son propre nom lu par les lecteurs d'écran.

## Invariants & Boundaries

- Binding invariants: `INV-1` (jamais une date sans probabilité)
- Must not change: les réglages du run, leurs bornes et le format Prévision ; seule la saisie change.
- Must not change: la jauge du feedback.
- Couleurs de la charte seulement, sans bleu ; graphique dessiné avec `devicePixelRatio` ≥ 3 (AD-3).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E08-REQ-18 | Exemple, écran et PDF | Trait de l'échéance plus épais qu'aujourd'hui, étiquette en gras | Vitest + capture |
| E08-REQ-19 | Carte « Vélocité et échéance » | Une jauge du run, deux poignées Début et Fin | Playwright |
| E08-REQ-19 | Début 10 %, Fin 30 % | Même P85 Monte Carlo qu'avec les deux curseurs de E03 | Playwright |
| E08-REQ-20 | Début poussée au-delà de 30 % | Début reste à 30 % | Playwright |
| E08-REQ-21 | Début 20 %, Fin 10 % | Réglage accepté, run qui baisse | Playwright |
| E08-REQ-22 | Flèches du clavier sur chaque poignée | Pas de 5 % ; noms « Run au départ » et « Run en fin de projet » lus | Playwright |
| Mise en page | Sept tailles de fenêtre de la spec de mise en page | La colonne de prévision ne défile pas | Playwright |

Verify: Avec `npm run preview`, charger l'exemple : le trait de l'échéance se voit nettement ; régler Début à 10 % et Fin à 30 % sur la jauge, au clavier : le P85 Monte Carlo change comme avec les deux curseurs d'avant.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-retours-du-po/epic-retours-du-po.md, section Requirements
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#accessibility-floor
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
- design — docs/charte-graphique-ovia.md
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md (AD-3)

## Notes

- Assumption: l'épaisseur du trait et la mise en valeur de l'étiquette suivent la charte (Violine) ; le rendu exact se décide à la construction et se valide sur capture par le PO.
