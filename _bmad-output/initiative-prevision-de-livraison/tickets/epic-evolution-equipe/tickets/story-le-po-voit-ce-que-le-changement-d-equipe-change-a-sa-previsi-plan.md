---
title: "Le PO voit ce que le changement d'équipe change à sa prévision"
type: feature
ticket: '2'
created: '2026-12-14'
status: built
baseline_revision: '19b4d5def78bb5be1299230101e672886efc3621'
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
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md
  - docs/ebauche/prevision-de-livraison.html
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-17, E04-REQ-18, E04-REQ-19, E04-REQ-21, E04-REQ-26, E04-REQ-27 · INV-1, INV-4, INV-5, INV-6 · OKR-4

**Problem:** Monte Carlo tient compte du changement d'équipe (story 4.1), mais le PO ne voit ni la capacité sprint par sprint, ni le goulot à venir, ni combien de sprints le changement ajoute ou retire au P85 ; le PDF et l'aide n'en disent rien.

**Approach:** Texte de capacité sous le bloc de l'équipe (règles `readTeam` de l'ébauche) ; une variante « équipe » de plus dans les ajouts au P85 de la story 3.2, dont la base devient « sans run, feedback ni changement d'équipe » ; pastille et lignes d'hypothèses à l'écran et dans le PDF ; encadré « Et si l'équipe change ? » dans l'aide, chiffré depuis `model`.

## Boundaries & Constraints

