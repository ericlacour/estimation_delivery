---
epic: epic-comparaison-gauss
date: 2026-12-10
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Rétrospective — Comparaison avec Gauss

## Epic summary

**Epic :** [Comparaison avec Gauss](epic-comparaison-gauss.md) (E02), deux stories construites dans l'ordre 2.1 → 2.2, dans un seul couloir de code, puis une correction de mise en page hors ticket.

| Ref | Story | Risque | Statut | Plan |
|---|---|---|---|---|
| 2.1 | Le PO lit la prévision Gauss à côté de Monte Carlo | moyen | done | [plan](tickets/story-le-po-lit-la-prevision-gauss-a-cote-de-monte-carlo-plan.md) |
| 2.2 | Le PO compare les cibles avec Gauss et comprend l'écart | moyen | done | [plan](tickets/story-le-po-compare-les-cibles-avec-gauss-et-comprend-l-ecart-plan.md) |

- Aucune story à `built`, aucune story inachevée (`pending_tickets` vide).
- L'epic a été clos par le PO avant cette rétrospective (Notes de l'epic, 2026-12-09), avec une réserve : l'affichage sur Render n'était vérifié qu'en local.
- Rétrospective demandée par l'utilisateur, sans préoccupation particulière.

### Plages de commits

Les deux `baseline_revision` sont sur l'historique de `main`. La dernière plage court jusqu'à `d10001f` (fusion de la PR 14), plage déduite et non enregistrée.

| Story | Plage | Commits | Remarques |
|---|---|---|---|
| 2.1 | `80de39b..7e8cde9` | 2 (`17aecd7` plan, `7e8cde9` code) | 18 fichiers, +836 / −67. |
| 2.2 | `7e8cde9..d10001f` | 8 (2 fusions : PR 13 et 14) | 18 fichiers, +1 189 / −97. Contient la correction de mise en page hors ticket (`352d9fe`, `5864dbe`, plan [`plan-colonne-prevision-sans-defilement.md`](../../../plan-colonne-prevision-sans-defilement.md)). |

### Traçabilité (`tickets.py trace`)

Propre : E02-REQ-01 à 22 couvertes, aucun identifiant orphelin, OKR-4 (E02-REQ-13, stories 2.1 et 2.2) et OKR-5 (E02-REQ-17, story 2.1) rattachés, INV-1 et INV-2 déclarés, les deux plans liés.

### Inventaire des preuves

