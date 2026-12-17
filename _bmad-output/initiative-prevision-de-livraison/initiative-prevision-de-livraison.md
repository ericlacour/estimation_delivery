---
type: initiative
title: "Prévision de livraison"
okrs: [OKR-1, OKR-2, OKR-3, OKR-4, OKR-5]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md]
companions: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/ux-system-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md]
risk: medium
---

# Prévision de livraison

## Description

Un outil web autonome donne au scrum master et au PO d'une équipe le nombre de sprints pour livrer une cible, avec sa probabilité, par simulation Monte Carlo comparée à la loi de Gauss. Il remplace les deux fichiers Excel qui divisent le reste à faire par la vélocité moyenne ([PRD](prd-prevision-de-livraison/prd-prevision-de-livraison.md)).

## Outcome

Le PO d'une équipe annonce ses dates et arbitre son périmètre avec une prévision probabiliste rejouable, et les P85 annoncés se vérifient dans 80 à 90 % des cas.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Part des cibles livrées au plus tard au P85 annoncé | Inconnu | ≥ 75 % sur au moins 10 cibles | 80 à 90 % sur au moins 10 cibles | 80 à 90 % sur au moins 30 cibles | Export JSON gardé à l'annonce, comparé au sprint réel à chaque revue trimestrielle | E01, E03, E04 |
| OKR-2 | Écart médian entre le sprint réel de livraison et le P50 annoncé | Inconnu | ≤ 2 sprints | ≤ 1 sprint | ≤ 1 sprint, sans biais | Même relevé que OKR-1 | E01, E03, E04, E09 |
| OKR-3 | Part des prévisions présentées en revue de programme qui viennent de l'outil, pour chaque équipe qui l'utilise | 0 % | 50 % pour chaque équipe | 100 % pour chaque équipe | 100 %, fichiers Excel retirés | Comptage par la direction de programme, équipe par équipe, à chaque revue trimestrielle | E01, E05 |
| OKR-4 | Part des arbitrages de périmètre où au moins deux cibles ou deux scénarios ont été comparés | 0 % | 30 % | 60 % | 90 % | Déclaration du PO en revue de programme | E01, E02, E03, E04 |
| OKR-5 | Temps entre un changement de réglage et l'affichage de la prévision (10 000 tirages) | ~ instantané dans l'ébauche | ≤ 2 s | ≤ 500 ms | ≤ 200 ms | Test automatisé dans la CI, à chaque livraison | E01 |

Contre-mesures (PRD) : la part des cibles livrées avant le P50 reste entre 35 % et 65 % ; la prévision présentée inclut le run et le feedback quand l'équipe en a.

## Capabilities

| ID | Capability / Workstream | Owning Children | OKRs Moved |
| --- | --- | --- | --- |
| CAP-1 | Backlog et cible livrée | E01, E06 | OKR-3, OKR-4 |
| CAP-2 | Simulation Monte Carlo | E01, E03, E04 | OKR-1, OKR-2, OKR-5 |
| CAP-3 | Référence Gauss | E02 | OKR-4 |
| CAP-4 | Aléas (run et feedback) | E03, E08, E09 | OKR-1, OKR-2, OKR-4 |
| CAP-5 | Évolution de l'équipe | E04 | OKR-1, OKR-2, OKR-4 |
| CAP-6 | Export, réimport et traçabilité | E05 | OKR-1, OKR-3 |
| CAP-7 | Suivi en cours de projet | E07 | OKR-2, OKR-3 |
| E01 | Première prévision | epic-premiere-prevision | OKR-3, OKR-4, OKR-5 |
| E05 | Exporter et réimporter une prévision | epic-export-reimport | OKR-1, OKR-3 |
| E03 | Run et sprint reviews | epic-run-et-sprint-reviews | OKR-1, OKR-2, OKR-4 |
| E02 | Comparaison avec Gauss | epic-comparaison-gauss | OKR-4 |
| E04 | Évolution de l'équipe | epic-evolution-equipe | OKR-1, OKR-2, OKR-4 |
| E06 | Importer le backlog (CSV et export Jira) | epic-import-backlog | OKR-3 |
| E07 | Affiner une prévision en cours de projet | epic-affiner-en-cours-de-projet | OKR-2, OKR-3 |
| E08 | Retours du PO | epic-retours-du-po | OKR-4 |
| E09 | Run et feedback observés | epic-run-et-feedback-observes | OKR-2 |

Les lignes E01 à E09 reprennent l'Epic map du PRD. Ordre de livraison : E01, E05, E03, E02, E08, E04, E07, E09, E06.

## Invariants

