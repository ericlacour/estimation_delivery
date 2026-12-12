---
title: "Le PO repère l'échéance et règle le run d'une seule jauge"
type: feature
ticket: '3'
created: '2026-12-12'
status: built
baseline_revision: '7e32a2ed1dc5c472c8176ac6ebe0677d53fa3681'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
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
- [x] `frontend/src/app/charts/histogram-chart/histogram-chart.ts` -- trait de l'échéance à `3 * scale`, étiquette `800 13px` sur un liseré blanc (comme la mention des tirages au-delà) ; exporter les constantes du trait pour le test.
- [x] `frontend/src/app/export/forecast-pdf.ts` -- trait de la légende de l'échéance à 1 mm.
- [x] `frontend/src/app/ui/velocity-card/velocity-card.ts`, `.html`, `frontend/src/styles.css` -- jauge du run à deux poignées.
- [x] Tests Vitest (trait et étiquette) et Playwright (une ligne de la matrice chacune ; `run-feedback.spec.ts` adapté à la jauge ; mise en page).

**Acceptance Criteria:**
- E08-REQ-22: WHEN une poignée a le focus et que le PO appuie sur une flèche, the system shall déplacer cette poignée seule de 5 %.
- E08-REQ-19: WHEN le PO règle la jauge, the system shall recalculer la prévision pendant le glissement, comme les curseurs d'avant.

## Implementation Notes

- Greffon de l'échéance : `DEADLINE_LINE_WIDTH` (3), `DEADLINE_LABEL_WEIGHT` (800) et `DEADLINE_LABEL_SIZE` (13) exportés ; l'étiquette est tracée en blanc (`strokeText`, 4 px) puis remplie en Violine, décalée de 7 px du trait.
- Jauge : piste dessinée par `.run-gauge::before` (dégradé Blé / Cavalier entre `--from` et `--to`, parts de la piste alignées sur le centre des poignées de 24 px) ; repère de la limite de Début par `.run-gauge::after` et repère « 30 » en gras Violine. La poignée qui a le focus passe au-dessus de l'autre.
- En-tête : « Début <span data-testid="run-start-value"> · Fin <span data-testid="run-end-value"> » dans `data-testid="run-value"` : les e2e de E03 qui lisent `run-start-value` et `run-end-value` restent valables.
- Tests : `histogram-chart.spec.ts` (trait et étiquette de l'image du PDF), `forecast-pdf.spec.ts` (légende à 2,83 pt), `export-pdf.spec.ts` (E08-REQ-18 à l'écran et dans le PDF), `run-feedback.spec.ts` (E08-REQ-19 à 22 ; test E03 adapté : `max` 60, plus de boutons du run). `mise-en-page.spec.ts` couvre déjà l'exemple avec run et feedback réglés, sans changement.
- Correctifs de revue (passe 1) : poignée au focus au-dessus sur `:focus` ; à valeurs égales, Début au-dessus sous 30 %, Fin à partir de 30 % ; repère des 30 % sans pointeur, sous les entrées ; poignée Firefox à 24 px ; `aria-valuemax="30"` et « le maximum » à 30 %. `setHazards` des e2e attend l'affichage des réglages avant de lire les chiffres (instabilité de E03-REQ-12, 22 et 25).

## Plan Change Log

## Review Triage Log

### Passe 1 (lentille quick) — high 0, medium 2, low 2, false 0, maybe-false 0

| Verdict | Route | Constat | Preuve / action |
|---|---|---|---|
| medium | patch | Poignées à la même valeur (0 % / 0 % par défaut) : `#run-end`, après dans le DOM, couvre `#run-start` ; à la souris, Début ne se saisit pas, et `:focus-visible` ne s'applique pas après un clic. | Vérifié dans `styles.css` : `z-index` seulement sur `:focus-visible`. Correctif : `:focus`, et Début au-dessus quand les deux valeurs sont égales et sous 30 %. |
| medium | patch | Le repère des 30 % (`.run-gauge::after`) est peint au-dessus des poignées et capte le pointeur : Début posée à 30 % ne se saisit plus en son centre. | Vérifié : pseudo-élément positionné, sans `pointer-events: none`. Correctif : `pointer-events: none`, sous les entrées. |
| low | patch | Firefox : poignée de 18 px, alors que la piste et le repère supposent 24 px ; décalage jusqu'à 3 px. | Vérifié : `::-moz-range-thumb` non redimensionnée dans la jauge. Correctif direct : 24 px dans `.run-gauge`. |
| low | patch | « Run au départ » annoncé de 0 à 60 % : la limite de 30 % n'est pas dite aux lecteurs d'écran. | Vérifié : `max` 60, pas d'`aria-valuemax`. Correctif direct : `aria-valuemax="30"` et la limite dans le texte de valeur à 30 %. |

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
