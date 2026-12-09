---
title: 'Corrections de la rétrospective E01 : premier lancement propre, confirmation honnête, plafond affiché partout pareil'
type: bugfix
ticket: ''
created: '2026-12-09'
status: built
baseline_revision: 'bba9c02dd7d95c3db3669bd31f82068151ec318e'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-premiere-prevision/epic-premiere-prevision-retrospective.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-premiere-prevision/epic-premiere-prevision.md
  - _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-07, E01-REQ-08, E01-REQ-17, E01-REQ-19, E01-REQ-20, E01-REQ-25, E01-REQ-26, E01-REQ-28, INV-1, INV-11 ; rétrospective E01, actions A1, A2, A3 (constats R1, R2, R3, R12, R19, G2).

**Problem:** Après « Nouvelle prévision » ou la suppression de la dernière US, la zone de premier collage garde l'ancien backlog. La confirmation renvoie à un export JSON qui n'existe pas avant E05. L'aide affiche « 200 sprints » au plafond, car la règle « plus de 200 sprints » est recodée à quatre endroits et l'aide l'a oubliée. Le message d'échec d'écriture du brouillon est faux quand un ancien brouillon reste.

**Approach:** Vider les zones de collage du composant quand le backlog redevient vide ; retirer la phrase d'export ; écrire une seule fois, dans `model`, les règles d'affichage du plafond et des parts presque certaines, et les appliquer partout ; tester les frontières 1.2 × 1.3 au rechargement. **Signal de réussite :** les parcours e2e ajoutés passent, et l'aide au plafond dit « plus de 200 sprints » pour P50 et P85.

## Boundaries & Constraints

**Always:**
- INV-1 : tout nombre de sprints au plafond, avec des tirages arrêtés, s'affiche « plus de 200 sprints » (ou « plus de 200 » sans unité), sur la carte, dans la comparaison, l'aide et l'histogramme.
- INV-11 : un collage qui ne donne aucune US laisse son texte visible dans la zone (règle de la story 1.2).
- Textes affichés inchangés hors des trois défauts : mêmes libellés, mêmes espaces insécables.
- `engine` reste pur ; `charts` ne dépend que de `model` ; seul `ForecastService` modifie la Prévision.

**Never:**
- Les autres actions de la rétrospective (A4 à A7) et les reports D1 à D4 : frontières de lint, REQ-31, image OpenShift, robustesse du collage, version de brouillon, mémoïsation.
- Bouton d'export ou toute autre partie d'E05.
- Changement du calcul, du format Prévision ou de `schemaVersion`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-26 | Effacer après un collage | backlog collé, puis « Nouvelle prévision » → « Effacer » | zone de premier collage vide, « Créer le tableau » désactivé | — |
| E01-REQ-07 | Dernière US supprimée | backlog créé par collage, toutes les US supprimées | zone de premier collage vide | — |
| E01-REQ-08 | Zone « Coller depuis Excel » ouverte puis backlog vidé | texte tapé dans la zone, puis « Effacer » ; nouveau backlog | zone fermée et vide | — |
| INV-11 | Collage sans US | en-tête seul collé dans la zone de premier collage | texte gardé dans la zone (inchangé) | — |
| E01-REQ-26 | Confirmation | « Nouvelle prévision » | « Effacer la prévision en cours ? », sans mention d'export | — |
| INV-1 | Aide au plafond | cible inatteignable en 200 sprints | « Ici : plus de 200 sprints » pour P50 et P85 | — |
| E01-REQ-25 | Écriture du brouillon refusée | `setItem` lève une erreur | message qui ne promet rien de faux ; l'ancien brouillon est retiré si possible | erreur de `removeItem` ignorée |
| E01-REQ-25 | Rechargement aux frontières | US « 8? », priorité « Z », puis rechargement ; technique Note avec N = 37, puis rechargement | cases rouges et option « Z ? » restituées ; N = 37 et sa ligne de comparaison restitués | — |
| E01-REQ-28 | Futurs de l'aide | cible affichée changée par la comparaison | chaque futur atteint les points de la nouvelle cible, et pas avant son dernier sprint | — |

</frozen-after-approval>

