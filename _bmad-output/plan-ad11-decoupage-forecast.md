---
title: 'Découpage du module forecast (AD-11)'
type: refactor
ticket: ''
created: '2026-12-10'
status: in-progress
baseline_revision: '122d0cd93ed21820984b5ef2d042617f24421581'
route: full
route_source: auto
risk: medium
review: thorough
review_source: pinned
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
  - AGENTS.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** AD-11 (spine 1.2.0) · action A6 de la rétrospective E02 · INV-1, INV-2 (inchangés)

**Problem:** `forecast/forecast.service.ts` (576 lignes) mêle l'écriture de la Prévision, le brouillon local, la lecture des saisies et le calcul. E03, E04, E05 et E07 y ajouteraient chacun des saisies et du calcul.

**Approach:** Découper le module selon AD-11, sans aucun changement visible : `ForecastStore` seul écrit la Prévision ; `forecast-calculation.ts` porte le calcul en fonctions pures ; `ForecastService` n'expose que des signaux en lecture. Les composants lisent `ForecastService` et appellent les mutations de `ForecastStore`. Une règle de lint garde `forecast-calculation.ts` sans Angular.

**Succès :** tous les tests existants passent, adaptés seulement à leurs points d'appel ; aucun des trois fichiers ne dépasse 300 lignes ; le lint refuse un import d'Angular dans `forecast-calculation.ts`.

## Boundaries & Constraints

