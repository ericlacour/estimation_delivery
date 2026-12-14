---
title: "Le PO indique un changement d'équipe et la prévision en tient compte"
type: feature
ticket: '1'
created: '2026-12-13'
status: built
baseline_revision: 'f5d80d7a8255bf8157a7184778d10186427e6a40'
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
  - contract/adr-format-v4-prio-jira.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-06, E04-REQ-07, E04-REQ-08, E04-REQ-09, E04-REQ-10, E04-REQ-11, E04-REQ-12, E04-REQ-13, E04-REQ-14, E04-REQ-15, E04-REQ-16, E04-REQ-20, E04-REQ-22, E04-REQ-23, E04-REQ-24, E04-REQ-25 · INV-2, INV-3, INV-4, INV-7, INV-8, INV-9, INV-10 · OKR-1, OKR-2, OKR-5

**Problem:** Monte Carlo suppose l'équipe de l'historique pour toujours : le PO ne peut pas voir l'effet d'un renfort ou d'un départ sur sa date.

**Approach:** Bloc « Composition de l'équipe » sous le run et le feedback (quatre effectifs, goulot, curseur du sprint du changement) ; capacité par sprint selon `readTeam` de l'ébauche, appliquée par le moteur avec une incertitude tirée au générateur à graine ; format Prévision v5 avec un objet `team`, conversion des v1 à v4.

## Boundaries & Constraints

