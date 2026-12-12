---
title: "Les chances s'accordent au P85, et une US peut valoir 0 point"
type: feature
ticket: '2'
created: '2026-12-12'
status: built
baseline_revision: '92a6edd74b4667d4065825015e6fec289cecfd04'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 1
context:
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E08-REQ-13, E08-REQ-14, E08-REQ-15, E08-REQ-16, E08-REQ-17 ; INV-1, INV-11

**Problem:** Les chances s'arrondissent au plus proche : 84,96 % s'affiche « 85 % » alors que le P85 dépasse l'échéance. Et une US à 0 point, qui ne coûte rien, est refusée.

**Approach:** Arrondir les chances à l'entier inférieur par une seule fonction d'affichage, partagée par l'écran, les graphiques et le PDF ; accepter 0 point, refuser les points négatifs avec leur raison, et afficher un message quand la cible ne compte que des US à 0 point.

## Boundaries & Constraints

**Always:** INV-1, INV-11. Le calcul des chances, du P50 et du P85 ne change pas : seul leur affichage. « < 1 % » reste pour des chances non nulles sous 1 %, « > 99 % » pour des chances presque certaines. Une US à 0 point compte comme une US dans la part de feedback de la cible (E03). Une US à points négatifs est ignorée, en rouge, jamais corrigée.

