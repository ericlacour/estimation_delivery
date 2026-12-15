---
title: "Le PO ajoute les sprints finis et la prévision se compte depuis l'annonce"
type: feature
ticket: '2'
created: '2026-12-15'
status: built
baseline_revision: '30e02e53c81eb9c8d16a7fdc434ff6ca5a36e40c'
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
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E07-REQ-01, E07-REQ-07, E07-REQ-08, E07-REQ-09, E07-REQ-10, E07-REQ-12, E07-REQ-13, E07-REQ-25, E07-REQ-26, E07-REQ-28, E07-REQ-35, E07-REQ-36, E07-REQ-39 · INV-1, INV-2, INV-6, INV-11 · OKR-5

**Problem:** À mi-projet, le PO ne peut pas dire à l'outil combien de sprints sont passés depuis l'annonce : la prévision reste comptée depuis aujourd'hui, sur l'échéance entière, avec un changement d'équipe qui n'a pas avancé ; ses chances sont donc trop hautes.

**Approach:** Bloc « Sprints depuis l'annonce » (carte 3) et trois mutations du store qui gardent l'annonce d'abord (AD-14). Les sprints passés se déduisent de l'annonce (AD-15) ; le service recale l'équipe (AD-17) et le Résultat est exprimé en sprints depuis l'annonce : P50/P85 décalés, chances sur `deadline − pastSprints` (AD-20). Moteur inchangé.

## Boundaries & Constraints

**Always:** INV-1, INV-2, INV-6, INV-11. Écriture par `ForecastStore` seul (AD-11) ; copie de l'annonce avant la mutation et l'effacement d'`exportedAt` (AD-14). Moteur (`engine/`) et format v6 inchangés. Sans annonce, P50, P85, chances, graphique et textes identiques au chiffre et au mot près. Gauss sans run, feedback ni équipe, décalé comme Monte Carlo (AD-20). `team.changeSprint` reste compté depuis l'annonce dans la Prévision (AD-17). Graine inchangée par l'ajout d'un sprint.

**Never:** bandeau « Depuis l'annonce », écart en tête, « Réannoncer », pastille « Paramètres modifiés : run », pastilles d'hypothèses masquées, contrôle « sans défilement » de l'affinage (story 7.3) ; comparaison dans le PDF (story 7.4 : le PDF prend seulement les chiffres décalés du Résultat). Futurs d'illustration de l'aide laissés en sprints restants. Pas de `Math.random`, pas de second moteur.