**Always:** INV-1 (Monte Carlo et Gauss toujours affichés côte à côte), INV-4 (rampe, accompagnement, réserve, plancher, incertitude lus dans `model`, jamais recopiés dans un texte), INV-5 (l'équipe est une saisie : « Paramètres par défaut » reste affiché), INV-6 (hypothèses écran et PDF). Gauss inchangé (INV-2). Chiffres de la prévision inchangés : seules les variantes des ajouts changent. Sans run, feedback ni changement d'équipe : aucun bloc d'ajouts, comme avant. Couleurs de la charte, barres de l'exemple en Point, « Avant » en rose pâle.

**Never:** Aucun nouveau champ dans le format Prévision ; pas de mise en page nouvelle dans `export/forecast-pdf.ts` (le texte passe par les hypothèses) ; ligne « équipe » dans la comparaison des cibles (cible affichée seulement) ; réglage de la rampe à l'écran ; `Math.random`, `Math.exp` dans le calcul.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-17 | 4D1T → 5D1T, goulot dév, sprint 1 | Bloc de l'équipe | « avant le changement : 100 % · sprint 1 : 102 % · sprint 2 : 110 % · sprint 3 : 120 % · à partir du sprint 4 : 125 % » | — |
| E04-REQ-17 | Idem, sprint 3 | Bloc | « avant le changement (sprints 1 à 2) : 100 % · sprint 3 : 102 % … à partir du sprint 6 : 125 % » | — |
| E04-REQ-17 | Équipe inchangée | Bloc | « Équipe inchangée : la vélocité historique s'applique telle quelle. » | — |
| E04-REQ-18 | 4D1T → 5D1T, goulot dév | Bloc | « À terme, le goulot sera les développeurs. » | — |
| E04-REQ-18 | 1T → 0T, équilibré | Bloc | « … les testeurs. » + message sans testeur existant | — |
| E04-REQ-19 | Exemple, +1 dév sprint 1, sans run ni feedback | Panneau | « Sans changement d'équipe : P85 6 sprints. Le changement d'équipe retire N sprint(s). » | — |
| E04-REQ-19 | Exemple, run 10→30 %, feedback 1, +1 dév | Panneau | Base « sans run, feedback ni changement d'équipe », lignes run, feedback, équipe, « les trois ensemble » = P85 affiché − base | — |
| E04-REQ-19 | Run seul, équipe inchangée | Panneau | Texte de la story 3.2 inchangé | — |
| E04-REQ-21 | +1 dév, goulot dév, sprint 2 | Pastilles + PDF | Composition avant/après, goulot, sprint du changement | — |
| E04-REQ-21 | Équipe inchangée | Pastilles + PDF | « Équipe inchangée : 4 développeurs et 1 testeur » | — |
| E04-REQ-26 | +1 dév | PDF | Ligne de capacité sprint par sprint et ajouts au P85 avec la ligne équipe ; forme courte si l'encadré est plein | Texte coupé « ... » comme les autres lignes |
| E04-REQ-27 | Aide ouverte, toute prévision | Aide | Encadré : arrivée 30 %, 60 % puis 90 %, 0,2 / 0,2 / 0,1 ; départ ; goulot 25 % ; incertitude ±20 % puis ±10 % ; barres 100, 102, 110, 120, 125 % avec texte de remplacement | — |

</frozen-after-approval>

## Code Map

- `frontend/src/app/engine/team-capacity.ts` -- ajouter `teamBottleneckAfter(team, { slack })` pure : rôle limitant à terme (`role(...)=h1`), règles `lim` de l'ébauche (dév : `d ≤ t·slack` → développeurs ; testeurs : `d·slack ≤ t` ; équilibré : `d ≤ t` ; T0 = 0 → t = ∞).
- `frontend/src/app/forecast/forecast-calculation.ts` -- `teamOutlookOf(team)` : `{ changeSprint, capacities, bottleneck }` ou `null` (réutilise `teamChangeOf`, paramètres `model` comme `monteCarloTeamFor`). Variantes : clé = `hazardsKey` + avec/sans équipe ; `hazardVariantsOf(hazards, teamChanged)` : base sans aléas ni équipe, run seul et feedback seul sans équipe (quand ≥ 2 facteurs), équipe seule sans aléas ; `HazardContributions.team` ; `both` = ensemble de tous les facteurs, présent dès 2 facteurs ; `reinforce` sur tous les facteurs présents. `simulateHazardVariants` passe `team` ou `null` par variante.
- `frontend/src/app/forecast/forecast.service.ts` -- `teamOutlook` signal ; `hazardContributions` passe `teamChange() !== null`.
- `frontend/src/app/ui/format.ts` -- `hazardContributionsText` / `ShortText` : sujet « le changement d'équipe » / « équipe », base « Sans run, feedback ni changement d'équipe » selon les facteurs, « les deux / les trois ensemble » ; un ajout négatif de l'équipe ou d'un ensemble avec l'équipe se dit « retire N sprints » (court : « −1 »). Ajouter `formatCapacity`, `teamCapacityText`, `teamTag`, `teamHypothesis`, `teamCapacityShortText`.
- `frontend/src/app/ui/velocity-card/velocity-card.{ts,html}` -- `<p class="hint" data-testid="team-capacity">` après le curseur du sprint, avant le message sans testeur.
- `frontend/src/app/ui/forecast-panel/forecast-panel.ts` -- pastille de l'équipe après celle du feedback (bulle = hypothèse complète).
- `frontend/src/app/ui/export-pdf/forecast-report.ts` (+ `pdf-export.service.ts` : passer `teamOutlook`) -- lignes d'hypothèses équipe et capacité (forme `abbreviated`) après le feedback.
- `frontend/src/app/ui/help-dialog/help-dialog.{ts,html}` + `styles.css` -- encadré `hteam` selon l'esquisse (lignes 229–244 et 501–510) ; exemple 4D1T → 5D1T goulot dév calculé par `teamOutlookOf` ; `why` cite « le changement d'équipe » quand l'équipe change.
- Specs : `forecast-calculation.spec.ts`, `forecast.service.spec.ts` (variantes, ajouts, perf existante inchangée), `engine/team-capacity.spec.ts`, `ui/format.spec.ts`, `forecast-report.spec.ts`, `help-dialog.spec.ts` si présent ; e2e `equipe.spec.ts`, `aide.spec.ts`, `export-pdf.spec.ts`.
- Ne pas toucher : `engine/monte-carlo.ts`, `engine/gauss.ts`, `model/forecast-format.ts`, `contract/*`, `export/forecast-pdf.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `engine/team-capacity.ts` + spec -- `teamBottleneckAfter` -- E04-REQ-18.
- [x] `forecast/forecast-calculation.ts`, `forecast.service.ts` + specs -- `teamOutlookOf`, variantes avec/sans équipe, `HazardContributions.team` -- E04-REQ-17 à 19 ; garder les cinq tests de perf sous leurs seuils.
- [x] `ui/format.ts` + spec -- textes de capacité, d'hypothèse et d'ajouts -- E04-REQ-17, 19, 21.
- [x] `ui/velocity-card/*`, `ui/forecast-panel/*` -- capacité, goulot, pastille.
- [x] `ui/export-pdf/forecast-report.ts`, `pdf-export.service.ts` + spec -- E04-REQ-21, 26.
- [x] `ui/help-dialog/*`, `styles.css` -- encadré et `why` -- E04-REQ-27.
- [x] `frontend/e2e/equipe.spec.ts`, `aide.spec.ts`, `export-pdf.spec.ts` -- parcours du « verify » : capacité, goulot, ligne équipe, PDF, aide.

**Acceptance Criteria:**
- E04-REQ-19: WHILE l'équipe à venir égale celle de l'historique, the system shall afficher les ajouts au P85 exactement comme avant cette story.
- INV-2: WHEN le PO change l'équipe, the system shall garder les mêmes P50, P85 et chances Gauss.
- INV-5: WHEN le PO change l'équipe, the system shall continuer d'afficher « Paramètres par défaut » à l'écran et « Paramètres du modèle : par défaut » dans le PDF.
- INV-4: The system shall lire dans `model` toutes les valeurs de l'encadré d'aide.

## Implementation Notes

- Variantes : `HazardVariant` (`{ hazards, team }`) et `hazardVariantKey` ; `hazardVariantsOf(hazards, teamChanged)` et `buildHazardContributions(hazards, variants, main, teamChanged)` gardent leurs appels de la story 3.2 (`teamChanged` vaut `false` par défaut).
- Renforcement : comparé sur les ajouts tels que le texte les dit (run et feedback ramenés à 0 sous zéro, équipe et ensemble avec l'équipe signés).
- Texte : le verbe n'est sous-entendu qu'entre deux « ajoute » (« le feedback 1 sprint ») ; « retire » est toujours écrit. Un changement d'équipe sans effet se dit « n'ajoute aucun sprint ». Forme courte : « −1 » (U+2212, écrit « -1 » dans le PDF en Latin-1).
- Hypothèse de l'équipe changée : « … ; goulot de l'historique : les développeurs » (goulot saisi, « aucun, équipe équilibrée » pour équilibré), pour ne pas le confondre avec le goulot à venir de la ligne de capacité.
- Aide : titre de l'exemple raccourci (« Exemple : +1 développeur dans une équipe de 4 »), « capacité par rapport à l'historique » passe dans le texte de remplacement ; `@media (max-height: 960px)` resserre l'aide pour qu'elle tienne en 1280 × 900 avec l'encadré.
- Pastilles : la pastille de l'équipe ajoute une ligne en colonne étroite ; sous 700 px de haut, pastilles et note Gauss passent en `line-height: 1.2`. Avec l'encart des ajouts (`.forecast-card:has(.hazard-note)`), graphique, légende et pastilles se rapprochent et l'encart passe en `line-height: 1.2` sous 700 px : le scénario « run, feedback et équipe réglés » de `mise-en-page.spec.ts` tient à toutes les tailles.

## Plan Change Log

## Review Triage Log

Passe 1 (lentille quick) — high 0, medium 1, low 4, false 0, maybe-false 0.

| Verdict | Route | Constat | Preuve / action |
|---|---|---|---|
| medium | patch | La colonne de la prévision déborde en 1160 × 630 avec run, feedback et équipe réglés | Vrai, noté par l'implémentation et absent de `mise-en-page.spec.ts` ; EXPERIENCE.md exige une prévision entière dès 1160 × 630. Patch : scénario ajouté à toutes les tailles, CSS ajusté. |
| low | rejet | Base au plafond (> 200 sprints) et équipe qui ramène le P85 sous le plafond : la ligne dit « porte le P85 à plus de 200 sprints » | Vrai (`addition` : `capped = baseCapped \|\| …`), mais un P85 de plus de 200 sprints sort de l'usage courant et le correctif demande une branche et une formulation nouvelles. Rejeté selon la règle des constats mineurs. |
| low | rejet | Forme courte du PDF : « sans changement d'équipe » quand l'équipe est seule, « sans … ni équipe » sinon | Vrai, mais voulu : « 6 sprints sans équipe » se lirait « sans aucune équipe ». Écart cosmétique, gardé. |
| low | patch | `teamChanged` privé de `ui/format.ts` recopie `teamChangeOf` | Vrai : deux définitions d'une équipe inchangée (E04-REQ-05) qui peuvent diverger entre pastille et ligne de capacité. Patch : utiliser `teamChangeOf`. |
| low | patch | Étiquettes des barres de l'aide en `--erreur-texte` | Vrai : jeton réservé aux erreurs et paramètres modifiés ; l'esquisse prend `#8A1210`. Patch. |

## Design Notes

Variantes (cible affichée, graine de la prévision) ; « ensemble » = simulation de la prévision, jamais retirée :

| Facteurs réglés | Variantes simulées |
|---|---|
| équipe seule | base (ni aléas ni équipe) |
| run + équipe | base, run seul sans équipe, équipe seule |
| run + feedback + équipe | base, run seul, feedback seul (sans équipe), équipe seule |
| run + feedback | inchangé (story 3.2) |

Texte : « Sans run, feedback ni changement d'équipe : P85 7 sprints. Le run ajoute 1 sprint, le feedback 1 sprint, le changement d'équipe retire 1 sprint, les trois ensemble ajoutent 1 sprint. » Court (PDF) : « Ajouts au P85 (7 sprints sans run, feedback ni équipe) : run +1, feedback +1, équipe −1, les trois +1 ». Run et feedback gardent « n'ajoute aucun sprint » sous zéro (story 3.2) ; seuls l'équipe et un ensemble qui la compte peuvent retirer.

Capacité : pourcentage entier `Math.round(x × 100)` (1,025 → 102 %, comme l'ébauche), pas `formatPercent` (qui dirait « > 99 % »).

Hypothèses : équipe inchangée → composition seule (goulot et sprint sans effet, E04-REQ-05) ; changée → « Équipe : 4 développeurs et 1 testeur, puis 5 développeurs et 1 testeur dès le sprint 2 ; goulot : les développeurs ». Pastille courte « Équipe 4 + 1 → 5 + 1 dès le sprint 2 ».

Perf : une simulation de plus au pire (équipe seule, sans aléas, la moins chère) ; les tests de E04-REQ-20 la comptent déjà via `hazardContributions`.

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucun écart
- `cd frontend && npm test` -- expected: tout vert, perf sous les seuils
- `cd frontend && npm run build && npx playwright test` -- expected: tout vert (Chromium)

**Manual checks (if no CLI):**
- `npm run preview`, exemple, sprint du changement 2, 4 → 5 dév, goulot dév : 100 %, 102 %, 110 %, 120 %, 125 % ; goulot à venir ; ligne équipe ; PDF et aide cohérents.
