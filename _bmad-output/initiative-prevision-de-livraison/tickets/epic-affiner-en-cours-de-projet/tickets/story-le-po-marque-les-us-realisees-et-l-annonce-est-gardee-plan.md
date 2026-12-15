---
title: "Le PO marque les US réalisées et l'annonce est gardée"
type: feature
ticket: '1'
created: '2026-12-15'
status: built
baseline_revision: '61d9e5d45132861deb3a29e61286f197433324b9'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/mockups/affinage-ecran-et-pdf.html
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
  - contract/forecast.schema.json
  - contract/adr-format-v5-equipe.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E07-REQ-01, E07-REQ-02, E07-REQ-03, E07-REQ-04, E07-REQ-05, E07-REQ-06, E07-REQ-10, E07-REQ-14, E07-REQ-15, E07-REQ-16, E07-REQ-17, E07-REQ-18, E07-REQ-22, E07-REQ-23, E07-REQ-24, E07-REQ-27, E07-REQ-31, E07-REQ-34, E07-REQ-38, E07-REQ-39 · INV-1, INV-5, INV-7, INV-8, INV-9, INV-10 · OKR-5

**Problem:** À mi-projet, le PO ne peut pas dire à l'outil ce qui est déjà livré : la prévision porte toujours sur toute la cible, et l'annonce faite au départ n'est gardée nulle part.

**Approach:** Format Prévision v6 (`done` par US, `sprintsWithoutDelivery`, `announcement` = copie entière et rejouable, datée de sa copie). `ForecastStore.setStoryDone` copie l'annonce avant la première marque ; le calcul porte sur les points non réalisés de chaque cible, run de départ recalé (AD-16), moteur inchangé.

## Boundaries & Constraints

**Always:** INV-1, INV-5, INV-7, INV-8, INV-9, INV-10. Toute écriture par `ForecastStore` (AD-11, AD-14) ; copie de l'annonce avant la marque et avant l'effacement d'`exportedAt` ; `announcement` jamais modifiée hors `load` (et la future `reannounce`). Moteur (`engine/`) inchangé. Une Prévision sans US réalisée donne au chiffre près les mêmes P50, P85 et chances qu'avant la story (chaque exemple v1 à v5). Schémas v1 à v4 inchangés ; v5 figé tel quel dans `forecast.schema.v5.json`. Textes en français, identifiants en anglais.

**Never:** sprints finis, sprints passés, unité « sprints depuis l'annonce », échéance de l'annonce, changement d'équipe recalé ou affiché « déjà passé » (story 7.2) ; bandeau « Depuis l'annonce », écart de cible, travail hors cible, « Réannoncer », mention « modifié depuis l'annonce » (story 7.3) ; PDF (story 7.4). Pas d'affichage du Résultat de l'annonce à l'écran. Pas de second moteur ni de `Math.random`.

**Decision (2026-12-15, PO) — E07-REQ-22 au sens littéral :** les paramètres du modèle sont des constantes de `model`, absentes du JSON et non modifiables : aucun ne peut différer en V1, la pastille reste « Paramètres par défaut ». 7.1 garantit que l'annonce du JSON porte sa graine, `trials`, run, feedback et équipe. La ligne de test « paramètre différent → pastille » est sans objet. La pastille rose « Paramètres modifiés : run » (run ou feedback changé depuis l'annonce) revient à la story 7.3.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E07-REQ-01 | Première marque | Sans annonce, cocher US 3 | `announcement` = Prévision d'avant (US 3 non cochée), `announcedAt` du jour ; US 3 cochée | — |
| E07-REQ-01 | Marques suivantes | Annonce présente, cocher/décocher d'autres US | `announcement` identique (même objet) | — |
| E07-REQ-24 | Réimport puis marque | JSON exporté le 2026-12-10, cocher | `exportedAt` en cours `null` ; `announcement.exportedAt` 2026-12-10 | — |
| E07-REQ-02, 03 | Annonce figée | Changer cible, run, backlog après l'annonce | Résultat de l'annonce inchangé au chiffre près | — |
| E07-REQ-05, 34 | Reste à faire | Cible Must 120 pts, cocher 34, décocher une US de 8 | 86 puis 94 points restants | — |
| E07-REQ-05 | Hors cible | Cible Must, cocher un Should de 5 | Ligne barrée ; points, réalisé et reste de la cible inchangés | — |
| E07-REQ-06 | Cible livrée | Toutes les US de la cible cochées | « Cible livrée » au résumé ; ni cartes ni graphique | — |
| E07-REQ-27 | Run recalé | 34/120 cochés, run 10 → 30 % | Run de départ au moteur 10 + 20 × 34/120 % ; rappel « recalé à 28 % d'avancement » | — |
| E07-REQ-27 | Sans marque | Aucune US cochée | Run identique à E03 | — |
| E07-REQ-38 | Feedback | 10 US valides, cible 6 dont 2 cochées | Part de feedback 4/8 | — |
| E07-REQ-14, 15 | Aller-retour | Affiner, exporter, réimporter | v6, annonce entière, marques et P50/P85/chances des deux prévisions identiques | — |
| E07-REQ-16 | Ancien fichier | v1 à v5 | Sans annonce, sans marque, sans message ; mêmes chiffres | — |
| E07-REQ-17 | Annonce abîmée / imbriquée | `invalide-v6-annonce-*.json` | Fichier refusé, raison préfixée « annonce : » | Prévision en cours inchangée |
| INV-9 | `changeSprint` v6 | −1 puis −201 | Accepté ; refusé avec la raison | — |
| E07-REQ-23 | Brouillon | Affiner, recharger | Annonce et marques restituées | — |
| E07-REQ-39 | Perf | Note, 5 cibles, run, feedback, annonce | Meilleur de 5 ≤ 500 ms | CI échoue |