**Decision (2026-12-15, PO) — E07-REQ-28, nouvelle composition après un changement passé :** option A. Quand le changement est passé et que le PO saisit un nouvel effectif, le store place le sprint du changement au prochain sprint, `pastSprints + 1`, ramené à 12 au plus ; le champ se réactive sur cette valeur, borné de 1 à 12. La nouvelle composition ne s'applique jamais au passé. Écartée : garder la valeur et traiter la composition comme déjà passée.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E07-REQ-07, 08, 26 | Trois sprints | Annonce, historique de 6 ; 21, Entrée, 18, Entrée, 24, Entrée | Historique de 9, 3 derniers surlignés ; « 3 sprints depuis l'annonce, dont 0 sans livraison » ; champ vide, focus gardé | — |
| E07-REQ-01 | Premier sprint fini | Sans annonce, ajouter 21 | Annonce = copie d'avant (historique de 6) ; puis ajout | — |
| E07-REQ-01, 35 | Premier sans livraison | Sans annonce, « Fini sans livraison » | Annonce gardée d'abord ; 1 sprint passé, historique inchangé | — |
| E07-REQ-09 | Vélocité invalide | vide, « -3 », « abc », « 2 3 » | Champ invalide, raison dessous, rien d'ajouté | Rien n'est écrit |
| E07-REQ-09, 35 | Vélocité 0 | « 0 » | Raison qui propose « Fini sans livraison » | Rien n'est écrit |
| E07-REQ-35 | Retirer | 1 sans livraison, « Retirer un sprint sans livraison » | « dont 0 sans livraison » ; lien masqué | — |
| E07-REQ-25, INV-11 | Historique raccourci | Annonce de 6, historique ramené à 5 | Champ invalide « L'historique a 1 sprint de moins que celui de l'annonce : remettez-les pour compter les sprints passés. » ; alerte d'erreur à la place de la prévision ; « PDF » grisé avec la même raison | Aucun calcul affiché |
| E07-REQ-26 | Sans annonce | Historique saisi, aucune annonce | Bloc visible, « Aucune annonce : ajouter un sprint fini garde la prévision actuelle comme annonce. » | — |
| E07-REQ-12, 13 | Décalage | Échéance 9, 3 passés, P85 restant 5 | P85 « Sprint 8 » ; chances « de tenir le sprint 9 » = chances sur 6 sprints ; « en sprints depuis l'annonce » sous Monte Carlo | — |
| E07-REQ-12, INV-2 | Tableau et Gauss | Même Prévision | P50 et P85 + 3 partout ; Gauss sur le reste, sans run, feedback ni équipe | — |
| E07-REQ-36 | Échéance passée | Échéance 9 ; 11 passés / 9 passés / 8 passés | « échéance passée depuis 2 sprints » / « échéance atteinte » à la place des chances (cartes, tableau) ; P50, P85 restent / chances sur 1 sprint | — |
| E07-REQ-12 | Graphique | 3 passés | Axe « Sprints depuis l'annonce du {date} » ; zone crème « 3 sprints passés » sans barre ni courbe ; légende « Sprints passés » ; texte de remplacement « Sprints comptés depuis l'annonce ; 3 sprints passés. » | — |
| E07-REQ-28 | Changement à venir | Changement au sprint 5, 3 passés | Moteur reçoit 2 ; rappel « dès le sprint 5 de l'annonce (dans 2 sprints) » | — |
| E07-REQ-28, INV-6 | Changement passé | Changement au sprint 2, 3 passés | Moteur reçoit −1 (rang 2) ; rappel « au sprint 2 de l'annonce (déjà passé depuis 2 sprints) » ; champ « passé » désactivé ; phrase d'AD-19 dessous et dans l'aide | — |
| E07-REQ-28 | Nouvelle composition | Changement passé, nouvel effectif | `changeSprint` = `pastSprints + 1` (ici 4), ramené à 12 au plus ; champ réactivé, borné de 1 à 12 | Au-delà de 11 sprints passés, reste « passé » |
| E07-REQ-10 | Recalcul | Ajouter un sprint | Prévision recalculée ; graine inchangée | — |
| E07-REQ-39, OKR-5 | Perf | Note, 5 cibles, run, feedback, équipe, annonce, 3 passés | Meilleur de 5 ≤ 500 ms | CI échoue |

</frozen-after-approval>

## Code Map

