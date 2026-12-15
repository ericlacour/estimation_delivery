---
id: 2
type: story
title: "Le PO ajoute les sprints finis et la prévision se compte depuis l'annonce"
parent: epic-affiner-en-cours-de-projet
covers: [E07-REQ-01, E07-REQ-07, E07-REQ-08, E07-REQ-09, E07-REQ-10, E07-REQ-12, E07-REQ-13, E07-REQ-25, E07-REQ-26, E07-REQ-28, E07-REQ-35, E07-REQ-36, E07-REQ-39]
okrs: [OKR-5]
invariants: [INV-1, INV-2, INV-6, INV-11]
context: [_bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/mockups/affinage-ecran-et-pdf.html, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md]
after: [1]
refined: true
hitl: false
risk: high
---

# Le PO ajoute les sprints finis et la prévision se compte depuis l'annonce

## Description

Le PO ajoute la vélocité des sprints finis, ou un sprint fini sans livraison ; l'outil compte les sprints passés, recale l'équipe et exprime la prévision, les cibles et le graphique en sprints depuis l'annonce, sur l'échéance de l'annonce. Elle s'appuie sur le format v6 et l'annonce de la story 7.1, et passe à la story 7.3 les sprints passés et l'échéance restante.

## Requirements

Ajouter les sprints finis
- **E07-REQ-07 — Bloc « Sprints depuis l'annonce » :** WHILE un historique de vélocité existe, la carte 3 doit afficher sous l'historique un champ « Vélocité du sprint fini », « Ajouter » et « Fini sans livraison ».
- **E07-REQ-07 — Sprint ajouté :** WHEN le PO clique « Ajouter » ou appuie sur Entrée avec une vélocité valide, l'outil doit l'ajouter à la fin de l'historique de vélocité.
- **E07-REQ-07 — Champ prêt :** WHEN l'outil ajoute un sprint fini, il doit vider le champ et y garder le focus.
- **E07-REQ-01 — Copie au premier sprint :** WHEN le PO ajoute un sprint fini à une Prévision sans annonce, l'outil doit garder une copie entière de la Prévision comme annonce, avant l'ajout.
- **E07-REQ-01 — Copie au premier sprint sans livraison :** WHEN le PO clique « Fini sans livraison » sur une Prévision sans annonce, l'outil doit garder l'annonce avant de compter le sprint.
- **E07-REQ-08 — Historique complet :** L'outil doit garder dans l'historique les sprints de l'annonce suivis de tous les sprints finis ajoutés.
- **E07-REQ-08 — Sprints ajoutés surlignés :** WHILE une Prévision a une annonce, le champ d'historique doit surligner les valeurs ajoutées depuis l'annonce.
- **E07-REQ-09 — Vélocité invalide :** IF la vélocité saisie est vide, nulle, négative ou non numérique, THEN l'outil doit afficher le champ invalide avec la raison, sans rien ajouter.
- **E07-REQ-09 — Vélocité nulle :** IF le PO saisit une vélocité de 0, THEN la raison affichée doit proposer « Fini sans livraison ».
- **E07-REQ-35 — Sprint fini sans livraison :** WHEN le PO clique « Fini sans livraison », l'outil doit ajouter un sprint passé sans toucher l'historique de vélocité.
- **E07-REQ-35 — Retirer un sprint sans livraison :** WHILE au moins un sprint sans livraison est compté, l'outil doit proposer « Retirer un sprint sans livraison », qui en retire un.

Compter les sprints passés (AD-15)
- **E07-REQ-25 — Sprints passés déduits :** L'outil doit compter les sprints passés comme l'écart d'historique et de sprints sans livraison entre la Prévision en cours et l'annonce.
- **E07-REQ-25 — Historique raccourci :** IF l'historique en cours compte moins de sprints que celui de l'annonce, THEN l'outil doit marquer le champ d'historique invalide avec le nombre de sprints manquants.
- **E07-REQ-25 — Pas de prévision fausse :** IF l'historique en cours compte moins de sprints que celui de l'annonce, THEN l'outil doit remplacer la prévision par une alerte d'erreur et griser « PDF ».
- **E07-REQ-26 — Compteur :** WHILE une Prévision a une annonce, le bloc doit afficher « {n} sprints depuis l'annonce, dont {m} sans livraison ».
- **E07-REQ-26 — Sans annonce :** WHILE une Prévision n'a pas d'annonce, le bloc doit dire qu'ajouter un sprint fini garde la prévision actuelle comme annonce.

