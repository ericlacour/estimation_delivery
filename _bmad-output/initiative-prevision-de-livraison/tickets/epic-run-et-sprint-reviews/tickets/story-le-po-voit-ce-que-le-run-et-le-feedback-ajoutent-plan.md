---
title: 'Le PO voit ce que le run et le feedback ajoutent'
type: feature
ticket: '2'
created: '2026-12-11'
status: built
baseline_revision: 'a39637f48beabeae8ea3a18002a5b25eac513862'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-run-et-sprint-reviews/tickets/story-le-po-ajoute-le-run-et-le-feedback-a-sa-prevision-plan.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E03-REQ-14, E03-REQ-15, E03-REQ-16, E03-REQ-17, E03-REQ-18, E03-REQ-19, E03-REQ-20, E03-REQ-25, E03-REQ-26, E03-REQ-27 · INV-1, INV-2, INV-6 · OKR-4, OKR-5

**Problem:** Le PO voit son P85 augmenter avec le run et le feedback, sans savoir de combien chacun le pousse : il risque d'ajouter sa marge habituelle par-dessus. Avec du feedback, de rares tirages très longs étirent aussi l'axe du graphique et tassent la partie utile.

**Approach:** Pour la cible affichée, trois simulations de plus avec la graine de la Prévision (sans aléas, run seul, feedback seul) donnent les sprints ajoutés au P85. Un encart sous la carte Monte Carlo les affiche avec les moyennes du feedback ; les hypothèses du PDF les reprennent ; l'aide explique le run et le feedback avec les réglages en cours. L'axe du graphique s'arrête au 99e percentile des tirages, avec une mention des tirages au-delà.

## Boundaries & Constraints

**Always:** INV-1, INV-2 (Gauss inchangée), INV-6. Les chiffres de la prévision, de la comparaison et de Gauss de la story 3.1 ne changent pas ; le format Prévision reste en v3. Les textes lisent les paramètres dans `model` (AD-6) et ne recopient aucune valeur. Les ajouts portent sur le P85 Monte Carlo de la cible affichée seulement.

**Decision (PO, 2026-12-11) :** E03-REQ-27 a deux seuils, ajouts compris : 500 ms avec run 20 → 40 % et feedback 2, 1 500 ms curseurs au maximum (technique Note, cinq cibles).

**Decision (PO, 2026-12-11) :** l'axe des sprints du graphique, à l'écran et dans le PDF, s'arrête au 99e percentile des tirages Monte Carlo ; il couvre toujours l'échéance et la courbe de Gauss. Une mention donne la part des tirages au-delà (« 0,4 % des tirages au-delà de 12 sprints »).

**Never:** Ajouts dans la comparaison des cibles ou sur les chances de tenir l'échéance ; nouveau champ dans le format Prévision ; changement des tirages du moteur ou de la loi de Gauss.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E03-REQ-14 à 16 | Exemple, run 10 % → 30 %, feedback 1 | Écran | P85 sans run ni feedback, sprints ajoutés par le run seul, par le feedback seul, par les deux | — |
| E03-REQ-14 | Run seul réglé | Écran | P85 sans aléas et ajout du run ; ni ajout du feedback ni ajout des deux | — |
| E03-REQ-17 | Ajout des deux > somme des ajouts seuls | Calcul | Phrase « ils se renforcent » (décision du PO du 2026-12-12 : la phrase longue fait défiler la prévision à 1160 × 630) | Égal ou inférieur : pas de phrase |
| E03-REQ-18 | Feedback 1 | Écran | Moyennes par tirage : US de feedback, US dans la cible, points ajoutés | — |
| E03-REQ-19 | Mêmes saisies, deux calculs | Calcul | Mêmes ajouts au chiffre près, graine de la Prévision | — |
| E03-REQ-20 | Run et feedback à 0 | Écran | Aucun ajout, aucun encart | — |
| E03-REQ-20 | Un P85 compté dans un ajout au plafond de 200 sprints | Calcul | « plus de 200 sprints » à la place du nombre ajouté | — |
| E03-REQ-25 | Exemple, run et feedback réglés, PDF | PDF | Hypothèses : mêmes ajouts que l'écran | Encadré borné : version abrégée |
| E03-REQ-26 | Exemple, run et feedback réglés, aide ouverte | Aide | Explication du run et du feedback avec les réglages en cours | À zéro : explication sans chiffres réglés |
| Axe | Feedback réglé, tirages rares au-delà du 99e percentile | Graphique écran et PDF | Axe coupé au 99e percentile (échéance et Gauss couvertes), mention de la part au-delà | Aucun tirage au-delà : pas de mention |
| E03-REQ-27 | Note, 5 cibles, run 20 → 40 % et feedback 2, ajouts compris | Meilleur de cinq calculs | ≤ 500 ms | CI échoue |
| E03-REQ-27 | Note, 5 cibles, curseurs au maximum, ajouts compris | Meilleur de cinq calculs | ≤ 1 500 ms | CI échoue |