- `frontend/src/app/backlog-import/velocity-parser.ts` -- `parseVelocityHistory` (`entryCount` compte aussi les valeurs invalides, base d'AD-15) ; réutiliser pour valider une seule vélocité.
- `frontend/src/app/forecast/forecast-store.ts` -- `setStoryDone` l.205 (modèle de copie `current.announcement ?? announcementOf(...)`), `setTeam` l.315, `update` l.354. Historique au format « 22 ; 19 ; 25 ».
- `frontend/src/app/forecast/forecast-calculation.ts` -- `buildResult` l.477, `buildComparison` l.517, `buildHazardContributions` l.749 (`baseP85` affiché en sprints), `monteCarloTeamFor` l.215, `forecastResultOf` l.848 (annonce : 0 sprint passé, inchangé).
- `frontend/src/app/forecast/forecast.service.ts` -- `teamChange` l.143 (y appliquer le recalage), `result` l.263, `comparison` l.238, `hazardContributions` l.218, `missingInputs`.
- `frontend/src/app/model/forecast.ts:188` -- `ForecastResult` (pas dans le JSON) ; `model/display-format.ts:80` `isBeyondCap` (`>= MAX_SPRINTS`, reste vrai une fois décalé).
- `frontend/src/app/ui/forecast-panel/` -- cartes html:15-57 (« de chances en {deadline} »), `formatChances(chances, p85 > deadline)`, légende html:73-83, état livré html:93-106, alertes `.alert`.
- `frontend/src/app/ui/target-comparison/target-comparison.ts:44-64` -- titre « Chances de tenir N sprints », P85 et chances des lignes.
- `frontend/src/app/charts/histogram-chart/histogram-chart.ts` -- `toChartData` l.380-428 (axe `low`/`high`), `altText` l.107, titre d'axe l.250, `deadlinePlugin` l.310-362 (modèle pour la zone : `WeakMap`, `beforeDatasetsDraw`). Même rendu pour le PDF (`renderHistogramPng`).
- `frontend/src/app/ui/velocity-card/` -- champ d'historique `<input type="text">` html:10-33 (`field-invalid`, `aria-invalid`) ; `teamSummary` l.167 → `ui/format.ts:336` `teamTag` ; `teamSprintSlider` l.311.
- `frontend/src/app/ui/help-dialog/` -- section « Et si l'équipe change ? » html:169-200.
- `frontend/src/app/ui/app-header/` + `ui/export-pdf/pdf-export.service.ts:60` -- `canExport` et raison `export-pdf-reason`.
- Tests : `forecast/forecast.service.spec.ts` (bloc E07 l.1552, perf l.1887), `forecast-calculation.spec.ts`, `e2e/affinage.spec.ts` (`announcedFile`, `openAnnounced`, `markDone`), `e2e/helpers.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/app/forecast/forecast-calculation.ts` -- `refinementOf(forecast, velocity)` : `pastSprints`, `addedSprints`, `withoutDelivery`, `missingSprints` (AD-15, 0 sans annonce) ; `recalibratedTeam(team, pastSprints)` ; `buildResult`, `buildComparison`, `buildHazardContributions` prennent `pastSprints` (défaut 0) : chances sur `deadline − pastSprints`, P50/P85, distribution et `gauss.cumulative` décalés, `baseP85` décalé ; `ForecastResult` et lignes gagnent `pastSprints` -- un seul décalage, lu par l'écran, le graphique et le PDF.
- [x] `frontend/src/app/model/forecast.ts` -- `pastSprints` sur `ForecastResult`.
- [x] `frontend/src/app/forecast/forecast-store.ts` -- `addFinishedSprint(velocity: string)`, `addSprintWithoutDelivery()`, `removeSprintWithoutDelivery()`, copie de l'annonce d'abord ; `setTeam` : nouvel effectif avec un changement passé → `changeSprint = min(12, pastSprints + 1)` (décision A).
- [x] `frontend/src/app/forecast/forecast.service.ts` -- signal `refinement` ; `teamChange` recalé ; `result` `null` et nouvel état `shortHistory` quand `missingSprints > 0`.
- [x] `frontend/src/app/ui/velocity-card/*` -- bloc « Sprints depuis l'annonce » (champ, « Ajouter », Entrée, « Fini sans livraison », raison, compteur, « Retirer… ») ; surlignage des valeurs ajoutées par un calque sous le champ, défilement synchronisé ; historique invalide si raccourci ; rappel de l'équipe, champ « passé » désactivé, phrase d'AD-19 ; aide du sprint « compté depuis l'annonce ».
- [x] `frontend/src/app/ui/format.ts`, `ui/forecast-panel/*`, `ui/target-comparison/*` -- « de tenir le sprint {e} », « échéance atteinte » / « échéance passée depuis {n} sprints », « en sprints depuis l'annonce », légende « Sprints passés », alerte d'historique raccourci.
- [x] `frontend/src/app/charts/histogram-chart/histogram-chart.ts` -- axe dès 1, zone des sprints passés (plugin), numéros estompés, titre d'axe et texte de remplacement.
- [x] `frontend/src/app/ui/help-dialog/*`, `ui/app-header/*`, `ui/export-pdf/pdf-export.service.ts` -- phrase d'AD-19 ; « PDF » grisé avec la raison de l'historique raccourci.
- [x] Tests Vitest (`forecast-calculation.spec.ts`, `forecast.service.spec.ts`) -- lignes Vitest de la matrice, exemple du PRD (120 points, 34 réalisés, 21/18/24, échéance 9), Prévision sans annonce inchangée, perf à 3 sprints passés.
- [x] Playwright `frontend/e2e/affinage-sprints.spec.ts` -- lignes Playwright de la Verification de la story.

**Acceptance Criteria:**
- E07-REQ-07: WHEN le PO navigue au clavier, the system shall atteindre le champ, puis « Ajouter », puis « Fini sans livraison ».
- E07-REQ-08: WHEN le PO corrige une valeur surlignée dans le champ d'historique, the system shall recompter les sprints passés sans rien perdre.
- INV-1: WHILE une Prévision a une annonce, the system shall afficher chaque P50 et P85 avec sa probabilité, en sprints depuis l'annonce.

## Implementation Notes

- Fait par un sous-agent, relu dans la session. `ForecastResult` gagne aussi `announcedOn` (date d'export de l'annonce, sinon celle où elle a été gardée) : le titre de l'axe du graphique, image du PDF comprise, en a besoin.
- L'aide ramène le Résultat aux sprints restants (`remainingResult`), cohérente avec ses futurs d'illustration ; pastilles d'équipe et d'échéance sous le graphique comptées depuis l'annonce.
- Dans le tableau des cibles, « échéance passée » couvre les deux colonnes de chances.
- `refinementOf` : un historique plus court que celui de l'annonce est une erreur, quels que soient les sprints sans livraison (ligne figée de la matrice) ; un écart négatif de sprints sans livraison (fichier modifié à la main) est ramené à 0.
- Le test de performance E04 (borne de 1 500 ms, `forecast.service.spec.ts:1240`) a échoué une fois à 1 645 ms dans `npm test`, puis passé à la relance du fichier : instabilité connue, sans annonce donc hors du nouveau code.
- `ng test` ajoute `"analytics": false` à `frontend/angular.json` : modification annulée à chaque fois.

## Plan Change Log

## Review Triage Log

Passe 1 (lentille quick) — high 0, medium 4, low 5 (dont 2 rejetées, 2 reportées), false 0, maybe-false 0.

| Remarque | Verdict | Route | Preuve / action |
|---|---|---|---|
| Le curseur du sprint de changement remet une composition dans le passé (`setTeam`, décision A) | medium | patch | Seul un effectif changé déclenche la décision A ; le curseur va jusqu'à 1. Plancher `min(12, pastSprints + 1)` sur un sprint saisi pendant l'affinage. |
| L'aide affiche une échéance de 0 ou −2 sprints et perd la cloche (`help-dialog.ts` `remainingResult`) | medium | patch | `deadline − past` non gardé ; `Math.sqrt` négatif. Texte « échéance atteinte / passée » à la place des chances, pas de marque d'échéance. |
| Étiquette « Échéance : 9 sprints » et « au-delà de 12 sprints » pendant l'affinage (graphique) | low | patch | Contrat UX : « Échéance : sprint {e} ». Libellés en numéro de sprint quand l'annonce existe. |
| P85 de base décalé écrit comme une durée, « P85 8 sprints » (`hazardContributionsText`) | medium | patch | AD-20, une seule unité. « P85 au sprint 8 » à l'écran ; l'aide reste en sprints restants. |
| Le test Playwright « E07-REQ-12, 13 » ne vérifie pas le décalage de +3 | low | patch | Seul `p85 > 3` est vérifié. Égalité exacte P85 restant + 3. |
| PDF : chiffres décalés écrits comme des durées, pas de texte « échéance passée » (`forecast-report.ts`) | medium | defer | Le ticket exclut le PDF de 7.2 (« Hors story : le PDF (story 7.4) »). Note laissée à la story 7.4. |
| Limite d'AD-19 absente des pastilles d'hypothèses et du PDF | low | defer | Pastilles masquées pendant l'affinage en 7.3 ; PDF en 7.4. Note laissée à la story 7.4. |
| `refinementOf` ramène à 0 un écart négatif de sprints sans livraison au lieu d'une erreur (AD-15) | low | rejetée | Seul un JSON modifié à la main y mène ; la correction ajoute une branche d'erreur. |
| « Fini sans livraison » sans effet ni message à 200 sprints | low | rejetée | 200 sprints sans livraison n'arrivent pas en usage ; la correction ajoute un état désactivé. |

## Design Notes

- **Un seul décalage, dans le Résultat :** les simulations restent sur le reste à faire (mêmes clés, aucun tirage de plus) ; `buildResult` décale. Exemple : P85 restant 5, 3 passés → `p85` 8, `chancesWithinDeadline = chancesWithin(output, 9 − 3)`. `deadline` reste celui de la Prévision, compté depuis l'annonce (AD-18 l'écrit ainsi à la réannonce). Plafond : `isBeyondCap` (`>= 200`) reste vrai sur la valeur décalée.
- **Échéance passée :** `remainingDeadline = deadline − pastSprints` ; 0 → « échéance atteinte », < 0 → « échéance passée depuis {pastSprints − deadline} sprints ».
- **Équipe :** « dans {c − n} sprints » (5 − 3 = 2, la valeur passée au moteur) ; passé quand `c − n ≤ 0`, « depuis {n − c + 1} sprints » (3 − 2 + 1 = 2).
- **Vélocité ajoutée :** une seule valeur positive (même règle que l'historique, virgule acceptée), ajoutée telle que tapée après « ; ».
- **Phrase d'aide d'AD-19 (texte décidé ici) :** « Quand le changement est déjà passé, les sprints ajoutés depuis sont comptés tels quels, sans correction : la prévision surestime un peu la vélocité de la nouvelle équipe. »

## Verification

**Commands:**
- `cd frontend; npm run lint; npx prettier --check --end-of-line auto .; npm test` -- expected: succès, perf comprise.
- `cd frontend; npm run build; npx playwright test --workers=2` -- expected: tout vert.

**Manual checks (if no CLI):**
- `npm run preview` : importer `contract/examples/valide-v6-affinee.json`, ajouter 21, 18, 24 : compteur, P85 « Sprint n » depuis l'annonce, chances du sprint 9, zone de 3 sprints passés.