Prévision depuis l'annonce (AD-20)
- **E07-REQ-10 — Nouvelle prévision :** WHEN le PO ajoute ou retire un sprint fini, l'outil doit recalculer la prévision sur le reste à faire de la cible.
- **E07-REQ-12 — Sprints depuis l'annonce :** WHILE une Prévision a une annonce, l'outil doit ajouter les sprints passés aux P50 et P85 de Monte Carlo, de Gauss et du tableau des cibles.
- **E07-REQ-12 — Unité rappelée :** WHILE une Prévision a une annonce, la carte Monte Carlo doit rappeler « en sprints depuis l'annonce ».
- **E07-REQ-13 — Échéance de l'annonce :** WHILE une Prévision a une annonce, l'outil doit calculer les chances sur l'échéance de l'annonce moins les sprints passés.
- **E07-REQ-13 — Libellé des chances :** WHILE une Prévision a une annonce, les chances doivent se lire « de tenir le sprint {échéance} », au numéro de l'annonce.
- **E07-REQ-36 — Échéance passée :** IF les sprints passés atteignent l'échéance et la cible n'est pas livrée, THEN les cartes et le tableau des cibles doivent afficher « échéance passée depuis {n} sprints » à la place des chances.
- **E07-REQ-12 — Graphique depuis l'annonce :** WHILE une Prévision a une annonce, le graphique doit titrer son axe « Sprints depuis l'annonce du {date} ».
- **E07-REQ-12 — Sprints passés au graphique :** WHILE des sprints sont passés, le graphique doit montrer une zone « {n} sprints passés », sans barre ni courbe, et l'ajouter à sa légende.
- **E07-REQ-12 — Texte de remplacement :** WHILE une Prévision a une annonce, le texte de remplacement du graphique doit dire que les sprints se comptent depuis l'annonce, avec le nombre de sprints passés.

Équipe recalée (AD-17, AD-19)
- **E07-REQ-28 — Changement recalé :** L'outil doit passer au calcul le sprint du changement d'équipe de l'annonce moins les sprints passés.
- **E07-REQ-28 — Changement déjà passé :** IF le changement d'équipe est déjà passé, THEN l'outil doit partir de l'équipe d'après le changement, au rang de rampe atteint.
- **E07-REQ-28 — Rappel à venir :** WHILE le changement d'équipe est à venir, le rappel de l'équipe doit donner son sprint de l'annonce et les sprints qui restent avant lui.
- **E07-REQ-28 — Rappel passé :** WHILE le changement d'équipe est passé, le rappel de l'équipe doit dire « déjà passé depuis {n} sprints », sans numéro de sprint négatif.
- **E07-REQ-28 — Champ désactivé :** WHILE le changement d'équipe est passé, le champ du sprint du changement doit afficher « passé » et rester désactivé.
- **E07-REQ-28 — Champ réactivé :** WHEN le PO saisit une nouvelle composition d'équipe, l'outil doit réactiver le champ du sprint du changement, borné de 1 à 12.
- **E07-REQ-28 — Limite d'AD-19 :** WHILE le changement d'équipe est passé, l'outil doit afficher sous le rappel de l'équipe que les sprints ajoutés depuis sont comptés tels quels.
- **E07-REQ-28 — Aide sur la limite :** WHEN le PO ouvre « Et si l'équipe change ? », l'aide doit expliquer que les sprints ajoutés après le changement ne sont pas corrigés.

Performance
- **E07-REQ-39 (OKR-5) — Temps de réponse :** La CI doit échouer si le meilleur de cinq calculs d'une Prévision affinée avec des sprints passés dépasse 500 ms.

## Invariants & Boundaries

