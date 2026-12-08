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
- **Direction de programme** : elle reçoit la prévision (export PDF) et juge sa fiabilité au fil des livraisons. Elle n'utilise pas l'outil elle-même.

## OKRs
<!-- open -->

Le PO et la direction de programme jugent la livraison. Le programme compte trois équipes ; une seule, l'équipe Scrum, utilisera l'outil.

**Objectif 1 — Des prévisions fiables :** les dates annoncées avec l'outil se vérifient dans les faits.

| ID | Mesure | Aujourd'hui | Passable | Bon | Excellent | Comment et quand on mesure | Epics |
|---|---|---|---|---|---|---|---|
| **OKR-1 — Calibration du P85** | Part des cibles livrées au plus tard au P85 annoncé | Inconnu (l'Excel ne donne pas de probabilité) | ≥ 75 % sur au moins 10 cibles | 80 à 90 % sur au moins 10 cibles | 80 à 90 % sur au moins 30 cibles | Le PO garde l'export JSON de la prévision au moment de l'annonce ; la direction de programme compare au sprint de livraison réel, à chaque revue trimestrielle | E01, E03, E04 |
| **OKR-2 — Écart au P50** | Écart médian entre le sprint réel de livraison et le P50 annoncé | Inconnu | ≤ 2 sprints | ≤ 1 sprint | ≤ 1 sprint, sans biais (autant d'avance que de retard) | Même relevé que OKR-1 | E01, E03, E04 |

**Objectif 2 — Un outil de simulation qui remplace l'Excel :** les arbitrages de date et de périmètre se font avec l'outil.

| ID | Mesure | Aujourd'hui | Passable | Bon | Excellent | Comment et quand on mesure | Epics |
|---|---|---|---|---|---|---|---|
| **OKR-3 — Remplacement de l'Excel** | Part des prévisions présentées en revue de programme par l'équipe Scrum qui viennent de l'outil | 0 % (deux fichiers Excel) | 50 % (Excel encore en parallèle) | 100 % | 100 %, fichiers Excel retirés | La direction de programme compte les prévisions présentées, à chaque revue trimestrielle (l'outil ne collecte aucune donnée d'usage) [ASSUMPTION: reformulé pour une seule équipe, à valider] | E01, E05 |
| **OKR-4 — Arbitrage par simulation** | Part des arbitrages de périmètre où au moins deux cibles ou deux scénarios ont été comparés | 0 % (une seule date, sans scénario) | 30 % | 60 % | 90 % | Le PO le déclare en revue de programme | E01, E02, E03, E04 |
| **OKR-5 — Réponse immédiate** | Temps entre un changement de réglage et l'affichage de la prévision (10 000 tirages), sur un poste de travail standard | ~ instantané dans l'ébauche | ≤ 2 s | ≤ 500 ms | ≤ 200 ms | Test automatisé dans la CI, à chaque livraison | E01 |

Chaque cible annoncée compte pour une (MVP, Must, Must + Should…), pour atteindre plus vite un nombre de cibles qui permet de juger.

**Contre-mesures**
- Pessimisme excessif, qui fausse OKR-1 : la part des cibles livrées avant le P50 reste entre 35 % et 65 %. Un P85 trop large tient toujours, mais n'aide personne.
- Usage de façade, qui fausse OKR-3 : la prévision présentée doit inclure le run et le feedback quand l'équipe en a.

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
- Sauvegarde côté serveur et partage par lien : à reconsidérer si l'export JSON ne suffit pas aux scrum masters et PO. C'est ce qui déciderait de PostgreSQL.

- Réglages avancés du modèle (rampe, accompagnement, réserve, bruit, plafond du run, tailles des US de feedback) : à ouvrir après quelques mois de mesure de la calibration (OKR-1), pour savoir quoi régler.

**Jamais**
- Prévision consolidée de plusieurs équipes.

## Invariants
<!-- open -->

Règles tenues ou non, héritées par tous les epics.

- **INV-1 — Jamais une date sans probabilité :** L'outil doit afficher chaque nombre de sprints avec sa probabilité (P50, P85 ou chances de tenir l'échéance).
- **INV-2 — Gauss sans aléas :** La loi de Gauss ne doit intégrer ni le run, ni le feedback des sprint reviews, ni l'évolution de l'équipe.
- **INV-3 — 10 000 tirages :** Chaque simulation Monte Carlo doit faire exactement 10 000 tirages.
- **INV-4 — Paramètres par défaut, écarts visibles :** Chaque paramètre du modèle doit avoir pour valeur par défaut celle de l'ébauche.
- **INV-4b — Paramètre modifié signalé :** IF un utilisateur change un paramètre du modèle, THEN l'écran et chaque export doivent signaler ce paramètre avec sa valeur par défaut et sa nouvelle valeur.
- **INV-5 — Hypothèses jointes :** Chaque export PDF et JSON doit contenir les hypothèses de la prévision : historique, cible, échéance, run, feedback, équipe, nombre de tirages et date de la prévision.
- **INV-6 — Prévision rejouable :** WHEN un utilisateur réimporte un export JSON, l'outil doit redonner les mêmes P50, P85 et probabilités, grâce à la graine aléatoire exportée.
- **INV-7 — Aller-retour sans perte :** WHEN un utilisateur réimporte un export JSON, l'outil doit restituer toutes les saisies et tous les réglages à l'identique.
- **INV-8 — Format versionné :** IF un fichier JSON est abîmé ou d'une version que l'outil ne sait pas convertir, THEN l'outil doit refuser tout le fichier et expliquer la raison.
- **INV-8b — Conversion des anciennes versions :** WHEN un utilisateur importe un JSON d'une version antérieure prise en charge, l'outil doit le convertir au format courant.
- **INV-9 — Aucune erreur avalée :** IF une ligne du backlog ou une vélocité est invalide, THEN l'outil doit montrer la donnée en cause et la raison, avant tout calcul qui l'ignore.
- **INV-10 — Rien ne quitte le poste :** Le système ne doit conserver ni le backlog ni l'historique de vélocité côté serveur.

## Shared nouns and seams
<!-- open -->

| Notion | Ce que c'est | Où elle vit |
|---|---|---|
| **Prévision** | L'ensemble des saisies, des réglages et de la graine aléatoire. On l'exporte et on la réimporte. | Navigateur, fichier JSON |
| **US** | Titre, points, priorité. | Prévision |
| **Technique de priorisation** | MoSCoW, MVP ou note de 1 à 100. | Prévision |
| **Cible livrée** | Les US qu'on veut livrer : par exemple Must + Should, le MVP, ou les notes 1 à 10. | Prévision |
| **Historique de vélocité** | Points livrés par sprint, au moins trois sprints. | Prévision |
| **Échéance** | Nombre de sprints disponibles. | Prévision |
| **Aléas** | Le run (début et fin de projet) et les US de feedback des sprint reviews. | Prévision |
| **Composition de l'équipe** | Développeurs et testeurs pendant l'historique et à venir, goulot, sprint du changement. | Prévision |
| **Paramètres du modèle** | Rampe, accompagnement, réserve, bruit, plafond du run, tailles des US de feedback. | Valeurs par défaut de l'outil |
| **Résultat** | P50, P85, probabilité de tenir l'échéance et distribution, pour Monte Carlo et pour Gauss. | Calculé, jamais stocké |
| **Export** | Le PDF pour la direction de programme, et le JSON réimportable. | Poste de l'utilisateur |

**Échanges avec l'extérieur**

| Système | Ce qui passe | Qui le possède |
|---|---|---|
| **Excel** | Le backlog, copié-collé en colonnes. | Équipe Scrum |
| **Fichier CSV** | Le backlog, importé comme fichier. | Équipe Scrum |
| **Export Jira** | Le backlog, importé depuis le fichier d'export de Jira. | Équipe Scrum (Jira) |
| **Fichier JSON** | La prévision complète, au format versionné : c'est le contrat de cette initiative. | Cette initiative |
| **PDF** | Le résultat et ses hypothèses, pour la direction de programme. | Cette initiative |
| **Hébergement** | Le site lui-même. | À trancher par l'architecte |

```mermaid
flowchart LR
  XL[Excel] -- copier-coller du backlog --> OUT[Outil de prévision]
  CSV[Fichier CSV] -- import du backlog --> OUT
  JI[Export Jira] -- import du backlog --> OUT
  OUT -- export --> JS[Fichier JSON]
  JS -- réimport --> OUT
  OUT -- export --> PDF[PDF]
  PDF --> DP[Direction de programme]
```

## Journeys
<!-- open -->

**UJ-1 — Annoncer la date du MVP.** Le PO de l'équipe Scrum prépare une revue de programme. Il en repart avec un PDF à envoyer à la direction de programme.

| Étape | Epic |
|---|---|
| Coller le backlog depuis Excel, ou importer un fichier CSV ou un export Jira | E01, E06 |
| Choisir la technique de priorisation et la cible livrée (le MVP) | E01 |
| Saisir l'historique de vélocité et l'échéance | E01 |
| Ajouter le run et les US de feedback attendues | E03 |
| Indiquer un changement d'équipe s'il y en a un | E04 |
| Lire P50, P85 et probabilité, Monte Carlo à côté de Gauss | E01, E02 |
| Exporter le PDF et le JSON ; envoyer le PDF à la direction de programme | E05 |

**UJ-2 — Arbitrer le périmètre pour une échéance imposée.** La direction de programme fixe une échéance. Le PO cherche ce qu'il peut promettre.

| Étape | Epic |
|---|---|
| Réimporter le JSON de la dernière prévision | E05 |
| Fixer l'échéance imposée | E01 |
| Comparer la probabilité de plusieurs cibles livrées (Must, Must + Should…) | E01 |
| Tester l'effet d'un renfort d'équipe | E04 |
| Exporter la variante retenue | E05 |

**UJ-3 — Vérifier une prévision à la revue trimestrielle.** Le PO et la direction de programme reprennent une prévision annoncée trois mois plus tôt.

| Étape | Epic |
|---|---|
| Réimporter le JSON de l'annonce ; l'outil redonne les mêmes résultats (INV-6) | E05 |
| Comparer le P85 annoncé au sprint de livraison réel, hors de l'outil, pour OKR-1 | — |

**UJ-4 — Affiner la prévision en cours de projet.** Des sprints sont finis et des US sont réalisées. Le PO vérifie s'il tient toujours le délai annoncé.

| Étape | Epic |
|---|---|
| Réimporter le JSON de la prévision initiale | E05 |
| Marquer les US réalisées et ajouter la vélocité des sprints finis | E07 |
| Relancer la prévision sur le reste à faire et la comparer à la prévision initiale | E07 |

## Capabilities Matrix
<!-- open -->

## Epic map
<!-- open -->

## Deferred decisions and risks
<!-- open -->
