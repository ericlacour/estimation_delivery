---
title: 'Le PO ajoute le run et le feedback à sa prévision'
type: feature
ticket: '1'
created: '2026-12-11'
status: built
baseline_revision: 'a1716519effaee0f59ab4cfef06d09e11476fb8e'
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
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
  - _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
  - docs/ebauche/prevision-de-livraison.html
  - contract/forecast.schema.json
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-08, E03-REQ-09, E03-REQ-10, E03-REQ-11, E03-REQ-12, E03-REQ-13, E03-REQ-21, E03-REQ-22, E03-REQ-23, E03-REQ-24, E03-REQ-27, E03-REQ-28 · INV-1, INV-2, INV-3, INV-4, INV-6, INV-7, INV-8, INV-10 · OKR-1, OKR-2, OKR-5

**Problem:** Monte Carlo ignore le run et les US de feedback des sprint reviews : la date annoncée est trop optimiste, et le PO ajoute une marge à la main.

**Approach:** Trois curseurs sous l'échéance (run au départ, run en fin de projet, feedback) ; le moteur applique les règles de la fonction `simulate` de l'ébauche avec le générateur à graine et des seuils de Poisson précalculés ; le format Prévision passe en v3 avec conversion des v1 et v2 ; hypothèses de l'écran et du PDF complétées.

## Boundaries & Constraints

**Always:** INV-1, INV-2 (Gauss sans run ni feedback : carte, chances, comparaison inchangées), INV-3 (10 000 tirages), INV-4 (plafond 90 %, variation 0,5 à 1,5, tailles 3/5/8/13, bornes des curseurs et seuils exp(−λ) définis une seule fois dans `model`), INV-6, INV-7, INV-8, INV-10. Run et feedback à zéro : aucun tirage aléatoire supplémentaire, donc exactement les chiffres d'avant. Ni `Math.random` ni `Math.exp` à l'exécution (AD-1). Le run et le feedback sont des saisies : aucun « paramètre modifié » signalé (INV-5).