</frozen-after-approval>

## Code Map

- `frontend/src/app/engine/monte-carlo.ts` -- `MonteCarloOutput` rend déjà `feedbackStories`, `feedbackStoriesInTarget`, `feedbackPoints` (totaux sur les tirages) ; `percentileFromCounts` pour le 99e percentile. Aucun changement des tirages.
- `frontend/src/app/model/forecast.ts` -- `ForecastResult.monteCarlo` : ajouter les moyennes du feedback par tirage.
- `frontend/src/app/forecast/forecast-calculation.ts` -- `simulateTargets`, `simulationTargetFor`, `NO_HAZARDS` (de `model`) : nouvelle fonction pure des ajouts (P85 sans aléas, run seul, feedback seul, les deux ; plafond ; renforcement) ; `buildResult` remplit les moyennes.
- `frontend/src/app/forecast/forecast.service.ts` -- nouveau signal calculé des ajouts, mémoïsé sur vélocités, graine, réglages et cible affichée ; réutiliser la simulation principale quand une variante lui est identique (run seul quand le feedback est nul, etc.).
- `frontend/src/app/ui/forecast-panel/` -- encart sous la carte Monte Carlo (une ou deux phrases), absent à zéro.
- `frontend/src/app/ui/format.ts` -- textes des ajouts et des moyennes, partagés par l'écran et le PDF.
- `frontend/src/app/ui/export-pdf/forecast-report.ts` -- ligne d'hypothèse des ajouts (avec une version abrégée) ; le rapport reçoit les ajouts.
- `frontend/src/app/ui/help-dialog/` -- paragraphe run et feedback dans la colonne Monte Carlo ; texte « pourquoi les méthodes s'écartent » qui cite le run et le feedback quand ils sont réglés.
- `frontend/src/app/charts/histogram-chart/histogram-chart.ts` -- `toChartData` : borne haute au 99e percentile ; part des tirages au-delà ; mention dessinée dans le canevas (donc dans le PNG du PDF) et reprise dans `altText`.
- `frontend/src/app/forecast/forecast.service.spec.ts` -- tests de performance `bestOfFiveWithHazards` : lire aussi les ajouts.
- Ne pas toucher : `engine/gauss.ts`, `engine/sample-futures.ts`, `contract/`.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/app/model/forecast.ts`, `forecast/forecast-calculation.ts` + spec -- moyennes du feedback dans le Résultat ; fonction des ajouts -- E03-REQ-14 à 20.
- [x] `frontend/src/app/forecast/forecast.service.ts` + spec -- signal des ajouts ; tests de même graine, de plafond, et perf aux deux seuils, ajouts compris -- E03-REQ-19, 27.
- [x] `frontend/src/app/ui/format.ts`, `ui/forecast-panel/*` -- encart des ajouts et des moyennes -- E03-REQ-14 à 18, 20.
- [x] `frontend/src/app/ui/export-pdf/forecast-report.ts`, `ui/export-pdf/pdf-export.service.ts` + spec -- ajouts dans les hypothèses du PDF -- E03-REQ-25.
- [x] `frontend/src/app/ui/help-dialog/*` -- explication du run et du feedback -- E03-REQ-26.
- [x] `frontend/src/app/charts/histogram-chart/histogram-chart.ts` + spec -- axe au 99e percentile et mention.
- [x] `frontend/e2e/run-feedback.spec.ts` (et specs de mise en page touchées) -- ajouts à l'écran et dans le PDF, run seul, zéro, aide, axe coupé.

**Acceptance Criteria:**
- INV-2: WHEN le PO règle le run ou le feedback, the system shall laisser Gauss et ses chiffres inchangés.
- E03-REQ-20: WHILE le run et le feedback sont à zéro, the system shall afficher la prévision exactement comme à la fin de la story 3.1, graphique excepté.

## Implementation Notes

- Calcul : `hazardVariantsOf`, `simulateHazardVariants`, `buildHazardContributions` (pures, `forecast-calculation.ts`) ; le service mémoïse les variantes sur vélocités, graine, réglages et cible affichée (`sameHazardVariantInputs`) et lit la simulation principale pour la variante qui lui est identique (run seul sans feedback, feedback seul sans run). Le Résultat porte `monteCarlo.feedback` (moyennes par tirage).
- Plafond : un ajout dont un des deux P85 comptés est au plafond (tirages arrêtés) est marqué `capped` ; le texte dit « porte le P85 à plus de 200 sprints », sans phrase de renforcement.
- Texte (`ui/format.ts`, partagé par l'écran, l'aide et le PDF) : « Sans run ni feedback : P85 6 sprints. Le run ajoute 1 sprint, le feedback 1 sprint, les deux ensemble 3 sprints : ils se renforcent. » puis « En moyenne par tirage : 6,6 US de feedback, 4,4 dans la cible, +31,8 points. » Forme courte du PDF : « Ajouts au P85 (6 sprints sans run ni feedback) : run +1, feedback +1, les deux +3 ».
- Axe : 99e percentile lu sur la distribution du Résultat (même rang ⌊p × N⌋ que le moteur), mention dessinée en haut à droite du tracé (donc dans le PNG du PDF) et ajoutée au texte de remplacement ; part au dixième de pourcent (`formatFinePercent`, « < 0,1 % » pour une part non nulle qui s'arrondit à zéro).
- Performance mesurée, ajouts compris : environ 55 ms par calcul (run 20 → 40 %, feedback 2) et 350 ms curseurs au maximum, technique Note, cinq cibles.

## Plan Change Log

- 2026-12-11 — Encart : sous la seule carte Monte Carlo (≈ 320 px de large), il prenait cinq à sept lignes et faisait déborder la prévision de 33 à 80 px de 1160 × 630 à 1280 × 720 (spec de mise en page). Il passe sous les cartes de méthode et la comparaison, sur toute la largeur, au filet Point Monte Carlo, en un paragraphe ; sous 700 px de haut, il se resserre et le titre « La prévision » n'est plus que lu par les lecteurs d'écran (`:has(.hazard-note)`). Texte raccourci pour tenir en deux lignes à 1160 px : verbe « ajoute » sous-entendu, « ils se renforcent » (texte indicatif des Design Notes) au lieu de « le run et le feedback se renforcent ». KEEP : mêmes chiffres, une ou deux phrases, absent à zéro.

## Review Triage Log

| # | Lens | Finding | Verdict | Evidence | Route |
|---|------|---------|---------|----------|-------|
| 1 | quick | `reinforce` compare les ajouts bruts, le texte affiche ≤ 0 comme « aucun sprint » | medium | Les variantes tirent des suites différentes : un ajout de −1 est possible ; run −1, feedback +1, les deux +1 donnent « ils se renforcent » sous 0 + 1 = 1 | patch |
| 2 | quick | `gap: 4px 8px` sous 700 px de haut s'applique aussi sans encart | low | `.forecast-top` change pour toute prévision, contrairement à E03-REQ-20 « comme à la fin de la story 3.1 » ; correction directe du sélecteur | patch |
| 3 | quick | « ils se renforcent » au lieu de la phrase figée « le run et le feedback se renforcent » | low | La matrice figée nommait la phrase longue ; rétablie, elle fait défiler la prévision de 11 px à 1160 × 630. Le PO a choisi « ils se renforcent » le 2026-12-12 et la matrice est mise à jour | patch (code ramené à « ils se renforcent ») |
| 4 | quick | Les variantes sont toutes retirées à chaque cran de curseur, même « sans aléas » | low | Réel, mais la variante sans aléas finit vite (≈ 6 sprints) et les deux seuils E03-REQ-27 passent ; la corriger demande une mémoïsation par variante | reject |
| 5 | quick | L'aide à zéro dit le run « réglé … sous l'échéance », réglé il suit l'avancement de la cible | low | « sous l'échéance » décrit la place des curseurs mais se lit comme une règle de calcul ; reformulation directe | patch |
| 6 | quick | Le test e2e du PDF ne vérifie pas la forme abrégée dans un encadré plein | low | La forme courte est testée en unitaire (`forecast-report.spec.ts`) et le repli abrégé est le mécanisme existant du PDF ; un e2e de plus dépasse une correction directe | reject |

## Design Notes

Ajouts : P85 sans aléas `p0`, run seul `pR`, feedback seul `pF`, les deux `pRF` (simulation principale). Ajout du run `pR − p0`, du feedback `pF − p0`, des deux `pRF − p0` ; renforcement si `pRF − p0 > (pR − p0) + (pF − p0)`. Un P85 au plafond (`formatSprintCount` le dit « plus de 200 sprints ») remplace le nombre ajouté par ce texte, et pas de phrase de renforcement. Les variantes sans run ou sans feedback se calculent avec la même graine ; la variante identique à la principale n'est pas retirée.

Texte indicatif (exemple, run 10 % → 30 %, feedback 1) :

> Sans run ni feedback : P85 6 sprints. Le run ajoute 1 sprint, le feedback 1 sprint, les deux ensemble 3 sprints : ils se renforcent.
> En moyenne par tirage : 2,1 US de feedback, dont 1,4 dans la cible, soit 10 points de plus.

Axe : borne haute = max(99e percentile des tirages, échéance, fin de la courbe Gauss) + 1, jamais au-delà du plafond. Si des tirages finissent au-delà de la borne, mention « {part} des tirages au-delà de {n} sprints ».

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucun écart
- `cd frontend && npm test` -- expected: tout vert, perf aux deux seuils
- `cd frontend && npm run build && npx playwright test` -- expected: tout vert (Chromium)

**Manual checks (if no CLI):**
- `npm run preview`, exemple, run 10 % → 30 %, feedback 1 : encart des ajouts, PDF identique, aide qui cite les réglages ; feedback 0,5 sur les Must : l'axe ne va plus jusqu'à 17.