**Always:**
- Comportement identique : mêmes valeurs (exemple : MC P85 6, P50 5, 83 % ; Gauss 6, 5, 81 %), même brouillon (clé, format, messages), même mémoïsation des tirages (E02-REQ-18 : un changement d'échéance ne relance pas les tirages), même mémoire des N.
- Seul `ForecastStore` modifie la Prévision ; `ForecastService` n'a aucune méthode qui écrit.
- `ForecastStore.load(forecast)` remplace toute la Prévision (« Effacer », exemple, et plus tard réimport E05) et remet la mémoire des N à partir de sa cible.
- Tableau des modules inchangé (`forecast` → `engine`, `model`, `backlog-import`) ; format Prévision inchangé.
- Test de performance (500 ms) gardé.

**Never:**
- Changer un texte, un calcul ou un test e2e.
- Façade : `ForecastService` ne relaie pas les mutations (décision du PO, 2026-12-10).
- Créer le module `export` ou le réimport (E05).

</frozen-after-approval>

## Code Map

- `frontend/src/app/forecast/forecast.service.ts` -- source du découpage. Écriture : l. 110-131 (stockage, `draftNotice`, `draftSaveError`, `state`, `typedNoteMax`, `lastNoteMax`), 342-493 (constructeur avec l'`effect` du brouillon, `reset`, `loadExample`, collages, US, technique, cible, N, vélocité, échéance, `currentNoteMax`, `update`, `replaceForecast`), 495-552 (brouillon), 566-576 (`rememberedNoteMax`, `isValidNoteMax`). Lecture : l. 133-197 (backlog, vélocité, cibles, résumé, saisies manquantes ou ignorées). Calcul : l. 198-341 (`comparisonTargets`, `simulationInputs`, `simulations`, `illustrativeFutures`, `comparison`, `result`) et l. 554-565 (`sumPoints`, `sameNumbers`). Types publics l. 49-108.
- `frontend/src/app/forecast/draft-storage.ts` -- `DRAFT_KEY`, `DRAFT_STORAGE` ; passe au store.
- Appelants des mutations : `ui/app-header/app-header.ts` (`reset`), `ui/backlog-card/backlog-card.ts` (collages, US, technique, exemple, lit `draftNotice`), `ui/forecast-panel/forecast-panel.ts` (`loadExample`, lit `draftSaveError`), `ui/target-card/target-card.ts` (`setTarget`, `setNoteMax`), `ui/target-comparison/target-comparison.ts` (`setTarget`), `ui/velocity-card/velocity-card.ts` (`setVelocityHistory`, `setDeadline`). `ui/help-dialog/help-dialog.ts` ne fait que lire.
- `frontend/src/app/forecast/forecast.service.spec.ts` (708 lignes) -- `TestBed` avec `DRAFT_STORAGE` ; appelle mutations et lectures sur `service` ; lit `service['simulations']()` (E02-REQ-18).
- `frontend/eslint.config.js:105-142` -- bloc du moteur (imports Angular et globaux du DOM interdits) : modèle pour le bloc de `forecast-calculation.ts`.
- Spine : AD-11 décrit la cible ; rien à y changer.

## Tasks & Acceptance

**Execution:**
- [ ] `frontend/src/app/forecast/forecast-store.ts` -- créer `ForecastStore` (`providedIn: 'root'`) : stockage, `draftNotice` et `draftSaveError` (signaux modifiables par le store seul, exposés en lecture), état privé et `forecast` en lecture, `typedNoteMax` et `lastNoteMax` exposés en lecture, toutes les mutations, `load(forecast)` (ex-`replaceForecast`, public), brouillon et son `effect` -- point d'écriture unique.
- [ ] `frontend/src/app/forecast/forecast-calculation.ts` -- types publics (`TargetOption`, `TargetSummary`, `TargetComparisonRow`, `MissingInputs`, `IgnoredInputs`) et fonctions pures : options et résumé de cible, cibles de comparaison, entrées et tirages par cible, Résultat, comparaison, futurs de l'aide -- testable sans TestBed.
- [ ] `frontend/src/app/forecast/forecast.service.ts` -- réduit à la lecture : injecte `ForecastStore`, expose `forecast`, `draftNotice`, `draftSaveError` et les signaux calculés, en appelant les fonctions pures ; garde la mémoïsation des tirages en `computed` -- aucune méthode d'écriture.
- [ ] `frontend/src/app/ui/**` -- les six composants qui écrivent injectent `ForecastStore` pour leurs mutations et gardent `ForecastService` pour lire.
- [ ] `frontend/eslint.config.js` -- bloc pour `src/app/forecast/forecast-calculation.ts` : imports `@angular/*` et `rxjs` interdits, globaux du DOM interdits, comme le moteur.
- [ ] Tests -- `forecast.service.spec.ts` : mêmes cas, mutations appelées sur `ForecastStore` (scinder en `forecast-store.spec.ts` si plus clair) ; `forecast-calculation.spec.ts` : quelques cas purs (Résultat de l'exemple, comparaison, cible sans US).

**Acceptance Criteria:**
- AD-11 : `ForecastService` ne doit exposer aucune méthode qui modifie la Prévision.
- AD-11 : QUAND `forecast-calculation.ts` importe `@angular/core`, le lint doit échouer.
- E02-REQ-18 : QUAND seule l'échéance change, l'outil doit réutiliser les mêmes tirages.
- OKR-5 : Le test de performance doit rester sous 500 ms.

## Implementation Notes

## Plan Change Log

## Review Triage Log

## Design Notes

- **Mémoïsation :** la carte des tirages par cible reste un `computed` du service, clé comprise (sans l'échéance). La fonction pure calcule un tirage à partir d'entrées ; le service décide quand la rappeler.
- **Mémoire des N :** elle vit dans le store, car les mutations la modifient ; le service la lit pour les cibles de comparaison (`typedNoteMax`).
- **Brouillon :** `effect` du store, comme aujourd'hui. `isBlank` peut rester une lecture du service.
- **Tests :** un même `TestBed` fournit le store et le service ; `service['simulations']()` reste la preuve d'E02-REQ-18.

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucune erreur.
- `cd frontend && npm test` -- expected: tous verts, perf ≤ 500 ms.
- `cd frontend && npm run build && PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome npx playwright test --trace off` -- expected: tous verts, aucun test e2e modifié.
- `wc -l frontend/src/app/forecast/forecast-store.ts frontend/src/app/forecast/forecast-calculation.ts frontend/src/app/forecast/forecast.service.ts` -- expected: chacun ≤ 300 lignes.