</frozen-after-approval>

## Code Map

- `contract/forecast.schema.json` -- v5 plat, sans `$defs`, `additionalProperties:false` ; à copier en `forecast.schema.v5.json` puis passer en v6 avec une définition commune.
- `frontend/src/app/model/forecast-schema.spec.ts` -- ajv `validatorFor()` (l.47-63) choisit le schéma figé par `schemaVersion` ; exemples lus par préfixe `valide-`/`invalide-` (l.74-96) ; variantes `[nom, valeur]` comparées au parseur (l.~240-304) ; conversions l.379-523.
- `frontend/src/app/model/forecast.ts` -- `RawUserStory` l.17, `UserStory` l.57, `TeamComposition` l.94, `Forecast` l.105 (`schemaVersion: 5`).
- `frontend/src/app/model/forecast-format.ts` -- `SCHEMA_VERSION` l.32, `createEmptyForecast` l.49, listes de clés l.100-142 (`STORY_KEYS`), `parseForecast` l.189 (assemblage dans l'ordre du schéma l.247-254, `withConversion` l.348), `parseInputs` l.506 (boucle des US l.524), `parseTeam` l.306, `refuse` l.485, `isSameForecast` l.589 (égalité `JSON.stringify` : l'ordre des clés compte), `createExampleForecast` l.597.
- `frontend/src/app/model/model-parameters.ts:84-85` -- bornes du sprint de changement (saisie 1 à 12) : garder pour l'écran, ajouter la borne de format −200.
- `frontend/src/app/backlog-import/backlog-validator.ts:35` -- `validateBacklog` → `UserStory` : y porter `done`.
- `frontend/src/app/forecast/forecast-store.ts` -- `state` signal l.83, brouillon par `effect` l.112, `load` l.131, `addUserStory` l.185, collages l.146/165, `update` l.323 (n'efface pas `exportedAt` aujourd'hui).
- `frontend/src/app/forecast/forecast-calculation.ts` -- `simulationTargetFor` l.236 (part = `storyCount / backlogStoryCount`), `simulationKey` l.249, `summarizeTarget` l.268, `missingInputsFor`, `simulationInputsFor` l.321, `simulateTargets` l.364 (run global `runStartPercent/100`), `buildResult` l.408, `buildComparison` l.447, `hazardVariantInputsFor` l.596.
- `frontend/src/app/forecast/forecast.service.ts` -- chaîne de `computed` ; `backlogStoryCount` = `backlog().userStories.length` l.153, 187, 212, 237, 254.
- `frontend/src/app/export/forecast-file.ts:4` -- `localIsoDate` ; `serializeForecast` l.18.
- `frontend/src/app/ui/backlog-card/` -- `rows` l.99, `subtitle` l.150 ; HTML : bouton « Liste des US » l.62-71, en-tête l.78-84, lignes l.87-170.
- `frontend/src/app/ui/target-card/target-card.ts:40` -- `summary`.
- `frontend/src/app/ui/forecast-panel/forecast-panel.html` -- cartes l.12-57, comparaison l.59, graphique l.72, état vide l.93-110.
- `frontend/src/app/ui/velocity-card/velocity-card.ts:148` -- `hazardsSummary` (rappel replié « Run et feedback ») ; `ui/format.ts` `runTag` l.89.
- `frontend/src/app/ui/labels.ts:13` -- `PARAMETERS_LABEL` statique ; `app-header.html:24` `parameters-state`.
- Tests : `forecast/forecast.service.spec.ts` (store + service, perf l.985 et ~l.1145), `forecast/contract-examples.spec.ts` (chiffres `BEFORE_V4`, `JIRA_BEFORE_V5`, `figuresOf`), `e2e/helpers.ts`, `e2e/export-import.spec.ts` (`importFile` l.50, attentes `schemaVersion: 5` l.334).

