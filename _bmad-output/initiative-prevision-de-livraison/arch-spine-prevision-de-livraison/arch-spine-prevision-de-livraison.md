---
title: "Architecture — Prévision de livraison"
template: arch-spine
label: "Architecture Spine"
version: 1.0.0
status: draft
created: "2026-12-08"
updated: "2026-12-08"
sources: [../prd-prevision-de-livraison/prd-prevision-de-livraison.md, ../../../AGENTS.md, ../../../docs/ebauche/prevision-de-livraison.html, ../../../docs/charte-graphique-ovia.md, "ericlacour/planning-poker (ARCHITECTURE-SPINE.md, lecture seule)"]
---

# Architecture — Prévision de livraison

## Table of Contents
<!-- open -->


## Context and inherited invariants
<!-- open -->

Ce document fixe ce que les sept epics de l'[initiative](../initiative-prevision-de-livraison.md) doivent construire de la même façon. Il s'appuie sur le [PRD](../prd-prevision-de-livraison/prd-prevision-de-livraison.md).

**Bornes chiffrées à tenir**
- **Réponse immédiate (OKR-5)** : prévision affichée en ≤ 2 s (Passable), ≤ 500 ms (Bon), après chaque changement de réglage, pour 10 000 tirages.
- **Calibration du P85 (OKR-1)** et **écart au P50 (OKR-2)** : mesurés à partir des exports JSON ; l'architecture doit rendre chaque prévision rejouable.

**Règles du PRD qui pèsent sur l'architecture** : 10 000 tirages (INV-3), paramètres par défaut et écarts visibles (INV-4, INV-5), hypothèses jointes aux exports (INV-6), prévision rejouable (INV-7), aller-retour sans perte (INV-8), format versionné et conversion (INV-9, INV-10), aucune erreur avalée (INV-11), rien ne quitte le poste (INV-12).

**Repris de planning-poker** (lecture de son `ARCHITECTURE-SPINE.md`) : découpage du dépôt (`frontend/`, `contract/`, `deploy/`), CI GitHub Actions, Vitest et Playwright, contrat d'abord dans `contract/`, hébergement Render en V1 puis OpenShift avec GitLab CI, images compatibles OpenShift.

**Usage simultané** : deux scrum masters peuvent utiliser l'outil en même temps, chacun pour son équipe. Chaque navigateur porte sa propre prévision ; rien n'est partagé.

## Coupling radar
<!-- open -->

## Design paradigm and boundaries
<!-- open -->

## AI and probabilistic boundaries
<!-- open -->

<!-- settled out: aucun LLM ni composant d'apprentissage ; le seul aléa est la simulation Monte Carlo, traitée par les décisions sur la graine. -->

## Invariants and decisions
<!-- open -->

### AD-1 — Prévision rejouable à l'identique dans tous les navigateurs
- **Binds:** all
- **Prevents:** un export JSON réimporté qui redonne d'autres P50, P85 ou probabilités selon le navigateur, ce qui casserait INV-7 et la mesure de OKR-1.
- **Rule:** Le moteur tire ses nombres d'un générateur avec graine en arithmétique entière 32 bits, écrit dans le dépôt. Le tirage du nombre d'US de feedback (loi de Poisson) utilise des seuils `exp(-λ)` précalculés pour les valeurs de λ autorisées, jamais `Math.exp` à l'exécution. `Math.random` est interdit dans tout le code par une règle de lint. La graine fait partie de la Prévision exportée.
- **Why:** la norme JavaScript ne fixe pas la précision de `Math.exp` ; deux moteurs peuvent donner des résultats différents.

### AD-2 — Brouillon dans le navigateur
- **Binds:** E01, E05, E07
- **Prevents:** une prévision perdue au rechargement de la page ; un brouillon envoyé à un serveur (INV-12).
- **Rule:** Le front enregistre la Prévision en cours dans le stockage local du navigateur, au même format que l'export JSON. Le bouton « Nouvelle prévision » efface ce brouillon.

## Consistency conventions
<!-- open -->

## Stack
<!-- open -->

| Name | Version |
|---|---|
| Angular | 22.3 (vérifié sur npm le 2026-12-08 : 22.3.2) |
| TypeScript | 6.0 (Angular 22.3 exige `>=6.0 <6.1` ; la 7.0 n'est pas prise en charge) |
| Node.js (build) | 24 LTS, `>= 24.15.0` (exigence d'Angular 22 ; comme planning-poker) |
| Vitest | 5.1 |
| Playwright | 1.65 |
| Prettier | 3.10 |
| Hébergement V1 | Render, site statique |
| Cible entreprise | OpenShift + GitLab CI |

## Structural seed and operations
<!-- open -->

## Contract index
<!-- open -->

## Capability map
<!-- open -->

## Explicitly deferred decisions
<!-- open -->

## Open questions
<!-- open -->
