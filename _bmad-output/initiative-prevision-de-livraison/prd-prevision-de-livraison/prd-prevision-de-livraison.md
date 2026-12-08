---
title: "PRD — Prévision de livraison"
template: prd
label: "Initiative PRD"
version: 1.5.0
status: draft
created: "2026-12-08"
updated: "2026-12-08"
sources: [README.md, docs/ebauche/prevision-de-livraison.html, docs/charte-graphique-ovia.md, AGENTS.md]
---

# PRD — Prévision de livraison

## Table of Contents
<!-- open -->


## Problem and users
<!-- open -->

Ce PRD s'adresse à l'équipe qui construira l'outil (personnes, architecte, agents de code). Il s'appuie sur le [README](../../../README.md), l'[ébauche HTML](../../../docs/ebauche/prevision-de-livraison.html) et la [charte OVIA](../../../docs/charte-graphique-ovia.md).

**Le problème.** Le scrum master et le PO doivent répondre à deux questions : « quand aura-t-on le MVP ? » et « avec cette échéance, que peut-on promettre : les Must seuls, ou Must + Should ? ». Aujourd'hui, ils y répondent avec deux fichiers Excel qui divisent le reste à faire par la vélocité moyenne. Ce calcul ignore le run (correctifs, support) et les nouvelles US issues des sprint reviews. Il donne une date unique, sans probabilité.

**Ce que c'est.** Un outil web autonome, comme planning-poker. À partir de l'historique de vélocité et d'un backlog priorisé (MoSCoW, MVP ou note), il donne le nombre de sprints pour livrer une cible, avec sa probabilité, par simulation Monte Carlo, comparée à la loi de Gauss.

**Pour qui.**
- **Scrum master et PO** : ils saisissent les données, règlent les hypothèses et lisent la prévision pour décider de la date annoncée ou du périmètre promis.

## OKRs
<!-- open -->

## Scope and non-goals
<!-- open -->

**Dans cette livraison**
- Une prévision pour une seule équipe à la fois : backlog priorisé (MoSCoW, MVP ou note), cible, historique de vélocité, échéance.
- Simulation Monte Carlo et loi de Gauss, côte à côte.
- Run (début et fin de projet) et US de feedback des sprint reviews, dans Monte Carlo.
- Évolution de l'équipe (arrivées, départs, goulot, montée en compétence), dans Monte Carlo.
- Export du résultat en PDF.
- Export de toute la prévision en JSON, et réimport de ce JSON pour retrouver toutes les saisies et réglages.

**Plus tard**
- Sauvegarde côté serveur et partage par lien. [ASSUMPTION: arrive si l'export JSON ne suffit pas aux scrum masters et PO ; c'est ce qui déciderait de PostgreSQL.]

**Jamais** [ASSUMPTION: à confirmer]
- Prévision consolidée de plusieurs équipes.

## Invariants
<!-- open -->

## Shared nouns and seams
<!-- open -->

## Journeys
<!-- open -->

## Capabilities Matrix
<!-- open -->

## Epic map
<!-- open -->

## Deferred decisions and risks
<!-- open -->