## Code Map

- `frontend/src/app/ui/format.ts` -- `formatNumber`, `pluralize`, `formatSprints`, `formatPercent` (règle « > 99 % / < 1 % ») : à déplacer dans `model`, ce fichier les réexporte pour ne pas toucher ses autres utilisateurs.
- `frontend/src/app/model/model-parameters.ts` -- `MAX_SPRINTS` ; `model/index.ts` exporte le module.
- `frontend/src/app/ui/forecast-panel/forecast-panel.ts:69-73` -- `beyondCap` local, P85 « plus de 200 », P50 « plus de 200 sprints ».
- `frontend/src/app/ui/target-comparison/target-comparison.ts:39-46` -- `beyondCap` local.
- `frontend/src/app/ui/help-dialog/help-dialog.ts:52-63` -- fin d'un futur au plafond ; P50/P85 sans la règle (défaut R3).
- `frontend/src/app/charts/histogram-chart/histogram-chart.ts:221-238` -- copies `sprints()` et `percentText()`.
- `frontend/src/app/ui/backlog-card/backlog-card.ts:68,74-75,147-157,192-210` -- `firstPasteText`, `pasteOpen`, `pasteText`, `onFirstPaste`.
- `frontend/src/app/forecast/forecast.service.ts:447-462` -- `writeDraft` et son message.
- `frontend/src/app/ui/app-header/app-header.html:58` -- phrase d'export.
- Tests : `e2e/brouillon.spec.ts` (confirmation l. 131-133, REQ-26 l. 134-152), `e2e/edition.spec.ts` (dernière US), `e2e/aide.spec.ts`, `e2e/helpers.ts` (`pasteBacklog`), `src/app/forecast/forecast.service.spec.ts` (`DRAFT_STORAGE` en mémoire), `src/app/ui/format` sans spec propre.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/app/model/display-format.ts` -- y déplacer `formatNumber`, `pluralize`, `formatSprints`, `formatPercent` ; ajouter `isBeyondCap(sprints, cappedTrials)`, `formatSprintCount(sprints, cappedTrials)` (« plus de 200 sprints ») et `formatSprintNumber(sprints, cappedTrials)` (« plus de 200 ») ; l'exporter dans `model/index.ts` ; spec à côté -- une seule écriture des règles (G2).
- [x] `frontend/src/app/ui/format.ts` -- réexporter les quatre fonctions déplacées -- aucun autre import à changer.
- [x] `ui/forecast-panel`, `ui/target-comparison`, `ui/help-dialog`, `charts/histogram-chart` -- remplacer les règles locales par celles de `model` ; l'aide met P50 et P85 en forme avec `formatSprintCount` -- R3.
- [x] `frontend/src/app/ui/backlog-card/backlog-card.ts` -- vider `firstPasteText` quand un premier collage donne des US ; fermer et vider la zone « Coller depuis Excel » quand le backlog redevient vide (`effect`) -- R1.
- [x] `frontend/src/app/forecast/forecast.service.ts` -- dans l'échec de `writeDraft`, tenter `removeItem` et dire « au rechargement, vous ne retrouverez pas la prévision en cours » -- R12.
- [x] `frontend/src/app/ui/app-header/app-header.html` -- retirer la phrase d'export -- R2.
- [x] Tests : `e2e/brouillon.spec.ts` (Effacer après un collage, confirmation, rechargement aux frontières), `e2e/edition.spec.ts` (dernière US), `e2e/aide.spec.ts` (P50/P85 au plafond), `forecast.service.spec.ts` (futurs de l'aide qui suivent la cible ; échec d'écriture) -- R19.

**Acceptance Criteria:**
- WHEN the PO opens the help with a target beyond 200 sprints, the system shall show « plus de 200 sprints » for P50 and P85 (INV-1).
- The system shall define the cap and near-certain share display rules once, in `model`, and no other file shall compare a sprint count to `MAX_SPRINTS` for display.

## Implementation Notes

- Implémenté directement dans la session de planification (contexte déjà chargé), comme les stories 1.2 et 1.3.
- `model/display-format.ts` reprend `formatNumber`, `formatPercent`, `pluralize`, `formatSprints` et ajoute `isBeyondCap`, `formatSprintCount`, `formatSprintNumber` ; `ui/format.ts` les réexporte. L'histogramme passe `cappedTrials` (nombre) au lieu d'un booléen.
- Seul usage restant de `MAX_SPRINTS` dans `ui` : le texte « n'ont pas livré la cible en 200 sprints » du panneau, qui n'est pas une comparaison d'affichage.
- Fin d'un futur de l'aide : `formatSprintCount(longueur, futur inachevé ? 1 : 0)` ; un futur inachevé compte toujours 200 sprints.
- `effect` dans `BacklogCard` : backlog vide → zone « Coller depuis Excel » fermée et vidée. `onFirstPaste` vide la zone dès que le collage donne une US.
- Tests ajoutés : `display-format.spec.ts` ; service (ancien brouillon retiré à l'échec d'écriture, futurs de l'aide qui suivent la cible) ; e2e « Effacer » après un collage, rechargements aux frontières (« 8? », « Z ? », N = 37), dernière US, collage sans US, aide au plafond. Le test de rechargement a besoin de US Must valides pour que la comparaison s'affiche.
- Vérification : lint, format, 122 tests Vitest, build, 45 parcours Playwright sous Chromium.

## Plan Change Log

## Review Triage Log

Passe 1 (lentille quick) : high 0 · medium 0 · low 5 · false 1 · maybe-false 0.

| # | Constat | Verdict | Route | Preuve / action |
|---|---|---|---|---|
| 1 | Le rôle d'affichage de `model` n'est pas noté dans le tableau des modules de l'architecture | low | defer | Vrai : la ligne `model` du spine ne cite pas l'affichage. L'action A4 de la rétrospective réécrit déjà ce tableau ; noté dans `deferred-work.md`. |
| 2 | Axe de l'histogramme : barre « 200 » au plafond et barre vide « 201 » | low | defer | Antérieur à ce changement (`toChartData`, `high = last + 1`) ; l'infobulle et le texte de remplacement disent déjà « plus de 200 sprints ». Noté dans `deferred-work.md`. |
| 3 | Le test « Coller depuis Excel » vérifie la fermeture, pas le vide | false | rejeté | Sans l'`effect`, `pasteOpen` resterait vrai et la zone reviendrait avec le nouveau backlog : `#backlog-paste-more` compterait 1, le test échouerait. Il vérifie donc la correction. |
| 4 | P85 de l'aide au plafond vérifié seulement en creux | low | patch | `aide.spec.ts` compte deux phrases « Ici : plus de 200 sprints. ». |
| 5 | Commentaire de `cappedTrials` resté au booléen | low | patch | Commentaire corrigé dans `histogram-chart.ts`. |
| 6 | Espace insécable brute dans `display-format.ts` | low | patch | Remplacée par `'\u00a0'`. |
| 7 | `ui/format.ts` importe et réexporte `pluralize` séparément | low | rejeté | Cosmétique : l'import sert à `formatPoints`, la réexportation aux autres écrans. |

Après correctifs : lint, format, 122 tests Vitest, build et 45 parcours Playwright (Chromium) au vert.

## Design Notes

- **Règles d'affichage dans `model`** : `charts` ne peut dépendre que de `model` (tableau des modules), et `ui` dépend de `model`. Un fichier `display-format.ts`, pur et sans Angular, est le seul endroit lisible par les deux sans changer l'architecture. Consolider plutôt que répéter : la répétition a déjà produit R3.
- **Vider au bon moment** : vider `firstPasteText` dès qu'un collage donne au moins une US (la zone disparaît alors), et non à chaque backlog vide, pour garder visible un collage sans US (INV-11, story 1.2).

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucune erreur.
- `cd frontend && npm test` -- expected: au vert, dont la spec de `display-format`.
- `cd frontend && npm run build && PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome npx playwright test` -- expected: parcours au vert (Firefox en CI).
- `grep -rn "MAX_SPRINTS" frontend/src/app/ui frontend/src/app/charts` -- expected: plus aucune comparaison d'affichage hors de `model/display-format.ts`.