- Binding invariants: `INV-1` (jamais une date sans probabilité), `INV-2` (Gauss sans aléas), `INV-6` (hypothèses jointes), `INV-11` (aucune erreur avalée)
- Must not change: le moteur (AD-16, AD-17 : run et équipe recalés par l'appelant) ; les chiffres d'une Prévision sans annonce ; le format v6 posé par la story 7.1.
- Gauss prend l'unité et l'échéance de l'annonce, sans run, feedback ni équipe (AD-20, INV-2).
- La valeur de `team.changeSprint` reste comptée depuis l'annonce dans la Prévision (AD-17).
- Hors story : le bandeau « Depuis l'annonce » et ses textes « échéance passée » et « cible livrée » (story 7.3) ; les pastilles d'hypothèses masquées pendant l'affinage (story 7.3) ; le PDF (story 7.4).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-07, 08, 26 | Annonce avec 6 sprints, saisir 21, Entrée, 18, Entrée, 24, Entrée | Historique de 9 sprints, 3 derniers surlignés ; « 3 sprints depuis l'annonce, dont 0 sans livraison » ; champ vide, focus gardé | Playwright |
| E07-REQ-01 | Prévision sans annonce, ajouter un sprint fini | Annonce = copie d'avant l'ajout, historique de 6 sprints dans l'annonce | Vitest (store) |
| E07-REQ-01 | Prévision sans annonce, « Fini sans livraison » | Annonce gardée avant le compte ; 1 sprint passé | Vitest (store) |
| E07-REQ-09 | Saisir vide, « -3 », « abc » | Champ invalide, raison affichée, historique inchangé | Playwright |
| E07-REQ-09, 35 | Saisir 0, puis cliquer « Fini sans livraison » | Raison qui propose « Fini sans livraison » ; puis « dont 1 sans livraison », historique inchangé | Playwright |
| E07-REQ-35 | Retirer un sprint sans livraison | Compteur à « dont 0 sans livraison » ; lien masqué | Playwright |
| E07-REQ-25 | Annonce de 6 sprints, historique ramené à 5 | Champ d'historique invalide « 1 sprint de moins » ; alerte d'erreur à la place de la prévision ; « PDF » grisé | Vitest + Playwright |
| E07-REQ-26 | Prévision sans annonce | Bloc visible avec le texte « Aucune annonce… » | Playwright |
| E07-REQ-12, 13 | Échéance 9, 3 sprints passés, 5 sprints restants au P85 | P85 « Sprint 8 » ; chances « de tenir le sprint 9 » calculées sur 6 sprints | Vitest + Playwright |
| E07-REQ-12 | Annonce présente, carte Monte Carlo | Ligne discrète « en sprints depuis l'annonce » | Playwright |
| E07-REQ-12 | Même Prévision, tableau des cibles et carte Gauss | P50 et P85 augmentés de 3 ; Gauss sans run, feedback ni équipe | Vitest |
| E07-REQ-36 | Échéance 9, 11 sprints passés, cible non livrée | « échéance passée depuis 2 sprints » à la place des chances ; P50 et P85 restent | Vitest + Playwright |
| E07-REQ-36 | Échéance 9, 9 sprints passés, cible non livrée | « échéance atteinte » à la place des chances | Vitest + Playwright |
| E07-REQ-36 | Échéance 9, 8 sprints passés | Chances affichées, sur 1 sprint restant | Vitest |
| E07-REQ-12 | 3 sprints passés, graphique | Axe « Sprints depuis l'annonce du {date} » ; zone « 3 sprints passés » sans barre ; légende et texte de remplacement à jour | Playwright |
| E07-REQ-28 | Changement au sprint 5, 3 sprints passés | Sprint 2 passé au calcul ; rappel « dès le sprint 5 de l'annonce (dans 2 sprints) » | Vitest + Playwright |
| E07-REQ-28 | Changement au sprint 2, 3 sprints passés | Rang 2 de la rampe (troisième sprint de la rampe, AD-17) ; rappel « déjà passé depuis 2 sprints » ; champ « passé » désactivé ; phrase d'AD-19 dessous | Vitest + Playwright |
| E07-REQ-28 | Changement passé, saisir une nouvelle composition | Champ du sprint réactivé, borné de 1 à 12 | Playwright |
| E07-REQ-28 | Changement passé, ouvrir l'aide « Et si l'équipe change ? » | Phrase sur les sprints ajoutés non corrigés | Playwright |
| E07-REQ-10 | Ajouter un sprint fini | Prévision recalculée ; graine inchangée | Vitest |
| E07-REQ-39 | Meilleur de cinq calculs, Note, cinq cibles, run, feedback et équipe réglés, 3 sprints passés | ≤ 500 ms | Vitest (perf) |

Verify: Sur une Prévision annoncée avec une échéance de 9 sprints, ajouter 21, 18 et 24 : le compteur dit « 3 sprints depuis l'annonce, dont 0 sans livraison », le P85 s'écrit « Sprint n » depuis l'annonce, les chances portent sur le sprint 9, et le graphique montre les 3 sprints passés dans une zone sur fond crème.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/epic-affiner-en-cours-de-projet.md, section Requirements
- architecture — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md (AD-15, AD-17, AD-19, AD-20 ; Story seam contracts, avancement à mi-projet)
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md#component-patterns (bloc « Sprints depuis l'annonce », rappel de l'équipe, cartes de méthode, comparaison des cibles, graphique)
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md#state-patterns
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/mockups/affinage-ecran-et-pdf.html
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md

## Notes

- Decision: 2026-12-15 — story née du découpage en quatre : les sprints finis ne se livrent qu'avec l'unité « sprints depuis l'annonce » et l'échéance de l'annonce, pour ne jamais afficher de chances trop hautes. Choix du PO, voir les Notes de l'epic.
- Decision: 2026-12-15 — le champ du sprint du changement, déjà passé, affiche « passé » et se désactive ; une nouvelle composition d'équipe le réactive. Choix du PO, dans le contrat UX.
- Decision: 2026-12-15 — dans « échéance passée depuis {n} sprints », {n} vaut les sprints passés moins l'échéance ; quand les sprints passés égalent l'échéance, l'outil affiche « échéance atteinte ». Choix du PO.
- Assumption: le texte exact de la phrase d'aide sur AD-19 se décide à la construction (différé par le contrat UX).
- Risque élevé : une erreur dans les sprints passés fausse toutes les dates affichées. Check au-delà des critères : rejouer à la main l'exemple du PRD d'epic (cible de 120 points, 34 réalisés, 3 sprints finis 21, 18, 24, échéance 9) et comparer au tableau du parcours E07-UJ-1.
