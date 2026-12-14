---
title: "PRD d'epic — Affiner une prévision en cours de projet (E07)"
template: prd-epic
label: "Epic PRD"
version: 1.2.0
status: draft
created: "2026-12-14"
updated: "2026-12-14"
parent: _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md
covers: [E07, CAP-7]
okrs: [OKR-2, OKR-3]
invariants: [INV-1, INV-2, INV-5, INV-7, INV-8, INV-9, INV-10, INV-11]
sources: [_bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/initiative-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/epic-export-reimport-retrospective.md, contract/forecast.schema.json, AGENTS.md]
---

# PRD d'epic — Affiner une prévision en cours de projet (E07)

## Table of Contents

- [Context](#context) — objectif, OKR visés, invariants hérités, hors périmètre
- [Journeys and flows](#journeys-and-flows) — affiner à mi-projet, présenter l'écart en revue
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes) — cas limites, US réalisée, cible vide
- [Requirements](#requirements) — E07-REQ-01 à E07-REQ-24, bloquées ou non par une question
- [Instrumentation](#instrumentation) — comment OKR-2 et OKR-3 se lisent
- [Seams](#seams) — E05, E03, E04, E02, Winston, Sally
- [Changes to the parent](#changes-to-the-parent) — écarts à reporter au PRD et à l'architecture
- [Chunky story slice map](#chunky-story-slice-map) — trois stories, matrice de couverture
- [Open questions](#open-questions) — E07-OQ-1 à E07-OQ-5, à trancher par le PO
- [Assumptions](#assumptions) — inférences à confirmer

## Context

Parent : [PRD de l'initiative « Prévision de livraison »](../../../prd-prevision-de-livraison/prd-prevision-de-livraison.md), epic E07 de l'[Epic map](../../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#epic-map), parcours UJ-4 ([Journeys](../../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#journeys)). Ticket : [epic-affiner-en-cours-de-projet.md](../epic-affiner-en-cours-de-projet.md).

**Objectif.** En cours de projet, le PO sait si le délai annoncé tient toujours : il part du JSON de la prévision annoncée, marque les US réalisées, ajoute la vélocité des sprints finis et voit la nouvelle prévision à côté de la prévision initiale.

**Capacité.** CAP-7 — Suivi en cours de projet.

**OKR visés.**
- Écart au P50 (OKR-2 → Bon : ≤ 1 sprint) [ASSUMPTION: bande visée non confirmée par le PO ; Bon repris des epics E01, E03, E04].
- Remplacement de l'Excel (OKR-3 → Bon : 100 % des prévisions présentées viennent de l'outil) [ASSUMPTION: idem].

**Invariants hérités** (texte dans le [PRD parent](../../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#invariants)) :
- Jamais une date sans probabilité (INV-1) : vaut pour la prévision initiale comme pour la nouvelle.
- Gauss sans aléas (INV-2) : la comparaison n'y change rien.
- Paramètre modifié signalé (INV-5) : vaut aussi pour les paramètres gardés avec la prévision initiale.
- Prévision rejouable (INV-7) et aller-retour sans perte (INV-8) : s'étendent à la prévision initiale.
- Format versionné (INV-9) et conversion des anciennes versions (INV-10) : le format Prévision passe en v6.
- Aucune erreur avalée (INV-11) : vaut pour la vélocité des sprints finis ajoutés.

**Déjà tranché par le PO.**
- 2026-12-14 — La prévision initiale est gardée entière dans le JSON et reste rejouable (saisies, graine et paramètres), pas seulement ses résultats. Conséquence : format Prévision v6, avec conversion depuis la v5 ; le détail du format revient à Winston (`arch-epic`). Écartée : ne garder que les résultats (P50, P85, chances, date).
- L'historique de vélocité garde tous les sprints, anciens et nouveaux (ticket, « Done when »).
- 2026-12-14 — E07 passe avant E06 dans l'ordre de livraison.

**Hors périmètre.**
- Plusieurs prévisions initiales comparées en même temps (ticket, « Boundaries »).
- Import du backlog depuis un fichier CSV ou un export Jira (E06, livré après E07).
- Réglages avancés du modèle (PRD parent, « Plus tard »).

## Journeys and flows

**E07-UJ-1 — Le PO sait, à mi-projet, si son P85 tient encore.**
Le PO de l'équipe a annoncé, trois sprints plus tôt, les Must à 8 sprints au P85. Il a gardé le JSON de cette annonce.
1. Il réimporte le JSON de l'annonce (E05). L'outil redonne la prévision annoncée à l'identique (E07-REQ-14).
2. Il marque les US réalisées dans le tableau du backlog : 5 US, 34 points. L'outil retire leurs points du reste à faire de la cible et garde la prévision annoncée comme prévision initiale (E07-REQ-01, E07-REQ-04, E07-REQ-05).
3. Il ajoute la vélocité des 3 sprints finis : 21, 18, 24. L'outil les ajoute à la fin de l'historique, sans retirer les sprints anciens (E07-REQ-07, E07-REQ-08).
4. L'outil calcule la nouvelle prévision sur le reste à faire et l'affiche à côté de la prévision initiale, chaque nombre de sprints avec sa probabilité (E07-REQ-02, E07-REQ-09, E07-REQ-10, E07-REQ-11).
5. **Valeur.** Le PO lit par exemple « initiale : P85 à 8 sprints ; nouvelle : P85 à 5 sprints restants » et sait si l'annonce tient. La façon de mettre ces deux nombres dans la même unité attend le PO (E07-OQ-1, E07-REQ-12, E07-REQ-13).
6. **Résolution.** Il exporte le JSON (prévision initiale comprise) et le PDF pour la revue de programme (E07-REQ-15, E07-REQ-19).

**E07-UJ-2 — La direction de programme voit l'écart à l'annonce dans le PDF.**
À la revue trimestrielle, la direction de programme reçoit le PDF de la nouvelle prévision.
1. Elle lit, dans le même PDF, la nouvelle prévision et la prévision initiale avec sa date d'annonce (E07-REQ-19, E07-REQ-20).
2. Elle compare le P50 initial au sprint de livraison réel quand la cible est livrée, hors de l'outil (OKR-2).
3. Elle compte cette prévision comme venant de l'outil, pas de l'Excel (OKR-3, E07-REQ-21).

**Flux alternatifs.**
- **Prévision non annoncée.** Le PO affine une Prévision qu'il n'a jamais exportée (brouillon local seul) : la prévision initiale est celle du brouillon au début de l'affinage (E07-REQ-01) [ASSUMPTION: possible sans réimport ; UJ-4 part d'un réimport].
- **Fichier d'avant E07.** Le JSON réimporté est en v5 ou plus ancien : l'outil le convertit, sans prévision initiale ; l'affinage commence comme ci-dessus (E07-REQ-16). Ce qu'il faut montrer de plus attend le PO (E07-OQ-4).
- **Deuxième affinage.** Trois sprints plus tard, le PO réimporte le JSON affiné et recommence. Quelle prévision sert d'initiale attend le PO (E07-OQ-5).
- **Cible entièrement livrée.** Toutes les US de la cible sont réalisées : l'outil le dit, au lieu d'une prévision (E07-REQ-06).

```mermaid
flowchart LR
  A[Réimport du JSON annoncé] --> B{Prévision initiale<br>déjà présente ?}
  B -- non --> C[Premier marquage d'US<br>ou premier sprint ajouté :<br>copie entière gardée comme initiale]
  B -- oui --> D[Initiale gardée telle quelle<br>ou remplacée : E07-OQ-5]
  C --> E[Nouvelle prévision<br>sur le reste à faire]
  D --> E
  E --> F[Comparaison à l'écran]
  F --> G[Export JSON v6 et PDF]
```

## Rules, edge cases and failure modes

| Cas | Ce que fait l'outil | REQ |
|---|---|---|
| Le PO marque une US réalisée | Marque visible sur la ligne ; points retirés du reste à faire de la cible. Affichage (barrée ou sortie) : E07-OQ-2 | E07-REQ-04, E07-REQ-05 |
| Le PO démarque une US réalisée par erreur | Attend le PO (E07-OQ-2) | E07-REQ-05 |
| US livrée en partie | Attend le PO (E07-OQ-2) | E07-REQ-05 |
| Deux US portent le même titre | La marque vaut pour la ligne cochée, pas pour le titre | E07-REQ-04 |
| US marquée hors de la cible | Marque gardée ; reste à faire de la cible inchangé [ASSUMPTION] | E07-REQ-05 |
| Toutes les US de la cible sont réalisées | Message « cible livrée » à la place de la nouvelle prévision [ASSUMPTION] | E07-REQ-06 |
| Vélocité ajoutée invalide (vide, négative, texte) | Donnée en cause et raison affichées, avant tout calcul (INV-11) | E07-REQ-09 |
| Sprints finis ajoutés | À la fin de l'historique ; les anciens restent | E07-REQ-07, E07-REQ-08 |
| Comptage des sprints entre les deux prévisions, échéance | Attend le PO (E07-OQ-1) | E07-REQ-12, E07-REQ-13 |
| Run (début, fin) et sprint du changement d'équipe, à mi-projet | Dépendent du comptage des sprints (E07-OQ-1) | E07-REQ-12 |
| Le PO change la cible, ou une US de la cible, après le début de l'affinage | Attend le PO (E07-OQ-4) | E07-REQ-18 |
| JSON v1 à v5 réimporté | Converti en v6 sans prévision initiale (INV-10) ; le reste attend le PO (E07-OQ-4) | E07-REQ-16 |
| Prévision initiale abîmée dans le JSON | Tout le fichier refusé, avec la raison (INV-9) | E07-REQ-17 |
| Deuxième affinage d'un JSON déjà affiné | Attend le PO (E07-OQ-5) | E07-REQ-01 |
| Le PO rouvre l'outil en cours d'affinage | Le brouillon local redonne la prévision initiale avec le reste (AD-2) | E07-REQ-23 |
| Une valeur par défaut du modèle change dans une version future de l'outil | La prévision initiale se rejoue avec ses propres paramètres ; tout écart aux valeurs par défaut est signalé (INV-5) | E07-REQ-02, E07-REQ-22 |

```mermaid
stateDiagram-v2
  [*] --> SansInitiale : Prévision neuve ou JSON v1 à v5
  SansInitiale --> EnAffinage : premier marquage d'US ou premier sprint fini ajouté
  EnAffinage --> EnAffinage : marquages, sprints ajoutés, relance
  EnAffinage --> [*] : export JSON v6 (initiale comprise)
  note right of EnAffinage : prévision initiale figée et rejouable
```

## Requirements

Les clauses suivent les patrons EARS du PRD parent (« doit » pour *shall*). Une clause **bloquée** dépend d'une question ouverte : la question donne les options, le PO choisit, puis la clause est complétée.

**Garder la prévision initiale**
- **E07-REQ-01 — Copie à l'affinage :** WHEN le PO marque la première US réalisée ou ajoute le premier sprint fini d'une Prévision sans prévision initiale, l'outil doit garder une copie entière de cette Prévision comme prévision initiale. Bloquée en partie par E07-OQ-5.
- **E07-REQ-02 — Initiale rejouable :** L'outil doit calculer le Résultat de la prévision initiale à partir de ses propres saisies, de sa graine et de ses paramètres.
- **E07-REQ-03 — Initiale figée :** WHILE une Prévision a une prévision initiale, l'outil doit refuser toute modification des saisies de la prévision initiale.

**Marquer le réalisé**
- **E07-REQ-04 — Marquer une US :** WHEN le PO marque une ligne du backlog comme réalisée, l'outil doit afficher la marque sur cette ligne seulement.
- **E07-REQ-05 — Reste à faire :** WHEN le PO marque une US de la cible comme réalisée, l'outil doit retirer les points de cette US du reste à faire de la cible. **Bloquée par E07-OQ-2** (affichage, démarquage, US partielle).
- **E07-REQ-06 — Cible livrée :** IF toutes les US de la cible sont réalisées, THEN l'outil doit afficher « cible livrée » à la place de la nouvelle prévision. [ASSUMPTION]
- **E07-REQ-07 — Sprints finis ajoutés :** WHEN le PO ajoute la vélocité d'un sprint fini, l'outil doit l'ajouter à la fin de l'historique de vélocité.
- **E07-REQ-08 — Historique complet :** L'outil doit garder dans l'historique de vélocité les sprints de la prévision initiale et tous les sprints finis ajoutés.
- **E07-REQ-09 — Vélocité invalide :** IF une vélocité de sprint fini est invalide, THEN l'outil doit afficher cette vélocité et la raison avant tout calcul (INV-11).

**Comparer**
- **E07-REQ-10 — Nouvelle prévision :** WHEN le PO marque une US ou ajoute un sprint fini, l'outil doit recalculer la nouvelle prévision sur le reste à faire de la cible.
- **E07-REQ-11 — À côté de l'initiale :** WHILE une Prévision a une prévision initiale, l'outil doit afficher la nouvelle prévision à côté de la prévision initiale. **Bloquée par E07-OQ-3** (méthodes et forme).
- **E07-REQ-12 — Même unité de sprints :** L'outil doit exprimer les sprints de la prévision initiale et de la nouvelle prévision dans la même unité. **Bloquée par E07-OQ-1** (depuis le début du projet ou sprints restants).
- **E07-REQ-13 — Échéance en cours de projet :** WHILE une Prévision a une prévision initiale, l'outil doit calculer les chances de tenir l'échéance selon la règle choisie en E07-OQ-1. **Bloquée par E07-OQ-1.**

**Exporter, réimporter, convertir**
- **E07-REQ-14 — Réimport à l'identique :** WHEN le PO réimporte un JSON qui contient une prévision initiale, l'outil doit redonner le Résultat de la prévision initiale à l'identique (INV-7).
- **E07-REQ-15 — Initiale dans le JSON :** L'export JSON doit contenir la prévision initiale entière : saisies, graine et paramètres (INV-8).
- **E07-REQ-16 — Ancien fichier :** WHEN le PO importe un JSON v1 à v5, l'outil doit le convertir au format courant sans prévision initiale (INV-10). Le reste du cas est **bloqué par E07-OQ-4**.
- **E07-REQ-17 — Initiale abîmée :** IF la prévision initiale d'un JSON est abîmée, THEN l'outil doit refuser tout le fichier et afficher la raison (INV-9).
- **E07-REQ-18 — Cible changée :** IF le PO change la cible après le début de l'affinage, THEN l'outil doit appliquer la règle choisie en E07-OQ-4. **Bloquée par E07-OQ-4.**
- **E07-REQ-19 — Comparaison dans le PDF :** WHILE une Prévision a une prévision initiale, l'export PDF doit montrer la nouvelle prévision et la prévision initiale. **Bloquée par E07-OQ-3** (contenu).
- **E07-REQ-20 (OKR-2) — Annonce datée :** L'écran et l'export PDF doivent montrer le P50, le P85 et la date d'export de la prévision initiale.
- **E07-REQ-21 (OKR-3) — Une seule source en revue :** L'export PDF d'une Prévision affinée doit présenter la nouvelle prévision et la prévision initiale sur la même page. [ASSUMPTION: une page suffit à présenter l'écart sans Excel]
- **E07-REQ-22 — Paramètres de l'initiale signalés :** IF un paramètre de la prévision initiale diffère de sa valeur par défaut, THEN l'écran et chaque export doivent signaler ce paramètre (INV-5).
- **E07-REQ-23 — Brouillon :** WHEN le PO rouvre l'outil en cours d'affinage, l'outil doit restituer la prévision initiale avec le brouillon local.
- **E07-REQ-24 — Date d'export remise à zéro :** WHEN le PO change pour la première fois une Prévision réimportée, l'outil doit effacer la date d'export de la nouvelle prévision.

## Instrumentation

L'outil ne collecte aucune donnée d'usage (INV-12, OKR-3 du parent). Les mesures se font hors de l'outil, à partir de ce qu'il exporte.

| OKR | Ce qui le prouve | Où on le lit | Qui | REQ |
|---|---|---|---|---|
| Écart au P50 (OKR-2) | P50 et date de la prévision initiale, à côté du sprint de livraison réel | PDF et JSON de la Prévision affinée, à la revue trimestrielle | Direction de programme | E07-REQ-20 |
| Remplacement de l'Excel (OKR-3) | Prévisions affinées présentées depuis le PDF de l'outil, équipe par équipe | Revue trimestrielle | Direction de programme | E07-REQ-21 |

## Seams

| Autre côté | Ce qu'E07 en attend ou lui donne | Propriétaire | Si absent |
|---|---|---|---|
| E05 — Exporter et réimporter | Réimport du JSON, brouillon local, export PDF dessiné par jsPDF (AD-12) ; E07 y ajoute la prévision initiale et la comparaison | E05 (livré) | E07 ne démarre pas : UJ-4 commence par le réimport |
| E03 — Run et sprint reviews | Run interpolé selon l'avancement, feedback par sprint review ; à mi-projet, l'avancement dépend du comptage des sprints (E07-OQ-1) | E03 (livré) | — |
| E04 — Évolution de l'équipe | Sprint du changement d'équipe ; à mi-projet, à recompter selon E07-OQ-1 | E04 (livré) | — |
| E02 — Comparaison avec Gauss | Gauss dans la comparaison ou non (E07-OQ-3) ; INV-2 inchangé | E02 (livré) | — |
| Winston — `arch-epic` E07 | Format Prévision v6 : place de la prévision initiale, graine de la nouvelle prévision, conversion v5 → v6, brouillon (AD-2, AD-5, AD-11) ; décision différée « Comment E07 garde la prévision initiale » de l'architecture | Winston | Pas de story sans le format v6 |
| Sally — `ux-epic` E07 | Marquage des US dans le tableau du backlog (emplacement réservé, [EXPERIENCE.md](../../../ux-system-prevision-de-livraison/EXPERIENCE.md)), forme de la comparaison, page PDF | Sally | Forme de E07-REQ-11 et E07-REQ-19 non fixée |

## Changes to the parent

Exécution sans le PO : rien n'est modifié dans le PRD parent ni dans l'architecture. Écarts à reporter :

- **PRD parent, « Shared nouns »** : ajouter **Prévision initiale** — la Prévision gardée entière au début de l'affinage, rejouable, comparée à la nouvelle prévision (décision du PO du 2026-12-14). À appliquer par John avec le PO.
- **PRD parent, « Shared nouns », Échéance** (« nombre de sprints disponibles ») : sa définition peut changer selon E07-OQ-1.
- **PRD parent, « Shared nouns », Résultat** (« calculé, jamais stocké ») : inchangé ; la décision du 2026-12-14 garde les saisies de la prévision initiale, pas son Résultat.
- **Architecture, « Explicitly deferred decisions »** : la ligne « Comment E07 garde la prévision initiale » est tranchée côté produit (copie entière et rejouable) ; Winston la ferme dans son `arch-epic` et note le format v6 au Contract index (AD-5).
- **Ticket de l'epic** : la note « Open question » confiée à John le 2026-12-14 est reprise ici (E07-OQ-1 à E07-OQ-4) ; Sofia la synchronise en affinant l'epic.
- Aucun autre epic touché : E06 n'en dépend pas.

## Chunky story slice map

| Story | Résultat vérifiable | Parcours |
|---|---|---|
| **S1 — Le PO marque le réalisé et la prévision initiale est gardée** | Depuis un JSON réimporté, le PO marque les US réalisées et ajoute les sprints finis ; la nouvelle prévision porte sur le reste à faire ; le JSON v6 réexporté puis réimporté redonne la prévision initiale et la nouvelle à l'identique ; un JSON v5 s'ouvre converti | E07-UJ-1 (étapes 1 à 3, 6 pour le JSON) |
| **S2 — Le PO compare la nouvelle prévision à l'initiale** | À l'écran, les deux prévisions côte à côte dans la même unité de sprints, avec échéance, cible livrée et cible changée traitées | E07-UJ-1 (étapes 4 et 5) |
| **S3 — La comparaison part dans le PDF** | Le PDF montre les deux prévisions et la date de l'annonce | E07-UJ-1 (étape 6), E07-UJ-2 |

S2 et S3 attendent les réponses du PO (E07-OQ-1 à E07-OQ-4) et le format v6 de Winston ; S1 attend E07-OQ-2 et le format v6.

**Matrice de couverture (100 %)**

| Élément | Story |
|---|---|
| E07-REQ-01, 02, 03 | S1 |
| E07-REQ-04, 05, 07, 08, 09, 10 | S1 |
| E07-REQ-14, 15, 16, 17, 22, 23, 24 | S1 |
| E07-REQ-06, 11, 12, 13, 18 | S2 |
| E07-REQ-19, 21 (OKR-3) | S3 |
| E07-REQ-20 (OKR-2) | S2 (écran), S3 (PDF) |
| INV-1 | S2, S3 |
| INV-2 | S2 |
| INV-5 | S1 |
| INV-7, INV-8, INV-9, INV-10 | S1 |
| INV-11 | S1 |

Aucun élément non couvert.

## Open questions

À trancher par le PO avant l'affinage de l'epic par Sofia. Les options sont listées sans choix.

| ID | Question | Options à départager | Qui | Pour quand | Bloque |
|---|---|---|---|---|---|
| **E07-OQ-1 — Comptage des sprints et échéance** | Exemple : P85 annoncé à 8 sprints ; après 3 sprints finis, la nouvelle prévision donne 5 sprints restants. Comment compter ? Que devient l'échéance ? | (A) Depuis le début du projet : on compare 8 à 3 + 5 ; l'échéance reste celle de l'annonce. (B) En sprints restants : on compare 8 − 3 = 5 à 5 ; l'échéance diminue des sprints finis. (C) Afficher les deux. Conséquence : le même choix fixe où en sont le run (interpolé selon l'avancement) et le sprint du changement d'équipe | Le PO | Avant S2 | E07-REQ-12, E07-REQ-13 |
| **E07-OQ-2 — Devenir d'une US réalisée** | Une US réalisée sort-elle de la cible et des points restants, ou reste-t-elle visible, barrée ? Peut-on la démarquer ? Une US livrée en partie compte-t-elle ? | Affichage : (A) sortie du tableau, (B) barrée dans le tableau. Démarquage : oui ou non. US partielle : (A) ne compte pas tant qu'elle n'est pas finie, (B) le PO saisit les points restants | Le PO | Avant S1 | E07-REQ-05 |
| **E07-OQ-3 — Contenu de la comparaison** | Monte Carlo seul ou aussi Gauss ? Présentée côte à côte, en écart ou en graphique ? Que met-on dans le PDF ? | Méthodes : (A) Monte Carlo seul, (B) Monte Carlo et Gauss. Forme : côte à côte, écart en sprints, deux distributions sur un graphique. PDF : la même chose qu'à l'écran, ou un résumé | Le PO, puis Sally pour la forme | Avant S2 | E07-REQ-11, E07-REQ-19 |
| **E07-OQ-4 — Cas limites** | (1) Le JSON réimporté vient d'une version antérieure du format (v5 ou avant). (2) La cible a changé entre la prévision initiale et la nouvelle | (1) Ouvrir sans rien de plus, ou signaler que la prévision initiale vient d'une ancienne version. (2) Interdire de changer la cible pendant l'affinage ; l'accepter et signaler l'écart de cible à côté de la comparaison ; ou repartir d'une nouvelle prévision initiale | Le PO | Avant S1 pour (1), avant S2 pour (2) | E07-REQ-16, E07-REQ-18 |
| **E07-OQ-5 — Quelle prévision reste l'initiale** | Au deuxième affinage d'un JSON déjà affiné, la prévision initiale reste-t-elle celle de la première annonce, ou devient-elle la dernière prévision exportée ? Le PO peut-il réannoncer, c'est-à-dire remplacer l'initiale ? | (A) Toujours la première annonce. (B) La dernière prévision exportée. (C) La première, avec une action « réannoncer » qui la remplace | Le PO | Avant S1 | E07-REQ-01 |

**Pour d'autres epics ou rôles**
- Winston (`arch-epic` E07) : détail du format Prévision v6, graine de la nouvelle prévision, conversion v5 → v6.
- Sally (`ux-epic` E07) : forme du marquage dans le tableau et de la comparaison, page PDF.

## Assumptions

Inférences faites sans le PO, à confirmer :
- Bandes visées : OKR-2 et OKR-3 au niveau Bon (Context).
- L'affinage commence au premier marquage d'US ou au premier sprint fini ajouté, avec ou sans réimport préalable (E07-REQ-01, flux « Prévision non annoncée »).
- Une US marquée hors de la cible ne change pas le reste à faire de la cible (Rules).
- Quand toute la cible est réalisée, l'outil affiche « cible livrée » au lieu d'une prévision (E07-REQ-06).
- La date d'export de la nouvelle prévision s'efface au premier changement, comme le demande l'action D2 de la [rétrospective E05](../../epic-export-reimport/epic-export-reimport-retrospective.md) ; celle de la prévision initiale reste (E07-REQ-24).
- Une seule page de PDF suffit à présenter l'écart sans Excel (E07-REQ-21).