**Decision (PO, 2026-12-11) :** E03-REQ-27 a deux seuils : 500 ms dans un cas réaliste (run 20 → 40 %, feedback 2), 1 500 ms curseurs au maximum, où presque tous les tirages vont au plafond de 200 sprints (mesuré : environ 730 ms seul, jusqu'à 880 ms dans la suite complète).

**Never:** Ce que le run et le feedback ajoutent au P85, le nombre moyen d'US et de points de feedback, et l'aide « Comment ça marche ? » (story 3.2) ; run et feedback dans Gauss ; réglage du plafond, de la variation ou des tailles à l'écran ; modification de `sampleFutures` (futurs de l'aide, story 3.2).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E03-REQ-01 à 04 | Premier lancement | Prévision vide | Trois curseurs à 0 %, 0 %, 0 sous l'échéance, valeur en clair, − / + et flèches ; réglages restitués au rechargement | Valeur hors pas ramenée au cran le plus proche dans les bornes |
| E03-REQ-05, 06 | Run 30 % → 60 %, graine fixe | Exemple | P85 > P85 sans run ; part de run d'un sprint ≤ 90 % | — |
| E03-REQ-07, 08 | Feedback 1,5 | Graine fixe | Moyenne des tirages de Poisson ≈ 1,5 ; seuils = exp(−λ) (vérifié en test, pas à l'exécution) | λ = 0 : aucun tirage |
| E03-REQ-09, 10 | Cible 12 US sur 18, feedback 2 | Graine fixe | Part des US de feedback dans la cible ≈ 2/3 ; tailles ∈ {3, 5, 8, 13} | — |
| E03-REQ-12 | Exemple, run et feedback réglés | Comparaison | Ligne « Must + Should » = carte Monte Carlo (P85, chances) ; chaque ligne avec sa propre part | — |
| E03-REQ-13 | Exemple, run et feedback à 0 | — | P85 6, P50 5, 83 % ; Gauss 81 % | — |
| E03-REQ-28 | Exemple, run 10 % → 30 %, puis feedback 1 | — | P85 Monte Carlo > 6 dans chaque cas ; Gauss inchangé | — |
| E03-REQ-21, 24 | Exemple, run et feedback réglés | Écran, puis PDF | Hypothèses : run au départ, en fin de projet, feedback (aussi à zéro) | — |
| E03-REQ-22 | Export, « Nouvelle prévision », réimport | JSON v3 | Mêmes réglages, P50, P85, chances | — |
| E03-REQ-22 | JSON v3, run au départ 35 % | Import | Fichier refusé avec sa raison, prévision inchangée | Refus (INV-9) |
| E03-REQ-23 | JSON ou brouillon v1 / v2 | Lecture | Converti en v3, run et feedback à 0, mêmes chiffres | — |
| E03-REQ-27 | Note, 5 lignes, run 20 → 40 % et feedback 2 | Meilleur de cinq calculs | ≤ 500 ms | CI échoue |
| E03-REQ-27 | Note, 5 lignes, run et feedback au maximum (tirages au plafond de 200 sprints) | Meilleur de cinq calculs | ≤ 1 500 ms | CI échoue |

</frozen-after-approval>

## Code Map

- `frontend/src/app/model/model-parameters.ts` -- ajouter bornes et pas des trois curseurs (0–30, 0–60 par 5 ; 0–3 par 0,5), `RUN_CAP` 0,9, variation 0,5–1,5, `FEEDBACK_SIZES` [3, 5, 8, 13], table des seuils exp(−λ) littéraux par valeur du curseur.
- `frontend/src/app/model/forecast.ts` -- `Forecast` v3 : `runStartPercent`, `runEndPercent`, `feedbackPerReview` après `deadline`.
- `frontend/src/app/model/forecast-format.ts` -- `SCHEMA_VERSION` 3, clés v3, validation des trois champs (refus avec raison), conversion v1 et v2 → v3 à zéro ; `createEmptyForecast` à zéro. Garder la lecture de la version avant les champs.
- `contract/forecast.schema.json` (v3), nouveau `contract/forecast.schema.v2.json` (copie figée de la v2), `contract/examples/valide-v3-run-feedback.json`, `contract/examples/invalide-v3-run-hors-bornes.json`, `contract/adr-format-v3-run-et-feedback.md`.
- `frontend/src/app/model/forecast-schema.spec.ts` -- valider les v2 contre le schéma v2 figé ; « version 3 nue » devient 4 ; conversion v2 → v3.
- `frontend/src/app/engine/monte-carlo.ts` -- `MonteCarloInput` reçoit `run` (start, end, variationMin, variationMax, cap) et `feedback` (poissonThreshold, targetShare, sizes) ; aucune valeur par défaut dans le moteur (lint : ni import d'autre module, ni `Math.exp`).
- `frontend/src/app/forecast/forecast-calculation.ts` -- `SimulationInputs` porte run et feedback ; clé de simulation = points + part de la cible (part ignorée quand le feedback est nul) ; `buildResult` / `buildComparison` lisent par cette clé.
- `frontend/src/app/forecast/forecast.service.ts` -- passer run, feedback et parts au calcul ; égalité des entrées étendue.
- `frontend/src/app/forecast/forecast-store.ts` -- `setRunStart`, `setRunEnd`, `setFeedback`, ramenés au cran et aux bornes, sur le modèle de `setDeadline`.
- `frontend/src/app/ui/velocity-card/` -- trois curseurs sous l'échéance, mêmes classes que l'échéance (`deadline-heading`, `deadline-row`, `step-button`, `ticks`), sous-titre « Run et feedback · Monte Carlo seulement ».
- `frontend/src/app/ui/forecast-panel/forecast-panel.ts` -- deux pastilles d'hypothèses (run, feedback).
- `frontend/src/app/ui/export-pdf/forecast-report.ts` -- deux lignes d'hypothèses (run, feedback) avant « tirages · graine ».
- Ne pas toucher : `engine/gauss.ts`, `engine/sample-futures.ts`, `ui/help-dialog/*`.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/app/model/model-parameters.ts`, `model/forecast.ts`, `model/forecast-format.ts`, `contract/*` -- format v3, conversion, exemples, ADR, spec du contrat -- socle commun.
- [x] `frontend/src/app/engine/monte-carlo.ts` + spec -- run interpolé sur l'avancement (points livrés / points initiaux), variation et plafond ; Poisson par inversion depuis le seuil ; classement et taille du feedback ; tirages sautés quand run ou feedback est nul -- E03-REQ-05 à 10, 13.
- [x] `frontend/src/app/forecast/forecast-calculation.ts`, `forecast.service.ts`, `forecast-store.ts` + specs -- câblage, clé de simulation, mutations ; tests E03-REQ-12, 13, 28 et perf E03-REQ-27 (deux seuils).
- [x] `frontend/src/app/ui/velocity-card/*`, `ui/forecast-panel/forecast-panel.ts`, `ui/export-pdf/forecast-report.ts` + spec -- curseurs, hypothèses écran et PDF.
- [x] `frontend/e2e/run-feedback.spec.ts` -- curseurs au clavier et rechargement, comparaison = carte, hypothèses écran et PDF, aller-retour JSON v3, brouillon v2 converti ; ajuster les e2e existants qui comptent les hypothèses.

**Acceptance Criteria:**
- E03-REQ-13: WHILE le run et le feedback sont à zéro, the system shall rendre exactement les chiffres Monte Carlo et Gauss d'avant cette story.
- INV-2: WHEN le PO règle le run ou le feedback, the system shall laisser la carte Gauss et les chances Gauss de la comparaison inchangées.
- INV-5: WHEN le PO règle un curseur, the system shall continuer d'afficher « Paramètres par défaut ».

## Implementation Notes

- Implémenté par un sous-agent, puis terminé dans la session principale.
- Moteur : générateur mulberry32 en ligne dans la boucle (mêmes entiers que `createSeededRandom`) ; sans run ni feedback, seuls les indices de vélocité sont tirés (chiffres d'avant inchangés).
- Le moteur rend aussi le nombre d'US de feedback, celles de la cible et leurs points : la story 3.2 les affichera (E03-REQ-18).
- Performance : la loi de Poisson par produit d'uniformes de l'ébauche coûtait environ 4 tirages par sprint ; passée par inversion (un tirage), et un seul tirage par US de feedback. Même loi des tirages. Restait 730 ms curseurs au maximum, d'où la décision du PO sur E03-REQ-27.
- Mise en page : à 1160 × 630, les deux pastilles d'hypothèses ajoutées faisaient déborder la carte ; pastilles resserrées sous 700 px de haut (`styles.css`).

## Plan Change Log

- 2026-12-11 — E03-REQ-27 : le test au maximum échouait (730 à 880 ms, contre 500). Le PO a choisi deux seuils (voir la décision dans le bloc figé). Design Notes : Poisson par inversion au lieu du produit d'uniformes, un tirage par US de feedback. KEEP : aucun tirage de plus sans run ni feedback.

## Review Triage Log

Passe 1 (lentille quick) — high 0, medium 3, low 3, false 0, maybe-false 0.

| Verdict | Route | Constat | Preuve / action |
|---|---|---|---|
| low | defer | L'epic (E03-REQ-27) dit encore 500 ms sans exception | Vrai : `epic-run-et-sprint-reviews.md` ligne 72. Le code suit la décision du PO du bloc figé ; le ticket n'est pas modifié par le build. Note ajoutée à la story 3.2 ; reporté dans `deferred-work.md` pour mettre l'epic à jour. |
| medium | patch | Repères des curseurs écrits en dur hors de `model` | Vrai : `[0, 10, 20, 30]`… Patch : repères calculés depuis `RUN_START_MAX`, `RUN_END_MAX`, `FEEDBACK_MAX`. La borne 0 répétée (HTML, store, format) : rejetée, bas risque, 0 est le plancher naturel d'un run et d'un feedback. |
| medium | patch | Le curseur « Run au départ » n'a aucune description accessible | Vrai : `hint: null` donnait `aria-describedby` nul. Patch : `describedBy` pointe sur l'aide du run en fin de projet. |
| low | patch | Espace normale avant « % » dans le nom des boutons − et + | Vrai. Patch : `formatRunPercent(RUN_STEP)` ; test Playwright mis à jour. |
| low | patch | La spec « suit les règles de l'ébauche » compare le moteur à sa propre version | Vrai : les tirages suivent le moteur. Patch : titre et commentaire disent ce qui est contrôlé ; la loi des tailles reste vérifiée par la moyenne 7,25 et la taille unique. |
| medium | patch | `NO_HAZARDS` et le type du run et du feedback définis deux fois | Vrai : `forecast-calculation.ts` et `forecast-format.ts`. Patch : une seule définition exportée par `model`, reprise par `createEmptyForecast` et par `forecast`. |

## Design Notes

Ordre des tirages par sprint (ébauche, `Math.random` remplacé par le générateur) : facteur de run si run > 0, puis indice de vélocité ; si la cible n'est pas atteinte et λ > 0 : Poisson, puis pour chaque US un tirage « dans la cible », et la taille seulement si elle y est. Le seuil d'arrêt se recalcule sur le périmètre agrandi.

```ts
const progress = Math.min(1, done / targetPoints);
const runShare = Math.min(cap, (start + (end - start) * progress) * (vMin + (vMax - vMin) * u));
done += velocity * (1 - runShare);
```

Poisson : par inversion de la fonction de répartition, construite par multiplications depuis le seuil exp(−λ) (un tirage) ; chaque US de feedback : un tirage, sous la part de la cible elle y entre et le même tirage ramené sur [0, 1[ choisit sa taille.

Part de la cible = US valides de la cible / US valides du backlog (en nombre, comme l'ébauche). Les curseurs gardent un balisage répété (quatre curseurs de même forme) plutôt qu'un composant : décision gardée simple, un `@for` sur une config des trois nouveaux.

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucun écart
- `cd frontend && npm test` -- expected: tout vert, perf ≤ 500 ms
- `cd frontend && npm run build && npx playwright test` -- expected: tout vert (Chromium)

**Manual checks (if no CLI):**
- `npm run preview`, exemple, run 10 % → 30 %, feedback 1 : P85 Monte Carlo augmente, Gauss fixe, comparaison suit ; export JSON puis réimport : mêmes chiffres.
