---
title: 'Découpage du module forecast (AD-11)'
type: refactor
ticket: ''
created: '2026-12-10'
status: built
baseline_revision: '122d0cd93ed21820984b5ef2d042617f24421581'
route: full
route_source: auto
risk: medium
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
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
- [x] `frontend/src/app/forecast/forecast-store.ts` -- créer `ForecastStore` (`providedIn: 'root'`) : stockage, `draftNotice` et `draftSaveError` (signaux modifiables par le store seul, exposés en lecture), état privé et `forecast` en lecture, `typedNoteMax` et `lastNoteMax` exposés en lecture, toutes les mutations, `load(forecast)` (ex-`replaceForecast`, public), brouillon et son `effect` -- point d'écriture unique.
- [x] `frontend/src/app/forecast/forecast-calculation.ts` -- types publics (`TargetOption`, `TargetSummary`, `TargetComparisonRow`, `MissingInputs`, `IgnoredInputs`) et fonctions pures : options et résumé de cible, cibles de comparaison, entrées et tirages par cible, Résultat, comparaison, futurs de l'aide -- testable sans TestBed.
- [x] `frontend/src/app/forecast/forecast.service.ts` -- réduit à la lecture : injecte `ForecastStore`, expose `forecast`, `draftNotice`, `draftSaveError` et les signaux calculés, en appelant les fonctions pures ; garde la mémoïsation des tirages en `computed` -- aucune méthode d'écriture.
- [x] `frontend/src/app/ui/**` -- les six composants qui écrivent injectent `ForecastStore` pour leurs mutations et gardent `ForecastService` pour lire.
- [x] `frontend/eslint.config.js` -- bloc pour `src/app/forecast/forecast-calculation.ts` : imports `@angular/*` et `rxjs` interdits, globaux du DOM interdits, comme le moteur.
- [x] Tests -- `forecast.service.spec.ts` : mêmes cas, mutations appelées sur `ForecastStore` (scinder en `forecast-store.spec.ts` si plus clair) ; `forecast-calculation.spec.ts` : quelques cas purs (Résultat de l'exemple, comparaison, cible sans US).

**Acceptance Criteria:**
- AD-11 : `ForecastService` ne doit exposer aucune méthode qui modifie la Prévision.
- AD-11 : QUAND `forecast-calculation.ts` importe `@angular/core`, le lint doit échouer.
- E02-REQ-18 : QUAND seule l'échéance change, l'outil doit réutiliser les mêmes tirages.
- OKR-5 : Le test de performance doit rester sous 500 ms.

## Implementation Notes

- `ForecastStore` expose aussi `currentNoteMax` (dernier N, sinon 10), lu par le service pour les cibles.
- `ForecastService` tient le store dans un champ privé JavaScript (`#store`) : le test AD-11 vérifie qu'aucune propriété du service n'est le store ni une fonction autre qu'un signal en lecture.
- `npm run lint` lance aussi `scripts/check-lint-rules.mjs`, qui prouve que le lint refuse Angular dans `forecast-calculation.ts`.
- Vérification finale : lint, format, 181 tests Vitest, build, 76 parcours Playwright (Chromium).

## Plan Change Log

## Review Triage Log

**Passe 1** (blind-hunter, edge-case-hunter, verification-gap, intent-alignment) : 17 constats.

| # | Constat | Verdict | Route | Preuve |
|---|---|---|---|---|
| 1 | `load()` n'efface pas l'avis de brouillon écarté (blind, edge, intent) | medium | patch | Seuls `reset`/`loadExample` l'effacent ; E05 appellera `load` directement. `readDraft` n'appelle pas `load`. |
| 2 | `load()` accepte un N hors bornes (edge) | false | rejet | Aucun appelant aujourd'hui ; E05 valide la Prévision au réimport avant `load` (D2 de la rétro E02). |
| 3 | Test AD-11 contournable par un champ fléché ou le store exposé (blind, edge, gap) | medium | patch | `Object.values` ne voit que les fonctions ; une flèche sans `set` passe. |
| 4 | Aucun contrôle automatique du critère lint (blind, gap, intent) | medium | patch | Constat de vérification ; seul un fichier propre est linté en CI. |
| 5 | AGENTS.md dit encore « par le service `forecast` » (blind) | medium | defer | Fichier de contexte agent : hors patch automatique. |
| 6 | Import indirect d'Angular via `./forecast-store` etc. (blind) | low | patch | Les motifs ne couvrent que `../module`; ajout direct de trois chemins. |
| 7 | `Math.exp`/`Math.random` non interdits dans le calcul pur (blind) | low | patch | Ajout direct d'une entrée, comme pour `engine`. |
| 8 | `load()` avec cible « 1 à N » non testé (blind) | medium | patch | Contrat du plan (« remet la mémoire des N ») sans test. |
| 9 | Fonctions pures non testées hors TestBed (blind) | low | rejet | Couvertes par `forecast.service.spec.ts` ; ajout = complexité. |
| 10 | Nom de test « quelle que soit l'échéance » trompeur (blind) | low | patch | La fonction ne prend pas l'échéance ; renommage. |
| 11 | `lastNoteMax` public inutilisé (blind) | low | patch | Aucun lecteur hors store ; suppression. |
| 12 | Graine changée par `store['update']` (blind) | false | rejet | Même accès privé qu'avant (`service['update']`), aucun changement de comportement. |
| 13 | Restes dans le test « même comparaison » (blind) | low | rejet | Inoffensif, rencontré seulement en lisant le test. |
| 14 | `import type` et commentaires manquants (blind) | low | rejet | Cosmétique. |
| 15 | Le store expose des signaux de lecture (intent) | false | rejet | Nécessaires au service ; AD-11 ne l'interdit pas, la lecture des composants passe par le service (vérifié). |
| 16 | Test « même comparaison » reconstruit (edge, intent) | false | rejet | Imposé par le store racine ; la même Prévision donne la même comparaison, comme avant. |
| 17 | `reset`/`loadExample` restent des enveloppes de `load` (intent) | false | rejet | Le plan les garde comme mutations ; ils passent par `load`. |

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