## Tasks & Acceptance

**Execution:**
- [x] `contract/forecast.schema.v5.json`, `contract/forecast.schema.json` -- figer la v5 ; écrire la v6 : `$defs.forecastBody` (champs v5 + `done` après `priority`, `sprintsWithoutDelivery` 0-200 après `team`, `changeSprint` −200 à 12) ; racine = corps + `announcement` (`null` ou corps + `announcedAt` AAAA-MM-JJ, sans `announcement`) ; descriptions françaises, `exportedAt` effacé au premier changement -- AD-5, AD-13.
- [x] `contract/examples/valide-v6-affinee.json`, `invalide-v6-annonce-abimee.json`, `invalide-v6-annonce-imbriquee.json` ; `contract/adr-format-v6-affinage.md` -- exemple affiné (annonce, 2 US de la cible cochées, run et feedback réglés) ; ADR avec ordre des clés, conversion, refus et P50/P85/chances de l'annonce et d'aujourd'hui de l'exemple.
- [x] `frontend/src/app/model/forecast.ts`, `forecast-format.ts`, `model-parameters.ts` -- types v6 (`Announcement`) ; `SCHEMA_VERSION` 6 ; lecture de `done`, `sprintsWithoutDelivery`, `announcement` (même lecture, version 6 exigée, imbrication refusée, erreurs préfixées « annonce : ») ; conversion v5 → v6 en fin de chaîne ; ordre des clés du schéma.
- [x] `frontend/src/app/backlog-import/backlog-validator.ts` -- `done` sur `UserStory`.
- [x] `frontend/src/app/forecast/forecast-store.ts` -- `setStoryDone(index, done)` (copie si `announcement` nulle, puis marque) ; `update` efface `exportedAt` sur tout vrai changement ; ajout et collage créent `done: false`.
- [x] `frontend/src/app/forecast/forecast-calculation.ts`, `forecast.service.ts` -- avancement par cible (`donePoints`, `remainingPoints`, `doneStoryCount`) ; simulation sur le reste, part de feedback sans les US cochées, run de départ recalé dans la cible de simulation et sa clé ; état « cible livrée » ; `announcementResult` par une fonction pure qui rejoue une Prévision entière.
- [x] `frontend/src/app/ui/backlog-card/*`, `target-card/*`, `forecast-panel/*`, `velocity-card/*`, `ui/format.ts`, `ui/labels.ts` -- case « réalisée », ligne barrée et estompée, filet sable, sous-titre « · barrées, les US réalisées », phrase sous le tableau, rappel replié ; résumé de la cible ; « Cible livrée » à la place des cartes et du graphique ; « recalé à {p} % d'avancement » dans le rappel du run.
- [x] Tests Vitest (`forecast-schema.spec.ts`, `forecast.service.spec.ts`, `forecast-calculation.spec.ts`, `contract-examples.spec.ts`) -- chaque ligne de la matrice ; v5 dans `validatorFor` ; perf affinée (5 cibles Note, run, feedback, annonce, les deux prévisions recalculées à chaque passe).
- [x] Playwright `frontend/e2e/affinage.spec.ts` + attentes v6 dans les specs existantes -- lignes Playwright de la Verification de la story.

**Acceptance Criteria:**
- E07-REQ-04: WHEN le PO coche une US puis change de technique de priorisation, the system shall garder cette ligne cochée.
- E07-REQ-05: WHILE la liste des US est repliée pendant l'affinage, the system shall afficher « {n} US · {k} réalisées ({p} points) · {r} points restants dans la cible ».
- E07-REQ-18: WHEN le PO ajoute ou colle une US pendant l'affinage, the system shall la créer non cochée.
- INV-10: WHEN l'outil ouvre chaque exemple valide v1 à v5, the system shall redonner les P50, P85 et chances notés avant la story.

## Implementation Notes