| Preuve | Disponible | Source |
|---|---|---|
| Fichier de l'epic | oui | [epic-comparaison-gauss.md](epic-comparaison-gauss.md) |
| Fiches des stories | oui, 2 | `tickets/story-*.md` |
| Plans (intention figée, notes, triage, vérification) | oui, 2, plus le plan de la correction de mise en page | `tickets/story-*-plan.md` ; `_bmad-output/plan-colonne-prevision-sans-defilement.md` |
| Commits et volumes par fichier | oui | `git log` et `git diff --stat` sur les deux plages (la sortie de `git_evidence.py` n'a pas été exploitée par fichier ; volumes repris de `git diff --stat`) |
| Dossiers de run (`<type>-*/`) | aucun | — |
| Rétrospective précédente | oui | [rétrospective E01](../epic-premiere-prevision/epic-premiere-prevision-retrospective.md) |
| Journaux de session | non : les stories ont été construites dans une autre session (branche `claude/funny-dijkstra-un3jri`). L'analyse des leçons de méthode s'appuie sur les plans seuls. | — |
| Déploiement Render | non exercé ici ; à confirmer par l'utilisateur (action A5) | — |

## Findings

Chaque constat cite sa source. Les constats des trois lentilles de revue (adversariale, cas limites, trous de vérification, en sous-agents sur le diff `80de39b..d10001f` de `frontend/`) ont été revérifiés dans le code avant d'être retenus. Dispositions : **corriger** (action maintenant), **reporter**, **accepter** (écart assumé, à ne plus relever).

### Vues d'ensemble

| # | Constat | Source | Disposition |
|---|---|---|---|
| G1 | **Architecture : frontières tenues.** `engine/gauss.ts` n'importe que `velocity-stats` ; seul `charts` importe Chart.js ; aucun `Math.random`, et `Math.exp` n'apparaît que dans le dessin de la courbe en cloche de l'aide, hors `engine`. Le lint, qui contrôle tout le tableau des modules depuis l'action A4 d'E01, passe. | `engine/gauss.ts:1` ; `ui/help-dialog/help-dialog.ts:176` ; `npm run lint` vert | rien à faire |
| G2 | **Taille : `styles.css` grossit le plus** : 1 370 → 1 553 lignes sur l'epic, dont la moitié pour la mise en page compacte. La feuille unique est un choix (ADR « styles globaux sous CSP ») ; elle reste lisible par sections, mais elle est le premier fichier à surveiller. `forecast.service.ts` passe de 490 à 550 lignes. | `git diff --stat` des deux plages | accepter ; voir A6 pour le service |
| G3 | **Duplication : deux règles « plus de 200 sprints » pour Gauss.** La carte, l'aide et le texte de remplacement utilisent `gaussCapFlag(cumulative, niveau)` ; l'infobulle du graphique utilise `beyondCap > 0` ; la doc de `beyondCap` annonce encore une troisième règle. Avec F(200) entre 0,85 et 1, la carte dit « 200 sprints » et l'infobulle « plus de 200 sprints ». | `charts/histogram-chart/histogram-chart.ts:121-125` ; `model/display-format.ts` (`gaussCapFlag`) ; `model/forecast.ts` (doc de `beyondCap`) | corriger (A1) |
| G4 | **Spécification : l'aide explique l'écart par des causes absentes du calcul.** Elle dit « Si elles s'écartent, c'est que le run, le feedback ou l'équipe pèsent : seule la simulation Monte Carlo en tient compte ». Or Monte Carlo n'a ni run, ni feedback, ni équipe avant E03 et E04 ; son propre commentaire le dit. Le texte est observé tel quel sur le build de production. E02-REQ-15 est couverte dans la forme, pas sur le fond : aujourd'hui, l'écart ne vient que de la forme de l'historique (tirage dans les vraies vélocités contre loi normale, historique court, asymétrie). | `ui/help-dialog/help-dialog.ts:115-120` ; `engine/monte-carlo.ts:28` ; parcours scripté | corriger (A1) |
| G5 | **Spécification : le palier σ = 0 diffère de l'ébauche à l'égalité.** Quand n·μ = points, le moteur rend F(n) = 1 ; l'ébauche remplace σ par 1e-9 et rend 0,5. Exemple 10 ; 10 ; 10 et 60 points : P85 Gauss 6 ici, 7 dans l'ébauche. Le choix du moteur est cohérent avec Monte Carlo, mais il n'est écrit nulle part. | `engine/gauss.ts:47-53` ; plan 2.1, intention figée (« σ = 0 : F(n) = 1 si n·μ ≥ points ») | accepter, et l'écrire dans l'epic (A3) |
| G6 | **Spécification : E02-REQ-21 tenue seulement par la cible.** Le dernier N revient après « Tout le backlog » (ce que dit l'exigence), mais un aller-retour Note → MoSCoW → Note repart à 10 et écrase le dernier N, tandis que la ligne du N saisi reste dans la comparaison. Le plan 2.2 a choisi ce comportement (Implementation Notes, « Changement de technique ») ; l'incohérence entre la ligne gardée et la cible reprise, elle, n'est pas décidée. | `forecast/forecast.service.ts:400-405` et `452-466` ; plan 2.2, triage #3 | décider (A2) |

### Constats des lentilles de revue

| # | Constat | Source | Lentilles | Disposition |
|---|---|---|---|---|
| R1 | **Vélocités égales mais décimales** (3,3 ; 3,3 ; 3,3) : σ vaut environ 5e-16, pas 0. La garde `standardDeviation === 0` est sautée : pour 33 points, Gauss donne P50 = P85 = 11 et presque 0 % en 10 sprints, Monte Carlo 10 sprints et 100 %. L'aide dessine une pointe au lieu du message « Toutes les vélocités sont égales ». E02-REQ-05 n'est vérifiée que pour des entiers. | `engine/gauss.ts:47-53` ; `ui/help-dialog/help-dialog.ts:186-188` | adversariale, cas limites (mesuré) | corriger (A1) |
| R2 | **Mémoire du N saisi trop large.** `typedNoteMax` survit au collage d'un nouveau backlog (`replaceBacklogFromPaste` passe par `update`, pas par `replaceForecast`) et au changement de technique : une ligne « 1 à 30 » d'un ancien backlog reste dans la comparaison. | `forecast/forecast.service.ts:128-131`, `361`, `459-466` | adversariale, cas limites | décider (A2) |
| R3 | **Courbe lissée** (`tension: 0.35`) sur des probabilités par sprint entier : la spline dépasse entre les points et peut passer sous 0 autour d'un pic étroit. | `charts/histogram-chart/histogram-chart.ts:155` | adversariale | corriger (A4) |
| R4 | **Axe coupé** à P85 Gauss + 1 : la queue droite de la loi de Gauss (jusqu'à 15 %) n'est pas tracée et la courbe s'arrête en l'air. L'ébauche allait jusqu'à g85 + 2. | `charts/histogram-chart/histogram-chart.ts:256-258` | adversariale, cas limites | corriger (A4) |
| R5 | **En-têtes de la comparaison sans le mot « Chances »** : « MC » et « Gauss » seuls ; le sens n'est que dans `title`, mal lu par les lecteurs d'écran. | `ui/target-comparison/target-comparison.html:10-31` | adversariale | corriger (A1) |
| R6 | **Commentaire faux sur AD-6** : l'aide dit que tous ses chiffres viennent du Résultat, mais lit `service.velocityStats()`. | `ui/help-dialog/help-dialog.ts:44`, `65`, `97` | adversariale | corriger (A1) |
| R7 | **Tests manquants sur l'écran** : (a) aucun test ne vérifie que la courbe du graphique suit un nouveau résultat (`datasets[1].data`) ; (b) l'extension de l'axe au P50 Gauss n'est jamais le minimum dans les tests ; (c) la branche « courbe à plat » de l'aide n'est jamais exécutée ; (d) aucun test n'a F(200) entre 0,5 et 0,85, si bien qu'une inversion des niveaux du plafond passerait. | `histogram-chart.spec.ts:433-492` ; `prevision.spec.ts:342-344` ; `aide.spec.ts:22-48` | trous de vérification | corriger (A1) |
| R8 | **Série de erf sans test de grille** : aucun test sur |x| entre 5 et 6 ni à la coupure de 6, ni de F(n) proche d'un seuil. | `engine/gauss.spec.ts` | adversariale | corriger (A1, un test) |
| R9 | **Test de mise en page sans l'aide** : l'aide à deux colonnes n'est pas testée en 1160 × 630, ni le défilement de la page entière. | `e2e/mise-en-page.spec.ts:66-84` | adversariale | reporter (avec la prochaine story qui touche l'aide, E03 ou E04) |
| R10 | **`computeGauss` ne contrôle pas ses entrées** (échéance non entière, vélocités ≤ 0). Le service les normalise avant l'appel. | `engine/gauss.ts:39-62` | adversariale | accepter ; à revoir quand le réimport (E05) appellera le moteur |
| R11 | **Champ N écrit par deux mécanismes** (`[value]` et un `effect`). | `ui/target-card/target-card.ts:53-63` | adversariale | accepter |
| R12 | **Mini-barre masquée sous 440 px et règle `visually-hidden` recopiée.** Déjà tranché par la relecture de la correction de mise en page. | `styles.css:1106-1126` ; plan de la colonne, triage | adversariale | accepter |

Rejeté à la vérification : « aucun test ne vérifie qu'un changement d'échéance ne relance pas les tirages » (E02-REQ-18). Le test existe : `forecast.service.spec.ts:340-347` compare l'identité de `service['simulations']()`.

## Behavior verification

Exercé le 2026-12-10 sur `main` (`d10001f`), contre le build de production servi par `npm run preview`, sous Chromium 1243 :

- `npm run lint`, `npm run format:check` : propres. `npm test` : 152 tests verts, dont la performance sous 500 ms. `npm run build` : réussi. `npx playwright test` : 72 parcours verts sous Chromium (Firefox tourne en CI).
- Parcours scripté (Playwright, hors suite), « Charger l'exemple » :
  - carte Gauss : P85 **6**, P50 **5 sprints**, **81 %** (critères d'acceptation de la story 2.1) ;
  - comparaison : Must 4 / > 99 % / > 99 % ; Must + Should 6 / 83 % / 81 % ; Must + Should + Could 7 / 21 % / 21 % ; Tout le backlog 8 / < 1 % / < 1 %. Les P85 Gauss et Monte Carlo concordent (E02-REQ-16) ;
  - colonne de la prévision en 1280 × 900 : aucun débordement (784 / 784 px) ;
  - aide : moyenne 28,6 points, écart-type 7,6, 10 sprints, P50 5 et P85 6 sprints ; explication de l'écart affichée, avec le défaut G4 ;
  - aucune requête hors de l'origine (INV-12).
- Non exercé : le site Render (inaccessible depuis la session ; action A5), Firefox en local.

## Previous-retro follow-through

Rétrospective précédente : [E01](../epic-premiere-prevision/epic-premiere-prevision-retrospective.md).

| Action (responsable) | Établie | Preuve |
|---|---|---|
| A1 à A3 — corrections du collage, de la confirmation et des règles d'affichage (dev) | oui | PR 11, déjà consignée dans la rétrospective E01 |
| A4 — tableau des modules contrôlé par le lint (architecte, dev) | oui | `frontend/eslint.config.js` ; lint vert sur l'epic |
| A5 — E01-REQ-31 réécrite (PO) | oui | fichier de l'epic E01 |
| A6 — déploiement Render automatique observé (utilisateur) | oui | suivi du 2026-12-09 dans la rétrospective E01 |
| A7 — image OpenShift en CI (dev) | en partie | en-têtes et `.dockerignore` faits ; construction en CI reportée par l'utilisateur (`_bmad-output/deferred-work.md`) |
| D1 — robustesse du collage (PO, au découpage d'E06) | pas encore dû | E06 n'est pas découpé |
| D2 — brouillon de version plus récente (PO, au découpage d'E05) | pas encore dû | E05 n'est pas découpé ; à reprendre au prochain découpage |
| D3 — échéance hors des tirages, N trié et gardé, champ N synchronisé (PO, E02) | oui | E02-REQ-18 à 22 ; commits `7e8cde9`, `4cddea7` ; tests du service et `e2e/comparaison.spec.ts` |
| D4 — découper le service `forecast` (architecte) | non | aucune décision dans l'[architecture](../../arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md) ; l'epic l'a laissé ouvert exprès (Boundaries) |
| L1 — revue complète pour les stories à risque ou qui touchent l'état partagé (dev) | non appliquée | les deux plans E02 ont `review: quick`, `review_source: pinned`, alors que la 2.2 touche l'état partagé du service ; cette rétrospective trouve à nouveau des défauts aux frontières (G3, G4, R1, R2) |
| L2 — toute règle d'architecture qui peut être un test de lint doit l'être (architecte) | oui pour ce qui existait | A4 ; aucune nouvelle règle introduite par E02 |
| L3 — vérification d'un service extérieur écrite comme étape `hitl` (PO) | non appliquée | le Done when « sur le site Render » n'a pas d'étape `hitl` ; d'où la réserve de clôture de l'epic |
| Report — libellé « plus de 200 » de la dernière barre de l'histogramme | non | `histogram-chart.ts:274` étiquette toujours `String(n)` ; repris en A4 |

## Action items

Toutes les actions sont **proposées** : aucune n'est appliquée par la rétrospective. Les corrections de code passent par `bmad-build` ; les changements de spécification, par Sofia (`bmad-agent-po`) ou Winston (`bmad-agent-architect`).

### À corriger maintenant (avant le PDF d'E05, qui imprimera Gauss)

| # | Action | Constats | Responsable | Nature |
|---|---|---|---|---|
| A1 | Une story de correction : (1) réécrire l'explication de l'écart dans l'aide pour qu'elle parle de la forme de l'historique tant que run, feedback et équipe n'existent pas, et ne cite ces causes que lorsqu'elles sont saisies ; (2) reconnaître les vélocités égales avec une tolérance (ou en comparant les vélocités elles-mêmes), dans le moteur et dans l'aide, avec un test décimal ; (3) une seule règle de plafond Gauss (indicateurs P50 et P85 dans le Résultat), utilisée aussi par l'infobulle, et la doc de `beyondCap` corrigée ; (4) « Chances » lisible dans les en-têtes MC et Gauss ; (5) commentaire AD-6 de l'aide corrigé ; (6) tests R7 (a à d) et R8. | G3, G4, R1, R5, R6, R7, R8 | dev (`bmad-build`), revue complète (voir L1) | remédiation |
| A2 | Décider le périmètre de la mémoire du N : l'oublier au collage d'un nouveau backlog et au changement de technique, ou reprendre le dernier N aussi au retour par la technique. Puis l'écrire dans l'epic et l'appliquer. | G6, R2 | PO (Sofia), puis dev dans A1 | réconciliation de spécification + remédiation |
| A3 | Écrire dans les Notes de l'epic E02 la règle σ = 0 : palier inclusif (F(n) = 1 si n·μ ≥ points), différent de l'ébauche à l'égalité, et ajouter un test de ce cas d'égalité. | G5 | PO (Sofia) pour la note, dev pour le test (dans A1) | réconciliation de spécification |
| A4 | Graphique : courbe sans dépassement (`tension: 0` ou interpolation monotone), axe étendu jusqu'à F(n) ≥ 0,99 (borné au plafond), dernière barre étiquetée « plus de 200 » au plafond (report d'E01). | R3, R4, report E01 | dev, dans A1 ou dans la prochaine story qui touche `charts` | remédiation |
| A5 | Vérifier sur le site Render, après la fusion de la PR 14, la carte Gauss, la courbe pointillée et la colonne Gauss avec l'exemple, sous Chrome et Firefox. | Done when, réserve de clôture | utilisateur | vérification ouverte |
| A6 | Décider le découpage du service `forecast` (D4) avant de découper E05, qui y ajoute l'export et le réimport. | G2, D4 | architecte (Winston) | décision d'architecture |

**Suivi (2026-12-10) :**
- A1 à A4 sont faites, par la [PR 16](https://github.com/ericlacour/estimation_delivery/pull/16) (plan `_bmad-output/plan-e02-retro-corrections-a1-a4.md`), avec trois décisions du PO prises en relecture (infobulle « 200 sprints ou plus » au plafond, axe jusqu'au plafond, courbe en segments droits).
- A5 est vérifiée : l'utilisateur a constaté sur Render la carte Gauss, la courbe pointillée et la colonne Gauss.
- A6 est décidée : [AD-11](../../arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md#ad-11--le-module-forecast-sépare-lécriture-le-calcul-et-la-lecture) du spine (version 1.2.0) sépare le module `forecast` en `ForecastStore` (seul à écrire), calcul pur et `ForecastService` en lecture seule ; choix du PO. Le découpage du code reste à faire avant E05.

### Reportés

| # | Action | Constats | Quand |
|---|---|---|---|
| D1 | Tester l'aide en 1160 × 630 et le défilement de la page entière. | R9 | prochaine story qui touche l'aide (E03 ou E04) |
| D2 | Valider les entrées de `computeGauss` si un autre appelant que le service l'utilise. | R10 | découpage d'E05 (réimport) |

### Leçons de méthode

| # | Leçon | Source | Responsable |
|---|---|---|---|
| L4 | La leçon L1 d'E01 n'a pas été appliquée : la revue reste épinglée sur `quick`. Résultat identique : les défauts trouvés ici sont aux frontières (règle du plafond écrite en 2.1 et reprise en 2.2, aide qui suppose E03 et E04). Retirer l'épinglage de `review: quick` dans la configuration, ou lancer une revue complète du diff de l'epic avant de le clore. | frontmatter des deux plans E02 ; G3, G4 | dev (Amelia), configuration via `bmad-customize` |
| L5 | Un texte qui explique un comportement futur (« seule la simulation Monte Carlo tient compte du run ») doit être conditionné aux saisies qui existent. Au découpage, vérifier qu'aucune exigence d'aide ne décrit un aléa qu'un epic suivant introduit. | G4 ; E02-REQ-15 | PO (Sofia) |
| L6 | Clore un epic avant sa rétrospective laisse des réserves sans suite (Render). Garder la clôture après la rétrospective, ou noter la réserve comme action datée. | Notes de l'epic, 2026-12-09 | PO (Sofia) |
| L7 | La correction de mise en page n'a pas de ticket et son plan reste à `status: built`. Rattacher ce genre de correction à l'epic, ou passer son plan à `done` à la fusion. | `_bmad-output/plan-colonne-prevision-sans-defilement.md` | dev |

## Decision records

Les fichiers `adr-*.md` existants (saisies brutes, validateur sans ajv, styles globaux) ne couvrent pas E02. Une décision passe le test (difficile à revenir en arrière, surprenante sans contexte, issue d'un vrai compromis) :

| # | Décision proposée | Plan et commit | Exigences | Fichier proposé | Accord |
|---|---|---|---|---|---|
| ADR-4 | Le moteur calcule erf sans `Math.exp` : l'exponentielle passe par une série (e^−1 puissance k, Taylor sur la partie fractionnaire), et erf vaut ±1 au-delà de |x| = 6. Les coefficients de l'ébauche sont gardés, l'écart reste sous 1e-9. | plan 2.1, Implementation Notes ; `7e8cde9` | E02-REQ-02, AD-1, AD-4 | [`frontend/src/app/engine/adr-erf-sans-math-exp.md`](../../../../frontend/src/app/engine/adr-erf-sans-math-exp.md) | approuvée, écrite |

Non retenues : l'échéance hors de la clé des tirages (simple optimisation, réversible) ; le N saisi gardé en mémoire seulement (décision produit déjà écrite dans le plan 2.2, et rouverte par A2).

## Acceptance verdict

**Verdict : accepted-with-open-items** (critères déclarés). Verdict machine et décision de l'utilisateur concordent.

| Critère « Done when » | Résultat | Preuve |
|---|---|---|
| Sur Render, avec l'exemple, carte Gauss, courbe pointillée et colonne Gauss à côté de Monte Carlo (INV-1) | tenu en local, Render à confirmer | parcours scripté sur le build de production ; `e2e/prevision.spec.ts`, `e2e/comparaison.spec.ts` ; A5 |
| P85 Gauss à 2 sprints au plus du P85 Monte Carlo pour chaque cible de l'exemple (E02-REQ-16) | tenu (écart nul) | parcours scripté ; test du service |
| Écart-type n − 1 et erf de l'ébauche, sans run, feedback ni équipe (AD-4, INV-2) | tenu, sauf vélocités égales décimales (R1) | `engine/gauss.spec.ts` ; `computeGauss` ne reçoit que historique, points, échéance et plafond |
| L'aide explique Gauss avec les chiffres en cours, et pourquoi les méthodes s'écartent | tenu pour les chiffres ; l'explication de l'écart cite des causes absentes du calcul (G4) | parcours scripté ; `e2e/aide.spec.ts` |
| Test de performance sous 500 ms, Gauss et comparaison compris (OKR-5) | tenu | `npm test` vert |

- **Exigences :** les 22 sont couvertes (`trace` propre). E02-REQ-05 et E02-REQ-15 ont un défaut de fond (R1, G4) ; E02-REQ-21 ne couvre que le retour par la cible (G6).
- **Invariants :** INV-1 tenu (chaque nombre de sprints Gauss a ses chances ; « — » sans US). INV-2 tenu dans le calcul ; l'aide le dit à l'envers pour l'écart (G4).
- **OKR :** OKR-5 mesuré en CI. OKR-4 se mesure en revue de programme ; rien à instrumenter.
- **Points ouverts qui empêchent un « accepted » sans réserve :** A1 à A6.
- Aucune story inachevée.

Décision de l'utilisateur (2026-12-10) : **accepté avec réserves** ; les actions A1 à A6 restent suivies ici.

## Open questions

1. **Mémoire du N (A2) :** au retour sur la technique Note, faut-il reprendre le dernier N (comme après « Tout le backlog ») ou repartir à 10 et oublier aussi la ligne du N saisi ?
2. **Render (A5) :** l'affichage Gauss est-il conforme sur le site publié ?