**Always:** INV-2 (Gauss, sa carte et ses chances de comparaison inchangés quelle que soit l'équipe), INV-3, INV-4 (rampe, accompagnement, réserve, plancher, incertitude et bornes définis une seule fois dans `model`), INV-7, INV-8, INV-9, INV-10 ; INV-6 pour le JSON seulement. Équipe inchangée : aucun tirage de plus, chiffres d'avant exacts. Capacité appliquée avant le run, run et feedback inchangés. Équipe = saisie du PO, aucun paramètre modifié signalé (INV-5). Un seul changement par prévision. Saisie hors bornes à l'écran : champ en rouge avec sa raison, Monte Carlo garde la dernière équipe valide. Incertitude ±20 % sur le sprint du changement et les deux suivants, puis ±10 %. v1 à v3 : conversion existante en v4, puis v5.

**Never:** Capacité sprint par sprint et goulot à venir à l'écran, ligne « équipe » dans les ajouts au P85, hypothèses écran et PDF, PDF, encadré d'aide (story 4.2) ; équipe dans Gauss ou `sampleFutures` ; réglage de la rampe ou de l'incertitude à l'écran ; `Math.random`, `Math.exp`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-01, 03, 04, 06 | Premier lancement | Prévision vide | Bloc sous le run et le feedback : 4/1, 4/1, « Équilibré », sprint 1 ; curseur au clavier et − / + | — |
| E04-REQ-02 | 0 dév historique, 16 testeurs, 2,5 | Saisie | Champ en cause et raison affichés | Dernière équipe valide gardée |
| E04-REQ-05 | Exemple, équipe inchangée, autre goulot, autre sprint | — | P85 6, P50 5, chances d'avant ; Gauss inchangé | — |
| E04-REQ-07, 08, 10 | 4D1T → 5D1T, goulot dév, sprint 1 | Moteur | Capacité 1,025 ; 1,10 ; 1,20 ; 1,25 | — |
| E04-REQ-10 | Idem, goulot équilibré | Moteur | Capacité 1 partout | — |
| E04-REQ-09 | 4D → 3D, goulot dév, sprint 3 | Moteur | 1 aux sprints 1-2, 0,75 dès le sprint 3 | — |
| E04-REQ-10 | 4D0T → 4D2T | Moteur | Capacité 1 partout | — |
| E04-REQ-11, 12 | 1T → 0T, équilibré | Moteur + écran | 0,05 ; « les développeurs devront tester eux-mêmes » | — |
| E04-REQ-13 | 4D → 5D, goulot dév, graine fixe | Moteur | Facteur ∈ [0,8 ; 1,2] sprints 1-3, ∈ [0,9 ; 1,1] ensuite | — |
| E04-REQ-14 | Exemple, 4D → 5D, goulot dév, sprint 1 | — | P85 MC < 6 ; même P85 à graine égale ; avec run 10→30 % : P85 ≥ équipe seule | — |
| E04-REQ-15 | Exemple, avec et sans changement | — | Gauss : mêmes P50, P85, chances | — |
| E04-REQ-16 | Exemple, 4D → 5D, goulot dév | Comparaison | Ligne « Must + Should » = carte MC | — |
| E04-REQ-20 | Note, run 20→40 %, feedback 2, +1 dév sprint 1 | Meilleur de 5 | ≤ 500 ms | CI échoue |
| E04-REQ-20 | Note, run et feedback max, +1 dév sprint 1 | Meilleur de 5 | ≤ 1 500 ms | CI échoue |
| E04-REQ-22 | Équipe changée, export, « Nouvelle prévision », réimport | JSON | `schemaVersion` 5, même équipe et chiffres | — |
| E04-REQ-23 | `valide-v4-jira.json`, brouillon v4 | Lecture | v5, équipe par défaut, mêmes chiffres | — |
| E04-REQ-24 | v5 : 31 dév ; goulot « chefs » ; sprint 13 | Import | Refus avec raison, prévision inchangée | INV-9 |
| E04-REQ-25 | Équipe changée, rechargement | Brouillon | Mêmes effectifs, goulot, sprint | — |

</frozen-after-approval>

## Code Map

- `frontend/src/app/model/model-parameters.ts` -- bornes (dév historique 1–30, dév à venir 0–30, testeurs 0–15, sprint 1–12), `TEAM_RAMP` [0,3 ; 0,6 ; 0,9], `TEAM_MENTORING` [0,2 ; 0,2 ; 0,1], `TEAM_SLACK` 1,25, `TEAM_CAPACITY_FLOOR` 0,05, `TEAM_UNCERTAINTY_EARLY` 0,2 / `_LATE` 0,1, `TEAM_EARLY_SPRINTS` 3.
- `frontend/src/app/model/forecast.ts` -- `Forecast` v5 : `team: TeamComposition` après `feedbackPerReview` ; `Bottleneck = 'balanced' | 'testers' | 'developers'`.
- `frontend/src/app/model/forecast-format.ts` -- `SCHEMA_VERSION` 5, `DEFAULT_TEAM` (seule définition), clés v5, `parseTeam` (refus avec raison), `teamFieldError` partagé avec l'écran ; v1–v4 → v5 avec `DEFAULT_TEAM`.
- `contract/forecast.schema.json` (v5), nouveau `contract/forecast.schema.v4.json` (v4 figée), `contract/examples/valide-v5-equipe.json`, `invalide-v5-equipe-hors-bornes.json`, `invalide-v5-goulot-inconnu.json`, `invalide-v5-sprint-hors-bornes.json`, `contract/adr-format-v5-equipe.md`.
- `frontend/src/app/model/forecast-schema.spec.ts`, `forecast/contract-examples.spec.ts` -- v4 validée par le schéma figé, conversion v4 → v5.
- `frontend/src/app/engine/team-capacity.ts` (nouveau) -- `teamCapacities(team, params)` pure : capacité des sprints 1, 2, 3 et 4+ de la nouvelle équipe (règles `role` / `cap` de l'ébauche) ; `null` si équipe inchangée. Aucun import de `model`.
- `frontend/src/app/engine/monte-carlo.ts` -- `MonteCarloInput.team: MonteCarloTeam | null` (sprint du changement, capacités, incertitudes, nombre de sprints « tôt »).
- `frontend/src/app/forecast/forecast-calculation.ts` -- l'équipe entre dans `SimulationInputs`, `sameSimulationInputs`, `HazardVariantInputs` et leur égalité ; `simulateTargets` construit `MonteCarloTeam` depuis `model`. Gauss et `illustrativeFuturesFor` inchangés.
- `frontend/src/app/forecast/forecast.service.ts` -- passer `forecast().team`.
- `frontend/src/app/forecast/forecast-store.ts` -- `setTeam(changes: Partial<TeamComposition>)` : ignore une valeur hors bornes ; sprint ramené entre 1 et 12 comme `setDeadline`.
- `frontend/src/app/ui/velocity-card/*` -- bloc « Composition de l'équipe · Monte Carlo seulement » après le feedback : grille 2×2 de champs numériques (texte brut gardé localement, erreur `teamFieldError` sous le champ, `aria-invalid`), `<select>` du goulot, curseur du sprint du changement par la config `HazardSlider` existante, message « sans testeur ».
- Ne pas toucher : `engine/gauss.ts`, `engine/sample-futures.ts`, `ui/help-dialog/*`, `export/forecast-pdf.ts`, `ui/export-pdf/*`.

## Tasks & Acceptance

**Execution:**
- [x] `model/*`, `contract/*` + specs -- paramètres, type, format v5, conversion, exemples, ADR -- socle commun.
- [x] `engine/team-capacity.ts`, `engine/monte-carlo.ts`, `engine/index.ts` + specs -- capacités et tirage d'incertitude -- E04-REQ-05, 07 à 11, 13, 14.
- [x] `forecast/forecast-calculation.ts`, `forecast.service.ts`, `forecast-store.ts` + specs -- câblage, clés, mutation ; tests E04-REQ-05, 14, 15, 16 et perf E04-REQ-20 (deux seuils, en réutilisant `bestOfFiveWithHazards` avec un paramètre d'équipe).
- [x] `ui/velocity-card/*`, `styles.css` si besoin -- bloc de l'équipe, erreurs, message sans testeur.
- [x] `frontend/e2e/equipe.spec.ts` (nouveau) + e2e existants qui lisent `schemaVersion` 4 -- premier lancement, saisies hors bornes, P85 qui baisse et Gauss fixe, comparaison = carte, aller-retour JSON v5, brouillon v4 converti, rechargement.

**Acceptance Criteria:**
- E04-REQ-05: WHILE l'équipe à venir égale celle de l'historique, the system shall rendre exactement les chiffres Monte Carlo d'avant cette story, quels que soient le goulot et le sprint.
- INV-5: WHEN le PO change l'équipe, the system shall continuer d'afficher « Paramètres par défaut ».
- E04-REQ-02: IF le PO saisit une valeur hors bornes, THEN the system shall garder la prévision de la dernière équipe valide.

## Implementation Notes

- `teamChangeOf` (`forecast-calculation.ts`) ramène une équipe inchangée à `null` avant la clé des tirages : changer le goulot ou le sprint d'une équipe inchangée ne relance aucun tirage (E04-REQ-05).
- Le moteur reçoit `MonteCarloTeam` (capacités de `teamCapacities`, sprint du changement, incertitudes) ; `teamCapacityAt` donne la capacité d'un sprint sans incertitude, pour les tests.
- Les effectifs sont des champs texte (`inputmode="numeric"`) : un champ `number` effacerait « 2,5 » au lieu de le montrer en rouge. Les saisies refusées sont gardées dans le composant ; `ForecastStore.loads` (compteur de `load`) les fait oublier à « Effacer », à l'exemple et au réimport.
- `simulationInputsFor` et `hazardVariantInputsFor` prennent l'équipe en dernier paramètre, `null` par défaut : les specs de `ui/export-pdf/*` restent inchangées.
- `valide-v4-jira.json` : chiffres relevés sur le code d'avant la story, gardés dans `contract-examples.spec.ts`.
- Mesure sur le build de production (Chromium) : Prio Points, 40 US, run 30 → 60 %, feedback 3, +1 dév : environ 215 ms par recalcul.
- Correctifs de la revue : effectifs lus en décimal simple (`PLAIN_DECIMAL`), champ réécrit à la valeur enregistrée après une saisie valide ; test de perf « plus aucun testeur », run et feedback au maximum (mesuré 523 ms, seuil 1 500).

## Plan Change Log

## Review Triage Log

Passe 1 (lentille quick) — high 0, medium 1, low 1, false 0, maybe-false 0.

| Verdict | Route | Constat | Preuve / action |
|---|---|---|---|
| medium | patch | Les effectifs lus par `Number()` acceptent « 0x5 », « 1e1 », « +5 » ; une saisie valide égale à la valeur enregistrée (« 04 », « 4,0 ») reste affichée telle quelle | Vrai : `readTeamCount` (`velocity-card.ts`) et `[value]` inchangé, donc le champ montre « 0x4 » sans rouge pendant que Monte Carlo prend 4 (INV-11). Patch : lecture décimale stricte, champ réécrit à la valeur enregistrée, contrôle Playwright. |
| low | patch | Le cas le plus lent (plus aucun testeur, capacité au plancher, tirages jusqu'à 200 sprints) n'est pas chronométré par la CI | Vrai, mais sous les seuils : mesuré à 523 ms run et feedback au maximum (seuil 1 500), 426 ms dans le cas réaliste (seuil 500). Patch : un test de perf de plus, au maximum, ≤ 1 500 ms. |

Hors constat : au premier passage complet, `mise-en-page.spec.ts` (1160 × 630, run et feedback réglés) a débordé de 11 px une fois ; seul, 84 passages sur 84, puis 143 sur 143 en suite complète. Les styles ajoutés ne visent que le bloc de l'équipe.

## Design Notes

Format v5 : un objet `team` (clés dans cet ordre), plutôt que six champs à plat, pour une seule valeur par défaut et une seule validation :

```json
"team": { "developersBefore": 4, "testersBefore": 1, "developersAfter": 5,
          "testersAfter": 1, "bottleneck": "developers", "changeSprint": 1 }
```

Capacité (ébauche) : `role(h0, h1, j)` = `h1` si `h1 ≤ h0`, sinon `max(0, h0 − MENTORING[j−1]·nw) + nw·RAMP[j−1]` (j ≤ 3), `h1` ensuite ; `d = role(D)/D0`, `t = T0 > 0 ? role(T)/T0 : ∞` ; goulot dév : `min(d, t·SLACK)`, testeurs : `min(d·SLACK, t)`, équilibré : `min(d, t)` ; puis `max(FLOOR, ·)`. Exemple : 4D1T → 5D, goulot dév, j = 1 → `min(4,1/4, 1,25)` = 1,025.

Ordre des tirages d'un sprint : run (si réglé), puis facteur d'équipe (si l'équipe change et sprint ≥ sprint du changement : `capacité_j × (1 + (2u − 1) × (j ≤ 3 ? 0,2 : 0,1))`), puis indice de vélocité. `done += vélocité × facteur × (1 − run)`. Équipe inchangée : `team: null`, aucun tirage.

Ajouts au P85 de la story 3.2 : les variantes (sans aléas, run seul, feedback seul) gardent l'équipe saisie, pour que « ensemble » reste la simulation de la prévision. La story 4.2 ajoutera la ligne « équipe » et une base sans équipe.

Le curseur du sprint du changement réutilise `HazardSlider` (bornes 1–12 : ajouter un `min` à la config) ; les quatre champs restent du balisage répété dans un `@for` sur une petite config, comme les curseurs.

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucun écart
- `cd frontend && npm test` -- expected: tout vert, perf sous les deux seuils
- `cd frontend && npm run build && npx playwright test` -- expected: tout vert (Chromium)

**Manual checks (if no CLI):**
- `npm run preview`, exemple, 4 → 5 dév (goulot : les développeurs) au sprint 1 : P85 MC baisse, Gauss fixe, comparaison suit ; export puis réimport : mêmes chiffres ; JSON v4 : mêmes chiffres qu'avant. Mesurer le temps, run et feedback au maximum, technique Prio Points.
