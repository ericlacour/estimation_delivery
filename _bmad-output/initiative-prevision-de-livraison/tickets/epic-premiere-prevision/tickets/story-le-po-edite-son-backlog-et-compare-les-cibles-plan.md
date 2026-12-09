---
title: 'Le PO édite son backlog et compare les cibles'
type: feature
ticket: '2'
created: '2026-12-09'
status: built
baseline_revision: 'c1663e1731a9b8d83c79f384c08d9ef735d6d62e'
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
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-08, E01-REQ-20, E01-REQ-21, E01-REQ-24 · INV-1, INV-3, INV-11 · OKR-4, OKR-5

**Problem:** Le tableau de la story 1 est en lecture seule et un collage remplace tout le backlog : le PO ne peut ni corriger une US en rouge, ni en ajouter, ni en retirer, et ne voit qu'une cible à la fois pour arbitrer.

**Approach:** Rendre le tableau éditable (cases, ajout, suppression, collage « Ajouter à la fin » / « Remplacer le backlog ») par de nouvelles méthodes du service `forecast`, toujours validé par le validateur commun ; ajouter dans la colonne de la prévision un tableau « Chances de tenir N sprints, par cible », une simulation de 10 000 tirages par cible avec la graine de la Prévision.

## Boundaries & Constraints

**Always:**
- INV-1 : chaque P85 de la comparaison est accompagné des chances de tenir l'échéance.
- INV-3 : chaque ligne de la comparaison est une simulation de exactement 10 000 tirages (`TRIAL_COUNT`), graine de la Prévision.
- INV-11 : une case modifiée invalide reste visible en rouge avec sa raison ; jamais corrigée ni effacée en silence.
- Recalcul en quittant une case (`change` : Tab, Entrée, clic ailleurs), jamais à chaque touche ; tout de suite à l'ajout, à la suppression, au collage et au choix d'une ligne de la comparaison.
- Toute modification de la Prévision passe par `ForecastService` ; format v1 inchangé (pas de nouveau champ, pas de `schemaVersion` 2).
- Règles de calcul et de validation de la story 1 inchangées (moteur, `backlog-validator`, `paste-adapter`).

**Never:**
- Colonne Gauss dans la comparaison (E02) ; brouillon local, exemple, aide, pastilles d'hypothèses (story 1.3).
- Identifiant d'US ajouté au format, glisser-déposer pour réordonner, annulation de suppression.
- Web Worker ou calcul différé : les simulations restent synchrones dans des `computed`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-05 | Case modifiée | Points d'une US Must 8 → 13, Tab | Prévision recalculée ; focus sur la case suivante | — |
| E01-REQ-05 | Pas de recalcul à la frappe | Saisie dans une case sans la quitter | Prévision inchangée | — |
| E01-REQ-05, INV-11 | Correction | US « 8? » en rouge, corrigée en « 8 » | Case plus en rouge ; US comptée dans la cible | Une valeur invalide saisie passe en rouge avec sa raison |
| E01-REQ-06 | Ajout | Clic « + Ajouter une US » | Ligne vide en bas, focus dans son titre ; aucun message | Ligne entièrement vide ignorée sans message |
| E01-REQ-07 | Suppression | Clic × de l'US 2 | US retirée, numéros suivants décalés, prévision recalculée | Dernière US supprimée → zone de premier collage |
| E01-REQ-08 | Ajout à la fin | 10 US + collage de 2 lignes | 12 US, les 2 nouvelles en dernier | Bouton désactivé si la zone est vide |
| E01-REQ-08 | Remplacement | 12 US + collage de 2 lignes | 2 US | Bouton désactivé si la zone est vide |
| E01-REQ-08 | Même validateur | Ligne collée « X;8?;M » | US en rouge avec la même raison que dans la story 1 | — |
| E01-REQ-20 | MoSCoW | Exemple, historique de l'ébauche, échéance 5 | 4 lignes : Les Must, Must + Should, Must + Should + Could, Tout le backlog, chacune avec points, P85, chances | — |
| E01-REQ-20 | MVP | Technique MVP | Le MVP, Tout le backlog | — |
| E01-REQ-20 | Note | N = 10, puis N = 60 | 1 à 10, 1 à 25, 1 à 50, Tout ; puis + « 1 à 60 » | — |
| E01-REQ-20, INV-1 | Cible vide | Aucune US Could | Ligne affichée, points 0, « — » pour P85 et chances | Aucun nombre de sprints sans probabilité |
| E01-REQ-20 | Rejouabilité | Même Prévision, deux calculs | Comparaison identique | — |
| E01-REQ-21 | Choix | Clic, Entrée ou Espace sur « Les Must » | Cible affichée « Les Must » ; ligne active distinguée ; focus gardé | — |
| E01-REQ-24 | Performance | 5 calculs, 5 cibles | Meilleur ≤ 500 ms, sinon la CI échoue | — |

