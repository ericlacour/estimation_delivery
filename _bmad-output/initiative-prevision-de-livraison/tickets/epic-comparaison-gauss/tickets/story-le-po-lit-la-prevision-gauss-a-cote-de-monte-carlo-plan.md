---
title: 'Le PO lit la prévision Gauss à côté de Monte Carlo'
type: feature
ticket: '1'
created: '2026-12-09'
status: built
baseline_revision: '80de39bb137d435f7c54afac956b3dfd02ab2982'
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
  - _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
  - docs/ebauche/prevision-de-livraison.html
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09, E02-REQ-10, E02-REQ-11, E02-REQ-12, E02-REQ-16, E02-REQ-17, E02-REQ-18 · INV-1, INV-2 · OKR-4, OKR-5

**Problem:** La colonne de la prévision n'affiche que Monte Carlo ; la carte Gauss est un emplacement vide laissé par E01. Le PO ne peut pas comparer les deux méthodes. Chaque cran de l'échéance relance aussi toutes les simulations Monte Carlo (R15).

**Approach:** Ajouter au moteur pur une fonction Gauss (μ, σ n − 1, erf de l'ébauche) qui rend la probabilité cumulée par sprint, P50, P85 et chances ; l'exposer dans le Résultat ; remplir la carte Gauss, tracer la courbe pointillée sur l'histogramme, compléter légende, texte de remplacement et hypothèses. Sortir l'échéance des simulations Monte Carlo : les chances se lisent sur les décomptes déjà tirés.

## Boundaries & Constraints

**Always:**
- INV-1 : chaque nombre de sprints Gauss (P50, P85) s'affiche avec ses chances de tenir l'échéance ; au plafond, « plus de 200 sprints ».
- INV-2 : la fonction Gauss ne reçoit que les vélocités, les points de la cible, l'échéance et le plafond ; ni run, ni feedback, ni équipe, ni graine.
- Formule de l'ébauche : F(n) = 1 − Φ((points − n·μ) / (σ·√n)), F(0) = 0, Φ(z) = ½(1 + erf(z/√2)), erf aux coefficients de l'ébauche (Abramowitz-Stegun 7.1.26). P50/P85 = plus petit n tel que F(n) ≥ 0,5 / 0,85, cherché jusqu'à `MAX_SPRINTS`.
- σ = 0 : F(n) = 1 si n·μ ≥ points, sinon 0 (résultat fini, pas de 1e-9).
- `engine` reste pur (AD-4) ; seul `charts` importe Chart.js (AD-3), `devicePixelRatio` ≥ 3. Gauss en Cavalier `#82072A`, Monte Carlo en Point ; aucun bleu.
- Résultats Monte Carlo inchangés à saisies et graine égales (mêmes P50, P85, chances, distribution). Format Prévision inchangé.
- Plafond affiché par les règles de `model/display-format.ts`, comme pour Monte Carlo.

**Never:**
- Colonne Gauss dans la comparaison, partie Gauss de l'aide, explication de l'écart : story 2.2.
- Corrections R13 / R14 (lignes Note, champ N) : story 2.2.
- Bouton « Monte Carlo / Gauss / Les deux » de l'ébauche.
- `Math.random` ; tirage aléatoire dans Gauss.
- Découper le service `forecast` (D4, non décidé).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-01, 02 | Exemple | 28 ; 35 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29, 128 points | μ = 28,6 ; σ ≈ 7,6333 ; F(n) égale la formule de l'ébauche à 1e-9 près pour n = 1 à 10 | — |
| E02-REQ-03, 04 | Exemple, échéance 5 | idem | P50 5, P85 6, chances ≈ 0,8102 (« 81 % ») | — |
| E02-REQ-05 | σ = 0 | 20 ; 20 ; 20, 100 points | P50 = P85 = 5 ; chances en 5 = 1 ; aucun NaN | — |
| E02-REQ-06 | Plafond | 1 ; 1 ; 2, 1 000 points | Carte : « plus de 200 » au P85, P50 « plus de 200 sprints », chances 0 % | Pas d'exception |
| E02-REQ-08 | Graines différentes | mêmes saisies, graines 1 et 2 | Mêmes valeurs Gauss | — |
| E02-REQ-16 | Proximité | exemple, cibles Must, M+S, M+S+C, Tout | \|P85 Gauss − P85 MC\| ≤ 2 pour chacune | — |
| E02-REQ-18 | Échéance seule | échéance 5 → 6 | Mêmes objets de simulation Monte Carlo ; chances MC et Gauss recalculées | — |
| INV-1 | Carte | exemple chargé | P85, P50 et chances visibles dans la carte Gauss | — |

</frozen-after-approval>

## Code Map

- `frontend/src/app/engine/monte-carlo.ts` -- `simulateMonteCarlo` reçoit `deadline` et rend `chancesWithinDeadline` ; `cumulativeCount` privé. À changer pour R15.
- `frontend/src/app/engine/velocity-stats.ts` -- `computeVelocityStats` : μ et σ (n − 1) ; à réutiliser dans Gauss.
- `frontend/src/app/engine/index.ts` -- barils d'export du moteur.
- `frontend/src/app/model/forecast.ts:74-90` -- `ForecastResult` : ajouter `gauss`.
- `frontend/src/app/model/display-format.ts` -- `formatSprintCount` / `formatSprintNumber` (plafond via `cappedTrials > 0`), `formatPercent`.
- `frontend/src/app/forecast/forecast.service.ts:183-306` -- `simulationInputs` (clé de mémoïsation, contient `deadline`), `simulations`, `comparison` (lit `output.chancesWithinDeadline`), `result`.
- `frontend/src/app/ui/forecast-panel/forecast-panel.{ts,html}` -- carte Monte Carlo (`monteCarlo` computed) ; emplacement `.method-slot` ligne 37-38 ; légende ; `hypotheses`.
- `frontend/src/app/ui/help-dialog/help-dialog.ts:57`, `ui/target-comparison/target-comparison.ts:46-47` -- lisent `chancesWithinDeadline` : garder le champ dans `ForecastResult` et `TargetComparisonRow`, seule sa source change.
- `frontend/src/app/charts/histogram-chart/histogram-chart.ts` -- graphique `bar` seul, `toChartData` (axe), `altText`, couleurs ; enregistre seulement Bar/Category/Linear/Tooltip.
- `frontend/src/styles.css:631-700` -- `.method-card`, `.method-monte-carlo::before`, `.method-slot`, `.swatch-*`, `.chances-value`, `.bar i`, `.legend`.
- Tests : `engine/monte-carlo.spec.ts` (8 assertions sur `chancesWithinDeadline`), `forecast/forecast.service.spec.ts:394` (perf), `e2e/prevision.spec.ts`, `e2e/helpers.ts`.
- Esquisse : carte `.kpi.ga` (« Loi de Gauss », chiffre `.pc` en Cavalier, barre Cavalier), légende en tiret Cavalier « Loi de Gauss », note `.gnote` « Gauss : sans run, feedback ni équipe ».

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/app/engine/gauss.ts` -- créer `computeGauss({ velocities, targetPoints, deadline, maxSprints })` → `{ mean, standardDeviation, cumulative (0..maxSprints), p50, p85, chancesWithinDeadline, beyondCap }` ; `beyondCap` = 1 − F(maxSprints). Exporter depuis `index.ts`.
- [x] `frontend/src/app/engine/monte-carlo.ts` -- retirer `deadline` de l'entrée et `chancesWithinDeadline` de la sortie ; exporter `chancesWithin(output, deadline)`. Adapter `monte-carlo.spec.ts`.
- [x] `frontend/src/app/model/forecast.ts` -- `ForecastResult.gauss` : `p50`, `p85`, `chancesWithinDeadline`, `mean`, `standardDeviation`, `cumulative`, `beyondCap`.
- [x] `frontend/src/app/forecast/forecast.service.ts` -- retirer `deadline` de `simulationInputs` ; chances MC par `chancesWithin` dans `result` et `comparison` ; calculer `gauss` dans `result`.
- [x] `frontend/src/app/ui/forecast-panel/forecast-panel.{ts,html}` + `src/styles.css` -- carte `method-gauss` (« Loi de Gauss », P85, P50, chances, barre) à la place de `.method-slot` ; filet, chiffre et barre Cavalier ; légende Gauss en tiret Cavalier ; note Gauss dans la liste d'hypothèses. Retirer `.method-slot`.
- [x] `frontend/src/app/charts/histogram-chart/histogram-chart.ts` -- jeu de données `line` (Cavalier, pointillé `[6, 4]`, points `rectRot`, au-dessus des barres) avec F(n) − F(n − 1) en % ; axe étendu à P50/P85 Gauss ; texte de remplacement « Monte Carlo : … Loi de Gauss : P50 …, P85 …, … de chances » ; infobulle par méthode.
- [x] Tests -- `engine/gauss.spec.ts` (lignes de la matrice, référence ébauche recopiée dans le test) ; `forecast.service.spec.ts` (Gauss de l'exemple, REQ-16, REQ-18 par identité de `service['simulations']()`, perf renommée REQ-17) ; `e2e/prevision.spec.ts` (carte, note, texte de remplacement, plafond).

**Acceptance Criteria:**
- E02-REQ-09: QUAND l'exemple est chargé, la carte Gauss doit afficher « 6 » sprints au P85, « 5 sprints » au P50 et « 81 % » de chances en 5 sprints.
- E02-REQ-10: QUAND une prévision s'affiche, le graphique doit tracer une courbe pointillée Cavalier sur les mêmes sprints que l'histogramme.
- E02-REQ-11: Le texte de remplacement du graphique doit contenir le P50, le P85 et les chances Gauss.
- E02-REQ-12: La liste des hypothèses doit contenir « Gauss : sans run, feedback ni équipe ».
- E02-REQ-17 (OKR-5): La CI doit échouer si le meilleur de cinq calculs, Gauss et cinq cibles compris, dépasse 500 ms.

## Implementation Notes

- **erf sans `Math.exp` :** la règle de lint du moteur interdit `Math.exp` (AD-1). `engine/gauss.ts` calcule e^−x² par additions et multiplications (e^−y = (e^−1)^k · e^−f, série de Taylor de 25 termes) ; au-delà de |x| = 6, erf vaut ±1, le terme correctif étant sous la précision d'un double. L'écart à la formule de l'ébauche (`Math.exp` compris, recopiée dans `gauss.spec.ts`) reste sous 1e-9 sur quatre jeux de données.
- **R15 :** `chancesWithin(output, deadline)` lit les chances sur `sprintCounts` ; `simulationInputs` ne contient plus l'échéance. L'ancien test « setDeadline relance les tirages » vérifie désormais qu'un historique modifié les relance ; le test de perf (E02-REQ-17) change l'historique à chaque calcul pour mesurer de vrais tirages.
- **Écran :** la carte Gauss reprend la structure de la carte Monte Carlo (identifiants de test `gauss`, `gauss-p85`, `gauss-p50`, `gauss-chances`) ; la note INV-2 est un `li.gauss-note` de la liste d'hypothèses ; légende « Loi de Gauss » en tiret Cavalier, comme l'esquisse. L'interligne de la légende passe à 2 px, la légende tenant sur deux lignes sous 1280 px de large.
- **Graphique :** l'infobulle dit « Monte Carlo : … des tirages finissent en … » ou « Loi de Gauss : … de chances de finir en … » ; le plafond de la courbe suit `beyondCap > 0`.

## Plan Change Log

## Review Triage Log

Passe 1 (lentille quick) — high 0, medium 2, low 3, false 1, maybe-false 0.

| # | Constat | Verdict | Route | Preuve / action |
|---|---------|---------|-------|-----------------|
| 1 | Infobulle Gauss au plafond : le point 200 vaut F(200) − F(199) mais s'étiquette « plus de 200 sprints » | low | patch | `toChartData` borne `cumulative` au dernier indice ; la queue 1 − F(200) n'est jamais tracée. Correctif : au dernier sprint, tracer 1 − F(199), comme la barre Monte Carlo qui inclut les tirages au plafond. |
| 2 | « plus de 200 » affiché alors que F atteint 0,85 exactement au sprint 200 | medium | patch | Le drapeau `beyondCap > 0` ne dit pas si le niveau est atteint ; `firstReaching` rend 200 dans les deux cas. Contraire à E02-REQ-06. Correctif : drapeau par niveau, `cumulative[200] < 0,5` ou `< 0,85`, dans la carte et le texte de remplacement. |
| 3 | E01-REQ-24 n'est plus cité par aucun test | low | patch | Le test de perf renommé ne cite que E02-REQ-17 ; il vérifie les deux. Citer les deux. |
| 4 | Aucun test ne vérifie la courbe Gauss (E02-REQ-10, axe commun) | medium | patch | Aucun test ne lit le jeu de données `line` ni l'axe. Correctif : tester `toChartData` (valeurs F(n) − F(n − 1), axe couvrant P85 Gauss). |
| 5 | Barre Cavalier de la carte Gauss non vérifiée | low | patch | Le test e2e ne lit que du texte. Ajouter la largeur et la couleur de `.bar i`. |
| 6 | E02-REQ-18 vérifié par identité de la carte des simulations, pas par un espion | false | — | Un `computed` qui ne se réévalue pas rend le même objet : l'identité prouve qu'aucune simulation n'est relancée. Les chances Gauss par cible relèvent de la colonne de comparaison, story 2.2. |

Patchs de la passe 1 appliqués (constats 1 à 5) ; vérification complète relancée : lint, format, 141 tests Vitest, build, 47 tests Playwright (Chromium), tous verts.

## Design Notes

- **Plafond Gauss :** `beyondCap > 0` joue le rôle de `cappedTrials > 0` ; l'écran appelle `formatSprintCount(p, beyondCap > 0 ? 1 : 0)`. Si F n'atteint jamais 0,5 ou 0,85, p vaut `maxSprints`.
- **R15 :** l'échéance ne change que les chances ; elles se lisent sur `sprintCounts`, déjà tirés. P50, P85 et distribution ne dépendent pas de l'échéance, donc les chiffres Monte Carlo restent identiques (valeurs connues des tests : 0,8317, 0,9895).
- **Coût :** Gauss = 200 évaluations de erf pour la cible affichée ; négligeable devant 10 000 tirages.
- **Graphique mixte :** enregistrer `LineController`, `LineElement`, `PointElement` ; type `Chart<'bar' | 'line', number[], string>`.

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucune erreur.
- `cd frontend && npm test` -- expected: tous verts, perf ≤ 500 ms.
- `cd frontend && npm run build && npx playwright test` -- expected: tous verts sous Chromium.
