---
title: "PRD — Prévision de livraison"
template: prd
label: "Initiative PRD"
version: 1.10.0
status: final
created: "2026-12-08"
updated: "2026-12-15"
sources: [README.md, docs/ebauche/prevision-de-livraison.html, docs/charte-graphique-ovia.md, AGENTS.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-retours-du-po/epic-retours-du-po.md]
---

# PRD — Prévision de livraison

## Table of Contents

- [Problem and users](#problem-and-users)
- [OKRs](#okrs)
- [Scope and non-goals](#scope-and-non-goals)
- [Invariants](#invariants)
- [Shared nouns and seams](#shared-nouns-and-seams)
- [Journeys](#journeys)
- [Capabilities Matrix](#capabilities-matrix)
- [Epic map](#epic-map)
- [Deferred decisions and risks](#deferred-decisions-and-risks)

## Problem and users

Ce PRD s'adresse à l'équipe qui construira l'outil (personnes, architecte, agents de code). Il s'appuie sur le [README](../../../README.md), l'[ébauche HTML](../../../docs/ebauche/prevision-de-livraison.html) et la [charte OVIA](../../../docs/charte-graphique-ovia.md).

**Le problème.** Le scrum master et le PO doivent répondre à deux questions : « quand aura-t-on les Must ? » et « avec cette échéance, que peut-on promettre : les Must seuls, ou Must + Should ? ». Aujourd'hui, ils y répondent avec deux fichiers Excel qui divisent le reste à faire par la vélocité moyenne. Ce calcul ignore le run (correctifs, support) et les nouvelles US issues des sprint reviews. Il donne une date unique, sans probabilité.

**Ce que c'est.** Un outil web autonome, comme planning-poker. À partir de l'historique de vélocité et d'un backlog priorisé (MoSCoW, Prio Jira ou Points Jira), il donne le nombre de sprints pour livrer une cible, avec sa probabilité, par simulation Monte Carlo, comparée à la loi de Gauss.

**Pour qui.**
- **Scrum masters et PO** : ils saisissent les données, règlent les hypothèses et lisent la prévision pour décider de la date annoncée ou du périmètre promis. Deux scrum masters peuvent utiliser l'outil en même temps, chacun pour son équipe et dans son navigateur ; ils ne partagent rien.
- **Direction de programme** : elle reçoit la prévision (export PDF) et juge sa fiabilité au fil des livraisons. Elle n'utilise pas l'outil elle-même.

## OKRs

Le PO et la direction de programme jugent la livraison. Le programme compte trois équipes ; deux scrum masters utiliseront l'outil, chacun pour son équipe. Chaque prévision porte sur une seule équipe.

**Objectif 1 — Des prévisions fiables :** les dates annoncées avec l'outil se vérifient dans les faits.

| ID | Mesure | Aujourd'hui | Passable | Bon | Excellent | Comment et quand on mesure | Epics |
|---|---|---|---|---|---|---|---|
| **OKR-1 — Calibration du P85** | Part des cibles livrées au plus tard au P85 annoncé | Inconnu (l'Excel ne donne pas de probabilité) | ≥ 75 % sur au moins 10 cibles | 80 à 90 % sur au moins 10 cibles | 80 à 90 % sur au moins 30 cibles | Le PO garde l'export JSON de la prévision au moment de l'annonce ; la direction de programme compare au sprint de livraison réel, à chaque revue trimestrielle | E01, E03, E04 |
| **OKR-2 — Écart au P50** | Écart médian entre le sprint réel de livraison et le P50 annoncé | Inconnu | ≤ 2 sprints | ≤ 1 sprint | ≤ 1 sprint, sans biais (autant d'avance que de retard) | Même relevé que OKR-1 | E01, E03, E04, E09 |

**Objectif 2 — Un outil de simulation qui remplace l'Excel :** les arbitrages de date et de périmètre se font avec l'outil.

| ID | Mesure | Aujourd'hui | Passable | Bon | Excellent | Comment et quand on mesure | Epics |
|---|---|---|---|---|---|---|---|
| **OKR-3 — Remplacement de l'Excel** | Part des prévisions présentées en revue de programme qui viennent de l'outil, pour chaque équipe qui l'utilise | 0 % (deux fichiers Excel) | 50 % pour chaque équipe (Excel encore en parallèle) | 100 % pour chaque équipe | 100 % pour chaque équipe, fichiers Excel retirés | La direction de programme compte les prévisions présentées, équipe par équipe, à chaque revue trimestrielle (l'outil ne collecte aucune donnée d'usage) | E01, E05 |
| **OKR-4 — Arbitrage par simulation** | Part des arbitrages de périmètre où au moins deux cibles ou deux scénarios ont été comparés | 0 % (une seule date, sans scénario) | 30 % | 60 % | 90 % | Le PO le déclare en revue de programme | E01, E02, E03, E04, E08 |
| **OKR-5 — Réponse immédiate** | Temps entre un changement de réglage et l'affichage de la prévision (10 000 tirages), sur un poste de travail standard | ~ instantané dans l'ébauche | ≤ 2 s | ≤ 500 ms | ≤ 200 ms | Test automatisé dans la CI, à chaque livraison | E01 |

Chaque cible annoncée compte pour une (Must, Must + Should, jusqu'à Haute…), pour atteindre plus vite un nombre de cibles qui permet de juger.

**Contre-mesures**
- Pessimisme excessif, qui fausse OKR-1 : la part des cibles livrées avant le P50 reste entre 35 % et 65 %. Un P85 trop large tient toujours, mais n'aide personne.
- Usage de façade, qui fausse OKR-3 : la prévision présentée doit inclure le run et le feedback quand l'équipe en a.

## Scope and non-goals

**Dans cette livraison**
- Une prévision pour une seule équipe à la fois : backlog priorisé (MoSCoW, Prio Jira ou Points Jira), cible, historique de vélocité, échéance.
- Simulation Monte Carlo et loi de Gauss, côte à côte.
- Run (début et fin de projet) et US de feedback des sprint reviews, dans Monte Carlo.
- Évolution de l'équipe (arrivées, départs, goulot, montée en compétence), dans Monte Carlo.
- Import du backlog par copier-coller Excel, fichier CSV ou export Jira.
- Affinage en cours de projet : US réalisées, sprints finis, nouvelle prévision comparée à l'initiale.
- Export du résultat en PDF.
- Export de toute la prévision en JSON, et réimport de ce JSON pour retrouver toutes les saisies et réglages.

**Plus tard**
- Sauvegarde côté serveur et partage par lien : à reconsidérer si l'export JSON ne suffit pas aux scrum masters et PO. C'est ce qui déciderait de PostgreSQL.
- Réglages avancés du modèle (rampe, accompagnement, réserve, bruit, plafond du run, tailles des US de feedback) : à ouvrir après quelques mois de mesure de la calibration (OKR-1), pour savoir quoi régler.

**Jamais**
- Prévision consolidée de plusieurs équipes.

## Invariants

Règles tenues ou non, héritées par tous les epics.

- **INV-1 — Jamais une date sans probabilité :** L'outil doit afficher chaque nombre de sprints avec sa probabilité (P50, P85 ou chances de tenir l'échéance).
- **INV-2 — Gauss sans aléas :** La loi de Gauss ne doit intégrer ni le run, ni le feedback des sprint reviews, ni l'évolution de l'équipe.
- **INV-3 — 10 000 tirages :** Chaque simulation Monte Carlo doit faire exactement 10 000 tirages.
- **INV-4 — Paramètres par défaut, écarts visibles :** Chaque paramètre du modèle doit avoir pour valeur par défaut celle de l'ébauche.
- **INV-5 — Paramètre modifié signalé :** IF un utilisateur change un paramètre du modèle, THEN l'écran et chaque export doivent signaler ce paramètre avec sa valeur par défaut et sa nouvelle valeur.
- **INV-6 — Hypothèses jointes :** Chaque export PDF et JSON doit contenir les hypothèses de la prévision : historique, cible, échéance, run, feedback, équipe, nombre de tirages et date de la prévision.
- **INV-7 — Prévision rejouable :** WHEN un utilisateur réimporte un export JSON, l'outil doit redonner les mêmes P50, P85 et probabilités, grâce à la graine aléatoire exportée.
- **INV-8 — Aller-retour sans perte :** WHEN un utilisateur réimporte un export JSON, l'outil doit restituer toutes les saisies et tous les réglages à l'identique.
- **INV-9 — Format versionné :** IF un fichier JSON est abîmé ou d'une version que l'outil ne sait pas convertir, THEN l'outil doit refuser tout le fichier et expliquer la raison.
- **INV-10 — Conversion des anciennes versions :** WHEN un utilisateur importe un JSON d'une version antérieure prise en charge, l'outil doit le convertir au format courant.
- **INV-11 — Aucune erreur avalée :** IF une ligne du backlog ou une vélocité est invalide, THEN l'outil doit montrer la donnée en cause et la raison, avant tout calcul qui l'ignore.
- **INV-12 — Rien ne quitte le poste :** Le système ne doit conserver ni le backlog ni l'historique de vélocité côté serveur.

## Shared nouns and seams

| Notion | Ce que c'est | Où elle vit |
|---|---|---|
| **Prévision** | L'ensemble des saisies, des réglages et de la graine aléatoire. On l'exporte et on la réimporte. | Navigateur, fichier JSON |
| **US** | Titre, points (0 ou plus), priorité. | Prévision |
| **Technique de priorisation** | MoSCoW, Prio Jira (Critique, Haute, Moyenne, Faible, Mineure) ou Points Jira (note de 1 à 100, l'ancienne « Note »). MVP est retiré : un ancien fichier en MVP s'ouvre en MoSCoW (« Oui » → Must, « Non » → Won't). | Prévision |
| **Cible livrée** | Les US qu'on veut livrer : par exemple Must + Should, jusqu'à Haute en Prio Jira, ou les notes 1 à 10 en Points Jira. En MoSCoW et en Prio Jira, les cibles sont cumulées. | Prévision |
| **Historique de vélocité** | Points livrés par sprint, au moins trois sprints ; sous dix, la prévision est dite fragile, et très fragile sous cinq (choix du PO du 2026-12-18). | Prévision |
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

**UJ-1 — Annoncer la date des Must.** Le PO d'une équipe prépare une revue de programme. Il en repart avec un PDF à envoyer à la direction de programme.

| Étape | Epic |
|---|---|
| Coller le backlog depuis Excel, ou importer un fichier CSV ou un export Jira | E01, E06 |
| Choisir la technique de priorisation et la cible livrée (par exemple les Must) | E01 |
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
| Réimporter le JSON de l'annonce ; l'outil redonne les mêmes résultats (INV-7) | E05 |
| Comparer le P85 annoncé au sprint de livraison réel, hors de l'outil, pour OKR-1 | — |

**UJ-4 — Affiner la prévision en cours de projet.** Des sprints sont finis et des US sont réalisées. Le PO vérifie s'il tient toujours le délai annoncé.

| Étape | Epic |
|---|---|
| Réimporter le JSON de la prévision initiale | E05 |
| Marquer les US réalisées et ajouter la vélocité des sprints finis | E07 |
| Relancer la prévision sur le reste à faire et la comparer à la prévision initiale | E07 |

## Capabilities Matrix

| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| CAP-1 | **Backlog et cible livrée** | E01, E06, E08 | OKR-3, OKR-4 |
| CAP-2 | **Simulation Monte Carlo** | E01, E03, E04, E08 | OKR-1, OKR-2, OKR-5 |
| CAP-3 | **Référence Gauss** | E02, E08 | OKR-4 |
| CAP-4 | **Aléas (run et feedback)** | E03, E08, E09 | OKR-1, OKR-2, OKR-4 |
| CAP-5 | **Évolution de l'équipe** | E04 | OKR-1, OKR-2, OKR-4 |
| CAP-6 | **Export, réimport et traçabilité** | E05 | OKR-1, OKR-3 |
| CAP-7 | **Suivi en cours de projet** | E07 | OKR-2, OKR-3 |

## Epic map

Ordre de livraison : E01, E05, E03, E02, E08, E04, E07, E09, E06. E01 vient d'abord : c'est le cœur, et il remplace déjà le calcul de l'Excel. E05 suit, pour que chaque prévision annoncée soit vérifiable (OKR-1) et parce qu'E07 en dépend. E08 reprend les retours du PO du 2026-12-12 sur l'outil livré et passe avant E04, E06 et E07. Le PO a confirmé E03 et E04 (OQ-6, tranchée). E06 passe en dernier, après E07 (choix du PO du 2026-12-14) : la confidentialité et la sécurité d'un export Jira restent à investiguer (OQ-7). E09 suit E07, dont il prolonge l'affinage (choix du PO du 2026-12-15).

### E01: Première prévision
- CAP-1, CAP-2. Le PO colle son backlog depuis Excel, choisit la technique de priorisation et la cible livrée, saisit vélocité et échéance.
- Vérifiable : il lit P50, P85, probabilité de tenir l'échéance et l'histogramme Monte Carlo (10 000 tirages).
- Fait bouger OKR-3, OKR-4, OKR-5. Ne dépend d'aucun epic.

Saved for this epic:
- Les paramètres du modèle prennent les valeurs par défaut de l'ébauche (INV-4).

### E02: Comparaison avec Gauss
- CAP-3. La courbe et les indicateurs de la loi de Gauss, à côté de Monte Carlo.
- Vérifiable : sans run, sans feedback et sans changement d'équipe, les deux méthodes donnent des résultats proches.
- Fait bouger OKR-4. Dépend de E01.

### E03: Run et sprint reviews
- CAP-2, CAP-4. Le run au début et à la fin du projet, et les US de feedback qui entrent dans la cible livrée.
- Vérifiable : avec du run ou du feedback, Monte Carlo s'écarte de Gauss, et l'écran montre combien de points le feedback ajoute.
- Fait bouger OKR-1, OKR-2, OKR-4. Dépend de E01.

Saved for this epic:
- L'équipe prend souvent une marge de sécurité : le décalage dû au run et au feedback doit se comparer à cette marge (OQ-6). Tranché le 2026-12-11 : l'écran montre ce que le run et le feedback ajoutent au P85.

### E04: Évolution de l'équipe
- CAP-2, CAP-5. Arrivées et départs, goulot, sprint du changement, montée en compétence.
- Vérifiable : l'écran montre la capacité sprint par sprint et le P85 avec et sans le changement d'équipe.
- Fait bouger OKR-1, OKR-2, OKR-4. Dépend de E01.

Saved for this epic:
- Un seul changement d'équipe par prévision ; l'écran montre ce que ce changement ajoute au P85, sur une ligne « équipe » à côté du run et du feedback (OQ-6, 2026-12-13).

### E05: Exporter et réimporter une prévision
- CAP-6. Export PDF pour la direction de programme ; export JSON versionné avec la graine ; réimport.
- Vérifiable : un JSON réimporté redonne les mêmes saisies et les mêmes résultats (INV-7, INV-8).
- Fait bouger OKR-1, OKR-3. Dépend de E01 ; chaque epic suivant ajoute ses saisies au format JSON.

### E06: Importer le backlog (CSV et export Jira)
- CAP-1. Import d'un fichier CSV ou d'un export Jira, en plus du copier-coller.
- Vérifiable : un export Jira de l'équipe donne le même backlog que son copier-coller Excel.
- Fait bouger OKR-3. Dépend de E01.

Saved for this epic:
- Prio Jira est une technique à part depuis le 2026-12-12 (E08) : l'import reprend les priorités Jira telles quelles ; une correspondance avec MoSCoW reste à trancher (OQ-5).
- Passe en dernier, après E07 (choix du PO du 2026-12-14) : la confidentialité et la sécurité d'un export Jira restent à investiguer avant de l'importer (OQ-7).

### E07: Affiner une prévision en cours de projet
- CAP-7. À partir d'un JSON réimporté, marquer les US réalisées, ajouter la vélocité des sprints finis, relancer et comparer à la prévision initiale.
- Vérifiable : le PO voit si le délai annoncé tient toujours, à côté de la prévision initiale.
- Fait bouger OKR-2, OKR-3. Dépend de E05.

Saved for this epic:
- L'historique de vélocité garde tous les sprints, anciens et nouveaux.

### E08: Retours du PO
- CAP-1, CAP-2, CAP-3, CAP-4. Les retours du PO du 2026-12-12, après E03 : priorisation en MoSCoW, Prio Jira ou Points Jira (MVP retiré), US à 0 point, chances arrondies vers le bas pour s'accorder au P85, échéance plus visible sur le graphique, une seule jauge pour le run.
- Vérifiable : un backlog collé en Prio Jira donne cinq cibles cumulées, comparées à l'écran et dans le PDF ; un ancien JSON en MVP s'ouvre en MoSCoW avec les mêmes P50, P85 et probabilités.
- Fait bouger OKR-4. Dépend de E03 ; passe avant E04, E06 et E07 (choix du PO du 2026-12-12).

### E09: Run et feedback observés
- CAP-4. Pendant l'affinage, le PO indique la part de run de chaque sprint fini et marque les US nées du feedback ; l'outil compare le run et le feedback observés aux hypothèses, et le PO reprend ou non les valeurs observées.
- Vérifiable : après trois sprints saisis, l'écran montre le run et le feedback observés à côté des hypothèses, et « Reprendre les valeurs observées » recalcule la prévision avec les paramètres signalés modifiés.
- Fait bouger OKR-2. Dépend de E07.

Saved for this epic:
- La vélocité saisie est la capacité totale de l'équipe, run compris (décision du PO du 2026-12-15) : le moteur a raison d'en retirer le run.

## Deferred decisions and risks

| ID | Décision ou question | Qui tranche | Pour quand |
|---|---|---|---|
| **OQ-1 — Webservice en V1** | Sans sauvegarde côté serveur (INV-12), le calcul peut tourner dans le navigateur : un webservice Java est-il utile en V1 ? PostgreSQL attend la sauvegarde côté serveur (« plus tard »). | Winston (architecte) | Avant E01 |
| **OQ-2 — Hébergement** | Où et comment le site est hébergé (Render, comme planning-poker ?). | Winston (architecte) | Avant la première mise en service |
| **OQ-3 — Format JSON** | Structure et numéro de version du fichier JSON, et versions antérieures à convertir (INV-9). | E05, avec l'architecte | Avant E05 |
| **OQ-4 — Mise en page du PDF** | Ce que le PDF montre, et comment, selon la charte OVIA. | E05, avec Sally (UX) | Avant E05 |
| **OQ-5 — Priorité Jira** | Prio Jira est une technique à part depuis le 2026-12-12 (E08). Faut-il en plus une correspondance entre la priorité Jira et MoSCoW ou Points Jira, à l'import d'un export Jira ? | E06 | Avant E06 |
| **OQ-6 — Valeur de E03 et E04** | Aujourd'hui, l'équipe ajoute souvent une marge de sécurité au lieu de modéliser le run, le feedback et l'équipe. E03 et E04 apportent-ils plus qu'une marge ? **Tranchée par le PO :** E03 gardé le 2026-12-11, E04 gardé complet le 2026-12-13. L'écran montre ce que le run, le feedback et le changement d'équipe ajoutent au P85, pour comparer à la marge au lieu de l'ajouter. | Le PO | Tranchée (2026-12-11 pour E03, 2026-12-13 pour E04) |
| **OQ-7 — Confidentialité d'un export Jira** | Un export Jira peut contenir des données que l'équipe ne doit pas manipuler hors de Jira (descriptions, noms, commentaires). Que peut-on importer sans risque, et faut-il filtrer les colonnes ? Raison pour laquelle E06 passe en dernier (choix du PO du 2026-12-14). | Le PO, avec Winston (architecte) | Avant E06 |

**Risques**
- **Peu de cibles pour juger la calibration** : deux équipes au plus utilisent l'outil. Réponse : chaque cible annoncée compte pour une, quelle que soit l'équipe (OKR-1).
- **L'Excel reste en parallèle** : la prévision présentée peut encore venir de l'Excel. Réponse : OKR-3 le mesure à chaque revue trimestrielle.
- **Prévision non rejouable** : si la source aléatoire avec graine donne des résultats différents d'un navigateur à l'autre, INV-7 tombe. Réponse : l'architecte choisit une source aléatoire déterministe (OQ-3).

