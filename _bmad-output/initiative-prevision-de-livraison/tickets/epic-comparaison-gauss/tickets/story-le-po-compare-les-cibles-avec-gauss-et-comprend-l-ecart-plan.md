---
title: "Le PO compare les cibles avec Gauss et comprend l'écart"
type: feature
ticket: '2'
created: '2026-12-09'
status: built
baseline_revision: '7e8cde9eb839315ef7e1f53e329a2ae73d6e3b0c'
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
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-premiere-prevision/epic-premiere-prevision-retrospective.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-19, E02-REQ-20, E02-REQ-21, E02-REQ-22 · INV-1, INV-2 · OKR-4

**Problem:** La comparaison des cibles ne donne que les chances Monte Carlo, et l'aide n'explique ni Gauss ni l'écart entre les deux méthodes. En Note, la ligne du N saisi n'est pas triée, disparaît dès qu'on choisit une autre ligne, N revient à 10 après « Tout le backlog », et le champ N peut garder une valeur fausse après un clic dans la comparaison (R13, R14).

**Approach:** Calculer les chances Gauss de chaque ligne de la comparaison avec le moteur de la story 2.1 et les afficher en Cavalier à côté des chances Monte Carlo ; ajouter à l'aide une colonne Gauss (μ, σ, nombre de sprints, courbe en cloche, P50, P85, chances) et l'explication de l'écart, comme l'esquisse ; trier et garder la ligne du N saisi, reprendre le dernier N, resynchroniser le champ N.

## Boundaries & Constraints

**Always:**
- INV-1 : chaque P85 de la comparaison garde ses chances ; la colonne Gauss donne des chances, jamais un nombre de sprints seul.
- INV-2 : les chances Gauss d'une ligne viennent de `computeGauss` (historique, points de la ligne, échéance), sans run, feedback ni équipe.
- Les chances Gauss d'une ligne égalent celles de la carte Gauss quand cette ligne est la cible affichée.
- Monte Carlo en Point (texte `#B0130E`), Gauss en Cavalier `#82072A` ; aucun bleu.
- Les textes de l'aide lisent leurs chiffres dans le Résultat ; aucune valeur recopiée (AD-6).
- L'aide tient entière à partir de 1280 × 900 (test e2e existant).
- Comparaison MoSCoW et MVP inchangée, hormis la colonne Gauss.
- Décision du PO (2026-12-09) : le N saisi et le dernier N sont gardés en mémoire seulement, dans le service. Après un rechargement, l'outil repart de la cible enregistrée (N retrouvé si elle est « 1 à N », sinon 10). Le format Prévision ne change pas.

**Never:**
- Encadré « Et si l'équipe change ? » (E04).
- Nouveau champ dans le format Prévision sans `schemaVersion` 2 et sa conversion.
- Bleu, police web, `Math.random`.
- Toucher au calcul Gauss de la story 2.1 (`engine/gauss.ts`).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-13 | Colonne Gauss | Exemple, échéance 5 | 4 lignes ; « Must + Should » : MC 83 %, Gauss 81 % | — |
| E02-REQ-13 | Égalité carte / ligne | Ligne active | Chances Gauss de la ligne = chances de la carte Gauss | — |
| E02-REQ-13 | Cible sans US | Une ligne à 0 point | « — » pour P85, MC et Gauss | — |
| E02-REQ-19 | Tri | Note, N = 30 | Lignes 1 à 10, 25, 30, 50, Tout le backlog | — |
| E02-REQ-20 | N conservé | Note, N = 30 puis clic sur « 1 à 10 » | La ligne 30 reste | — |
| E02-REQ-21 | Retour Note | N = 30, « Tout le backlog », puis cible Note | N = 30 | — |
| E02-REQ-22 | Champ synchronisé | Champ N à « 0 » (refusé), clic sur « 1 à 25 » | Champ N = 25, aucun message | — |
| E02-REQ-14 | Aide Gauss | Exemple, aide ouverte | Colonne Gauss : 10 sprints, μ 28,6, σ 7,6, courbe en cloche avec texte de remplacement, P50 5 sprints, P85 6 sprints, 81 % | Sans prévision : la colonne dit ce qui manque |
| E02-REQ-15 | Écart | Aide ouverte | Bas de l'aide : explication de l'écart, mention du run, du feedback et de l'équipe | — |

</frozen-after-approval>

## Code Map

