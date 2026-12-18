---
type: epic
title: "Première prévision"
parent: initiative-prevision-de-livraison
covers: [E01, CAP-1, CAP-2]
okrs: [OKR-3, OKR-4, OKR-5]
invariants: [INV-1, INV-3, INV-4, INV-11, INV-12]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, docs/ebauche/prevision-de-livraison.html]
companions: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html]
after: []
refined: true
status: done
risk: high
---

# Première prévision

## Description

Le PO colle son backlog depuis Excel, choisit la technique de priorisation et la cible livrée, saisit vélocité et échéance, et lit P50, P85, probabilité de tenir l'échéance et histogramme Monte Carlo (10 000 tirages). Epic E01 de l'[Epic map du PRD](../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#epic-map) ; il pose le socle (moteur pur, format Prévision v1, CI, mise en service sur Render) que tous les epics suivants réutilisent.

## Outcome

Le PO d'une équipe remplace le calcul de l'Excel par une prévision Monte Carlo probabiliste, affichée en moins de 500 ms après chaque réglage.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-3 | Part des prévisions présentées en revue de programme qui viennent de l'outil, pour chaque équipe qui l'utilise | 0 % | 50 % pour chaque équipe | 100 % pour chaque équipe | 100 %, fichiers Excel retirés | Comptage par la direction de programme, équipe par équipe, à chaque revue trimestrielle | S3 (site en ligne) |
| OKR-4 | Part des arbitrages de périmètre où au moins deux cibles ou deux scénarios ont été comparés | 0 % | 30 % | 60 % | 90 % | Déclaration du PO en revue de programme | S2 (comparaison des cibles) |
| OKR-5 | Temps entre un changement de réglage et l'affichage de la prévision (10 000 tirages) | ~ instantané dans l'ébauche | ≤ 2 s | ≤ 500 ms | ≤ 200 ms | Test automatisé dans la CI, à chaque livraison | S1, S2 |

## Invariants

- **INV-1 — Jamais une date sans probabilité :** L'outil doit afficher chaque nombre de sprints avec sa probabilité (P50, P85 ou chances de tenir l'échéance).
- **INV-3 — 10 000 tirages :** Chaque simulation Monte Carlo doit faire exactement 10 000 tirages.
- **INV-4 — Paramètres par défaut :** Chaque paramètre du modèle doit avoir pour valeur par défaut celle de l'ébauche.
- **INV-11 — Aucune erreur avalée :** IF une ligne du backlog ou une vélocité est invalide, THEN l'outil doit montrer la donnée en cause et la raison, avant tout calcul qui l'ignore.
- **INV-12 — Rien ne quitte le poste :** Le système ne doit conserver ni le backlog ni l'historique de vélocité côté serveur.

## Requirements

Saisie du backlog
- **E01-REQ-01 — Collage depuis Excel :** QUAND le PO colle des lignes séparées par tabulations ou « ; », l'outil doit créer une US par ligne, avec titre, points et priorité.
- **E01-REQ-02 — Ligne d'en-tête :** SI la première ligne collée porte des points non numériques, ALORS l'outil doit l'ignorer sans message.
- **E01-REQ-03 — Ligne invalide :** SI une US a des points négatifs ou une priorité non reconnue, ALORS l'outil doit marquer la case en rouge avec le numéro de l'US et la raison.
- **E01-REQ-04 — Calcul partiel annoncé :** SI des US ou des sprints sont ignorés, ALORS la colonne de prévision doit annoncer leur nombre au-dessus du résultat.
- **E01-REQ-05 — Tableau éditable :** QUAND le PO quitte une case modifiée du tableau, l'outil doit recalculer la prévision avec la nouvelle valeur.
- **E01-REQ-06 — Ajout d'une US :** QUAND le PO clique « + Ajouter une US », l'outil doit ajouter une ligne vide en bas et y placer le curseur.
- **E01-REQ-07 — Suppression d'une US :** QUAND le PO supprime une US, l'outil doit la retirer du backlog et recalculer la prévision.
- **E01-REQ-08 — Collage en plus ou à la place :** QUAND le PO colle de nouvelles lignes, l'outil doit les ajouter à la fin ou remplacer le backlog, selon son choix.

Technique et cible
- **E01-REQ-09 — Technique de priorisation :** QUAND le PO choisit MoSCoW, Prio Jira ou Points Jira, l'outil doit proposer les cibles de cette technique.
- **E01-REQ-10 — Cible MoSCoW :** L'outil doit proposer les Must, Must + Should, Must + Should + Could et tout le backlog.
- **E01-REQ-11 — Cible Prio Jira :** L'outil doit proposer cinq cibles cumulées : Critique, jusqu'à Haute, jusqu'à Moyenne, jusqu'à Faible et tout le backlog.
- **E01-REQ-12 — Cible Points Jira :** L'outil doit proposer les notes de 1 à N, avec N réglable de 1 à 100, et tout le backlog.
- **E01-REQ-13 — Résumé de la cible :** QUAND le PO choisit une cible, l'outil doit afficher son total de points, son nombre d'US et sa part du backlog.

