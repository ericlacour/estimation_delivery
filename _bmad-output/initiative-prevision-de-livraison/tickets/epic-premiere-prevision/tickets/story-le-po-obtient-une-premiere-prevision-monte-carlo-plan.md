---
title: 'Le PO obtient une première prévision Monte Carlo'
type: feature
ticket: '1'
created: '2026-12-08'
status: in-review
baseline_revision: '190ac91f50e269306153b10a18bc488c02eaf399'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
  - docs/ebauche/prevision-de-livraison.html
  - docs/charte-graphique-ovia.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-12, E01-REQ-13, E01-REQ-14, E01-REQ-15, E01-REQ-32, E01-REQ-16, E01-REQ-17, E01-REQ-18, E01-REQ-19, E01-REQ-22, E01-REQ-23, E01-REQ-24, E01-REQ-30 · INV-1, INV-3, INV-4, INV-11, INV-12 · OKR-5

**Problem:** Aucun code n'existe : le PO ne peut pas remplacer le calcul Excel par une prévision Monte Carlo, et les epics suivants n'ont ni socle, ni moteur, ni format Prévision.

**Approach:** Créer `frontend/` (Angular 22.3, TypeScript 6.0, Vitest, Playwright, ESLint, Prettier) et `contract/` ; un moteur pur avec graine 32 bits ; un validateur commun du backlog ; un service `forecast` à signaux ; un écran en deux colonnes selon DESIGN.md et EXPERIENCE.md ; une CI GitHub Actions avec test de performance.

## Boundaries & Constraints

