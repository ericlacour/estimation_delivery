---
title: 'Le PO priorise en Prio Jira ou en Prio Points'
type: feature
ticket: '1'
created: '2026-12-12'
status: built
baseline_revision: 'ba5e28eeba6ad8325b9312392046e90d24d14f4a'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
  - contract/forecast.schema.json
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md
  - contract/adr-format-v3-run-et-feedback.md
  - contract/adr-saisies-brutes-dans-la-prevision.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E08-REQ-01, E08-REQ-02, E08-REQ-03, E08-REQ-04, E08-REQ-05, E08-REQ-06, E08-REQ-07, E08-REQ-08, E08-REQ-09, E08-REQ-10, E08-REQ-11, E08-REQ-12 ; INV-6, INV-7, INV-8, INV-9, INV-10, INV-11 ; OKR-4

**Problem:** Les techniques MVP et Note ne collent pas aux outils du PO : il priorise dans Jira (Critique à Mineure) et appelle « Prio Points » ses notes de 1 à 100.

**Approach:** Remplacer MVP par Prio Jira (cinq priorités, cinq cibles cumulées), renommer Note en Prio Points à l'écran, passer le format en v4, et convertir à la lecture un JSON ou un brouillon v1 à v3 en MVP vers MoSCoW, avec un message.

## Boundaries & Constraints

**Always:** INV-6, INV-7, INV-8, INV-9, INV-10, INV-11. Une prévision MoSCoW ou Note rouverte garde ses P50, P85 et probabilités ; un MVP converti garde les mêmes US dans la cible, donc les mêmes chiffres. Les priorités restent des saisies brutes (ADR saisies brutes) : une priorité Jira non reconnue reste dans le fichier et s'affiche en rouge. Le test de performance E03-REQ-27 reste en Prio Points avec cinq cibles.

**Never:** Import CSV ou Jira (E06) ; correspondance Jira → MoSCoW (OQ-5) ; chances arrondies, US à 0 point (story 8.2) ; jauge du run, trait de l'échéance (story 8.3) ; noms anglais des priorités Jira.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E08-REQ-01 | Sélecteur | Écran | Boutons MoSCoW, Prio Jira, Prio Points ; ni MVP ni Note | — |
| E08-REQ-02, 03 | Collage Jira | « critique », « HAUTE », « Moyenne », « faible », « Mineure » en Prio Jira | Cinq US valides | — |
| E08-REQ-04 | Priorité inconnue | « Bloquante » en Prio Jira | Case rouge ; US k et « priorité « Bloquante » non reconnue » | US ignorée, jamais corrigée |
| E08-REQ-05, 06 | Cibles | Backlog Prio Jira | Cibles Critique, Jusqu'à Haute, Jusqu'à Moyenne, Jusqu'à Faible, Tout le backlog ; cinq lignes de comparaison à l'écran et dans le PDF | — |
| E08-REQ-07 | Prio Points | Notes de 1 à 100 | Libellé « Prio Points », mêmes cibles et chiffres qu'en Note | — |
| E08-REQ-08, INV-8 | Aller-retour | Export puis réimport en Prio Jira | `schemaVersion` 4, mêmes saisies et chiffres | — |
| E08-REQ-09, 10, 11, INV-7, INV-10 | Ancien MVP | JSON ou brouillon v1 à v3 en MVP, cible MVP | MoSCoW, « Oui » → M, « Non » → W, cible « Les Must », mêmes P50, P85 et chances, message de conversion | Priorité MVP non reconnue gardée telle quelle |
| E08-REQ-12 | Ancienne Note | JSON v3 en Note | Prio Points, mêmes notes et chiffres | — |
| INV-9 | v4 fautif | v4 avec une cible Jira inconnue, ou technique « mvp » | Fichier refusé, avec la raison | Prévision et brouillon inchangés |

</frozen-after-approval>

## Code Map