- Fait par un sous-agent, complété dans la session : rappel de la liste repliée, résumé de la cible et pastille d'hypothèse de la cible passent en forme d'affinage sur `announcement !== null` (E07-REQ-05 « WHILE une Prévision a une annonce »), plus sur « au moins une US cochée » ; le sous-titre « · barrées, les US réalisées » reste lié à une US cochée (contrat UX).
- `localIsoDate` déplacé dans `model` (le store date l'annonce) ; `export` le réexporte. `isSameForecast` ignore `exportedAt` ; `writeDraft` compare donc la Prévision vide par `JSON.stringify`.
- Une US cochée hors cible change les chiffres Monte Carlo de la cible affichée (part de feedback sur les US non cochées, E07-REQ-38) ; Gauss et les points de la cible ne bougent pas.
- Fichier JSON avec des US `done: true` et `announcement: null` : accepté tel quel (seul un fichier modifié à la main y mène).
- Tests de performance (borne E04 de 1 500 ms, nouvelle borne de 500 ms) instables sur ce poste : de 0,7 à 2,8 s d'une passe à l'autre, sur le code d'avant comme sur celui d'après. Le cas affiné seul prend de 280 à 350 ms.
- Playwright sert le build de production : lancer `npm run build` avant `npx playwright test`.

## Plan Change Log

## Review Triage Log

Passe 1 (lentille quick) — high 0, medium 3, low 4 (dont 1 écartée), false 0, maybe-false 0.

| Remarque | Verdict | Route | Preuve / action |
|---|---|---|---|
| L'aide calcule la part de feedback avec les US cochées (`help-dialog.ts`) | medium | patch | `storyCount / backlogStoryCount` ≠ moteur. Corrigé : US non cochées de la cible / `openStoryCountOf` ; test Playwright (77 % pour 7/9). |
| Colonne « Points » du tableau des cibles au total (`target-comparison.ts`) | medium | patch | P85 et chances sur `remainingPoints`, colonne sur `points`. Corrigé : « {r} points restants » pendant l'affinage. |
| « Cible livrée » masque aussi le tableau des cibles et le bandeau des US ignorées | medium | patch | E07-REQ-06 ne retire que cartes et graphique. Corrigé : bandeau et `<app-target-comparison />` gardés ; `comparison` calculée quand la cible est livrée ; tests Vitest et Playwright mis à jour. |
| Filet sable sur une ligne cochée hors cible ; filet décalé derrière la colonne de cases (`styles.css`) | low | patch | Sélecteur sans `.in-target`. Corrigé : filet sur la case, sable pour `tr.in-target.done` seulement ; test Playwright. |
| « recalé à 100 % » quand la cible est livrée (`velocity-card.ts`) | low | patch | `progress > 0` sans tester `delivered`. Corrigé, test Playwright. |
| Pas de JSON v2 importé dans Playwright (Verification, E07-REQ-16) | low | patch | Ajouté : `valide-v2-export.json` s'ouvre sans annonce, sans US cochée, sans message, P85 1 et P50 1 sprint. |
| US `done: true` sans annonce dans un fichier : affichage non affiné, annonce déjà marquée au clic suivant | low | rejetée | Seul un JSON modifié à la main y mène ; la correction ajouterait une normalisation ou un refus au format. |

## Design Notes

- **Nom du champ de date de copie :** `announcedAt`, présent dans `announcement` seulement. Une annonce prise sur un brouillon jamais exporté a `exportedAt: null` et `announcedAt` du jour.
- **Toutes les cibles sur le reste à faire :** la cible affichée et sa ligne de comparaison partagent la même simulation. Le tableau des cibles calcule donc chaque cible sur ses propres US non cochées, avec son propre run recalé. Sans US cochée, la clé de simulation et les entrées restent celles d'E03.
- **Run recalé :** `SimulationTarget` gagne `runStart` (fraction) ; `p0 = donePoints / points de la cible` ; `runStart = start + (end − start) × p0` ; la clé devient `${points}|${feedbackShare}|${runStart}`.
- **Résultat de l'annonce :** une fonction pure `forecastResultOf(forecast)` qui rejoue la cible affichée d'une Prévision (validation, vélocité, cible, une simulation). La chaîne de `computed` existante n'est pas refactorisée. Un test vérifie que `forecastResultOf(f)` égale `service.result()` pour une Prévision sans marque.
- **`exportedAt` :** effacé dans `update()` dès que `isSameForecast` voit un vrai changement. `isSameForecast` compare sans `exportedAt`.
- **`changeSprint` ≤ 0 lu d'un fichier :** accepté par le format ; le moteur en tire déjà le bon rang (AD-17). Son affichage « déjà passé » revient à 7.2.

## Verification

**Commands:**
- `cd frontend; npm run lint; npm run format:check; npm test` -- expected: succès, perf comprise (`npm test` lance Vitest par `ng test`).
- `cd frontend; npm run build; npx playwright test --workers=2` -- expected: tout vert, dont `e2e/affinage.spec.ts` (le build d'abord : Playwright sert `dist`).

**Manual checks (if no CLI):**
- `npm run preview` : importer `contract/examples/valide-v5-equipe.json`, cocher deux US de la cible (barrées, reste à faire en baisse, prévision changée), exporter, recharger, réimporter : marques, annonce et chiffres identiques.
