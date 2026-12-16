---
title: "UX d'epic — Affiner une prévision en cours de projet (E07)"
template: ux-epic
label: "Epic UX Design"
version: 1.1.0
category: ux-product
status: final
created: "2026-12-14"
updated: "2026-12-15"
companions: [EXPERIENCE.md]
sources: [_bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html, _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md, frontend/src/app/ui]
---

# UX d'epic — Affiner une prévision en cours de projet (E07)

## Table of Contents

- [Context and inherited system](#context-and-inherited-system) — epic, PRD, arch-epic, système UX hérité
- [Screens and IA](#screens-and-ia) — surfaces nouvelles ou changées
- [Flows and journeys](#flows-and-journeys) — vérifier l'annonce, réannoncer, lire le PDF
- [States and edge cases](#states-and-edge-cases) — sans annonce, échéance passée, cible livrée, erreurs
- [Component and visual deltas](#component-and-visual-deltas) — case « réalisée », bandeau « Depuis l'annonce »
- [Microcopy and accessibility](#microcopy-and-accessibility) — mots de l'écran, lecteur d'écran
- [Mockups and visual references](#mockups-and-visual-references) — maquette cliquable écran et PDF
- [System impact and deferred](#system-impact-and-deferred) — système UX à compléter
- [Open questions](#open-questions) — aucune

## Context and inherited system

Epic : [Affiner une prévision en cours de projet](../epic-affiner-en-cours-de-projet.md). Exigences : [PRD d'epic E07](../prd-epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet.md), E07-REQ-01 à E07-REQ-36. Architecture : [arch-epic E07](../arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md), notamment l'unité unique des sprints depuis l'annonce (AD-20) et la réannonce avec nouvelle échéance (AD-18).

Système hérité en lecture seule : [DESIGN.md](../../../ux-system-prevision-de-livraison/DESIGN.md), [EXPERIENCE.md du système](../../../ux-system-prevision-de-livraison/EXPERIENCE.md) et [contrat du PDF](../../epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md). Pas de `DESIGN.md` d'epic : E07 n'ajoute ni jeton ni composant global.

Le contrat détaillé est dans [EXPERIENCE.md](EXPERIENCE.md).

## Screens and IA

Pas de nouvel écran : E07 change l'écran unique, désormais en deux onglets (voir « Onglets » ci-dessous), et la page 1 du PDF. Inventaire et correspondance aux exigences : [EXPERIENCE.md#information-architecture](EXPERIENCE.md#information-architecture).

Choix du PO du 2026-12-14 :
- **Comparaison** : un bandeau « Depuis l'annonce » en tête de la colonne de prévision, l'écart en premier, l'annonce et aujourd'hui côte à côte, « Réannoncer… » dans son en-tête. Écartées : une carte « Annonce » à la place de Monte Carlo ; une carte sous le graphique.
- **Sans défilement** (demande du PO du 2026-12-15) : le bandeau est compact (environ 110 px, une ligne sous 700 px de haut), les pastilles d'hypothèses ne s'affichent pas pendant l'affinage (chaque information garde une place visible ailleurs) et le graphique cède la place, sans descendre sous 120 px. Vérifié sur la maquette de 1160 × 630 à 1920 × 1080 ; règle dans [EXPERIENCE.md](EXPERIENCE.md), « Tenir sans défilement ».
- **Marquage** : une case à cocher en première colonne du tableau du backlog. Écarté : un bouton ✓ en fin de ligne.
- **Sprints finis** : un bloc « Sprints depuis l'annonce » dans la carte Vélocité, sous l'historique. Écarté : les contrôles dans le bandeau de comparaison.
- **Onglets** (demande du PO du 2026-12-15, après essai) : en tête de la colonne des saisies, deux onglets « Nouvelle prévision » et « Suivi », sur la même Prévision. La case « réalisée » (et son aide) et le bloc « Sprints depuis l'annonce » ne sont que dans « Suivi » ; tout le reste se modifie dans les deux, et la colonne de prévision est la même. Les onglets restent libres ; l'annonce est toujours gardée au premier affinage. Une Prévision chargée (brouillon, réimport, exemple, « Effacer ») s'ouvre sur « Suivi » si elle a une annonce, sinon sur « Nouvelle prévision ». L'onglet ouvert n'est pas dans la Prévision. Le bouton « Nouvelle prévision » de l'en-tête, qui efface la Prévision, devient « Effacer… », pour ne pas se confondre avec l'onglet ; sa fenêtre de confirmation ne change pas. Écartés : un bouton « Annoncer » pour passer au suivi ; une « Nouvelle prévision » en lecture seule après l'annonce ; un backlog limité aux coches dans « Suivi ».
- **Points réels** (demande du PO du 2026-12-15) : dans « Suivi », le tableau du backlog a deux colonnes de points, « Estimé » (la macro-estimation de « Nouvelle prévision ») et « Réel », alimenté par l'estimé et modifiable. Le réel est une réestimation : la prévision et le reste à faire se calculent dessus. Un réel non modifié suit l'estimé, et le vider le ramène à l'estimé. Le résumé de la cible dit « Réestimée : 135 points au réel, 120 estimés », et le PDF donne le même total. Format : `contract/adr-format-v7-points-reels.md`.
- **Retours du PO du 2026-12-16** : la technique de priorisation se choisit dans une liste de valeurs, plus dans des boutons. Importer un JSON sans annonce garde l'onglet ouvert, au lieu de ramener à « Nouvelle prévision » ; seul « Effacer » y ramène. Sous l'historique, une liste repliable donne le nom de chaque sprint. Un sprint fini s'ajoute avec son nom, sa vélocité et sa part de run. Format : `contract/adr-format-v8-noms-et-run-des-sprints.md`.

## Flows and journeys

Trois parcours, avec leurs branches : Lina vérifie son annonce (E07-UJ-1), réannonce après la revue (E07-UJ-2), la direction de programme lit l'écart (E07-UJ-3). Détail : [EXPERIENCE.md#key-flows](EXPERIENCE.md#key-flows).

## States and edge cases

Douze états couverts sur l'écran et le PDF : sans annonce, affinage, vélocité invalide, historique raccourci, cible changée, échéance passée, cible livrée, annonce jamais exportée, équipe déjà changée, réimport, ancien JSON, rechargement. Détail : [EXPERIENCE.md#state-patterns](EXPERIENCE.md#state-patterns). Pas d'état de chargement, de hors-ligne ni de droits, comme dans le système.

## Component and visual deltas

Comportements propres à E07, tous avec les composants existants : colonne « réalisée », résumé de la cible, bloc « Sprints depuis l'annonce », rappel de l'équipe, bandeau « Depuis l'annonce », fenêtre de réannonce, page 1 du PDF. Détail : [EXPERIENCE.md#component-patterns](EXPERIENCE.md#component-patterns).

Seuls usages nouveaux de jetons existants : barré en `{colors.texte-estompe}` et filet `{colors.sable}` pour une US réalisée ; surlignage `{colors.rose}` des sprints ajoutés ; fond `{colors.creme}` des sprints passés dans le graphique.

## Microcopy and accessibility

| À écrire | À éviter |
|---|---|
| « 1 sprint de retard sur l'annonce : sprint 9 au P85 au lieu du sprint 8 » | « Écart P85 : +1 sprint » ; « Dérive du planning détectée » |
| « Annonce tenue : sprint 8 au P85, comme annoncé » | « Écart P85 : 0 sprint » |
| « Sprint 8 au P85 » (en sprints depuis l'annonce) | « 5 sprints restants » à côté de « sprint 8 annoncé » |
| « Échéance passée depuis 2 sprints » | « 0 % de chances » |
| « Fini sans livraison » | « Vélocité nulle » |
| « L'annonce du 14/11/2026 sera perdue : exportez le JSON avant si vous voulez la garder. » | « Cette action est irréversible. » |

Accessibilité : libellé « US {n} réalisée » sur chaque case, région « Écart à l'annonce » annoncée poliment, fenêtre de réannonce comme celle de « Nouvelle prévision ». Détail : [EXPERIENCE.md#accessibility-floor](EXPERIENCE.md#accessibility-floor).

## Mockups and visual references

- [mockups/affinage-ecran-et-pdf.html](mockups/affinage-ecran-et-pdf.html) — maquette cliquable, neuf états : affinage, vélocité 0, cible changée, équipe déjà changée, échéance passée, cible livrée, annonce jamais exportée, fenêtre « Réannoncer », page 1 du PDF. Elle illustre [EXPERIENCE.md#component-patterns](EXPERIENCE.md#component-patterns) et [EXPERIENCE.md#state-patterns](EXPERIENCE.md#state-patterns). Le contrat prime sur la maquette. Dans une fenêtre de moins de 1280 px de large, la maquette s'affiche à l'échelle d'un écran de 1280 px, pour se lire comme sur le poste ; la barre des états se replie par son bouton « E07 ».

## System impact and deferred

Reporté dans le système UX le 2026-12-15, avec l'accord du PO :
- [EXPERIENCE.md du système](../../../ux-system-prevision-de-livraison/EXPERIENCE.md), « Information Architecture » : remplacer la phrase sur E07 à venir par un lien vers ce contrat.
- [EXPERIENCE.md du système](../../../ux-system-prevision-de-livraison/EXPERIENCE.md), « Hypothèses » : les pastilles ne s'affichent pas pendant l'affinage.
- [DESIGN.md](../../../ux-system-prevision-de-livraison/DESIGN.md), « Colors » : `{colors.texte-estompe}` est réservé aux US hors de la cible ; il sert aussi, barré, aux US réalisées.

Différé à `bmad-build` : texte exact de la phrase d'aide sur AD-19 ; position fine du bloc dans la carte 3 selon le code.

Renvoyé à l'epic de suite [E09 « Run et feedback observés »](../../epic-run-et-feedback-observes/epic-run-et-feedback-observes.md) (décision du PO du 2026-12-15) : pour chaque sprint fini, le PO indique la part de run ; pour chaque US ajoutée, il indique si elle vient du feedback. L'outil compare alors le run et le feedback observés aux hypothèses, et le PO choisit de reprendre ou non les valeurs observées (option « comparer, puis le PO décide » ; recalage automatique écarté). E07 garde l'ajustement manuel de « Run et feedback ».

## Open questions

Aucune. Le champ du sprint du changement, déjà passé, s'affiche « passé » et se désactive ; une nouvelle composition d'équipe le réactive (décision du PO du 2026-12-15).
