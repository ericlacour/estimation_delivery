---
title: "Architecture d'epic — Affiner une prévision en cours de projet (E07)"
template: arch-epic
label: "Epic Technical Design"
version: 1.1.0
status: final
created: "2026-12-14"
updated: "2026-12-14"
parent: _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
covers: [E07, CAP-7]
sources: [_bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, contract/forecast.schema.json, contract/adr-format-v5-equipe.md, contract/adr-saisies-brutes-dans-la-prevision.md, frontend/src/app/model/forecast.ts, frontend/src/app/model/forecast-format.ts, frontend/src/app/engine/monte-carlo.ts, frontend/src/app/engine/team-capacity.ts, frontend/src/app/forecast/forecast-store.ts, frontend/src/app/forecast/forecast-calculation.ts, frontend/src/app/backlog-import/velocity-parser.ts]
---

# Architecture d'epic — Affiner une prévision en cours de projet (E07)

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine) — CAP-7, OKR-2 et OKR-3, invariants, AD hérités
- [Codebase grounding](#codebase-grounding) — format v5, moteur, store, parseur de vélocité
- [Story seam contracts](#story-seam-contracts) — mutations du store, entrée de calcul à mi-projet, comparaison
- [Data schema and migrations](#data-schema-and-migrations) — format Prévision v6, conversion v5 → v6
- [Component and state flows](#component-and-state-flows) — copie à l'affinage, réannonce, calcul
- [Invariants and decisions](#invariants-and-decisions) — AD-13 à AD-20
- [Spine impact and deferred](#spine-impact-and-deferred) — Contract index, décision différée fermée
- [Open questions](#open-questions) — une hypothèse produit restante

## Context and inherited spine

Epic : [Affiner une prévision en cours de projet](../epic-affiner-en-cours-de-projet.md). Exigences : [PRD d'epic E07](../prd-epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet.md) (final), E07-REQ-01 à E07-REQ-36. Architecture parente : [arch-spine](../../../arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md).

- **Capacité :** suivi en cours de projet (CAP-7).
- **OKR visés :** écart au P50 (OKR-2, Bon ≤ 1 sprint) et remplacement de l'Excel (OKR-3, Bon 100 %). Aucun des deux ne pèse sur le calcul ; OKR-2 exige que le P50 et la date de la prévision initiale restent lisibles dans le JSON et le PDF.
- **Borne de performance héritée :** réponse immédiate (OKR-5) — E07 calcule deux prévisions au lieu d'une ; le meilleur de cinq calculs doit rester ≤ 500 ms (AD-4).
- **Invariants :** jamais une date sans probabilité (INV-1), Gauss sans aléas (INV-2), paramètre modifié signalé (INV-5), prévision rejouable (INV-7), aller-retour sans perte (INV-8), format versionné (INV-9), conversion des anciennes versions (INV-10), aucune erreur avalée (INV-11).

**AD hérités qui lient E07** : générateur avec graine (AD-1), brouillon local au format de l'export (AD-2), moteur pur (AD-4), format contrat d'abord et versionné (AD-5), paramètres dans `model` seul (AD-6), écriture par `ForecastStore` seul (AD-11), PDF par jsPDF (AD-12).

## Codebase grounding

| Module | Ce qui existe | Ce qu'E07 en fait |
|---|---|---|
| `contract/forecast.schema.json` | Format v5 ; schémas figés v1 à v4 ; exemples valides et invalides testés | Ajoute la v6 ; fige la v5 en `forecast.schema.v5.json` |
| `model/forecast.ts` | `Forecast` (v5), `RawUserStory` (titre, points, priorité bruts), `TeamComposition` | Ajoute `done`, `sprintsWithoutDelivery`, `announcement` |
| `model/forecast-format.ts` | `parseForecast` lit `schemaVersion` d'abord, valide, convertit v1 → v5 ; clés dans l'ordre du schéma | Ajoute la conversion v5 → v6 et la lecture de `announcement` |
| `engine/monte-carlo.ts` | Run interpolé sur `done / targetPoints`, à partir de 0 ; équipe appliquée dès `sprints ≥ changeSprint − 1`, rang `sprints − (changeSprint − 1)` | **Inchangé** : l'appelant lui passe un run et un sprint de changement déjà recalés (AD-16, AD-17) |
| `engine/team-capacity.ts` | Capacités par rang depuis le changement, la dernière pour la suite | Inchangé |
| `backlog-import/velocity-parser.ts` | `parseVelocityHistory` rend `velocities`, `errors`, `entryCount` | `entryCount` sert à compter les sprints passés (AD-15) |
| `forecast/forecast-store.ts` | Seul écrivain : mutations nommées, `load`, brouillon (AD-2, AD-11) | Ajoute les mutations d'affinage et la réannonce |
| `forecast/forecast-calculation.ts` | Fonctions pures : saisies validées → Résultat, comparaison des cibles | Ajoute l'entrée de calcul à mi-projet et la comparaison à l'initiale |
| `model/model-parameters.ts` | `DEFAULT_SEED` = 20261208, `MAX_SPRINTS` = 200 | Inchangé ; la graine n'est jamais retirée |

## Story seam contracts

Trois stories (S1 marquer et garder, S2 comparer et réannoncer, S3 PDF) partagent ces contrats. Les noms sont ceux du code ; les signatures exactes restent à `bmad-build`.

**Mutations de `ForecastStore`** (S1, S2)

| Mutation | Effet | REQ |
|---|---|---|
| `setStoryDone(index, done)` | Garde l'initiale si absente (AD-14), puis écrit `done` sur la ligne `index` | E07-REQ-01, 04, 34 |
| `addFinishedSprint(velocity)` | Garde l'initiale si absente, puis ajoute une ligne à la fin de `velocityHistory` | E07-REQ-01, 07, 08 |
| `addSprintWithoutDelivery()` / `removeSprintWithoutDelivery()` | Garde l'initiale si absente, puis change `sprintsWithoutDelivery` de ±1 | E07-REQ-35 |
| `reannounce()` | Recale la Prévision en cours (AD-18), puis remplace `announcement` par sa copie | E07-REQ-32 |

Toute mutation qui change une Prévision réimportée efface `exportedAt` de la Prévision en cours, jamais celui de `announcement` (E07-REQ-24). Nommer un sprint ne l'efface pas : aucun chiffre ne change (2026-12-17).

**Avancement à mi-projet** (S1 calcule, S2 et S3 affichent) — fonction pure de `forecast-calculation.ts` :

| Champ | Définition |
|---|---|
| `pastSprints` | Sprints passés depuis l'annonce (AD-15) |
| `donePoints` | Points des US de la cible marquées `done` |
| `remainingPoints` | Points de la cible moins `donePoints` ; 0 → « cible livrée » (E07-REQ-06) |
| `remainingDeadline` | `deadline − pastSprints` ; ≤ 0 → « échéance passée depuis N sprints » (E07-REQ-36) |

**Comparaison** (S2 l'affiche, S3 la dessine) — fonction pure, rendue avec la Prévision et le Résultat à `export` (AD-11, AD-12) :

| Champ | Contenu |
|---|---|
| `initial` | P50, P85, chances Monte Carlo et `exportedAt` de l'initiale |
| `current` | P50, P85 en sprints depuis l'annonce, chances ou échéance passée |
| `gap` | Écart de P85 en sprints, écart de chances (E07-REQ-29) |
| `targetGap` | Écart de points et d'US de la cible, ou `null` (E07-REQ-30) |

## Data schema and migrations

**Format Prévision v6** (`schemaVersion` 6). Trois ajouts, tous requis :

| Champ | Type | Défaut à la conversion | Rôle |
|---|---|---|---|
| `userStories[].done` | booléen | `false` | US marquée réalisée (E07-REQ-04) |
| `sprintsWithoutDelivery` | entier, 0 à 200 | `0` | Sprints finis sans livraison (E07-REQ-35) |
| `announcement` | `null` ou objet | `null` | Prévision initiale entière (E07-REQ-01, 15) |
| `team.changeSprint` | entier, **−200** à 12 (au lieu de 1 à 12) | inchangé | Valeur ≤ 0 : changement déjà passé, seulement après une réannonce (AD-17, AD-18) |

`announcement` a tous les champs d'une Prévision v6, sauf `announcement` lui-même : pas d'imbrication. Le schéma le décrit par une définition commune (`$defs`) partagée avec la racine. Ordre des clés : celui de la v5, `sprintsWithoutDelivery` puis `announcement` après `team` ; `done` après `priority`.

**Conversion v5 → v6** : `done: false` sur chaque US, `sprintsWithoutDelivery: 0`, `announcement: null`. Un fichier v1 à v4 passe par ses conversions existantes, puis par celle-ci. Sans message (E07-OQ-4). La Prévision convertie redonne les chiffres d'avant : aucune US réalisée, aucun sprint passé, donc run et équipe non recalés (INV-10).

**Refus** : une `announcement` invalide contre le schéma refuse tout le fichier, avec la raison (E07-REQ-17, INV-9). Exemples à ajouter dans `contract/examples/` : `valide-v6-affinee.json`, `invalide-v6-annonce-imbriquee.json`, `invalide-v6-annonce-abimee.json`.

**Brouillon** : même format (AD-2) ; rien de plus à migrer.

## Component and state flows

```mermaid
stateDiagram-v2
  [*] --> SansInitiale : Prévision neuve, ou fichier v1 à v6 sans announcement
  SansInitiale --> EnAffinage : setStoryDone, addFinishedSprint ou addSprintWithoutDelivery — copie entière (AD-14)
  EnAffinage --> EnAffinage : mutations ; announcement jamais modifiée (E07-REQ-03)
  EnAffinage --> EnAffinage : reannounce — recalage (AD-18), puis nouvelle copie
  EnAffinage --> SansInitiale : reset (« Nouvelle prévision »)
```

**Calcul d'une Prévision affinée** (à chaque changement) :

```mermaid
flowchart LR
  A[Prévision en cours] --> B[Avancement : pastSprints, donePoints, remainingPoints]
  B --> C[Run recalé AD-16<br>équipe recalée AD-17]
  C --> D[Moteur inchangé :<br>remainingPoints, même graine]
  D --> E[P50 et P85 + pastSprints<br>chances sur remainingDeadline]
  F[announcement] --> G[Même calcul, pastSprints = 0]
  E --> H[Comparaison]
  G --> H
```

Le Résultat de l'initiale ne dépend que de `announcement` : la clé de mémoïsation existante évite de le recalculer tant que l'initiale ne change pas.

## Invariants and decisions

### AD-13 — Format Prévision v6 : l'initiale est une Prévision dans la Prévision
- **Binds:** E07
- **Prevents:** une prévision initiale réduite à ses chiffres, qu'on ne peut pas rejouer (INV-7) ; deux façons de lire une Prévision.
- **Rule:** Le champ `announcement` contient une Prévision v6 complète sans son propre `announcement`. `parseForecast` valide `announcement` avec les mêmes règles que la racine. Le moteur calcule le Résultat de l'initiale à partir de `announcement` seul.
- **Why:** décision du PO du 2026-12-14 (copie entière et rejouable).

### AD-14 — La copie de l'initiale se fait dans le store, avant la mutation
- **Binds:** E07
- **Prevents:** une initiale qui contient déjà le premier marquage ; une copie faite par un composant.
- **Rule:** `ForecastStore` copie la Prévision en cours dans `announcement` quand `announcement` vaut `null` et qu'une mutation d'affinage arrive. La copie précède la mutation et l'effacement de `exportedAt`. Aucune autre mutation ne modifie `announcement`, sauf `reannounce` et `load`.

### AD-15 — Sprints passés déduits par différence avec l'initiale
- **Binds:** E07
- **Prevents:** un nombre de sprints passés saisi à la main ; un compteur qui ignore les lignes tapées dans l'historique.
- **Rule:** `pastSprints` = `entryCount` de l'historique en cours − `entryCount` de l'historique de l'initiale + `sprintsWithoutDelivery` en cours − `sprintsWithoutDelivery` de l'initiale. IF `pastSprints` < 0, THEN le calcul affiche une erreur de saisie et ne calcule rien (INV-11).
- **Why:** le PO ne saisit pas les sprints passés (E07-OQ-1) ; la différence reste juste après une réannonce, sans remise à zéro.

### AD-16 — Run à mi-projet : départ recalé, moteur inchangé
- **Binds:** E07, E03
- **Prevents:** un run remis à son départ au milieu du projet (E07-REQ-27) ; une boucle chaude du moteur alourdie (OKR-5).
- **Rule:** Avec `p0 = donePoints / (donePoints + remainingPoints)`, le calcul passe au moteur un run de départ `start + (end − start) × p0` et le run de fin `end`. Avec `donePoints` = 0, le moteur reçoit le run d'E03 tel quel.
- **Why:** l'interpolation du moteur sur `remainingPoints` retombe exactement sur celle d'E03 sur toute la cible. Exemple du PRD : 34 points sur 120, run à 28 % d'avancement.

### AD-17 — Changement d'équipe recalé, éventuellement déjà passé
- **Binds:** E07, E04
- **Prevents:** un changement d'équipe appliqué trop tard ; une montée en compétence recommencée à zéro.
- **Rule:** Le calcul passe au moteur `changeSprint − pastSprints`. Une valeur ≤ 0 signifie un changement déjà passé : le moteur part du rang `pastSprints − changeSprint + 1` de la rampe. `team.changeSprint` reste compté depuis l'annonce dans la Prévision.
- **Why:** le moteur calcule déjà le rang par `sprints − (changeSprint − 1)` ; une valeur ≤ 0 donne le bon rang sans changer son code. Exemple : changement au sprint 2, 3 sprints passés → rang 2, troisième sprint de la rampe.

### AD-18 — Réannoncer recale la Prévision en cours avant de la copier
- **Binds:** E07
- **Prevents:** une nouvelle initiale dont l'échéance et le changement d'équipe se comptent encore depuis l'ancienne annonce.
- **Rule:** La confirmation de « Réannoncer » demande la nouvelle échéance, comptée depuis la réannonce. Elle propose `deadline − pastSprints`, ramenée entre 2 et 20. `reannounce` écrit l'échéance confirmée et soustrait `pastSprints` de `team.changeSprint`. Ensuite, `reannounce` copie la Prévision en cours dans `announcement` ; `pastSprints` vaut alors 0. La copie reçoit la date locale du jour dans `exportedAt` : c'est la date de l'annonce lue par OKR-2 (E07-REQ-20).
- **Why:** choix du PO du 2026-12-14 (option A). Le glissement accepté en revue (« sprint 10 », 3 sprints passés) devient une échéance de 7 sprints. Écartée : soustraire sans rien demander.

### AD-19 — Équipe déjà changée : vélocités ajoutées non corrigées
- **Binds:** E07, E04
- **Prevents:** une correction de vélocité qui suppose de savoir à quel sprint correspond chaque ligne de l'historique.
- **Rule:** Le calcul applique la capacité de la nouvelle équipe à toutes les vélocités tirées, y compris celles des sprints ajoutés après le changement. Les hypothèses de l'écran, de l'aide et du PDF le disent quand le changement d'équipe est passé (INV-6).
- **Why:** choix du PO du 2026-12-14 (option A) : limite acceptée pour la V1 ; elle surestime la vélocité de quelques sprints quand l'équipe grandit. Écartée : ramener les vélocités ajoutées à l'ancienne équipe en les divisant par la capacité de leur sprint.

### AD-20 — Une seule unité à l'écran : sprints depuis l'annonce
- **Binds:** E07, E02, E03
- **Prevents:** une carte Gauss ou un tableau des cibles en sprints restants à côté d'une comparaison en sprints depuis l'annonce (INV-1).
- **Rule:** WHILE une Prévision a une `announcement`, le calcul ajoute `pastSprints` aux P50 et P85 de Monte Carlo, de Gauss et du tableau des cibles. Le calcul lit leurs chances sur `remainingDeadline`. Gauss reste sans run, feedback ni équipe (INV-2).
- **Why:** choix du PO du 2026-12-14 (option A). Écartée : sprints restants pour Gauss et le tableau des cibles.

## Spine impact and deferred

**Arch-spine à mettre à jour** (après validation de ce document) :
- Contract index : ligne « Format Prévision » — statut « v6 (E07) », pointeur vers ce document.
- Explicitly deferred decisions : « Comment E07 garde la prévision initiale » — fermée par AD-13 et AD-14.
- Aucun AD parent contredit. AD-4 tenu : le moteur ne change pas ; deux simulations au lieu d'une, sous la borne de 500 ms.

**Pour Sally (`ux-epic` E07)** : affichage d'un changement d'équipe déjà passé (`changeSprint` ≤ 0) dans le panneau de l'équipe ; saisie de l'échéance dans la confirmation de « Réannoncer » ; texte de l'hypothèse d'AD-19 ; prévision initiale jamais exportée (`exportedAt` à `null`, flux « Prévision non annoncée »).

**Différé à `bmad-build`** : signatures exactes des mutations et de la fonction d'avancement ; ADR `contract/adr-format-v6-affinage.md` ; textes d'erreur ; part de feedback (US réalisées exclues du compte des US valides [ASSUMPTION]) ; test de performance à deux simulations.

## Open questions

Aucune question technique ouverte.

- **Hypothèse produit restante du PRD d'epic :** une US marquée hors de la cible ne change pas le reste à faire de la cible. Ce document la suit (`donePoints` ne compte que les US de la cible). Qui : le PO, avec John. Si le PO la refuse, seule la définition de `donePoints` change.
