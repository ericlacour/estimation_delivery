---
title: 'Corrections A1 à A4 de la rétrospective E02'
type: bugfix
ticket: ''
created: '2026-12-10'
status: built
baseline_revision: '92ec734fb25fb9a132bea54649dd623ff6411619'
route: full
route_source: auto
risk: medium
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-comparaison-gauss/epic-comparaison-gauss-retrospective.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-comparaison-gauss/epic-comparaison-gauss.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-05, E02-REQ-06, E02-REQ-10, E02-REQ-13, E02-REQ-15, E02-REQ-21 · INV-1, INV-2 · actions A1 à A4 de la rétrospective E02 (G3 à G6, R1 à R8) ; report E01 « dernière barre au plafond »

**Problem:** L'aide attribue l'écart Monte Carlo / Gauss au run, au feedback et à l'équipe, que Monte Carlo ne modélise pas encore. Des vélocités égales mais décimales ne sont pas reconnues égales. Carte et graphique suivent deux règles « plus de 200 sprints ». Les en-têtes « MC » et « Gauss » cachent le mot « Chances ». La mémoire du N survit à un nouveau backlog et se perd au retour sur la technique Note. La courbe Gauss est lissée et coupée, et la dernière barre au plafond est mal étiquetée.

**Approach:** Corriger dans le moteur (égalité des vélocités, tolérance d'arrondi), une seule règle de plafond Gauss lue partout, textes de l'aide et en-têtes, mémoire du N selon la décision du PO, graphique sans lissage et sur toute la courbe ; ajouter les tests manquants ; écrire les deux décisions dans les Notes de l'epic E02.

## Boundaries & Constraints

**Always:**
- INV-1 : chaque nombre de sprints garde sa probabilité ; INV-2 : Gauss sans run, feedback ni équipe.
- `engine` pur, sans `Math.exp` ni `Math.random` ; résultats identiques d'un navigateur à l'autre (AD-1).
- Résultats inchangés pour tout historique et toute cible entiers (exemple : MC P85 6, P50 5, 83 % ; Gauss 6, 5, 81 %).
- Format Prévision inchangé ; couleurs de la charte, aucun bleu.
- Décision du PO (2026-12-10) : revenir à la technique Note reprend le dernier N (10 s'il n'y en a pas) ; coller un nouveau backlog (remplacement) oublie le N saisi et le dernier N, et une cible « 1 à N » repart à 10. L'ajout de lignes collées garde la mémoire.
- Règle σ = 0 (palier inclusif, F(n) = 1 si n·μ ≥ points) gardée et écrite dans l'epic.
- Décision du PO (2026-12-10, relecture) : à la barre du plafond, l'infobulle de chaque méthode dit « 200 sprints ou plus » dès qu'une part de sa barre est au-delà de 200 (tirages arrêtés au plafond, ou 1 − F(200) > 0), sinon « 200 sprints » ; l'étiquette de l'axe reste « plus de 200 » quand des tirages s'y sont arrêtés.
- Décision du PO (2026-12-10, relecture) : quand F(n) n'atteint pas 0,99 avant le plafond, l'axe va jusqu'au plafond (la courbe n'est jamais coupée) ; la courbe Gauss est tracée en segments droits, sans lissage.

**Never:**
- Modéliser le run, le feedback ou l'équipe (E03, E04).
- Toucher au calcul de erf ou au tirage Monte Carlo hors de la comparaison au seuil.
- Nouveau paramètre du modèle visible à l'écran.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-05 | Égales décimales | 3,3 ; 3,3 ; 3,3, 33 points, échéance 10 | σ = 0 ; Gauss et MC : P50 = P85 = 10, 100 % ; aide : message « Toutes les vélocités sont égales » | Aucun NaN |
| E02-REQ-05 | Arrondi | 1,1 ; 1,1 ; 1,1, 11 points | Gauss et MC : 10 sprints | — |
| A3 | Égalité entière | 10 ; 10 ; 10, 60 points | P50 = P85 = 6 | — |
| E02-REQ-06 | Plafond partiel | F(200) entre 0,5 et 0,85 | P50 sans « plus de » ; P85 « plus de 200 » dans la carte, l'aide, le texte de remplacement et l'infobulle | — |
| E02-REQ-21 | Retour par la technique | Note N = 30 → MoSCoW → Note | Cible « 1 à 30 », ligne 30 dans la comparaison | — |
| A2 | Nouveau collage | Note N = 30, puis « Remplacer » par un autre backlog Note | Cible « 1 à 10 », aucune ligne 30 | — |
| E02-REQ-10 | Axe | Courbe Gauss plus large que les tirages | Axe jusqu'au premier n où F(n) ≥ 0,99, sans dépasser 200 | — |
| A4 | Plafond MC | Tirages au plafond | Dernière barre « plus de 200 », aucune barre vide après | — |

