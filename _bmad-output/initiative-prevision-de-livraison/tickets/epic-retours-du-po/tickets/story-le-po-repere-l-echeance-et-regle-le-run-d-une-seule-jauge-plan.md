---
title: "Le PO repère l'échéance et règle le run d'une seule jauge"
type: feature
ticket: '3'
created: '2026-12-12'
status: draft
baseline_revision: '7e32a2ed1dc5c472c8176ac6ebe0677d53fa3681'
route: full
route_source: auto
risk: low
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
  - _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
  - docs/charte-graphique-ovia.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E08-REQ-18, E08-REQ-19, E08-REQ-20, E08-REQ-21, E08-REQ-22 ; INV-1

**Problem:** Le trait de l'échéance se perd sur le graphique, et deux curseurs séparés règlent un seul run, du départ à la fin du projet.

**Approach:** Épaissir le trait de l'échéance et renforcer son étiquette dans le greffon du graphique (donc aussi dans le PDF) ; remplacer les deux curseurs du run par une jauge de 0 à 60 % à deux poignées, Début (au plus 30 %) et Fin, qui peuvent se croiser.

## Boundaries & Constraints

**Always:** INV-1. Les réglages du run, leurs bornes (Début 0 à 30 %, Fin 0 à 60 %, pas de 5 %) et le format Prévision ne changent pas : seule la saisie change. Couleurs de la charte, sans bleu ; graphique dessiné avec `devicePixelRatio` ≥ 3 (AD-3).

**Never:** Toucher la jauge du feedback, le moteur ou le calcul ; ajouter une bibliothèque de curseur ; toucher l'arrondi des chances (story 8.2) ou les techniques (story 8.1).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E08-REQ-18 | Échéance | Exemple, écran et PDF | Trait de l'échéance plus épais qu'avant (1,5 → 3 px à l'échelle 1), étiquette en gras | — |
| E08-REQ-19 | Jauge | Carte « Vélocité et échéance » | Une jauge du run de 0 à 60 %, deux poignées Début et Fin ; plus deux curseurs | — |
| E08-REQ-19 | Mêmes chiffres | Début 10 %, Fin 30 % | Même P85 Monte Carlo qu'avec les deux curseurs de E03 | — |
| E08-REQ-20 | Borne de Début | Début poussée au-delà de 30 % (souris ou clavier) | Début reste à 30 %, à l'écran et dans la Prévision | — |
| E08-REQ-21 | Poignées croisées | Début 20 %, Fin 10 % | Réglage accepté, run qui baisse | — |
| E08-REQ-22 | Clavier | Flèches sur chaque poignée | Pas de 5 % ; noms « Run au départ » et « Run en fin de projet » | — |
| Mise en page | Sept tailles de `e2e/mise-en-page.spec.ts` | Exemple, run et feedback réglés | La colonne de prévision ne défile pas | — |

</frozen-after-approval>

## Code Map

- `frontend/src/app/charts/histogram-chart/histogram-chart.ts` -- `deadlinePlugin` (vers la ligne 305) : `lineWidth = 1.5 * scale`, étiquette `700 12px` ; c'est le même canevas que l'image du PDF (`chartPng`).
- `frontend/src/app/export/forecast-pdf.ts` -- légende du graphique (vers la ligne 614) : trait Violine de l'échéance, `setLineWidth(0.5)`.
- `frontend/src/app/ui/velocity-card/velocity-card.ts` -- `hazardSliders` : entrées `run-start` et `run-end` (lignes 105-137), `onHazardInput`, `stepHazard`, `ticksFor`, `fill` ; l'entrée `feedback` reste telle quelle.
- `frontend/src/app/ui/velocity-card/velocity-card.html` -- boucle `@for (slider of hazardSliders())` : rendre la jauge du run avant la boucle du feedback.
- `frontend/src/styles.css` -- `input[type='range']` (vers la ligne 542), piste `--fill`, poignées WebKit et Firefox.
- `frontend/src/app/forecast/forecast-store.ts` -- `setRunStart` (déjà borné à 30) et `setRunEnd` : à réutiliser, ne pas modifier.
- Tests : `e2e/run-feedback.spec.ts` (`SLIDERS`, `setSlider`, `slider(page, 'run-start')`, attribut `max`), `e2e/mise-en-page.spec.ts`, `charts/histogram-chart/histogram-chart.spec.ts`, `export/forecast-pdf.spec.ts`.

## Tasks & Acceptance

**Execution:**
- [ ] `frontend/src/app/charts/histogram-chart/histogram-chart.ts` -- trait de l'échéance à `3 * scale`, étiquette `800 13px` sur un liseré blanc (comme la mention des tirages au-delà) ; exporter les constantes du trait pour le test.
- [ ] `frontend/src/app/export/forecast-pdf.ts` -- trait de la légende de l'échéance à 1 mm.
- [ ] `frontend/src/app/ui/velocity-card/velocity-card.ts`, `.html`, `frontend/src/styles.css` -- jauge du run à deux poignées.
- [ ] Tests Vitest (trait et étiquette) et Playwright (une ligne de la matrice chacune ; `run-feedback.spec.ts` adapté à la jauge ; mise en page).

**Acceptance Criteria:**
- E08-REQ-22: WHEN une poignée a le focus et que le PO appuie sur une flèche, the system shall déplacer cette poignée seule de 5 %.
- E08-REQ-19: WHEN le PO règle la jauge, the system shall recalculer la prévision pendant le glissement, comme les curseurs d'avant.

## Implementation Notes

## Plan Change Log

## Review Triage Log

## Design Notes

- **Jauge :** deux `<input type="range">` superposés sur une même piste de 0 à 60, pas 5, ids `run-start` et `run-end` gardés (les e2e et `aria-describedby` s'y fient), `aria-label` « Run au départ » et « Run en fin de projet », `aria-valuetext` gardés. La piste ne capte pas le pointeur (`pointer-events: none`), seules les poignées le captent. Ainsi le clavier natif donne le pas de 5 % et les poignées se croisent sans code.
- **Borne de Début :** `max` vaut 60 pour partager la piste ; dans `onRunStartInput`, si la valeur dépasse 30, remettre `input.value = '30'` avant `store.setRunStart` (qui borne déjà). Un repère « 30 » marque la limite de Début.
- **Remplissage :** la piste remplit en Cavalier l'écart entre les deux poignées (`--from`, `--to`), qu'elles soient croisées ou non.
- **En-tête :** « Run » avec la valeur « Début 10 % · Fin 30 % » ; l'aide du run en fin de projet reste sous la jauge.
- **Boutons − et + :** retirés pour la jauge du run (deux poignées les rendraient ambigus) ; gardés pour l'échéance et le feedback.
- **Poignées :** même poignée de 24 px que le curseur d'échéance ; Début en Cavalier plein, Fin en Cavalier sur fond blanc, pour les distinguer sans compter sur la couleur seule (le nom est lu et la valeur est écrite).

## Verification

**Commands:**
- `cd frontend && PATH=/opt/node24/bin:$PATH npm run lint && npm run format:check` -- expected: aucun écart.
- `cd frontend && PATH=/opt/node24/bin:$PATH npm test` -- expected: tout vert, perf comprise.
- `cd frontend && PATH=/opt/node24/bin:$PATH npm run build && PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium npx playwright test --trace off` -- expected: tout vert.

**Manual checks (if no CLI):**
- Capture de l'exemple chargé (écran et PDF) : le trait de l'échéance se voit nettement ; la jauge montre deux poignées, réglables au clavier.