Vélocité et échéance
- **E01-REQ-14 — Historique :** QUAND le PO saisit l'historique de vélocité, l'outil doit afficher le nombre de sprints, la moyenne et l'écart-type.
- **E01-REQ-15 — Historique insuffisant :** SI l'historique compte moins de trois vélocités positives, ALORS l'outil doit dire ce qui manque au lieu de calculer.
- **E01-REQ-15b — Historique court :** SI l'historique compte moins de dix vélocités valides, ALORS l'outil doit dire la prévision fragile, à l'écran et dans le PDF, et très fragile sous cinq ; il calcule quand même, pour qu'un ancien JSON redonne ses chiffres (INV-7). Choix du PO du 2026-12-18.
- **E01-REQ-32 — Vélocité invalide :** SI une vélocité saisie n'est pas un nombre positif, ALORS l'outil doit la citer avec sa raison.
- **E01-REQ-16 — Échéance :** L'outil doit régler l'échéance de 2 à 20 sprints, par glissement, par les boutons − et + ou par le clavier.

Prévision Monte Carlo
- **E01-REQ-17 — Simulation :** QUAND les saisies sont complètes, le moteur doit tirer 10 000 futurs en rééchantillonnant l'historique jusqu'à atteindre les points de la cible.
- **E01-REQ-18 — Indicateurs :** L'écran doit afficher le P85, le P50 et les chances de livrer la cible dans l'échéance.
- **E01-REQ-19 — Histogramme :** L'écran doit afficher la part des tirages finis en N sprints, avec l'échéance marquée et un texte de remplacement chiffré.
- **E01-REQ-20 (OKR-4) — Comparaison des cibles :** L'écran doit afficher, pour chaque cible de la technique, ses points, son P85 et ses chances de tenir l'échéance.
- **E01-REQ-21 — Choix par la comparaison :** QUAND le PO choisit une ligne de la comparaison, l'outil doit faire de cette cible la cible affichée.
- **E01-REQ-22 — Graine :** À saisies égales, le moteur doit rendre le même résultat, avec la graine enregistrée dans la Prévision.
- **E01-REQ-23 — Mise à jour automatique :** QUAND une saisie change, l'outil doit recalculer la prévision sans bouton « Relancer ».
- **E01-REQ-24 (OKR-5) — Temps de réponse :** La CI doit échouer si le meilleur de cinq calculs, comparaison des cibles comprise, dépasse 500 ms.

État et aide
- **E01-REQ-25 — Brouillon local :** QUAND la page se recharge, l'outil doit restituer la Prévision enregistrée dans le stockage local du navigateur.
- **E01-REQ-26 — Nouvelle prévision :** QUAND le PO confirme « Nouvelle prévision », l'outil doit effacer le brouillon local et revenir au premier lancement.
- **E01-REQ-27 — Premier lancement :** QUAND aucun brouillon n'existe, l'outil doit proposer le collage du backlog et le chargement d'un exemple.
- **E01-REQ-28 — Aide :** QUAND le PO ouvre « Comment ça marche ? », l'outil doit expliquer Monte Carlo avec les chiffres de la prévision en cours.
- **E01-REQ-29 — Hypothèses :** L'écran doit afficher la cible, le nombre de sprints d'historique, l'échéance, la graine et l'état des paramètres du modèle.

Mise en service
- **E01-REQ-30 — Aucun appel réseau :** Le site doit refuser toute requête hors de ses propres fichiers statiques, par sa politique de sécurité du contenu.
- **E01-REQ-31 (OKR-3) — Site en ligne :** QUAND une pull request qui modifie `frontend/` fusionne sur `main` et que la CI de `main` passe, Render doit construire et publier le site décrit par `deploy/render.yaml`.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Coller un backlog, choisir technique et cible, saisir vélocité et échéance, lire la prévision Monte Carlo ; socle Angular, moteur, format v1, CI | E01-REQ-01 à 04, 09 à 19, 22 à 24, 30, 32 | INV-1, INV-3, INV-4, INV-11, INV-12 | OKR-5 |
| **S2** | Éditer le backlog dans le tableau et comparer les cibles pour arbitrer | E01-REQ-05 à 08, 20, 21, 24 | INV-1, INV-3, INV-11 | OKR-4, OKR-5 |
| **S3** | Retrouver sa prévision, démarrer avec l'exemple, comprendre le calcul, et utiliser le site en ligne | E01-REQ-25 à 29, 31 | INV-4, INV-12 | OKR-3 |

## Done when

- Sur le site Render, le PO colle le backlog d'exemple, choisit « Must + Should », saisit dix sprints et lit P50, P85, chances et histogramme (INV-1, INV-3).
- Une US invalide reste visible en rouge avec sa raison, et le bandeau annonce le calcul partiel (INV-11).
- La comparaison des cibles montre au moins deux cibles avec leurs chances de tenir l'échéance (OKR-4).
- Le test de performance de la CI passe sous 500 ms, comparaison comprise (OKR-5, Bon).
- Aucune requête réseau ne part du site, vérifié par Playwright contre le build de production (INV-12, AD-7).
- Deux calculs avec les mêmes saisies donnent les mêmes P50, P85 et chances, dans Chromium et Firefox (AD-1).