- `frontend/src/app/model/targets.ts` -- `comparisonTargetsFor(technique, current)` : ajoute le N courant après 10, 25, 50 sans tri (R13). Lui passer aussi le N saisi à garder ; trier par N.
- `frontend/src/app/model/model-parameters.ts` -- `COMPARISON_NOTE_MAXES = [10, 25, 50]`, `DEFAULT_NOTE_MAX = 10`.
- `frontend/src/app/forecast/forecast.service.ts` -- `comparisonTargets` (l. ~175), `comparison` (l. ~253, `TargetComparisonRow.monteCarlo`), `setTechnique`, `setTarget` (`currentNoteMax()` l. ~416 retombe sur la cible par défaut après « Tout »), `setNoteMax`. `computeGauss` et `chancesWithin` existent déjà (story 2.1).
- `frontend/src/app/ui/target-comparison/target-comparison.{ts,html}` -- lignes, en-têtes « P85 » et « Chances » avec `dot-monte-carlo` et `mini-bar` ; « — » pour une cible sans US.
- `frontend/src/app/ui/target-card/target-card.{ts,html}` -- champ N `[value]="target().noteMax"` ; `noteMaxError` en `linkedSignal` sur la cible. R14 : la valeur liée ne change pas si la cible garde le même N, le DOM garde le texte refusé.
- `frontend/src/app/ui/help-dialog/help-dialog.{ts,html}` -- une seule section `.help-method` (Monte Carlo) puis `.help-reading` (P50, P85). `figures` lit `result`, `velocityStats`.
- `frontend/src/styles.css` -- `.modal` 900 px ; `.help-method` (filet Point), `.help-reading` ; `.comparison-table`, `.comparison-chances` (`--erreur-texte`), `.dot-monte-carlo`.
- Esquisse `helpHtml()` : `.hcols` en deux colonnes, `.hcol.ga` « Loi de Gauss — On résume l'historique en deux chiffres », SVG de courbe en cloche (moyenne × N, part à droite de la cible, 360 × 112), trois étapes, `.plus`, puis `.hwhy` en bas.
- Esquisse `compare()` : colonnes « P85 MC », « MC », « Gauss », pastilles de couleur.
- Tests : `e2e/aide.spec.ts` (attend `not.toContainText('Gauss')` : à changer ; test 1280 × 900), `e2e/comparaison.spec.ts`, `forecast.service.spec.ts`, `model/targets.spec.ts` si présent.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/app/forecast/forecast.service.ts` -- `TargetComparisonRow.gauss: { chancesWithinDeadline } | null` par `computeGauss` ; mémoire du N saisi et du dernier N, en mémoire seulement (signaux du service, hors Prévision) ; `setTarget` Note reprend le dernier N.
- [x] `frontend/src/app/model/targets.ts` -- `comparisonTargetsFor` garde le N saisi et trie les lignes Note par N croissant.
- [x] `frontend/src/app/ui/target-comparison/target-comparison.{ts,html}` + `styles.css` -- colonne « Gauss » (pastille et chiffre Cavalier) après « Chances » Monte Carlo ; « — » sans US.
- [x] `frontend/src/app/ui/target-card/target-card.ts` -- remettre la valeur du champ N à la cible quand la cible change.
- [x] `frontend/src/app/ui/help-dialog/help-dialog.{ts,html}` + `styles.css` -- deux colonnes Monte Carlo / Loi de Gauss (filet Cavalier) ; courbe en cloche SVG avec texte de remplacement chiffré ; trois étapes Gauss ; phrase « elle ne voit ni le run, ni le feedback, ni les changements d'équipe » ; explication de l'écart en bas.
- [x] Tests -- service (colonne Gauss, égalité carte / ligne, R13, R14 côté service) ; `targets` (tri, N gardé) ; e2e `comparaison.spec.ts` (colonne Gauss, N = 30, retour Note, champ N) et `aide.spec.ts` (colonne Gauss, écart, tient en 1280 × 900).

**Acceptance Criteria:**
- E02-REQ-13 (OKR-4): QUAND l'exemple est chargé, la comparaison doit afficher pour « Must + Should » 83 % en Monte Carlo et 81 % en Gauss.
- E02-REQ-14: QUAND le PO ouvre l'aide sur l'exemple, la colonne Gauss doit afficher 28,6 points de moyenne et un écart-type de 7,6.
- E02-REQ-15: QUAND le PO ouvre l'aide, le bas de l'aide doit dire que seule la simulation Monte Carlo tient compte du run, du feedback et de l'équipe.
- E02-REQ-22: QUAND le PO choisit « 1 à 25 » dans la comparaison, le champ N doit afficher 25.

## Implementation Notes

- **Service** : `TargetComparisonRow.gauss` vient de `computeGauss` avec les entrées de la carte Gauss (historique, points de la ligne, échéance, `MAX_SPRINTS`) ; `null` pour une ligne sans point. Deux signaux privés, hors Prévision : `typedNoteMax` (N saisi par `setNoteMax` et absent de 10, 25, 50) et `lastNoteMax` (dernier N d'une cible Note, mis à jour dans `update`). Tous deux repartent de la cible de la Prévision chargée (brouillon au démarrage, « Effacer », exemple). `setTarget` Note sans N et l'option Note de la liste déroulante reprennent `lastNoteMax`.
- **Changement de technique** : il propose toujours « 1 à 10 » (E01-REQ-09, test e2e `prevision.spec.ts`) ; seul le retour par la cible reprend le dernier N, comme le dit le plan.
- **Champ N (R14)** : un `effect` sur la cible réécrit la valeur du champ à chaque nouvelle cible, même quand N ne change pas.
- **Comparaison** : en-têtes « P85 MC », « MC » et « Gauss » comme l'esquisse (`abbr` « Monte Carlo ») ; chiffre Gauss en Cavalier, sans mini-barre.
- **Aide** : la phrase d'introduction devient « Les deux méthodes partent des points… ». Colonne Monte Carlo sans encadré « run, feedback, équipe » : ces saisies n'existent pas encore (E03, E04). P50 et P85 Gauss sous les trois étapes, avec la règle du plafond. Si σ est nul, un texte remplace la courbe. L'explication de l'écart est calculée dans `help-dialog.ts` (Prettier insérait une espace avant la virgule dans le gabarit).
- **Tests mis à jour** : `brouillon.spec.ts` (N = 37 trié en troisième ligne), `comparaison.spec.ts` (la ligne du N saisi reste après un clic), `aide.spec.ts` (l'aide parle désormais de Gauss).

## Plan Change Log

## Review Triage Log

Passe 1 (lentille quick) — high 0, medium 1, low 2, false 1, maybe-false 0.

| # | Constat | Verdict | Route | Preuve / action |
|---|---------|---------|-------|-----------------|
| 1 | L'explication de l'écart colle les chiffres en cours à « presque la même chose », même quand ils divergent | medium | patch | `help-dialog.ts:111-120` : `here` est toujours inséré dans la proposition « presque la même chose ». Avec 55 % contre 80 %, l'aide se contredit. Correctif : chiffres dans une phrase neutre à part. |
| 2 | « Ici : 5 sprints / 6 sprints » sous les deux colonnes sont les valeurs Monte Carlo, sans le dire | low | patch | `help-dialog.html:165,172` lisent `result.monteCarlo` ; le bloc est sous les deux colonnes. Correctif : nommer Monte Carlo. |
| 3 | Changement de technique : le N saisi survit, le dernier N revient à 10 | false | — | Garder la ligne du N saisi est ce que demande E02-REQ-20 ; le retour à « 1 à 10 » au changement de technique est le comportement d'E01-REQ-09. Aucun tort nommé. |
| 4 | « Effacer » (`reset`) non testé pour l'oubli des N | low | patch | Le test `forecast.service.spec.ts:468` n'appelle que `loadExample()`. Ajouter le cas `reset()`. |

## Design Notes

- **Gauss par ligne :** `computeGauss` coûte 200 évaluations de erf par cible, sans tirage ; le calculer dans `comparison` pour chaque ligne, sans mémoïsation particulière.
- **N saisi :** « saisi » = venu du champ N par `setNoteMax` et absent de 10, 25, 50. Le « dernier N » = le dernier N d'une cible Note, saisi ou choisi dans la comparaison.
- **Courbe en cloche :** dessinée en SVG dans `help-dialog` (pas de Chart.js hors de `charts`) ; `Math.exp` y est permis (la règle ne vise que `engine`), c'est un dessin, pas un calcul de prévision.

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucune erreur.
- `cd frontend && npm test` -- expected: tous verts, perf ≤ 500 ms.
- `cd frontend && npm run build && PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome npx playwright test --trace off` -- expected: tous verts.

- 2026-12-09 — Corrections #1, #2 et #4 de la relecture appliquées ; vérification complète au vert : lint, format, 152 tests Vitest (perf comprise), build, 51 tests Playwright sous Chromium. Statut passé à `built`.
