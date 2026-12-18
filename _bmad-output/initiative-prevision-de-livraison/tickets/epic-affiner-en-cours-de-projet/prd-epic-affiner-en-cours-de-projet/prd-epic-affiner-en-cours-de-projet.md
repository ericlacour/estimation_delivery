---
title: "PRD d'epic — Affiner une prévision en cours de projet (E07)"
template: prd-epic
label: "Epic PRD"
version: 1.2.0
status: final
created: "2026-12-14"
updated: "2026-12-15"
parent: _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md
covers: [E07, CAP-7]
okrs: [OKR-2, OKR-3]
invariants: [INV-1, INV-2, INV-5, INV-7, INV-8, INV-9, INV-10, INV-11]
sources: [_bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/initiative-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/epic-export-reimport-retrospective.md, contract/forecast.schema.json, frontend/src/app/engine/monte-carlo.ts, frontend/src/app/backlog-import/velocity-parser.ts, AGENTS.md]
---

# PRD d'epic — Affiner une prévision en cours de projet (E07)

## Table of Contents

- [Context](#context) — objectif, OKR visés, invariants hérités, décisions du PO, hors périmètre
- [Journeys and flows](#journeys-and-flows) — affiner à mi-projet, réannoncer, présenter l'écart en revue
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes) — US réalisée, échéance, cible changée, ancien fichier
- [Requirements](#requirements) — E07-REQ-01 à E07-REQ-37
- [Instrumentation](#instrumentation) — comment OKR-2 et OKR-3 se lisent
- [Seams](#seams) — E05, E03, E04, E02, Winston, Sally
- [Changes to the parent](#changes-to-the-parent) — écarts à reporter au PRD et à l'architecture
- [Chunky story slice map](#chunky-story-slice-map) — trois stories, matrice de couverture
- [Open questions](#open-questions) — E07-OQ-1 à OQ-6 tranchées
- [Assumptions](#assumptions) — hypothèses confirmées, une restante

## Context

Parent : [PRD de l'initiative « Prévision de livraison »](../../../prd-prevision-de-livraison/prd-prevision-de-livraison.md), epic E07 de l'[Epic map](../../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#epic-map), parcours UJ-4 ([Journeys](../../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#journeys)). Ticket : [epic-affiner-en-cours-de-projet.md](../epic-affiner-en-cours-de-projet.md).

**Objectif.** En cours de projet, le PO sait si le délai annoncé tient toujours : il part du JSON de la prévision annoncée, marque les US réalisées, ajoute la vélocité des sprints finis et voit la nouvelle prévision à côté de la prévision initiale.

**Capacité.** CAP-7 — Suivi en cours de projet.

**OKR visés.**
- Écart au P50 (OKR-2 → Bon : ≤ 1 sprint).
- Remplacement de l'Excel (OKR-3 → Bon : 100 % des prévisions présentées viennent de l'outil).

**Invariants hérités** (texte dans le [PRD parent](../../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#invariants)) :
- Jamais une date sans probabilité (INV-1) : vaut pour la prévision initiale comme pour la nouvelle.
- Gauss sans aléas (INV-2) : la comparaison n'y change rien.
- Paramètre modifié signalé (INV-5) : vaut aussi pour les paramètres gardés avec la prévision initiale.
- Prévision rejouable (INV-7) et aller-retour sans perte (INV-8) : s'étendent à la prévision initiale.
- Format versionné (INV-9) et conversion des anciennes versions (INV-10) : le format Prévision passe en v6.
- Aucune erreur avalée (INV-11) : vaut pour la vélocité des sprints finis ajoutés.

**Décisions du PO (2026-12-14).**
- La prévision initiale est gardée entière dans le JSON et reste rejouable (saisies, graine et paramètres), pas seulement ses résultats. Conséquence : format Prévision v6, avec conversion depuis la v5 ; le détail du format revient à Winston (`arch-epic`). Écartée : ne garder que les résultats.
- L'historique de vélocité garde tous les sprints, anciens et nouveaux (ticket, « Done when »).
- **Sprints comptés depuis l'annonce (E07-OQ-1).** La nouvelle prévision s'exprime en sprints depuis la prévision initiale : sprints passés + sprints restants. L'outil déduit les sprints passés de l'historique de vélocité (sprints ajoutés depuis la prévision initiale), le PO ne les saisit pas. L'échéance reste celle de l'annonce. L'avancement du run continue depuis l'annonce ; le sprint du changement d'équipe est recalé. Écartées : sprints restants seuls ; les deux unités ; nombre de sprints passés saisi par le PO.
- **US réalisée (E07-OQ-2).** Elle reste dans le tableau, barrée ; le PO peut la démarquer ; une US livrée en partie ne compte pas tant qu'elle n'est pas finie. Écartées : US sortie du tableau ; points partiels saisis.
- **Comparaison (E07-OQ-3).** Monte Carlo seul ; les deux prévisions côte à côte, l'écart en tête ; pas de graphique superposé ; le même contenu dans le PDF, sur une page. Écartées : Monte Carlo et Gauss ; graphique des deux distributions ; résumé PDF différent de l'écran.
- **Cas limites (E07-OQ-4).** Un JSON v1 à v5 s'ouvre sans message de plus. Un changement de cible pendant l'affinage est accepté, et l'écart de cible s'affiche à côté de la comparaison. Écartés : signaler l'ancien format ; interdire le changement de cible ; repartir d'une nouvelle prévision initiale.
- **Sprint fini sans livraison (E07-OQ-6).** Le PO le saisit comme « fini sans livraison » : il compte dans les sprints passés, pas dans l'historique de vélocité. Écartées : vélocité 0 acceptée dans l'historique (Monte Carlo la tirerait pour les sprints à venir) ; ne rien changer.
- **Prévision initiale (E07-OQ-5). Elle reste la première annonce ; une action « Réannoncer » la remplace par la prévision en cours. Écartée : la dernière prévision exportée devient l'initiale.
- E07 passe avant E06 dans l'ordre de livraison.

**Hors périmètre.**
- Plusieurs prévisions initiales comparées en même temps (ticket, « Boundaries ») : une seule initiale à la fois, même avec « Réannoncer ».
- Gauss dans la comparaison, graphique des deux distributions (E07-OQ-3).
- Points partiels d'une US (E07-OQ-2).
- Import du backlog depuis un fichier CSV ou un export Jira (E06, livré après E07).
- Réglages avancés du modèle (PRD parent, « Plus tard »).

## Journeys and flows

Exemple suivi : cible Must de 120 points, P85 annoncé à 8 sprints, échéance de 9 sprints, historique de 6 sprints à l'annonce.

**E07-UJ-1 — Le PO sait, à mi-projet, si son P85 tient encore.**
Le PO de l'équipe a annoncé, trois sprints plus tôt, les Must à 8 sprints au P85. Il a gardé le JSON de cette annonce.
1. Il réimporte le JSON de l'annonce (E05). L'outil redonne la prévision annoncée à l'identique (E07-REQ-14).
2. Il marque les US réalisées dans le tableau du backlog : 5 US, 34 points. Les lignes restent, barrées ; leurs points sortent du reste à faire ; la prévision annoncée devient la prévision initiale (E07-REQ-01, E07-REQ-04, E07-REQ-05).
3. Il ajoute la vélocité des 3 sprints finis : 21, 18, 24. L'historique passe de 6 à 9 sprints ; l'outil affiche « 3 sprints depuis l'annonce » (E07-REQ-07, E07-REQ-08, E07-REQ-25, E07-REQ-26).
4. L'outil calcule la nouvelle prévision sur les 86 points restants, avec le run à 28 % d'avancement et le changement d'équipe recalé (E07-REQ-10, E07-REQ-27, E07-REQ-28).
5. **Valeur.** Le PO lit, l'écart en tête : « P85 : sprint 8 annoncé, sprint 3 + 5 = 8 aujourd'hui, écart 0 ; chances de tenir le sprint 9 : 92 % → 90 % ». Les deux prévisions sont côte à côte, Monte Carlo seul (E07-REQ-11, E07-REQ-12, E07-REQ-13, E07-REQ-29).
6. **Résolution.** Il exporte le JSON (prévision initiale comprise) et le PDF, qui porte la même comparaison sur une page (E07-REQ-15, E07-REQ-19).

**E07-UJ-2 — Le PO réannonce une nouvelle date.**
En revue, la direction de programme accepte un glissement au sprint 10.
1. Le PO clique « Réannoncer ». L'outil remplace la prévision initiale par la prévision en cours, après confirmation (E07-REQ-32, E07-REQ-33).
2. Les prochains affinages se comparent à cette nouvelle annonce ; l'ancienne n'est plus gardée (hors périmètre : une seule initiale).

**E07-UJ-3 — La direction de programme voit l'écart à l'annonce dans le PDF.**
À la revue trimestrielle, la direction de programme reçoit le PDF de la nouvelle prévision.
1. Elle lit, sur la même page, la nouvelle prévision, la prévision initiale avec sa date d'export, l'écart et, s'il y en a un, l'écart de cible (E07-REQ-19, E07-REQ-20, E07-REQ-30).
2. Elle compare le P50 initial au sprint de livraison réel quand la cible est livrée, hors de l'outil (OKR-2).
3. Elle compte cette prévision comme venant de l'outil, pas de l'Excel (OKR-3, E07-REQ-21).

**Flux alternatifs.**
- **Prévision non annoncée.** Le PO affine une Prévision qu'il n'a jamais exportée (brouillon local seul) : la prévision initiale est celle du brouillon au début de l'affinage (E07-REQ-01).
- **Fichier d'avant E07.** Le JSON réimporté est en v5 ou plus ancien : l'outil le convertit sans message de plus ; il devient la prévision initiale au premier marquage (E07-REQ-16).
- **Deuxième affinage.** Le PO réimporte le JSON affiné : la prévision initiale reste la première annonce, ou la dernière réannonce (E07-REQ-31).
- **Cible changée.** Un Must est ajouté en sprint review : la comparaison montre « cible : 120 → 128 points, +1 US » à côté de l'écart (E07-REQ-18, E07-REQ-30).
- **Cible entièrement livrée.** Toutes les US de la cible sont réalisées : l'outil le dit, au lieu d'une prévision (E07-REQ-06).

```mermaid
flowchart LR
  A[Réimport du JSON annoncé] --> B{Prévision initiale<br>déjà présente ?}
  B -- non --> C[Premier marquage d'US<br>ou premier sprint ajouté :<br>copie entière gardée comme initiale]
  B -- oui --> D[Initiale gardée telle quelle]
  C --> E[Nouvelle prévision : sprints passés<br>déduits + sprints restants]
  D --> E
  E --> F[Comparaison côte à côte,<br>écart en tête]
  F --> G[Export JSON v6 et PDF]
  F -- Réannoncer --> C
```

## Rules, edge cases and failure modes

| Cas | Ce que fait l'outil | REQ |
|---|---|---|
| Le PO marque une US réalisée | Ligne gardée, barrée ; points retirés du reste à faire de la cible | E07-REQ-04, E07-REQ-05 |
| Le PO démarque une US réalisée | Ligne redevient normale ; points rendus au reste à faire | E07-REQ-34 |
| US livrée en partie | Ne compte pas : le PO ne la marque qu'une fois finie | E07-REQ-05 |
| Deux US portent le même titre | La marque vaut pour la ligne cochée, pas pour le titre | E07-REQ-04 |
| US marquée hors de la cible | Marque gardée ; reste à faire de la cible inchangé ; ses points comptent dans la vélocité du sprint, et le bandeau affiche les points faits hors cible depuis l'annonce (décision du PO du 2026-12-15) | E07-REQ-05, E07-REQ-37 |
| Toutes les US de la cible sont réalisées | Message « cible livrée » à la place de la nouvelle prévision | E07-REQ-06 |
| Vélocité ajoutée invalide (vide, négative, texte) | Donnée en cause et raison affichées, avant tout calcul (INV-11) | E07-REQ-09 |
| Sprint fini sans rien de livré | Le PO le saisit comme « fini sans livraison » : compté dans les sprints passés, absent de l'historique de vélocité ; la vélocité 0 reste refusée | E07-REQ-25, E07-REQ-35 |
| Sprints passés | Déduits : sprints ajoutés à l'historique depuis la prévision initiale, plus les sprints finis sans livraison ; affichés pour que le PO les vérifie | E07-REQ-25, E07-REQ-26 |
| Run à mi-projet | Avancement compté avec les points déjà réalisés de la cible, pas remis à zéro | E07-REQ-27 |
| Changement d'équipe prévu au sprint 5, 3 sprints passés | Appliqué au 2e sprint de la nouvelle prévision | E07-REQ-28 |
| Changement d'équipe déjà passé | La nouvelle prévision part de l'équipe d'après le changement, avec la montée en compétence restante (détail du calcul : Winston) | E07-REQ-28 |
| Prévision au-delà de l'échéance de un ou deux sprints (cas fréquent) | Rien de plus : les chances baissent et l'écart de P85 le montre | E07-REQ-13, E07-REQ-29 |
| Sprints passés ≥ échéance, cible non livrée | Les chances sont remplacées par « échéance passée depuis N sprints » ; la comparaison continue en sprints depuis l'annonce | E07-REQ-36 |
| Le PO change la cible, ou une US de la cible, pendant l'affinage | Accepté ; écart de cible affiché à côté de la comparaison | E07-REQ-18, E07-REQ-30 |
| JSON v1 à v5 réimporté | Converti en v6 sans prévision initiale, sans message de plus (INV-10) | E07-REQ-16 |
| Prévision initiale abîmée dans le JSON | Tout le fichier refusé, avec la raison (INV-9) | E07-REQ-17 |
| Deuxième affinage d'un JSON déjà affiné | Prévision initiale inchangée : première annonce ou dernière réannonce | E07-REQ-31 |
| « Réannoncer » | Après confirmation, la prévision en cours remplace la prévision initiale | E07-REQ-32, E07-REQ-33 |
| Le PO rouvre l'outil en cours d'affinage | Le brouillon local redonne la prévision initiale avec le reste (AD-2) | E07-REQ-23 |
| Une valeur par défaut du modèle change dans une version future de l'outil | La prévision initiale se rejoue avec ses propres paramètres ; tout écart aux valeurs par défaut est signalé (INV-5) | E07-REQ-02, E07-REQ-22 |

```mermaid
stateDiagram-v2
  [*] --> SansInitiale : Prévision neuve ou JSON v1 à v5
  SansInitiale --> EnAffinage : premier marquage d'US ou premier sprint fini ajouté
  EnAffinage --> EnAffinage : marquages, démarquages, sprints ajoutés, cible changée
  EnAffinage --> EnAffinage : Réannoncer (la prévision en cours devient l'initiale)
  EnAffinage --> [*] : export JSON v6 (initiale comprise)
  note right of EnAffinage : une seule prévision initiale, figée et rejouable
```

## Requirements

Les clauses suivent les patrons EARS du PRD parent (« doit » pour *shall*).

**Garder la prévision initiale**
- **E07-REQ-01 — Copie à l'affinage :** WHEN le PO marque la première US réalisée ou ajoute le premier sprint fini d'une Prévision sans prévision initiale, l'outil doit garder une copie entière de cette Prévision comme prévision initiale.
- **E07-REQ-02 — Initiale rejouable :** L'outil doit calculer le Résultat de la prévision initiale à partir de ses propres saisies, de sa graine et de ses paramètres.
- **E07-REQ-03 — Initiale figée :** WHILE une Prévision a une prévision initiale, l'outil doit refuser toute modification des saisies de la prévision initiale.
- **E07-REQ-31 — Initiale gardée :** WHEN le PO réimporte un JSON qui contient une prévision initiale, l'outil doit garder cette prévision initiale sans la remplacer.
- **E07-REQ-32 — Réannoncer :** WHEN le PO confirme « Réannoncer », l'outil doit remplacer la prévision initiale par une copie entière de la Prévision en cours.
- **E07-REQ-33 — Confirmation :** WHEN le PO clique « Réannoncer », l'outil doit demander une confirmation qui dit que la prévision initiale actuelle sera perdue.

**Marquer le réalisé**
- **E07-REQ-04 — Marquer une US :** WHEN le PO marque une ligne du backlog comme réalisée, l'outil doit afficher cette ligne barrée, à sa place dans le tableau.
- **E07-REQ-05 — Reste à faire :** WHEN le PO marque une US de la cible comme réalisée, l'outil doit retirer tous les points de cette US du reste à faire de la cible.
- **E07-REQ-34 — Démarquer :** WHEN le PO démarque une US réalisée, l'outil doit rendre les points de cette US au reste à faire de la cible.
- **E07-REQ-06 — Cible livrée :** IF toutes les US de la cible sont réalisées, THEN l'outil doit afficher « cible livrée » à la place de la nouvelle prévision.
- **E07-REQ-07 — Sprints finis ajoutés :** WHEN le PO ajoute la vélocité d'un sprint fini, l'outil doit l'ajouter à la fin de l'historique de vélocité.
- **E07-REQ-08 — Historique complet :** L'outil doit garder dans l'historique de vélocité les sprints de la prévision initiale et tous les sprints finis ajoutés.
- **E07-REQ-09 — Vélocité invalide :** IF une vélocité de sprint fini est invalide, THEN l'outil doit afficher cette vélocité et la raison avant tout calcul (INV-11).
- **E07-REQ-25 — Sprints passés déduits :** L'outil doit compter comme sprints passés les sprints ajoutés après la prévision initiale, y compris les sprints finis sans livraison.
- **E07-REQ-35 — Sprint fini sans livraison :** WHEN le PO ajoute un sprint fini sans livraison, l'outil doit le compter dans les sprints passés sans l'ajouter à l'historique de vélocité.
- **E07-REQ-26 — Sprints passés affichés :** WHILE une Prévision a une prévision initiale, l'outil doit afficher le nombre de sprints passés depuis l'annonce.

**Calculer la nouvelle prévision**
- **E07-REQ-10 — Nouvelle prévision :** WHEN le PO marque, démarque une US ou ajoute un sprint fini, l'outil doit recalculer la nouvelle prévision sur le reste à faire de la cible.
- **E07-REQ-12 — Sprints depuis l'annonce :** L'outil doit exprimer la nouvelle prévision en sprints depuis l'annonce : sprints passés plus sprints restants.
- **E07-REQ-13 — Échéance de l'annonce :** WHILE une Prévision a une prévision initiale, l'outil doit calculer les chances de livrer la cible avant l'échéance comptée depuis l'annonce.
- **E07-REQ-36 — Échéance passée :** IF les sprints passés atteignent l'échéance avant la livraison de la cible, THEN l'outil doit afficher « échéance passée depuis N sprints » à la place des chances.
- **E07-REQ-27 — Run à mi-projet :** L'outil doit compter les points déjà réalisés de la cible dans l'avancement qui règle le run de la nouvelle prévision.
- **E07-REQ-28 — Changement d'équipe recalé :** L'outil doit placer le changement d'équipe au sprint prévu par la prévision initiale, moins les sprints passés.

**Comparer**
- **E07-REQ-11 — Côte à côte :** WHILE une Prévision a une prévision initiale, l'outil doit afficher le P50, le P85 et les chances Monte Carlo des deux prévisions côte à côte.
- **E07-REQ-29 — Écart en tête :** WHILE une Prévision a une prévision initiale, l'outil doit afficher au-dessus de la comparaison l'écart de P85 en sprints et l'écart de chances.
- **E07-REQ-37 — Travail hors cible :** WHILE des US hors de la cible sont marquées réalisées, l'écran doit afficher la somme de leurs points depuis l'annonce.
- **E07-REQ-30 — Écart de cible :** IF la cible de la nouvelle prévision diffère de celle de la prévision initiale, THEN l'outil doit afficher l'écart de points et d'US à côté de la comparaison.
- **E07-REQ-18 — Cible changée acceptée :** WHILE une Prévision a une prévision initiale, l'outil doit accepter un changement de la cible ou des US de la cible.

**Exporter, réimporter, convertir**
- **E07-REQ-14 — Réimport à l'identique :** WHEN le PO réimporte un JSON qui contient une prévision initiale, l'outil doit redonner le Résultat de la prévision initiale à l'identique (INV-7).
- **E07-REQ-15 — Initiale dans le JSON :** L'export JSON doit contenir la prévision initiale entière : saisies, graine et paramètres (INV-8).
- **E07-REQ-16 — Ancien fichier :** WHEN le PO importe un JSON v1 à v5, l'outil doit le convertir au format courant sans prévision initiale (INV-10).
- **E07-REQ-17 — Initiale abîmée :** IF la prévision initiale d'un JSON est abîmée, THEN l'outil doit refuser tout le fichier et afficher la raison (INV-9).
- **E07-REQ-19 — Comparaison dans le PDF :** WHILE une Prévision a une prévision initiale, l'export PDF doit montrer la même comparaison qu'à l'écran, sur une page.
- **E07-REQ-20 (OKR-2) — Annonce datée :** L'écran et l'export PDF doivent montrer le P50, le P85 et la date d'export de la prévision initiale.
- **E07-REQ-21 (OKR-3) — Une seule source en revue :** L'export PDF d'une Prévision affinée doit présenter la nouvelle prévision et la prévision initiale sur la même page.
- **E07-REQ-22 — Paramètres de l'initiale signalés :** IF un paramètre de la prévision initiale diffère de sa valeur par défaut, THEN l'écran et chaque export doivent signaler ce paramètre (INV-5).
- **E07-REQ-23 — Brouillon :** WHEN le PO rouvre l'outil en cours d'affinage, l'outil doit restituer la prévision initiale avec le brouillon local.
- **E07-REQ-24 — Date d'export remise à zéro :** WHEN le PO change pour la première fois une Prévision réimportée, l'outil doit effacer la date d'export de la nouvelle prévision. Nommer un sprint ne l'efface pas (2026-12-17).

## Instrumentation

L'outil ne collecte aucune donnée d'usage (INV-12, OKR-3 du parent). Les mesures se font hors de l'outil, à partir de ce qu'il exporte.

| OKR | Ce qui le prouve | Où on le lit | Qui | REQ |
|---|---|---|---|---|
| Écart au P50 (OKR-2) | P50 et date de la prévision initiale, à côté du sprint de livraison réel | PDF et JSON de la Prévision affinée, à la revue trimestrielle | Direction de programme | E07-REQ-20 |
| Remplacement de l'Excel (OKR-3) | Prévisions affinées présentées depuis le PDF de l'outil, équipe par équipe | Revue trimestrielle | Direction de programme | E07-REQ-21 |

« Réannoncer » remplace la date de référence d'OKR-2 : la direction de programme mesure l'écart à la dernière annonce faite en revue.

## Seams

| Autre côté | Ce qu'E07 en attend ou lui donne | Propriétaire | Si absent |
|---|---|---|---|
| E05 — Exporter et réimporter | Réimport du JSON, brouillon local, export PDF dessiné par jsPDF (AD-12) ; E07 y ajoute la prévision initiale et la comparaison | E05 (livré) | E07 ne démarre pas : UJ-4 commence par le réimport |
| E03 — Run et sprint reviews | Run interpolé selon l'avancement ; E07 fait compter les points déjà réalisés dans cet avancement (E07-REQ-27) | E03 (livré) | — |
| E04 — Évolution de l'équipe | Sprint du changement d'équipe ; E07 le recale selon les sprints passés (E07-REQ-28) | E04 (livré) | — |
| E02 — Comparaison avec Gauss | Gauss reste affiché pour la nouvelle prévision, hors de la comparaison ; INV-2 inchangé | E02 (livré) | — |
| Winston — `arch-epic` E07 | Format Prévision v6 : place de la prévision initiale, repère des sprints ajoutés depuis l'annonce, graine de la nouvelle prévision, conversion v5 → v6, brouillon (AD-2, AD-5, AD-11) ; calcul du run et du changement d'équipe à mi-projet ; décision différée « Comment E07 garde la prévision initiale » | Winston | Pas de story sans le format v6 |
| Sally — `ux-epic` E07 | Marquage barré dans le tableau du backlog (emplacement réservé, [EXPERIENCE.md](../../../ux-system-prevision-de-livraison/EXPERIENCE.md)), comparaison côte à côte avec l'écart en tête, écart de cible, action « Réannoncer » et sa confirmation, page PDF | Sally | Forme de E07-REQ-11, 19, 29, 30, 33 non fixée |

## Changes to the parent

Rien n'est encore modifié dans le PRD parent ni dans l'architecture. Écarts à reporter :

- **PRD parent, « Shared nouns »** : ajouter **Prévision initiale** — la Prévision gardée entière au début de l'affinage, ou à la dernière réannonce, rejouable, comparée à la nouvelle prévision.
- **PRD parent, « Shared nouns », Échéance** (« nombre de sprints disponibles ») : préciser qu'en cours d'affinage, elle se compte depuis l'annonce (E07-OQ-1).
- **PRD parent, « Shared nouns », Résultat** (« calculé, jamais stocké ») : inchangé ; la prévision initiale garde ses saisies, pas son Résultat.
- **Architecture, « Explicitly deferred decisions »** : la ligne « Comment E07 garde la prévision initiale » est tranchée côté produit (copie entière et rejouable, « Réannoncer ») ; Winston la ferme dans son `arch-epic` et note le format v6 au Contract index (AD-5).
- **Ticket de l'epic** : décisions du 2026-12-14 notées dans ses Notes ; Sofia le synchronise en affinant l'epic.
- Aucun autre epic touché : E06 n'en dépend pas.

## Chunky story slice map

| Story | Résultat vérifiable | Parcours |
|---|---|---|
| **S1 — Le PO marque le réalisé et la prévision initiale est gardée** | Depuis un JSON réimporté, le PO marque et démarque les US réalisées (barrées) et ajoute les sprints finis ; l'outil affiche les sprints passés ; la nouvelle prévision porte sur le reste à faire, run et changement d'équipe recalés ; le JSON v6 réexporté puis réimporté redonne les deux prévisions à l'identique ; un JSON v5 s'ouvre converti | E07-UJ-1 (étapes 1 à 4, 6 pour le JSON) |
| **S2 — Le PO compare la nouvelle prévision à l'initiale et peut réannoncer** | À l'écran, les deux prévisions côte à côte en sprints depuis l'annonce, l'écart en tête, l'écart de cible, l'échéance de l'annonce, la cible livrée ; « Réannoncer » remplace l'initiale après confirmation | E07-UJ-1 (étape 5), E07-UJ-2 |
| **S3 — La comparaison part dans le PDF** | Le PDF montre la même comparaison sur une page, avec la date de l'annonce | E07-UJ-1 (étape 6), E07-UJ-3 |

S1 attend le format v6 de Winston ; S2 et S3 attendent aussi la maquette de Sally.

**Matrice de couverture (100 %)**

| Élément | Story |
|---|---|
| E07-REQ-01, 02, 03, 31 | S1 |
| E07-REQ-04, 05, 07, 08, 09, 10, 25, 26, 27, 28, 34, 35 | S1 |
| E07-REQ-14, 15, 16, 17, 22, 23, 24 | S1 |
| E07-REQ-06, 11, 12, 13, 18, 29, 30, 32, 33, 36, 37 | S2 |
| E07-REQ-19, 21 (OKR-3) | S3 |
| E07-REQ-20 (OKR-2) | S2 (écran), S3 (PDF) |
| INV-1 | S2, S3 |
| INV-2 | S2 |
| INV-5 | S1 |
| INV-7, INV-8, INV-9, INV-10 | S1 |
| INV-11 | S1 |

Aucun élément non couvert.

## Open questions

Aucune question ouverte pour le PO.

**Tranchées par le PO le 2026-12-14** (détail dans [Context](#context)) :
- **E07-OQ-1 — Comptage des sprints et échéance** : sprints depuis l'annonce, sprints passés déduits de l'historique, échéance de l'annonce, run qui continue, changement d'équipe recalé.
- **E07-OQ-2 — Devenir d'une US réalisée** : barrée, démarquage permis, US partielle non comptée.
- **E07-OQ-3 — Contenu de la comparaison** : Monte Carlo seul, côte à côte avec l'écart en tête, même contenu dans le PDF, sur une page.
- **E07-OQ-4 — Cas limites** : ancien format ouvert sans message ; cible changée acceptée avec écart de cible affiché.
- **E07-OQ-5 — Quelle prévision reste l'initiale** : la première annonce, remplacée seulement par « Réannoncer ».
- **E07-OQ-6 — Sprint sans rien de livré** : saisi comme « fini sans livraison », compté dans les sprints passés, hors de l'historique de vélocité.

**Pour d'autres rôles**
- Winston (`arch-epic` E07) : format Prévision v6, repère des sprints ajoutés depuis l'annonce et des sprints finis sans livraison, graine de la nouvelle prévision, conversion v5 → v6, calcul du run et du changement d'équipe à mi-projet.
- Sally (`ux-epic` E07) : saisie d'un sprint fini sans livraison, marquage barré, comparaison avec l'écart en tête, écart de cible, « Réannoncer », page PDF.

## Assumptions

Confirmées par le PO le 2026-12-14 : bandes Bon pour OKR-2 et OKR-3 ; affinage qui commence au premier marquage d'US ou au premier sprint fini ajouté, avec ou sans réimport ; « cible livrée » quand toute la cible est réalisée ; équipe d'après le changement quand celui-ci est passé ; date d'export de la nouvelle prévision effacée au premier changement (action D2 de la [rétrospective E05](../../epic-export-reimport/epic-export-reimport-retrospective.md)), celle de la prévision initiale gardée.

Confirmée par le PO le 2026-12-15 : une US marquée hors de la cible ne change pas le reste à faire de la cible ; ses points comptent dans la vélocité du sprint où elle est faite (capacité totale) ; le bandeau affiche les points faits hors cible depuis l'annonce (E07-REQ-37), pour que le PO juge s'il doit en tenir compte : ce n'est ni du run ni du feedback, mais une US du backlog faite par nécessité ou avec du temps restant en fin de sprint. E09 l'affichera à part, à côté du run et du feedback observés.