</frozen-after-approval>

## Code Map

- `frontend/src/app/engine/velocity-stats.ts` -- `computeVelocityStats` : σ par n − 1 ; rendre σ = 0 exactement quand toutes les vélocités sont égales (`every(v => v === velocities[0])`). Sert à Gauss, à l'aide et à la carte vélocité.
- `frontend/src/app/engine/gauss.ts:47-53` -- palier σ = 0 : comparer `n * mean >= targetPoints - tolérance` ; `beyondCap` reste ; ajouter au résultat les drapeaux `p50Capped`, `p85Capped` (F(plafond) < niveau). Ne pas toucher à `erf`/`expNegative`.
- `frontend/src/app/engine/monte-carlo.ts:49` -- `while (done < targetPoints && …)` et `if (done < targetPoints)` : même tolérance d'arrondi (1,1 × 10 = 10,999…).
- `frontend/src/app/model/forecast.ts:89-103` -- `ForecastResult.gauss` : ajouter `p50Capped`, `p85Capped` ; corriger la doc de `beyondCap`.
- `frontend/src/app/model/display-format.ts:49-55` -- `gaussCapFlag` : à retirer au profit des drapeaux du Résultat (appelants : `forecast-panel.ts:100-101`, `help-dialog.ts:103-104`, `histogram-chart.ts:94`).
- `frontend/src/app/charts/histogram-chart/histogram-chart.ts` -- `capOf` (l. 121-125) : drapeau du niveau le plus proche ; `tension: 0.35` (l. 155) ; `toChartData` (l. 250-290) : `high`, étiquette du plafond, `gaussBeyondCap`.
- `frontend/src/app/ui/help-dialog/help-dialog.ts` -- `why` (l. 109-120), commentaire AD-6 (l. 44), `drawBell` (σ nul vient du moteur) ; `help-dialog.html:153-156` (`.help-plus`).
- `frontend/src/app/ui/target-comparison/target-comparison.html:10-31` -- en-têtes ; `.visually-hidden` existe (`styles.css:70`).
- `frontend/src/app/forecast/forecast.service.ts` -- `setTechnique` (l. 400-405), `replaceBacklogFromPaste` (l. 360-362), `update`, `currentNoteMax`, `rememberedNoteMax`.
- Tests : `engine/gauss.spec.ts`, `engine/monte-carlo.spec.ts`, `engine/velocity-stats.spec.ts`, `histogram-chart.spec.ts` (seul `toChartData` ; `app.spec.ts` montre `TestBed`), `forecast.service.spec.ts`, `display-format.spec.ts`, e2e `aide.spec.ts` (l. 53, 70 attendent les anciens textes), `comparaison.spec.ts`, `prevision.spec.ts`.
- Docs : `epic-comparaison-gauss.md` (Notes), `_bmad-output/deferred-work.md` (entrée « dernière barre »).

## Tasks & Acceptance