</frozen-after-approval>

## Code Map

- `frontend/src/app/forecast/forecast.service.ts` -- `state`, `backlog`, `targetOptions`, `targetSummary`, `result`, `replaceBacklogFromPaste`, `setTarget` (accepte `notesUpTo` + `noteMax`). Réutiliser `sumPoints`, `isInTarget`, `TARGET_KINDS`, `simulateMonteCarlo`.
- `frontend/src/app/backlog-import/` -- `pasteToRawUserStories` (en-tête ignoré), `validateBacklog` (ligne vide ignorée sans message, numéro = rang + 1), `parsePriority`. Ne pas modifier.
- `frontend/src/app/model/targets.ts`, `model-parameters.ts` -- cibles par technique ; ajouter ici les notes fixes de la comparaison (10, 25, 50) (AD-6).
- `frontend/src/app/ui/backlog-card/` -- tableau en lecture, zone `#backlog-paste` (collage immédiat), liste des US ignorées ; à rendre éditable.
- `frontend/src/app/ui/forecast-panel/` -- `.indicators` (carte Monte Carlo + emplacement Gauss vide) ; la comparaison s'insère à côté.
- `frontend/src/app/ui/labels.ts` (`targetLabel`, `priorityLabel`), `format.ts` (`formatPercent`, `formatPoints`, `formatSprints`).
- `frontend/src/styles.css` -- `.backlog-table`, `.indicators`, `.method-card`, `:focus-visible` ; jetons de DESIGN.md. Esquisse : `table.ed`, `.del`, `.tools`, `.paste`, `table.cmp`, `.top2`.
- `frontend/e2e/helpers.ts`, `prevision.spec.ts` -- `pasteBacklog` vise `#backlog-paste` ; le test « un second collage remplace le backlog » devient le parcours « Remplacer le backlog ».
- `frontend/src/app/engine/monte-carlo.spec.ts` -- test de perf existant (4 cibles MoSCoW) ; le nouveau test passe par le service.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/app/model/model-parameters.ts`, `targets.ts` -- `COMPARISON_NOTE_MAXES = [10, 25, 50]` ; `comparisonTargetsFor(technique, target)` : cibles de la technique, et pour Note 10, 25, 50, N si différent, Tout -- REQ-20.
- [x] `frontend/src/app/forecast/forecast.service.ts` (+ spec) -- `updateUserStory(index, field, value)`, `addUserStory()`, `removeUserStory(index)`, `appendBacklogFromPaste(text)` ; `comparison` (`computed`) : cible, points, nombre d'US, sortie Monte Carlo ou `null` si 0 point ; une simulation par total de points distinct, partagée avec `result` -- REQ-05..08, 20, 22.
- [x] `frontend/src/app/forecast/forecast.service.spec.ts` -- édition, ligne vide, ajout/remplacement, lignes par technique, comparaison identique sur deux calculs, perf : meilleur de 5 calculs (5 cibles Note, échéance changée à chaque fois) ≤ 500 ms -- REQ-20, 24.
- [x] `frontend/src/app/ui/backlog-card/` -- tableau éditable (titre, points, priorité en liste pour MoSCoW/MVP et en champ pour Note, bouton × « Supprimer l'US k ») ; « + Ajouter une US » (focus du nouveau titre après rendu) ; « Coller depuis Excel » ouvre `#backlog-paste-more` avec « Ajouter à la fin », « Remplacer le backlog », « Annuler » (Échap ; focus rendu au bouton) ; zone `#backlog-paste` du premier collage gardée tant que le backlog est vide -- REQ-05..08.
- [x] `frontend/src/app/ui/target-comparison/` -- composant « Chances de tenir N sprints, par cible » : colonnes Cible (+ points), P85, Chances ; lignes `tabindex="0"`, clic / Entrée / Espace → `setTarget` ; ligne active `aria-current="true"` -- REQ-20, 21.
- [x] `frontend/src/app/ui/forecast-panel/forecast-panel.html` -- indicateurs (Monte Carlo puis emplacement Gauss, empilés) et comparaison côte à côte, comme `.top2` de l'esquisse.
- [x] `frontend/src/styles.css` -- styles du tableau éditable, des boutons d'outils, de la zone de collage et de la comparaison (charte, aucun bleu).
- [x] `frontend/e2e/edition.spec.ts`, `comparaison.spec.ts`, `prevision.spec.ts` -- parcours de la matrice ; adapter les tests de la story 1 qui recollaient dans `#backlog-paste`.

