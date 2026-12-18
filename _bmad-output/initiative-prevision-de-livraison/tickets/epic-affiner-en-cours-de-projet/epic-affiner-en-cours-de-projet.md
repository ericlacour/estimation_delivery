---
type: epic
title: "Affiner une prévision en cours de projet"
parent: initiative-prevision-de-livraison
covers: [E07, CAP-7]
okrs: [OKR-2, OKR-3, OKR-5]
invariants: [INV-1, INV-2, INV-5, INV-6, INV-7, INV-8, INV-9, INV-10, INV-11]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet.md]
companions: [_bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/mockups/affinage-ecran-et-pdf.html, _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md]
after: [epic-export-reimport]
refined: true
status: done
risk: high
---

# Affiner une prévision en cours de projet

## Description

À partir d'un JSON réimporté, le PO marque les US réalisées, ajoute la vélocité des sprints finis et compare la nouvelle prévision à l'initiale, l'« annonce ». Epic E07 de l'[Epic map du PRD](../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#epic-map), détaillé par le [PRD d'epic](prd-epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet.md), l'[arch-epic](arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md) (AD-13 à AD-20, format Prévision v6) et le [contrat UX](ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md).

## Outcome

Le PO sait en cours de projet si le délai annoncé tient toujours, et la direction de programme lit l'écart à l'annonce dans le PDF.

## OKRs

Lignes OKR-2 et OKR-3 du [ticket de l'initiative](../../initiative-prevision-de-livraison.md#okrs), mesurées hors de l'outil (voir [Instrumentation du PRD d'epic](prd-epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet.md#instrumentation)). OKR-5 : borne de 500 ms tenue avec deux prévisions calculées au lieu d'une ([arch-epic](arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md#context-and-inherited-spine), AD-4).

## Invariants

INV-1, INV-2, INV-5, INV-6, INV-7, INV-8, INV-9, INV-10, INV-11 : voir le [ticket de l'initiative](../../initiative-prevision-de-livraison.md#invariants). Ils valent pour la prévision initiale comme pour la nouvelle. INV-6 vient d'AD-19 (hypothèse d'une équipe déjà changée).

## Requirements

Exigences du [PRD d'epic](prd-epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet.md#requirements), reprises telles quelles, plus E07-REQ-38 (décision du PO du 2026-12-15) et E07-REQ-39 (borne de l'[arch-epic](arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md#context-and-inherited-spine), AD-4).

Garder la prévision initiale
- **E07-REQ-01 — Copie à l'affinage :** WHEN le PO marque la première US réalisée ou ajoute le premier sprint fini d'une Prévision sans prévision initiale, l'outil doit garder une copie entière de cette Prévision comme prévision initiale.
- **E07-REQ-02 — Initiale rejouable :** L'outil doit calculer le Résultat de la prévision initiale à partir de ses propres saisies, de sa graine et de ses paramètres.
- **E07-REQ-03 — Initiale figée :** WHILE une Prévision a une prévision initiale, l'outil doit refuser toute modification des saisies de la prévision initiale.
- **E07-REQ-31 — Initiale gardée :** WHEN le PO réimporte un JSON qui contient une prévision initiale, l'outil doit garder cette prévision initiale sans la remplacer.
- **E07-REQ-32 — Réannoncer :** WHEN le PO confirme « Réannoncer », l'outil doit remplacer la prévision initiale par une copie entière de la Prévision en cours.
- **E07-REQ-33 — Confirmation :** WHEN le PO clique « Réannoncer », l'outil doit demander une confirmation qui dit que la prévision initiale actuelle sera perdue.

Marquer le réalisé
- **E07-REQ-04 — Marquer une US :** WHEN le PO marque une ligne du backlog comme réalisée, l'outil doit afficher cette ligne barrée, à sa place dans le tableau.
- **E07-REQ-05 — Reste à faire :** WHEN le PO marque une US de la cible comme réalisée, l'outil doit retirer tous les points de cette US du reste à faire de la cible.
- **E07-REQ-37 — Travail hors cible :** WHILE des US hors de la cible sont marquées réalisées, l'écran doit afficher la somme de leurs points depuis l'annonce.
- **E07-REQ-34 — Démarquer :** WHEN le PO démarque une US réalisée, l'outil doit rendre les points de cette US au reste à faire de la cible.
- **E07-REQ-06 — Cible livrée :** IF toutes les US de la cible sont réalisées, THEN l'outil doit afficher « cible livrée » à la place de la nouvelle prévision.
- **E07-REQ-07 — Sprints finis ajoutés :** WHEN le PO ajoute la vélocité d'un sprint fini, l'outil doit l'ajouter à la fin de l'historique de vélocité.
- **E07-REQ-08 — Historique complet :** L'outil doit garder dans l'historique de vélocité les sprints de la prévision initiale et tous les sprints finis ajoutés.
- **E07-REQ-09 — Vélocité invalide :** IF une vélocité de sprint fini est invalide, THEN l'outil doit afficher cette vélocité et la raison avant tout calcul (INV-11).
- **E07-REQ-25 — Sprints passés déduits :** L'outil doit compter comme sprints passés les sprints ajoutés après la prévision initiale, y compris les sprints finis sans livraison.
- **E07-REQ-35 — Sprint fini sans livraison :** WHEN le PO ajoute un sprint fini sans livraison, l'outil doit le compter dans les sprints passés sans l'ajouter à l'historique de vélocité.
- **E07-REQ-26 — Sprints passés affichés :** WHILE une Prévision a une prévision initiale, l'outil doit afficher le nombre de sprints passés depuis l'annonce.

Calculer la nouvelle prévision
- **E07-REQ-10 — Nouvelle prévision :** WHEN le PO marque, démarque une US ou ajoute un sprint fini, l'outil doit recalculer la nouvelle prévision sur le reste à faire de la cible.
- **E07-REQ-12 — Sprints depuis l'annonce :** L'outil doit exprimer la nouvelle prévision en sprints depuis l'annonce : sprints passés plus sprints restants.
- **E07-REQ-13 — Échéance de l'annonce :** WHILE une Prévision a une prévision initiale, l'outil doit calculer les chances de livrer la cible avant l'échéance comptée depuis l'annonce.
- **E07-REQ-36 — Échéance passée :** IF les sprints passés atteignent l'échéance avant la livraison de la cible, THEN l'outil doit afficher « échéance passée depuis N sprints » à la place des chances.
- **E07-REQ-27 — Run à mi-projet :** L'outil doit compter les points déjà réalisés de la cible dans l'avancement qui règle le run de la nouvelle prévision.
- **E07-REQ-28 — Changement d'équipe recalé :** L'outil doit placer le changement d'équipe au sprint prévu par la prévision initiale, moins les sprints passés.
- **E07-REQ-38 — Feedback sur le reste à faire :** L'outil doit exclure les US réalisées du compte des US valides qui règle la part de feedback de la cible.

Comparer
- **E07-REQ-11 — Côte à côte :** WHILE une Prévision a une prévision initiale, l'outil doit afficher le P50, le P85 et les chances Monte Carlo des deux prévisions côte à côte.
- **E07-REQ-29 — Écart en tête :** WHILE une Prévision a une prévision initiale, l'outil doit afficher au-dessus de la comparaison l'écart de P85 en sprints et l'écart de chances.
- **E07-REQ-30 — Écart de cible :** IF la cible de la nouvelle prévision diffère de celle de la prévision initiale, THEN l'outil doit afficher l'écart de points et d'US à côté de la comparaison.
- **E07-REQ-18 — Cible changée acceptée :** WHILE une Prévision a une prévision initiale, l'outil doit accepter un changement de la cible ou des US de la cible.

Exporter, réimporter, convertir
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

Vérification
- **E07-REQ-39 (OKR-5) — Temps de réponse :** La CI doit échouer si le meilleur de cinq calculs d'une Prévision affinée, les deux prévisions comprises, dépasse 500 ms.

## Story Coverage Matrix

Un seul couloir de code (`model`, `contract`, `forecast`, `ui`, `charts`, `export`), construit dans l'ordre des stories.

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** (7.1) | Le PO coche les US réalisées ; l'annonce est gardée entière ; la prévision porte sur le reste à faire, run recalé ; le JSON v6 fait l'aller-retour ; un JSON v5 s'ouvre converti | E07-REQ-01 (marquage), 02, 03, 04, 05, 06, 10 (marquage), 14, 15, 16, 17, 18, 22 (écran et JSON), 23, 24, 27, 31, 34, 38, 39 | INV-1, INV-5, INV-7, INV-8, INV-9, INV-10 | OKR-5 |
| **S2** (7.2) | Le PO ajoute les sprints finis, avec ou sans livraison ; la prévision, les cibles et le graphique se comptent en sprints depuis l'annonce, sur l'échéance de l'annonce ; l'équipe est recalée | E07-REQ-01 (sprint fini), 07, 08, 09, 10 (sprint fini), 12, 13, 25, 26, 28, 35, 36, 39 | INV-1, INV-2, INV-6, INV-11 | OKR-5 |
| **S3** (7.3) | Le bandeau « Depuis l'annonce » compare l'annonce et aujourd'hui, l'écart en tête, sans défilement ; « Run et feedback » signale ce qui a changé depuis l'annonce ; « Réannoncer » remplace l'annonce | E07-REQ-06 (bandeau), 11, 20 (écran), 25 (bandeau), 29, 30, 32, 33, 36 (bandeau), 37 (bandeau) | INV-1, INV-2, INV-5 | OKR-2 |
| **S4** (7.4) | La page 1 du PDF porte la même comparaison, avec la date de l'annonce | E07-REQ-19, 20 (PDF), 21, 22 (PDF), 37 (PDF) | INV-1, INV-2, INV-5, INV-6 | OKR-2, OKR-3 |

## Done when

- Depuis un JSON annoncé et réimporté, le PO coche des US et ajoute des sprints finis ; il lit la nouvelle prévision en sprints depuis l'annonce, à côté de l'annonce, l'écart en tête, chaque date avec sa probabilité (E07-REQ-11, 12, 29 ; INV-1).
- L'historique de vélocité garde tous les sprints, anciens et nouveaux (E07-REQ-08).
- Un JSON v6 affiné, exporté puis réimporté, redonne les saisies et les chiffres des deux prévisions ; un JSON v5 s'ouvre converti, sans annonce et sans message (INV-7, INV-8, INV-10).
- Le PDF d'une Prévision affinée montre sur sa page 1 la comparaison, avec le P50, le P85 et la date de l'annonce (E07-REQ-19, 20, 21 ; OKR-2, OKR-3).
- Pendant l'affinage, la colonne de prévision ne défile pas aux tailles 1920 × 1080, 1440 × 900, 1280 × 800, 1280 × 720 et 1160 × 630 (Playwright, contrat UX « Tenir sans défilement »).
- Le meilleur de cinq calculs d'une Prévision affinée, deux prévisions comprises, reste sous 500 ms (E07-REQ-39, OKR-5, AD-4).

## Boundaries

- Non-goal: plusieurs prévisions initiales comparées en même temps ; « Réannoncer » remplace l'unique annonce.
- Non-goal: Gauss dans la comparaison ; graphique superposé des deux distributions (E07-OQ-3).
- Non-goal: points partiels d'une US (E07-OQ-2).
- Non-goal: run et feedback observés, calculés à partir des sprints finis ; E07 garde le réglage manuel de « Run et feedback ». Owner: epic-run-et-feedback-observes (E09).
- Non-goal: import du backlog depuis un fichier CSV ou un export Jira. Owner: epic-import-backlog (E06).
- Touch point: réimport JSON, brouillon local, PDF jsPDF — E07 y ajoute l'annonce et la comparaison; owner: epic-export-reimport.
- Touch point: run interpolé selon l'avancement (AD-16); owner: epic-run-et-sprint-reviews.
- Touch point: sprint du changement d'équipe (AD-17, AD-19); owner: epic-evolution-equipe.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/initiative-prevision-de-livraison.md, section Capabilities
- prd — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet.md, section Requirements
- architecture — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md, section Invariants and decisions
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md, section Component Patterns
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet.md
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/mockups/affinage-ecran-et-pdf.html
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, section Capability map

## Notes

- Decision: 2026-12-14 — la prévision initiale est gardée entière dans le JSON et reste rejouable (saisies, graine et paramètres), pas seulement ses résultats. Conséquence : nouvelle version du format Prévision (v6) avec conversion depuis la v5 (AGENTS.md, AD-5) ; le détail du format revient à Winston (`arch-epic`). Écartée : ne garder que les résultats (P50, P85, chances, date). Choix du PO.
- Decision: 2026-12-14 — question « comment E07 garde la prévision initiale » fermée par l'arch-epic : champ `announcement` du format v6, copie faite par `ForecastStore` avant la première mutation d'affinage (AD-13, AD-14).
- Decision: 2026-12-14 — E07-OQ-1 : sprints comptés depuis l'annonce (sprints passés + restants) ; l'outil déduit les sprints passés de l'historique de vélocité ; l'échéance reste celle de l'annonce ; l'avancement du run continue, le changement d'équipe est recalé. Écartées : sprints restants seuls, les deux unités, sprints passés saisis par le PO. Choix du PO.
- Decision: 2026-12-14 — E07-OQ-2 : US réalisée gardée dans le tableau, barrée ; démarquage permis ; US livrée en partie non comptée. Choix du PO.
- Decision: 2026-12-14 — E07-OQ-3 : comparaison Monte Carlo seule, côte à côte avec l'écart en tête, sans graphique superposé ; même contenu dans le PDF, sur une page. Choix du PO.
- Decision: 2026-12-14 — E07-OQ-4 : JSON v1 à v5 ouvert sans message de plus ; cible changée pendant l'affinage acceptée, écart de cible affiché. Choix du PO.
- Decision: 2026-12-14 — E07-OQ-5 : la prévision initiale reste la première annonce ; l'action « Réannoncer » la remplace. Choix du PO.
- Decision: 2026-12-14 — E07-OQ-6 : un sprint fini sans rien de livré se saisit comme « fini sans livraison » ; il compte dans les sprints passés, pas dans l'historique de vélocité. Écartées : vélocité 0 acceptée dans l'historique ; ne rien changer. Choix du PO.
- Decision: 2026-12-14 — échéance déjà passée et cible non livrée : l'outil affiche « échéance passée depuis N sprints » à la place des chances ; une prévision au-delà de l'échéance de un ou deux sprints n'a rien de plus que la baisse des chances. Hypothèses du PRD d'epic confirmées (bandes Bon, début de l'affinage, cible livrée, équipe d'après le changement, date d'export). Écarté : 0 % avec « échéance dépassée ». Choix du PO.
- Decision: 2026-12-15 — un seul écran pour la prévision initiale et le suivi ; bandeau compact « Depuis l'annonce » en tête de la colonne de droite ; seule la colonne de gauche défile ; la vélocité saisie est la capacité totale de l'équipe, run compris. Choix du PO, déjà dans le contrat UX.
- Decision: 2026-12-15 — US marquée réalisée hors de la cible (un Should fait en avance, une US de feedback ou une US non prévue) : elle ne change pas le reste à faire de la cible ; ses points comptent dans la vélocité du sprint, capacité totale de l'équipe ; le bandeau et le PDF affichent les points faits hors cible depuis l'annonce, « comptés dans la vélocité, pas dans la cible » (E07-REQ-37, PRD d'epic `93d2eae`). Ce n'est ni du run ni du feedback ; E09 l'affichera à part. Remplace la réponse « elle entre dans la cible » donnée plus tôt le même jour. Écartées : case désactivée hors de la cible ; US qui entre dans la cible. Choix du PO, transmis par la session de conception.
- Decision: 2026-12-15 — part de feedback de la nouvelle prévision : les US réalisées sortent du compte des US valides de la cible (E07-REQ-38). Hypothèse de l'arch-epic confirmée. Choix du PO.
- Decision: 2026-12-15 — découpage en quatre stories au lieu des trois du PRD d'epic : la story S1 du PRD ajoutait les sprints finis sans l'échéance comptée depuis l'annonce ; livrée seule sur Render, elle aurait affiché des chances trop hautes. Les sprints finis, l'unité « sprints depuis l'annonce » et l'échéance forment la story 7.2. Écartées : trois stories avec E07-REQ-12, 13 et 36 dans la première ; trois stories telles quelles, fusionnées ensemble sur `main`. Choix du PO.
- Decision: 2026-12-15 — relecture du plan par une personne avant le code des stories 7.1 et 7.2, à risque élevé (`plan_checkpoint`). Choix du PO.
- Parked: reporter à l'arch-epic la décision du 2026-12-15 sur E07-REQ-38 (part de feedback « différée à `bmad-build` ») et la levée de l'« hypothèse produit restante » de ses Open questions (E07-REQ-37) ; ce ticket fait foi d'ici là.
- Decision: 2026-12-15 — annonce jamais exportée : le format v6 garde la date du jour où l'annonce est copiée, pour afficher « gardée le {date} » à l'écran et dans le PDF (story 7.1). Écartée : « non exportée » sans date. Choix du PO ; à reporter dans l'arch-epic (AD-14, Data schema).
- Decision: 2026-12-15 — sprints passés égaux à l'échéance, cible non livrée : l'outil affiche « échéance atteinte » à la place des chances, puis « échéance passée depuis {n} sprints ». Choix du PO.
- Decision: 2026-12-15 — états intermédiaires acceptés tels quels : entre 7.1 et 7.2, des vélocités tapées dans l'historique ne comptent pas encore comme sprints passés ; entre 7.2 et 7.4, le PDF donne des sprints depuis l'annonce sans la comparaison. Le PO fusionne les stories assez près pour que ces états ne servent pas en revue. Écartés : alerte en 7.1 et ligne d'hypothèse du PDF en 7.2. Choix du PO.
- Parked: corriger le contrat UX, « PDF, page 1 », point 2 : l'exemple de P50 « sprint 8 (3 + 5) » est celui du P85 ; la story 7.4 écrit le P50 « sprint {x} ({n} + {r}) ».
- Parked: reporter au PRD parent les écarts de « Changes to the parent » du PRD d'epic (nom partagé « Prévision initiale », échéance comptée depuis l'annonce). L'arch-spine porte déjà le format v6 et la décision différée fermée.
- Decision: 2026-12-17 — epic clos à la demande du PO, après la rétrospective ([epic-affiner-en-cours-de-projet-retrospective.md](epic-affiner-en-cours-de-projet-retrospective.md), verdict accepted-with-open-items). Stories 7.1 à 7.4 fusionnées (PR #46, #47, #51, #52). Défauts et tests manquants suivis dans ses Action items.
- Decision: 2026-12-18 — cible livrée : l'outil n'enregistre pas le sprint de la livraison (choix du PO). Le bandeau dit « Cible livrée », avec l'annonce et les sprints passés ; aucun champ ajouté au format.