**Never:** Changer les pourcentages qui ne sont pas des chances (part des points du backlog, part des tirages au plafond, plafond du run). Toucher la technique de priorisation (story 8.1) ou le graphique et la jauge du run (story 8.3).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E08-REQ-13, 14 | Prévision du PO du 2026-12-11 | Les Must à 79 points ; historique 10, 12, 15, 16, 15, 18, 17, 12, 15, 13, 15, 12 ; échéance 6 | Gauss : « 84 % » de chances en 6 sprints, P85 7 sprints, à l'écran et dans le PDF | — |
| E08-REQ-13 | Monte Carlo | 8 496 tirages sur 10 000 dans l'échéance | « 84 % » | — |
| E08-REQ-13 | Part exacte | 2 900 tirages sur 10 000 | « 29 % » (pas 28 % par erreur d'arrondi binaire) | — |
| E08-REQ-15 | US à 0 point | « Revue ; 0 ; M » | US valide, comptée dans la cible et dans son nombre d'US | — |
| E08-REQ-16, INV-11 | Points négatifs | « Bug ; -1 ; M » (ou « −1 ») | Case rouge ; « US k : « -1 » : les points ne peuvent pas être négatifs » | US ignorée |
| E08-REQ-17, INV-1 | Cible sans points | Toutes les US de la cible à 0 point | Message à la place de la prévision, distinct de la cible vide ; aucune date | — |

</frozen-after-approval>

## Code Map

- `frontend/src/app/model/display-format.ts` -- `formatPercent` (arrondi au plus proche, cas « < 1 % » et « > 99 % ») ; ajouter `formatChances` à côté, mêmes cas limites, entier inférieur.
- Appels de chances à basculer sur `formatChances` : `ui/forecast-panel/forecast-panel.ts` (96, 133), `ui/target-comparison/target-comparison.ts` (57, 59), `ui/export-pdf/forecast-report.ts` (91, 166, 167, 231), `ui/help-dialog/help-dialog.ts` (101, 121, 122, 159, 285, 296), `charts/histogram-chart/histogram-chart.ts` (106, 108). Garder `formatPercent` pour `target-card.ts:44` (part des points), `forecast-panel.ts:101` (tirages au plafond), `help-dialog.ts:142` (plafond du run), `forecast-report.ts:95-96` (85 % et 50 % fixes).
- `frontend/src/app/ui/format.ts` -- réexporte les formats du modèle vers `ui` ; y ajouter `formatChances`.
- `frontend/src/app/backlog-import/backlog-validator.ts` -- `parsePoints` : regex `POSITIVE_DECIMAL`, refus de 0 à lever, raison des négatifs à ajouter.
- `frontend/src/app/forecast/forecast-calculation.ts` -- `MissingInputs`, `missingInputsFor` (`target: summary.points <= 0`) ; les cibles à 0 point ne sont déjà pas simulées (`simulationInputsFor`, `simulateHazardVariants`).
- `frontend/src/app/ui/labels.ts` -- `missingInputsText` : phrase de la cible vide, à compléter pour la cible sans points.
- Specs : `model/display-format.spec.ts`, `backlog-import/backlog-validator.spec.ts` (attend aujourd'hui le refus de « 0 » et « -3 »), `forecast/forecast.service.spec.ts`, `ui/export-pdf/forecast-report.spec.ts` ; e2e `e2e/prevision.spec.ts`, `e2e/edition.spec.ts`.
- Ne pas toucher : `engine/` (gauss, monte-carlo).

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/app/model/display-format.ts`, `ui/format.ts` -- `formatChances(share, p85BeyondDeadline = false)` ; tests de la matrice (84,96 %, 29 %, < 1 %, > 99 %, 0, 1) et du plafond à 84 % (0,85 et 0,8500 avec P85 au-delà de l'échéance).
- [x] Appels de chances listés au Code Map -- passer à `formatChances`, avec `p85 > deadline` de la même méthode partout où le P85 est connu (cartes Monte Carlo et Gauss, lignes Monte Carlo de la comparaison, PDF, aide, texte du graphique).
- [x] `frontend/src/app/backlog-import/backlog-validator.ts` -- 0 accepté, négatif refusé avec sa raison ; specs mises à jour.
- [x] `frontend/src/app/forecast/forecast-calculation.ts`, `ui/labels.ts` -- message de la cible sans points.
- [x] Specs Vitest et Playwright -- une ligne de test par ligne de la matrice, dont la prévision du PO à l'écran (Playwright) et dans le PDF (Vitest) ; un test Vitest de la règle sur un décompte Monte Carlo réel de 8 500 tirages sur 10 000 dans l'échéance (P85 = échéance + 1, « 84 % ») ; aucune assertion de E08-REQ-14 sous condition (`if (p85 > deadline)`) : les données du test doivent fixer le cas.

**Acceptance Criteria:**
- E08-REQ-14: IF le P85 (Monte Carlo ou Gauss) dépasse l'échéance, THEN le pourcentage affiché des chances de la même méthode shall être inférieur à 85 %.
- INV-1: WHEN la cible ne compte que des US à 0 point, the system shall n'afficher ni P50, ni P85, ni chances.

## Implementation Notes

- `formatChances` est dans `model/display-format.ts` et réexporté par `ui/format.ts` ; tous les appels du Code Map y sont passés, y compris `help-dialog.ts:159` (chance qu'une US de feedback entre dans la cible) : 12/18 s'y affiche désormais « 66 % » au lieu de « 67 % ».
- Effets attendus de l'entier inférieur sur les e2e existants : l'exemple Must + Should à 6 sprints passe de « 99 % » à « 98 % » (Monte Carlo), et l'aide du feedback de « 67 % » à « 66 % ».
- Les raisons de points refusés « 0 » des e2e existants (`prevision.spec.ts`, `export-pdf.spec.ts`) ont été remplacées par des points négatifs, pour garder ce qu'ils vérifient.
- Le texte de la cible sans points est testé dans un nouveau `ui/labels.spec.ts` : le lint interdit à `forecast` d'importer `ui`.
- Prévision du PO : Gauss donne 84,96 % en 6 sprints, P85 7 sprints, affiché « 84 % » (Vitest pour le PDF, Playwright pour l'écran).
- Flakiness préexistante, constatée aussi sur `baseline_revision` : `run-feedback.spec.ts` (tests des lignes 122, 196 et 306) lit les chiffres avant que les curseurs du run et du feedback aient fini de recalculer ; un écart transitoire de `mise-en-page.spec.ts` (1160 × 630, run et feedback) sous charge, non reproduit ensuite.

## Plan Change Log

- **Boucle 1 (2026-12-12) :** constat de la revue : avec exactement 8 500 tirages sur 10 000 dans l'échéance, Monte Carlo affiche « 85 % » et un P85 à l'échéance + 1 (E08-REQ-14 violé). Amendé : Design Notes (plafond lié au P85, arrondi au milliardième), tâches 1, 2 et 5. État évité : une fonction d'affichage seule, aveugle au P85 ; un test E08-REQ-14 gardé par un `if`. KEEP : tout le reste de la passe 1 (patch cité en Design Notes).

## Review Triage Log

### Passe 1 (lentille quick) — high 0, medium 2, low 1, false 1, maybe-false 0

| Verdict | Route | Constat | Preuve / action |
|---|---|---|---|
| medium | bad_plan | Monte Carlo : 8 500 tirages sur 10 000 dans l'échéance → « 85 % » avec un P85 à l'échéance + 1. | Vérifié : `percentileFromCounts` rend le sprint où `seen > ⌊0,85 × N⌋`. Plan amendé (plafond lié au P85), boucle 1. |
| medium | bad_plan | Les tests E08-REQ-14 de l'écran et du PDF n'affirment Monte Carlo que sous `if (p85 > deadline)` ; le cas des 8 500 tirages n'est testé nulle part. | Vérifié dans `prevision.spec.ts` et `forecast-report.spec.ts`. Même racine : intégré à la tâche 5 amendée. |
| low | bad_plan | Arrondi au millionième : une part Gauss dans [0,8499995 ; 0,85) s'affiche « 85 % » avec un P85 au-delà. | Vérifié (`gauss.ts`, `firstReaching` à ≥ 0,85). Arrondi au milliardième intégré au replan. |
| false | — | `help-dialog.ts:159` : la part des US passerait à l'entier inférieur, contre la section Never. | Le texte l'affiche comme la chance qu'une US de feedback entre dans la cible (« entre dans la cible avec X de chances ») : c'est un pourcentage de chances, couvert par E08-REQ-13. |

### Passe 2 (lentille quick, après la boucle 1) — high 0, medium 0, low 1, false 0, maybe-false 0

| Verdict | Route | Constat | Preuve / action |
|---|---|---|---|
| low | rejeté | Ligne Gauss de la comparaison (écran et PDF) sans indicateur de P85 : une part dans [0,8499999995 ; 0,85) s'y affiche « 85 % » alors que la carte Gauss dit « 84 % ». | Vérifié : `buildComparison` ne garde pas `gauss.p85`. Fenêtre de 5·10⁻¹⁰ : improbable en usage ; le correctif ajoute un champ au type de la comparaison et deux appels. Rejeté selon la règle des constats `low` improbables. |

## Design Notes

- **Arrondi :** `Math.floor(Math.round(share * 1e9) / 1e7)`. L'arrondi au milliardième efface l'erreur binaire (0,29 × 100 = 28,999…, écart de l'ordre de 1e-14) avant l'entier inférieur ; les parts Monte Carlo sont des multiples de 1/10 000, donc toujours exactes.
- **Plafond lié au P85 (E08-REQ-14) :** `formatChances(share, p85BeyondDeadline)` rend au plus « 84 % » quand le P85 de la même méthode dépasse l'échéance. Monte Carlo lit son P85 au rang ⌊0,85 × N⌋ au sens strict (`engine/monte-carlo.ts`, `percentileFromCounts`) : 8 500 tirages sur 10 000 dans l'échéance donnent 0,85 tout rond mais un P85 à l'échéance + 1. Seul l'affichage sait concilier les deux sans toucher au moteur. Gauss lit son P85 avec ≥ 0,85, donc la ligne Gauss de la comparaison, sans P85, reste juste avec l'arrondi seul.
- **Aide, part de feedback (`help-dialog.ts:159`) :** c'est la chance qu'une US de feedback entre dans la cible ; elle reste en `formatChances` (sans plafond).
- **KEEP (passe 1) :** le diff de la passe 1 est bon hors des points ci-dessus : `/tmp/claude-0/s/057006932011/scratchpad/diff-8-2-passe1-code.patch`. Le réappliquer (`git apply`) avant d'amender ; garder la lecture des points, `targetHasStories`, les textes, `labels.spec.ts` et les e2e.
- **Une fonction à part, pas `formatPercent` changé :** la décision du PO vise les chances ; la part des points du backlog (« 70 % ») ne doit pas devenir « 69 % ».
- **Points :** `0` et `0,0` acceptés ; `^[-−]\s?\d+(?:[.,]\d+)?$` (tiret ou signe moins) donne « « -1 » : les points ne peuvent pas être négatifs ». « -0 » vaut 0 et est accepté.
- **Cible sans points :** `MissingInputs` garde `target` et ajoute `targetHasStories` (`summary.storyCount > 0`). Texte : « la cible ne compte que des US à 0 point : choisissez une cible qui a des points ». La cible vide garde sa phrase.

## Verification

**Commands:**
- `cd frontend && PATH=/opt/node24/bin:$PATH npm run lint && npm run format:check` -- expected: aucun écart.
- `cd frontend && PATH=/opt/node24/bin:$PATH npm test` -- expected: tout vert, perf comprise.
- `cd frontend && PATH=/opt/node24/bin:$PATH npm run build && PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium npx playwright test --trace off` -- expected: tout vert.

**Manual checks (if no CLI):**
- Avec `npm run preview` : la prévision du PO affiche « 84 % » en Gauss avec un P85 de 7 sprints ; une US à 0 point est acceptée.