**Acceptance Criteria:**
- E01-REQ-05 : QUAND la prévision se recalcule, la case en cours doit garder le focus et la position du curseur de texte.
- E01-REQ-21 : QUAND le PO choisit une ligne de la comparaison, la carte 2 et le tableau du backlog doivent montrer la même cible.
- E01-REQ-20 : Le titre de la comparaison doit suivre l'échéance (« Chances de tenir 5 sprints, par cible »).

## Implementation Notes

- Implémenté directement dans la session de planification (contexte déjà chargé), sans sous-agent d'implémentation.
- Valeur connue : exemple MoSCoW, historique de l'ébauche, échéance 5 → Must + Should 0,8317 (« 83 % »), vérifiée en Vitest et en Playwright.
- Le test de perf (service) chronomètre `comparison()` + `result()` sur 40 US en Note, N = 70 (5 cibles) ; l'échéance change à chaque tour pour invalider les `computed`.
- Tests de la story 1 adaptés : cases lues par `toHaveValue` (`#us-title-k`, `#us-points-k`) ; le test « un second collage remplace le backlog » est remplacé par les parcours « Ajouter à la fin » / « Remplacer le backlog » de `edition.spec.ts`.
- Échap ferme la zone « Coller depuis Excel » depuis son champ (la règle d'accessibilité refuse un gestionnaire clavier sur la `div`).
- Chromium local : `PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` (le chemin de la Verification visait le dossier).

## Plan Change Log

## Review Triage Log

Passe 1 (lentille quick) : high 0 · medium 3 · low 5 · false 0 · maybe-false 0.

| # | Constat | Verdict | Route | Preuve / action |
|---|---|---|---|---|
| 1 | Case en rouge sans focus visible | medium | patch | La règle `.cell-invalid` (spécificité supérieure) remettait `box-shadow: none` après `outline: none`. Ajout d'un focus Cavalier + halo pour la case en rouge ; vérifié en Playwright. |
| 2 | « Remplacer le backlog » vidait le backlog avec un en-tête seul | medium | patch | `pasteToRawUserStories` rend 0 US, le bouton restait actif. Boutons désactivés tant que le texte ne donne aucune US, avec un message. |
| 3 | Toutes les simulations relancées à chaque changement | medium | patch | `simulations` lisait tout `state()` : un titre ou un clic de comparaison relançait 4 à 5 × 10 000 tirages. `simulationInputs` (`computed` à égalité sur vélocités, graine, échéance, totaux) ; spec d'identité. |
| 4 | Premier collage sans US : aucune trace | low | patch | `preventDefault` sans réécrire la zone ; le texte collé y est remis, comme en 1.1. |
| 5 | Échap inopérant depuis les boutons de la zone de collage | low | patch | Échap lié aussi aux trois boutons ; vérifié en Playwright. |
| 6 | Supprimer la dernière ligne perd le focus | low | patch | Focus sur le bouton × suivant, sinon le précédent, sinon la zone du premier collage ; vérifié en Playwright. |
| 7 | Priorité vide affichée « ? » | low | patch | Option « — » quand la priorité saisie est vide. |
| 8 | Plafond écrit « > 200 » dans la comparaison, « plus de 200 » sur la carte | low | patch | Même libellé « plus de 200 ». |

## Design Notes

- **Une simulation par total de points.** Un `computed` privé `simulations` : `Map<points, MonteCarloOutput>` sur les points des cibles de la comparaison (la cible affichée en fait toujours partie). `result` et `comparison` la lisent : au plus 5 simulations par changement, la cible affichée n'est pas recalculée deux fois, et deux cibles de mêmes points donnent le même chiffre.
- **Lignes suivies par l'index** (`track $index`) : la Prévision v1 n'a pas d'identifiant d'US ; Angular ne réécrit une case que si sa valeur liée change, donc la case en cours garde focus et curseur.
- **Priorité en liste** : options Must/Should/Could/Won't (valeurs `M`, `S`, `C`, `W`) ou MVP/Hors MVP (`oui`, `non`) ; une valeur brute non reconnue est gardée en option « Z ? » sélectionnée, en rouge, comme dans l'esquisse (INV-11). L'option choisie est enregistrée telle quelle, brute.
- **Cible vide dans la comparaison** : ligne gardée (la story liste les lignes), « — » au lieu du P85 et des chances ; elle reste sélectionnable, l'encart dit alors de choisir une cible qui contient des US.

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucune erreur.
- `cd frontend && npm test` -- expected: specs au vert, perf comparaison comprise ≤ 500 ms.
- `cd frontend && npm run build && PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium npx playwright test --project=chromium` -- expected: parcours au vert contre le build de production.

**Manual checks (if no CLI):**
- `npm run preview` : corriger une US en rouge, en ajouter une, en supprimer une : la prévision suit ; Entrée sur « Les Must » dans la comparaison l'affiche.