## Boundaries

- Non-goal: loi de Gauss, sa colonne dans la comparaison et sa partie de l'aide — epic-comparaison-gauss (E02).
- Non-goal: run, feedback et évolution de l'équipe — epic-run-et-sprint-reviews (E03), epic-evolution-equipe (E04).
- Non-goal: export PDF et JSON, import JSON — epic-export-reimport (E05). Les boutons du bandeau restent absents ou désactivés.
- Non-goal: import CSV et Jira — epic-import-backlog (E06).
- Non-goal: modification des paramètres du modèle à l'écran (« plus tard » dans le PRD).
- Touch point: format Prévision v1 (`contract/forecast.schema.json`) — créé ici, versionné et importé par epic-export-reimport (AD-5).
- Touch point: validateur commun du backlog — créé ici, réutilisé par epic-import-backlog (AD-9).

## References

- parent — _bmad-output/initiative-prevision-de-livraison/initiative-prevision-de-livraison.md, section Capabilities
- prd — _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, sections Epic map, Journeys
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, AD-1 à AD-7, AD-9, AD-10
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
- ébauche — docs/ebauche/prevision-de-livraison.html, fonctions parseBacklog, simulate (règles de calcul)

## Notes

- Decision: 2026-12-08 — pas de PRD d'epic : le PRD, l'architecture, le système UX et l'ébauche fixent déjà le comportement et les règles de E01.
- Decision: 2026-12-08 — pas de maquette propre à l'epic : le système UX a été fait pour découper E01 ; son esquisse de l'écran principal sert de référence.
- Decision: 2026-12-08 — exigences écrites en français (« doit », QUAND, SI … ALORS), comme le PRD et selon AGENTS.md ; le contrôle automatique, qui attend « shall », est seulement indicatif.
- Decision: 2026-12-08 — découpe en trois stories dans un seul couloir de code (S1, puis S2, puis S3) : elles touchent toutes `forecast` et `ui`.
- Decision: 2026-12-09 — E01-REQ-31 réécrite selon le livré (action A5 de la [rétrospective](epic-premiere-prevision-retrospective.md)) : Render construit le site lui-même, après le passage de la CI de `main`, et seulement quand la fusion modifie `frontend/`. Vérifié par la PR 11 (redéployée seule) et la PR 9 (hors `frontend/`, non redéployée). La story 1.3, terminée, n'est pas modifiée.
- Parked: OKR-1 et OKR-2 — mesurables seulement avec l'export JSON ; propriétaire epic-export-reimport (E05).
- Decision: 2026-12-09 — epic clos à la demande du PO. Contrôle de clôture : les trois stories sont terminées, `trace` est propre (32 exigences couvertes), et les six critères « Done when » sont tenus d'après le verdict « accepté avec réserves » de la [rétrospective](epic-premiere-prevision-retrospective.md). Les actions A1 à A6 sont faites. Restent hors de cet epic : la construction de l'image OpenShift en CI (reste de A7) et l'étiquette « plus de 200 » de l'histogramme, toutes deux dans `_bmad-output/deferred-work.md` ; D1 (E06), D2 (E05), D3 (repris par E02-REQ-18 à 22) et D4 (découpage du service `forecast`, encore à décider).
- Decision: 2026-12-13 — E01-REQ-03, 09, 11 et 12 réécrites selon les décisions du PO du 2026-12-12, livrées par [E08 « Retours du PO »](../epic-retours-du-po/epic-retours-du-po.md) et reprises dans le PRD 1.7.0 : une US peut valoir 0 point (E08-REQ-15) ; MoSCoW, Prio Jira et Prio Points remplacent MVP et Note (E08-REQ-01, 05, 07) ; un ancien fichier en MVP s'ouvre en MoSCoW (E08-REQ-09 à 11). Identifiants gardés. Les stories 1.1 et 1.2, terminées, ne sont pas modifiées.
- Decision: 2026-12-18 — historique court : sous 10 vélocités valides, la prévision est dite « encore fragile », et « très fragile » sous 5, sous le champ d'historique, dans la pastille et dans le PDF (E01-REQ-15b). Écartée : refuser le calcul sous 5, car un JSON exporté avec 3 ou 4 sprints ne redonnerait plus ses chiffres (INV-7). Choix du PO.
- Decision: 2026-12-18 — le curseur d'échéance devient « Simulation échéance » et monte en tête de la prévision, sur la ligne du titre « La prévision », à côté des chances qu'il fait bouger. La carte 3 devient « Vélocité ». Écartés : une carte en tête de la colonne de gauche, le haut de la carte 3. Choix du PO.
- Decision: 2026-12-18 — « Simulation échéance » trop serrée : piste A de la maquette `ux-system-prevision-de-livraison/esquisses/simulation-echeance.html`. Réglette graduée en tête de la prévision, l'échéance en gros, les P85 posés sur la piste ; titre « La prévision » masqué (lu seulement), bandeau aminci de 72 à 48 px. Écartées : une règle de 19 cases teintées par les chances (piste B), un en-tête avec raccourcis vers les P85 et l'annonce (piste C). Choix du PO.