- **INV-1 — Jamais une date sans probabilité :** L'outil doit afficher chaque nombre de sprints avec sa probabilité (P50, P85 ou chances de tenir l'échéance).
- **INV-2 — Gauss sans aléas :** La loi de Gauss doit exclure le run, le feedback des sprint reviews et l'évolution de l'équipe.
- **INV-3 — 10 000 tirages :** Chaque simulation Monte Carlo doit faire exactement 10 000 tirages.
- **INV-4 — Paramètres par défaut :** Chaque paramètre du modèle doit avoir pour valeur par défaut celle de l'ébauche.
- **INV-5 — Paramètre modifié signalé :** IF un utilisateur change un paramètre du modèle, THEN l'écran et chaque export doivent signaler ce paramètre avec sa valeur par défaut et sa nouvelle valeur.
- **INV-6 — Hypothèses jointes :** Chaque export PDF et JSON doit contenir l'historique, la cible, l'échéance, le run, le feedback, l'équipe, le nombre de tirages et la date de la prévision.
- **INV-7 — Prévision rejouable :** WHEN un utilisateur réimporte un export JSON, l'outil doit redonner les mêmes P50, P85 et probabilités, grâce à la graine exportée.
- **INV-8 — Aller-retour sans perte :** WHEN un utilisateur réimporte un export JSON, l'outil doit restituer toutes les saisies et tous les réglages à l'identique.
- **INV-9 — Format versionné :** IF un fichier JSON est abîmé ou d'une version non convertible, THEN l'outil doit refuser tout le fichier et expliquer la raison.
- **INV-10 — Conversion des anciennes versions :** WHEN un utilisateur importe un JSON d'une version antérieure prise en charge, l'outil doit le convertir au format courant.
- **INV-11 — Aucune erreur avalée :** IF une ligne du backlog ou une vélocité est invalide, THEN l'outil doit montrer la donnée en cause et la raison, avant tout calcul qui l'ignore.
- **INV-12 — Rien ne quitte le poste :** Le système ne doit conserver ni le backlog ni l'historique de vélocité côté serveur.

## Done when

- Les neuf epics sont livrés sur Render, chacun avec son `Done when` vérifié.
- Le test de performance de la CI affiche la prévision en ≤ 500 ms pour 10 000 tirages (OKR-5, Bon).
- Un export JSON réimporté redonne les mêmes saisies et les mêmes P50, P85 et probabilités, dans deux navigateurs différents (INV-7, INV-8).
- À la première revue trimestrielle après E05, la direction de programme relève OKR-1 à OKR-4 pour chaque équipe qui utilise l'outil.

## Boundaries

- Non-goal: prévision consolidée de plusieurs équipes (jamais).
- Non-goal: sauvegarde côté serveur et partage par lien (plus tard ; déciderait de PostgreSQL).
- Non-goal: réglages avancés du modèle à l'écran (plus tard, après quelques mois de mesure de OKR-1).
- Non-goal: collecte de données d'usage ; OKR-3 et OKR-4 se relèvent en revue de programme.
- Touch point: Excel, fichier CSV et export Jira — sources du backlog, consommées seulement ; owner: E01 (copier-coller), E06 (CSV, Jira).
- Touch point: Render puis OpenShift — hébergement du site statique (AD-8) ; owner: E01 (première mise en service).

## References

- prd — _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, section Epic map
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, sections Invariants and decisions, Capability map
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/ux-system-prevision-de-livraison.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md

## Notes

- Decision: 2026-12-08 — découpage en epics repris tel quel de l'Epic map du PRD (E01 à E07), dans son ordre de livraison.
- Open question: OQ-3 Format JSON (versions et import) — E05, avec l'architecte, avant E05.
- Open question: OQ-4 Mise en page du PDF — E05, avec Sally, avant E05.
- Open question: OQ-5 Correspondance des priorités Jira — E06, avant E06.
- Decision: 2026-12-13 — OQ-6 tranchée : E03 gardé (le 2026-12-11) et E04 gardé complet (le 2026-12-13) ; l'écran montre ce que chacun change au P85, pour comparer à la marge habituelle. Choix du PO.
- Decision: 2026-12-12 — epic E08 « Retours du PO » ajouté après les retours du PO sur E03 (chances et P85, US à 0 point, Prio Jira et Prio Points à la place de MVP et Note, échéance visible, jauge unique du run). Il passe avant E04, E06 et E07. Choix du PO.
- Source conflict: le PRD cite les techniques MoSCoW, MVP et note ; E08 les remplace par MoSCoW, Prio Jira et Prio Points (décision du PO du 2026-12-12). Mise à jour du PRD à faire par John (`bmad-agent-pm`).
- Decision: 2026-12-13 — Source conflict sur les techniques résolu : le PRD 1.7.0 (PR #32) et le ticket E01 (E01-REQ-03, 09, 11, 12) sont à jour. E08 clos.
- Decision: 2026-12-14 — « Prio Points » renommée « Points Jira » (PR #41) : PRD 1.9.0, E01, E08 et leurs tickets à jour ; les décisions datées gardent l'ancien nom. Choix du PO.
- Decision: 2026-12-14 — ordre de livraison : E07 avant E06. E06 (import CSV et export Jira) passe en dernier : la confidentialité et la sécurité d'un export Jira restent à investiguer. Ordre de l'Epic map du PRD à mettre à jour par John (`bmad-agent-pm`). Choix du PO.
- Decision: 2026-12-17 — E07 et E09 clos après rétrospective. Tableau des epics, CAP-4 et OKR-2 remis en accord avec l'Epic map du PRD (E08 et E09 ajoutés). Reste E06.