- `frontend/src/app/model/forecast.ts` -- `PrioritizationTechnique`, `TECHNIQUES`, `Priority`, `DeliveryTargetKind`, `Forecast.schemaVersion: 3`.
- `frontend/src/app/model/targets.ts` -- `TARGET_KINDS`, `isInTarget`, `comparisonTargetsFor` (générique hors Note : Jira passe tel quel).
- `frontend/src/app/model/forecast-format.ts` -- `SCHEMA_VERSION`, `parseForecast`, `parseInputs`, `checkTarget`, `upgradeV1` ; `ParsedForecast` à enrichir d'un message de conversion.
- `frontend/src/app/backlog-import/backlog-validator.ts` -- `parsePriority` (branche `mvp` à remplacer par `jira`), regex `MVP_YES`/`MVP_NO` à déplacer dans la conversion.
- `frontend/src/app/ui/labels.ts` -- `TECHNIQUE_LABELS`, `PRIORITY_FORMATS`, `PRIORITY_HEADERS`, `PRIORITY_CHOICES`, `priorityLabel`, `targetLabel`.
- `frontend/src/app/ui/backlog-card/backlog-card.ts` (`choiceValue`, `rows`) et `.html` -- liste déroulante Jira ; `draftNotice` déjà affiché en alerte.
- `frontend/src/app/forecast/forecast-store.ts` -- `load`, `readDraft`, `notice` : porter le message de conversion.
- `frontend/src/app/ui/import-json/import-json.ts` -- passer le message à `store.load`, y compris après « Remplacer ».
- `frontend/src/app/ui/export-pdf/forecast-report.ts`, `ui/target-comparison/*` -- génériques ; seul l'en-tête « Notes »/« Cible » dépend de `note`, à garder.
- `contract/forecast.schema.json`, `forecast.schema.v{1,2}.json`, `examples/` -- schéma courant, schémas figés, exemples lus par `model/forecast-schema.spec.ts` et `e2e/export-import.spec.ts`.
- Specs à adapter : `model/targets.spec.ts`, `model/forecast-schema.spec.ts`, `backlog-import/backlog-validator.spec.ts`, `forecast/forecast.service.spec.ts` (setTechnique('mvp')), `e2e/comparaison.spec.ts`, `e2e/prevision.spec.ts`, `e2e/mise-en-page.spec.ts`, `e2e/brouillon.spec.ts`, `e2e/export-import.spec.ts`.
- Ne pas toucher : `engine/`, le test de performance (`forecast.service.spec.ts` E03-REQ-27, technique `note`).

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/app/model/forecast.ts`, `targets.ts` -- technique `jira` à la place de `mvp` ; `JiraPriority` ; cibles `critical`, `upToHigh`, `upToMedium`, `upToLow`, `all` ; `schemaVersion: 4`.
- [x] `frontend/src/app/backlog-import/backlog-validator.ts` -- lecture Jira sans casse ni accents (NFD), cinq libellés français.
- [x] `contract/forecast.schema.v3.json` (copie figée de l'actuel), `contract/forecast.schema.json` (v4), `contract/adr-format-v4-prio-jira.md`, exemples `valide-v3-mvp.json`, `valide-v3-note.json`, `valide-v4-jira.json`, `invalide-v4-cible-jira-inconnue.json`, `invalide-v4-mvp.json` -- contrat v4.
- [x] `frontend/src/app/model/forecast-format.ts` -- validation par version (v1–v3 : moscow/mvp/note ; v4 : moscow/jira/note), conversion MVP → MoSCoW, message de conversion dans `ParsedForecast`.
- [x] `frontend/src/app/forecast/forecast-store.ts`, `ui/import-json/import-json.ts` -- afficher le message après import ou lecture du brouillon.
- [x] `frontend/src/app/ui/labels.ts`, `ui/backlog-card/*` -- libellés « Prio Jira », « Prio Points », choix Jira, cibles Jira.
- [x] Specs Vitest et Playwright listées au Code Map -- adapter MVP → Jira, ajouter chaque ligne de la matrice, comparer les chiffres des exemples v1, v2, v3 avant et après (risque élevé).
- [x] `_bmad-output/.../arch-spine-prevision-de-livraison.md` -- rien à changer (la règle AD-5 reste vraie) ; vérifier seulement.

**Acceptance Criteria:**
- E08-REQ-06 (OKR-4): WHEN le PO choisit Prio Jira, la comparaison de l'écran et celle du PDF shall montrer cinq lignes, dans l'ordre Critique → Tout le backlog.
- INV-6: WHEN un JSON v4 est exporté, il shall porter la technique, les priorités saisies et la cible, avec graine et tirages.
- Les P50, P85 et chances de `valide-moscow.json`, `valide-v2-*.json`, `valide-v3-run-feedback.json` shall être identiques avant et après la story.

## Implementation Notes

- **Chiffres avant/après :** relevés avant toute modification sur `valide-moscow.json`, `valide-note.json`, `valide-v2-*.json`, `valide-v3-run-feedback.json` et les nouveaux `valide-v3-mvp.json`, `valide-v3-note.json`, puis figés dans `frontend/src/app/forecast/contract-examples.spec.ts` (P50, P85, chances Monte Carlo et Gauss, chaque ligne de la comparaison). Après la v4, tout est identique ; le MVP converti donne à « Les Must » les chiffres de l'ancien « Le MVP », et « Tout le backlog » ne change pas.
- **Message de conversion :** l'alerte `draft-notice` de la carte Backlog était affichée seulement backlog vide ; elle l'est désormais aussi au-dessus du tableau, sinon le message d'un MVP converti (backlog non vide) ne se voyait pas. Cible `all` d'un ancien MVP : le message dit « avec la même cible « Tout le backlog » ».
- **Comparaison étroite :** en 1160 × 630, les libellés « Jusqu'à … » passaient sur deux lignes et la colonne de la prévision défilait (32 px, `e2e/mise-en-page.spec.ts`). Comme « Les notes de », le préfixe « Jusqu'à » est masqué à l'écran quand la comparaison est étroite (lu par les lecteurs d'écran) et remplacé par une flèche « → Haute » ; le PDF et la liste des cibles gardent « Jusqu'à Haute ».
- **Libellés :** en-tête de la colonne de priorité « Prio Jira » / « Prio Points », libellé lu « Prio Points de l'US k » ; l'en-tête « Notes » de la comparaison est gardé. README mis à jour (techniques).
- **AD-5 :** vérifié, rien à changer dans l'architecture.

## Plan Change Log

## Review Triage Log

### Passe 1 (lentille quick) — high 0, medium 1, low 1, false 0, maybe-false 0

| Verdict | Route | Constat | Preuve / action |
|---|---|---|---|
| medium | patch | `forecast-format.ts`, `convertMvpPriority` : une priorité MVP non reconnue qui commence par M, S, C ou W (par exemple « M » resté d'un collage MoSCoW puis d'un passage en MVP, ce que la relecture des priorités au changement de technique rend courant) devient valide en MoSCoW ; les chiffres changent alors que le message dit « Les chiffres ne changent pas ». | Vérifié : `parsePriority` MoSCoW ne lit que l'initiale ; le changement de technique garde les saisies brutes. La limite était acceptée au plan, mais le message ment dans ce cas. Correctif : le message nomme ces US et ne promet plus des chiffres identiques ; ADR et spec mis à jour. |
| low | patch | `ux-system-.../EXPERIENCE.md` décrit encore MVP et « Note 1 à 100 » (choix segmenté, tableau des cibles, parcours 1). | Vérifié aux lignes citées. Les agents des stories suivantes chargent ce fichier en contexte : il contredirait E08-REQ-01. Correctif : remplacer par Prio Jira et Prio Points. |

## Design Notes

- **Identifiants :** Prio Points garde l'identifiant `note` (et `notesUpTo`, `noteMax`) : seul le libellé change, donc un fichier en Note s'ouvre tel quel en Prio Points (E08-REQ-12) et le test de performance ne bouge pas. Prio Jira prend `jira` ; ses priorités brutes sont enregistrées telles que saisies, la liste déroulante écrit « Critique », « Haute », etc.
- **Lecture Jira :** `text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()` comparé à `critique, haute, moyenne, faible, mineure` ; rang 1 à 5. `isInTarget` : rang ≤ rang maximal de la cible (`critical` 1, `upToHigh` 2, `upToMedium` 3, `upToLow` 4).
- **« v4 avec une priorité Jira inconnue » refusé :** une US à priorité inconnue ne peut pas refuser le fichier, sinon le PO ne rouvrirait pas son propre export (INV-8, ADR saisies brutes, INV-11). Le refus porte sur la priorité Jira de la cible : une cible hors des cinq (`upToBlocking`) est refusée « cible « … » hors de la technique ».
- **Conversion MVP (v1 à v3) :** priorité reconnue « oui » (ancienne regex `MVP_YES`) → `M`, « non » (`MVP_NO`, vide compris) → `W`, sauf US entièrement vide (gardée vide, toujours ignorée) ; priorité non reconnue gardée telle quelle (INV-11). Cible `mvp` → `must`, `all` → `all`. Mêmes US dans la cible, même graine : mêmes chiffres. Limite connue : une saisie MVP invalide qui commence par M, S, C ou W deviendrait valide en MoSCoW ; aucun exemple réel, et la corriger demanderait de réécrire la saisie.
- **Message :** `ParsedForecast` ok porte `conversion?: string`, par exemple « Cette prévision était en MVP : elle s'ouvre en MoSCoW, « Oui » devenu Must, « Non » devenu Won't, et la cible « Le MVP » devenue « Les Must ». Les chiffres ne changent pas. » ; `ForecastStore.load(forecast, notice?)` et `readDraft` le posent dans `notice`, déjà affiché en alerte dans la carte Backlog et effacé à la première saisie.

## Verification

**Commands:**
- `cd frontend && PATH=/opt/node24/bin:$PATH npm run lint && npm run format:check` -- expected: aucun écart.
- `cd frontend && PATH=/opt/node24/bin:$PATH npm test` -- expected: tout vert, perf comprise.
- `cd frontend && PATH=/opt/node24/bin:$PATH npm run build && PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium npx playwright test` -- expected: tout vert.

**Manual checks (if no CLI):**
- Avec `npm run preview` : coller un backlog en Prio Jira, voir cinq cibles cumulées comparées ; importer `contract/examples/valide-v3-mvp.json`, voir MoSCoW, « Les Must », le message et les mêmes chiffres qu'avant.