**Execution:**
- [x] `engine/velocity-stats.ts`, `engine/gauss.ts`, `engine/monte-carlo.ts` -- σ = 0 si vélocités égales ; tolérance `ARITHMETIC_TOLERANCE` relative (1e-9 × points) au seuil des points dans Gauss et MC ; drapeaux `p50Capped`/`p85Capped` -- R1, G3.
- [x] `model/forecast.ts`, `model/display-format.ts`, `ui/forecast-panel/forecast-panel.ts`, `ui/help-dialog/help-dialog.ts`, `charts/histogram-chart/histogram-chart.ts` -- lire les drapeaux du Résultat, retirer `gaussCapFlag` -- G3.
- [x] `charts/histogram-chart/histogram-chart.ts` -- `cubicInterpolationMode: 'monotone'`, `tension` retirée ; axe et plafond selon Design Notes -- R3, R4, report E01.
- [x] `ui/help-dialog/help-dialog.{ts,html}` -- nouvelle explication de l'écart et `.help-plus` ; commentaire AD-6 -- G4, R6.
- [x] `ui/target-comparison/target-comparison.html` -- « Chances » en `visually-hidden` dans les en-têtes MC et Gauss -- R5.
- [x] `forecast/forecast.service.ts` -- `setTechnique('note')` → `{ kind: 'notesUpTo', noteMax: currentNoteMax() }` ; `replaceBacklogFromPaste` oublie les deux N et ramène une cible « 1 à N » à 10 -- G6, R2.
- [x] Tests -- lignes de la matrice ; `TestBed` du graphique (courbe mise à jour, `datasets[1]` Cavalier pointillé) ; axe au P50 Gauss minimum ; grille erf 0 à 6 contre `Math.exp` (dans le test) ; e2e aide avec historique constant, retour Note, nouveau collage ; textes de l'aide mis à jour.
- [x] `epic-comparaison-gauss.md`, `_bmad-output/deferred-work.md` -- deux lignes `Decision:` datées (mémoire du N ; palier σ = 0 différent de l'ébauche à l'égalité) ; entrée du report marquée faite.

**Acceptance Criteria:**
- E02-REQ-15 : QUAND le PO ouvre l'aide, l'explication de l'écart doit citer la forme de l'historique, et ne doit citer ni le run, ni le feedback, ni l'équipe comme cause.
- R5 : Les en-têtes des colonnes de chances doivent être lus « Chances Monte Carlo » et « Chances Gauss » par un lecteur d'écran.
- E02-REQ-10 : QUAND le résultat change, la courbe pointillée Cavalier doit suivre les nouvelles valeurs.

## Implementation Notes

- Tolérance dans `engine/points-threshold.ts` (`ARITHMETIC_TOLERANCE`, `pointsThreshold`), utilisée par Gauss, Monte Carlo et aussi `sampleFutures` (futurs de l'aide), pour que les trois s'arrêtent au même seuil.
- `computeVelocityStats` rend aussi la moyenne exacte (`velocities[0]`) quand toutes les vélocités sont égales.
- Graphique : `ChartData.sprints` porte le nombre de sprints de chaque barre ; l'infobulle le lit au lieu de l'étiquette, qui peut valoir « plus de 200 ». `gaussBeyondCap` devient `gaussP50Capped`.
- En-têtes de la comparaison : « Chances Monte Carlo » et « Chances Gauss » en `visually-hidden`, abréviations visibles en `aria-hidden`.
- Test `TestBed` du graphique : doublures de `ResizeObserver` et d'un contexte 2D (jsdom ne dessine pas).
- Tests existants mis à jour selon la décision du PO : retour sur Note après MoSCoW reprend le dernier N (`forecast.service.spec.ts`, `e2e/prevision.spec.ts`).

## Plan Change Log

## Review Triage Log

Passe 1 (lentilles blind-hunter, edge-case-hunter, verification-gap, intent-alignment) — high 0, medium 4, low 7, false 2, maybe-false 0.

| # | Constat | Verdict | Route | Preuve / action |
|---|---------|---------|-------|-----------------|
| 1 | Infobulle Gauss au plafond selon la règle du P50 : contredit la carte (P85) et mélange « en 200 » et « au-delà » | medium | intent_gap → tranché | Deux lectures possibles de la ligne E02-REQ-06 ; le PO a choisi « 200 sprints ou plus » (Boundaries). Correctif dans `sprintsOf`. |
| 2 | Axe arrêté au P85 Gauss (ou aux tirages) quand F n'atteint pas 0,99 : la courbe reste coupée et sa masse perdue | medium | intent_gap → tranché | `gaussAxisEnd` ; le PO a choisi l'axe jusqu'au plafond. |
| 3 | Courbe encore lissée (`cubicInterpolationMode: 'monotone'`) alors que l'intention dit « sans lissage » | medium | intent_gap → tranché | Le PO a choisi des segments droits (`tension: 0`). |
| 4 | Aucun test des rappels de l'infobulle (titre, libellé) ni de l'interpolation | medium | patch | Seuls `datasets[1]` et les libellés sont lus par le test TestBed. Ajouter les appels aux rappels et l'assertion sur `tension`. |
| 5 | Test « P85 atteint pile au plafond » perdu avec `gaussCapFlag` | low | patch | Ajouter dans `gauss.spec.ts` un cas F(200) ≥ 0,85 avec P85 = 200 et `p85Capped` = 0. |
| 6 | Un collage sans aucune US oublie quand même les N et ramène la cible à 10 | low | patch | `backlog-card.ts` appelle `replaceBacklogFromPaste` même si le collage ne donne aucune US. N'oublier que si le collage donne au moins une US. |
| 7 | Regex de l'e2e sensible à la casse (`run|feedback|équipe`) | low | patch | `aide.spec.ts:72` ; passer en `/\b(run|feedback|équipe)\b/i`. |
| 8 | Entrée de `deferred-work.md` marquée faite avec une preuve périmée | low | patch | Citer le nouveau code et le test. |
| 9 | Explication de l'écart inchangée quand σ = 0 | low | rejet | Le texte reste vrai (les deux méthodes partent du même historique ; « peuvent s'écarter ») ; une branche de plus pour un cas rare. |
| 10 | Drapeaux `p50Capped`/`p85Capped` en nombres dans le moteur, règle d'affichage hors de `model` | low | rejet | Ce sont des faits du calcul (niveau atteint ou non au plafond) ; le format en 0/1 suit `cappedTrials`. Aucun appelant ne diverge. |
| 11 | Tolérance non appliquée dans la branche σ > 0 | false | — | La branche continue n'a pas de seuil : F varie continûment ; avec σ ≈ 1e-16 le moteur rend désormais σ = 0 exact (vélocités égales). Des vélocités presque égales ont un vrai σ. |
| 12 | σ ≈ 1e-16 pour des vélocités presque égales | false | — | `computeVelocityStats` rend σ = 0 seulement pour des vélocités égales ; 3,3 ; 3,3 ; 3,31 donne σ ≈ 0,0058, une vraie dispersion. |
| 13 | Chemin Chromium figé dans la Vérification du plan ; métadonnées du plan ; numéros de ligne périmés dans la Code Map | — | rejet | Constats sur le plan sans défaut du code. |