**Always:**
- INV-1 : chaque nombre de sprints est affiché avec sa probabilité (P50, P85 ou chances).
- INV-3 : exactement 10 000 tirages par simulation.
- INV-4 : paramètres et valeurs par défaut (tirages, plafond 200 sprints, graine par défaut, bornes d'échéance) définis une seule fois dans `model`.
- INV-11 : toute US ou vélocité invalide reste visible, en rouge, avec sa raison, avant le calcul qui l'ignore.
- INV-12 : aucune requête hors de l'origine ; CSP `connect-src 'none'`, scripts, styles et polices limités à `'self'`, dans `index.html`.
- `engine` n'importe ni Angular, ni le DOM, ni Chart.js ; `Math.random` interdit partout (règles ESLint).
- Seul `forecast` modifie la Prévision ; seuls les composants de `charts` importent Chart.js.
- Couleurs de la charte, aucun bleu ; Aptos puis Arial ; textes en français, identifiants en anglais.

**Never:**
- Tableau éditable, ajout ou suppression d'US, « Ajouter à la fin / Remplacer », comparaison des cibles (story 1.2).
- Brouillon local, « Nouvelle prévision », exemple, aide, pastilles d'hypothèses, Render (story 1.3).
- Loi de Gauss (E02 : son emplacement reste vide), run, feedback, équipe, export, import.
- Bouton « Relancer », Web Worker, `Math.exp` dans le moteur.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-01, 02 | Collage avec en-tête | « Titre;Points;Priorité » + 3 lignes valides, tabulations ou « ; » | 3 US, aucun message | En-tête ignoré sans message |
| E01-REQ-01 | Virgule décimale | « Login ; 2,5 ; M » | US de 2,5 points | — |
| E01-REQ-03 | Points invalides | US 2 « 8? » | US 2 en rouge, raison « « 8? » n'est pas un nombre de points », exclue | Liste des US ignorées sous le tableau |
| E01-REQ-03 | Priorité refusée | « Z » en MoSCoW | US en rouge, « priorité « Z » non reconnue » | Exclue du calcul |
| E01-REQ-04 | Calcul partiel | 1 US et 1 sprint invalides | « Prévision calculée sans 1 US et 1 sprint : corrigez les cases en rouge pour les inclure. » | Prévision sur les données valides |
| E01-REQ-09..12 | Changement de technique | Même collage en MoSCoW, MVP, Note | Priorités relues ; cibles de la technique | Priorités refusées en rouge |
| E01-REQ-14, 32, 15 | Historique court | « 20;abc;22 » | « abc » cité (sprint 2) ; « saisissez au moins trois sprints de vélocité » ; aucun résultat | Pas de calcul |
| E01-REQ-17, 18 | Historique constant | [10,10,10], cible 30 points, échéance 3 | P50 = P85 = 3, chances 100 % | — |
| E01-REQ-17 | Plafond | Cible énorme | Tirage arrêté à 200 sprints | — |
| E01-REQ-22 | Rejouabilité | Même Prévision, même graine, deux appels | Résultats identiques (Chromium et Firefox) | — |
| E01-REQ-24 | Performance | 5 calculs de 10 000 tirages | Meilleur ≤ 500 ms, sinon la CI échoue | — |
| E01-REQ-30 | Réseau | Build de production sous Playwright | Zéro requête hors origine ; CSP présente | — |

</frozen-after-approval>

## Code Map

Dépôt vierge de code : tout est créé. Ne pas toucher `_bmad/`, `_bmad-output/` (sauf ce plan), `docs/`, les PNG de la racine.

- `docs/ebauche/prevision-de-livraison.html` -- référence des règles : `parsePrio` (MoSCoW par initiale ; MVP `oui|o|yes|y|x|1|mvp|vrai|true` / `non|n|no|0|faux|false|-|vide` ; note 1–100), `parseBacklog` (« \t » ou « ; », en-tête si ligne 1 aux points `NaN`), `pct` (rang ⌊p×N⌋, borné à N−1), `simulate` sans run, feedback ni équipe. Ne pas reprendre son apparence ni `Math.random`.
- `ux-system-.../esquisses/ecran-principal.html` -- composition visuelle (bandeau, cartes numérotées, indicateur à filet, curseur, graphique) ; DESIGN.md et EXPERIENCE.md priment.
- Outils : Node 22.23 local (accepté par Angular 22.3 : `^22.22.3 || ^24.15.0`), Node 24 en CI. Playwright local 1.63 avec Chromium seul dans `/opt/pw-browsers/chromium` ; projet en 1.65 → `executablePath` lu d'une variable d'environnement pour le local, Firefox seulement en CI.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/` (package.json, angular.json, tsconfig*, eslint.config.js, .prettierrc, playwright.config.ts) -- échafauder Angular 22.3 autonome, sans zone ; scripts `start`, `build`, `preview`, `test`, `lint`, `format:check`, `e2e` ; ESLint : `no-restricted-imports` dans `engine` (Angular, Chart.js), `no-restricted-globals`/`no-restricted-properties` pour `Math.random`, `document`, `window` dans `engine` -- AD-4, AD-10.
- [x] `frontend/scripts/preview.mjs` -- serveur statique Node sans dépendance, repli sur `index.html` -- AD-10.
- [x] `frontend/src/index.html` -- CSP en `<meta>`, `lang="fr"`, aucune ressource externe ; `inlineCritical: false` dans angular.json -- REQ-30.
- [x] `contract/forecast.schema.json`, `contract/examples/{valide,invalide}-*.json` -- format v1 -- REQ-22, AD-5.
- [x] `frontend/src/app/model/` -- types `Forecast`, `UserStory`, `DeliveryTarget`, `ForecastResult`, constantes par défaut -- AD-6.
- [x] `frontend/src/app/engine/` -- `seeded-random.ts` (mulberry32, `Math.imul`), `monte-carlo.ts`, `velocity-stats.ts` + specs Vitest (matrice, graine, plafond, performance best-of-5) -- REQ-17, 18, 22, 24.
- [x] `frontend/src/app/backlog-import/` -- `paste-adapter.ts` (texte → lignes brutes), `backlog-validator.ts` (lignes + technique → US et erreurs `{ line, field, reason }`), `velocity-parser.ts` + specs -- REQ-01..03, 10..12, 14, 32.
- [x] `frontend/src/app/forecast/forecast.service.ts` -- signaux : Prévision, US validées, cibles, résumé, Résultat calculé (`computed`) ; seules méthodes de mutation -- REQ-09, 13, 23.
- [x] `frontend/src/app/charts/histogram-chart/` -- Chart.js (barres Point, 45 % au-delà de l'échéance, trait Violine étiqueté, axe jusqu'à l'échéance, `devicePixelRatio: 3`, animations coupées si mouvement réduit, texte de remplacement) -- REQ-19.
- [x] `frontend/src/app/ui/` -- bandeau ; cartes 1 Backlog (technique, collage, tableau en lecture, erreurs), 2 Cible, 3 Vélocité et échéance (curseur 2–20, − / +, flèches) ; colonne prévision (encart vide, bandeau partiel, indicateur Monte Carlo, emplacement Gauss vide, graphique) -- REQ-04, 09..16, 18, 23.
- [x] `frontend/src/styles.css` -- toute la feuille de style, jetons de DESIGN.md -- CSP sans `'unsafe-inline'`.
- [x] `frontend/e2e/*.spec.ts` -- parcours de la matrice contre le build de production, écoute des requêtes, CSP -- REQ-03, 04, 09..12, 14, 19, 22, 30.
- [x] `.github/workflows/ci.yml` -- Node 24 : `npm ci`, lint, format, tests (perf comprise), build, Playwright Chromium et Firefox contre `preview` -- REQ-24, AD-10.
- [x] `README.md`, `AGENTS.md` (section Running) -- prérequis et commandes réelles -- AD-10.

**Acceptance Criteria:**
- E01-REQ-13 : QUAND la cible change, l'outil doit afficher ses points, son nombre d'US et sa part des points du backlog, et mettre en gras les US de la cible.
- E01-REQ-16 : L'outil doit régler l'échéance de 2 à 20 par glissement, − / + et flèches, la valeur affichée en clair.
- E01-REQ-23 : QUAND le curseur bouge, l'outil doit recalculer pendant le glissement ; QUAND technique, cible ou collage change, tout de suite ; l'historique, quand on quitte le champ.
- E01-REQ-18 : La carte Monte Carlo doit afficher le P85 en gros, le P50 à côté, et les chances en pourcentage et en barre.
- E01-REQ-19 : Le graphique doit porter un texte de remplacement « P50 : x sprints, P85 : y sprints, z % de chances en N sprints ».
- Contrôle de risque : sur trois jeux de données, P50 et P85 du moteur doivent rester à ≤ 1 sprint de ceux de l'ébauche sans run, feedback ni équipe.

## Implementation Notes

- Échafaudage par `ng new` (Angular 22.3.2, TypeScript 6.0.3, Vitest 5.1 via `ng test`, Playwright 1.65.2, ESLint 10 + angular-eslint 22.8, Prettier 3.10, Chart.js 4.6). Ni routeur ni formulaires Angular.
- Valeurs connues de la graine par défaut sur l'exemple de l'ébauche (historique `28;35;22;31;40;26;33;12;30;29`) : Must + Should (128 points), échéance 6 → P50 5, P85 6, 98,95 % (affiché 99 %) ; échéance 5 → 83 %. Vérifiées en Vitest et en Playwright.
- Contrôle de risque : la spec du moteur rejoue l'algorithme de l'ébauche (avec un générateur congruentiel à la place de `Math.random`) sur trois jeux de données ; écart de P50 et P85 ≤ 1 sprint.
- Le test de performance chronomètre les quatre cibles MoSCoW par calcul (meilleur de cinq ≤ 500 ms), pour couvrir d'avance la comparaison des cibles de la story 1.2.
- ESLint refuse aussi `Math.exp` et les imports relatifs hors du dossier dans `engine`, Chart.js hors de `charts`, et toute propriété `styles`/`styleUrl` de composant (CSP).
- `npm start` : `hmr` et `liveReload` coupés dans `angular.json`, la CSP bloquant la websocket de Vite.
- Firefox n'a pas pu être téléchargé dans l'environnement de développement : les parcours n'ont tourné que sous Chromium en local ; Firefox tourne en CI.

## Plan Change Log

- Ligne d'en-tête (REQ-02) : la première ligne n'est ignorée que si ses points ne sont pas numériques **et ne contiennent aucun chiffre** (« Points »). Une première US aux points mal saisis (« 8? ») reste visible en rouge au lieu d'être avalée (INV-11).
- Note de priorité : entière de 1 à 100 (story, E01-REQ-12), là où l'ébauche acceptait les décimales.
- Collage : le séparateur est la tabulation si la ligne en contient une, sinon « ; » (comme l'esquisse), pour garder les « ; » d'un titre venu d'Excel.

## Review Triage Log

Passe 1 (lentille quick) : high 0 · medium 4 · low 3 · false 2 · maybe-false 0.

| # | Constat | Verdict | Route | Preuve / action |
|---|---|---|---|---|
| 1 | Tirages arrêtés au plafond affichés « 200 sprints » au P50/P85, texte de remplacement et infobulle | medium | patch | `monte-carlo.ts` range le tirage plafonné dans `counts[200]` ; l'écran l'annonce comme une livraison (INV-1). Afficher « plus de 200 sprints ». |
| 2 | `formatPercent` arrondit 0,996 à « 100 % » et 0,004 à « 0 % » | medium | patch | Certitude fausse : Must 81 points en 5 sprints affiche 100 % alors que la plus petite vélocité (12) ne livre que 60 points. Borner à « > 99 % » / « < 1 % ». |
| 3 | `onPaste` insère le collage au curseur : deux backlogs fusionnent | medium | patch | `area.value.slice(0,start) + pasted + …` ; contredit « Le collage remplace le backlog » et la Design Note. |
| 4 | Écouteur `securitypolicyviolation` posé après `goto`, filtre console trop large | medium | patch | Les violations au démarrage échappent au test de REQ-30 / INV-12. `addInitScript` et filtre limité à connect-src. |
| 5 | Erreur de N conservée après un changement de technique | low | patch | `noteMaxError` n'est remis à zéro que dans `onTargetChange` ; correction directe. |
| 6 | Liste désactivée toujours « Les Must » | low | patch | Branche `@else` de `target-card.html` en dur ; afficher la cible par défaut de la technique. |
| 7 | Textes recopiant `NOTE_MIN`, `NOTE_MAX`, `MIN_VELOCITY_SPRINTS` | low | patch | `labels.ts`, placeholder de `velocity-card.html` ; AD-6. |
| 8 | Colonne de priorité absente lue « Hors MVP » sans message ; cases en trop jetées | low | rejeté | E01-REQ-11 lit explicitement « vide » comme Hors MVP ; signaler le nombre de cases demanderait une structure nouvelle pour un cas rare. |
| 9 | Moteur nourri de nombres et non d'une Prévision (AD-4) | false | rejeté | Le tableau des modules de l'architecture interdit à `engine` toute dépendance, `model` compris : il ne peut pas recevoir le type `Forecast`. Le service ne fait que choisir la cible et mettre en forme. |

## Design Notes

- **Prévision v1 garde les saisies brutes** pour ne rien corriger en silence (INV-11) et relire les priorités au changement de technique :
  ```json
  { "schemaVersion": 1, "seed": 20261208, "technique": "moscow",
    "userStories": [{ "title": "Connexion SSO", "points": "8", "priority": "M" }],
    "target": { "kind": "mustShould" }, "velocityHistory": "28; 35; 22",
    "deadline": 6 }
  ```
  `target.kind` : `must | mustShould | mustShouldCould | mvp | notesUpTo | all`, avec `noteMax` (1–100, défaut 10) pour `notesUpTo`. Changer de technique remet sa première cible.
- **Graine par défaut fixe** (`DEFAULT_SEED` dans `model`) : mêmes saisies, mêmes chiffres, même après rechargement et d'un navigateur à l'autre, ce qui rend le test Chromium / Firefox comparable à des valeurs connues.
- **Tirage d'indice** : `Math.floor(u32 * n / 2**32)`, exact en double ; aucune autre opération flottante non déterministe.
- **Collage en 1.1** : une zone de collage remplace le backlog (événement `paste` → immédiat, `change` → en quittant) ; le tableau en dessous est en lecture seule, dans l'ordre du collage, numéroté « US k ». La 1.2 le rendra éditable.
- **CSP sans `'unsafe-inline'`** : aucun `styles`/`styleUrl` dans les composants (Angular les injecterait en `<style>`) ; styles dynamiques par liaison `[style.x]` (CSSOM, permis). En `npm start`, rechargement à chaud coupé si la CSP le bloque.
- **Pluriels** du bandeau partiel : « 1 US », « 2 US », « 1 sprint », « 2 sprints » ; la partie nulle est omise.

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucune erreur ; un `Math.random` ajouté dans `engine` est refusé.
- `cd frontend && npm test` -- expected: specs moteur, validateur, schéma et performance au vert.
- `cd frontend && npm run build && npx playwright test --project=chromium` -- expected: parcours au vert contre le build de production (Firefox en CI).

**Manual checks (if no CLI):**
- `npm run preview` : coller un backlog MoSCoW de dix US dont une invalide, choisir « Must + Should », saisir dix sprints : US en rouge, P50, P85, chances et histogramme affichés, mêmes chiffres en recommençant.