Patchs de la passe 1 appliqués (constats 1 à 8, dont les trois décisions du PO) ; vérification complète relancée : lint, format, 175 tests Vitest, build, 76 tests Playwright (Chromium), tous verts.

## Design Notes

- **Tolérance :** `done < targetPoints - tol` avec `tol = 1e-9 * Math.max(1, targetPoints)`. Les sommes d'entiers sont exactes, donc aucun résultat entier ne change (l'exemple garde ses valeurs connues). Une constante du moteur, pas un paramètre du modèle.
- **Plafond Gauss :** `p50Capped = F(plafond) < 0,5`, `p85Capped = F(plafond) < 0,85`, rendus en 0/1 pour `formatSprintCount`. Infobulle de la courbe : au sprint du plafond, « plus de 200 » si `p50Capped` (la plus grande part de la loi est au-delà), sinon le nombre.
- **Axe :** `high = min(plafond, max(dernier tirage, échéance, nG))`, où `nG` est le premier n avec F(n) ≥ 0,99, sinon le P85 Gauss s'il est atteint, sinon rien ; plus un sprint de marge s'il reste sous le plafond. La barre du plafond s'étiquette « plus de 200 » quand des tirages s'y sont arrêtés.
- **Écart dans l'aide :** « Les deux méthodes partent du même historique. Monte Carlo rejoue les vraies vélocités, avec leurs creux et leurs pics ; la loi de Gauss les résume en une courbe en cloche, symétrique autour de la moyenne. Avec un historique court ou irrégulier, elles peuvent s'écarter. » puis « Ici : … ». `.help-plus` : « Rapide et classique, mais elle suppose des sprints réguliers autour de la moyenne, et ne verra jamais le run, le feedback ni les changements d'équipe. »

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucune erreur.
- `cd frontend && npm test` -- expected: tous verts, perf ≤ 500 ms.
- `cd frontend && npm run build && PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome npx playwright test --trace off` -- expected: tous verts.
