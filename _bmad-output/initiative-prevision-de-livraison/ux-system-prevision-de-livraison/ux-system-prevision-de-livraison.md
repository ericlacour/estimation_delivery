---
title: "Système UX — Prévision de livraison"
template: ux-system
label: "System UX Design"
version: 1.0.0
status: final
created: "2026-12-08"
updated: "2026-12-08"
companions: [DESIGN.md, EXPERIENCE.md]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, docs/ebauche/prevision-de-livraison.html, docs/charte-graphique-ovia.md]
---

# Système UX — Prévision de livraison

## Table of Contents

- [Design brief and foundation](#design-brief-and-foundation) : sources, format poste et vidéoprojecteur, charte OVIA
- [Visual identity and tokens](#visual-identity-and-tokens) : couleurs, Monte Carlo en Point, Gauss en Cavalier, Aptos
- [Information architecture](#information-architecture) : mise en page B, colonne de prévision fixe
- [Component and state patterns](#component-and-state-patterns) : tableau éditable, curseur, comparaison des cibles, aide
- [Interaction and accessibility](#interaction-and-accessibility) : mise à jour automatique, clavier, contrastes
- [Key system flows](#key-system-flows) : annoncer la date du MVP, arbitrer le périmètre
- [Artifacts and handoffs](#artifacts-and-handoffs) : esquisses, DESIGN.md, EXPERIENCE.md, note pour E01
- [Open questions](#open-questions)

## Design brief and foundation

- **Sources** : [PRD](../prd-prevision-de-livraison/prd-prevision-de-livraison.md), [épine d'architecture](../arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md), [ébauche](../../../docs/ebauche/prevision-de-livraison.html) (règles et contenu des écrans), [charte OVIA](../../../docs/charte-graphique-ovia.md) (couleurs, typographie, formes, mouvement).
- **Format** : poste de travail (à partir de 1280 px), et lisible au vidéoprojecteur en revue de programme. Ni tablette ni mobile. Pas de mode d'affichage dédié au vidéoprojecteur : l'écran affiché en 1920 × 1080 suffit (décision de l'utilisateur).
- **Système** : hérité de la charte OVIA ; ce document ne crée pas de nouvelle marque.
- **Habillage** : bandeau simple, sans le menu latéral du portail OVIA.
- **Accessibilité** : lisibilité de base (contrastes vérifiés, clavier, texte de remplacement des graphiques), sans norme formelle.

## Visual identity and tokens

Tout est dans [DESIGN.md](DESIGN.md) ; l'essentiel :

- Couleurs de la charte OVIA, sans aucun bleu. Fond Page `#F7F2EA`, cartes blanches, titres Violine `#511227`, actions Cavalier `#82072A`.
- Monte Carlo en Point `#FF2822` pour les barres et les marques, `#B0130E` pour son petit texte (contraste) ; Gauss en Cavalier `#82072A`, courbe pointillée.
- Aptos, puis Arial ; aucune police web. Chiffres clés en gros (P85), à chasse fixe dans les tableaux.
- Formes arrondies (10 à 18 px), ombres légères, animations coupées si l'utilisateur réduit les mouvements.

## Information architecture

- **Mise en page retenue : B, deux colonnes.** Les saisies à gauche (backlog, cible livrée, vélocité et échéance, puis les emplacements des epics suivants). La prévision à droite, mise à jour à chaque réglage.
- **Colonne de la prévision toujours entière** : elle reste fixe pendant qu'on fait défiler les saisies, et sa hauteur s'adapte à la fenêtre ; le graphique prend la place qui reste. Vérifié de 1280 × 720 à 1920 × 1080, au poste et au vidéoprojecteur.

## Component and state patterns

Détail des composants et des états (premier lancement, saisie incomplète, erreurs, brouillon restauré, import refusé) dans [EXPERIENCE.md](EXPERIENCE.md#state-patterns). Points clés :


- **Curseur d'échéance** : de 2 à 20 sprints, avec des boutons − et + et les flèches du clavier. Pendant qu'on le fait glisser, seule la prévision se met à jour ; la colonne des saisies n'est pas redessinée, pour que le glissement reste fluide. Le graphique s'élargit jusqu'à l'échéance choisie.
- **Backlog en tableau éditable** : le premier collage depuis Excel crée le tableau (titre, points, priorité, suppression). On ajoute une US, ou on colle d'autres lignes à la fin ou à la place du backlog. Une case invalide reste dans le tableau, en rouge, avec la raison dessous ; l'US est exclue du calcul jusqu'à correction.
- **Comparaison des cibles** : à côté des indicateurs Monte Carlo et Gauss, un tableau donne pour chaque cible ses points, son P85 Monte Carlo et ses chances de tenir l'échéance (Monte Carlo et Gauss). Un clic sur une ligne affiche cette cible.
- **Techniques de priorisation** : changer de technique change la colonne de priorité du tableau et les cibles proposées.
  - MoSCoW : Must, Should, Could, Won't. Cibles : Les Must, Must + Should, Must + Should + Could, tout le backlog.
  - MVP : MVP ou Hors MVP. Cibles : le MVP, tout le backlog.
  - Note de 1 à 100 : cible « les notes de 1 à N », N réglable. La comparaison propose 10, 25, 50, la valeur N choisie et tout le backlog.
- **Aide « Comment ça marche ? »** : un bouton du bandeau ouvre une fenêtre qui explique les deux méthodes côte à côte, avec les chiffres de la prévision en cours, puis, en quelques lignes et un exemple chiffré, l'impact d'un changement d'équipe sur Monte Carlo.
  - Monte Carlo : trois futurs tirés au hasard dans l'historique, puis le compte sur 10 000 futurs.
  - Gauss : moyenne, écart-type et courbe en cloche des points livrés à l'échéance.
  - En bas : le sens de P50 et P85, et pourquoi les deux méthodes peuvent s'écarter.
  - La fenêtre se ferme par ×, par Échap ou par un clic à côté ; le focus revient au bouton.

## Interaction and accessibility

- **Mise à jour automatique, sans bouton « Relancer »** (décision de l'utilisateur). Le curseur recalcule pendant le glissement ; cible, technique, collage, ajout et suppression recalculent tout de suite ; une case du tableau ou l'historique recalcule quand on quitte le champ. La graine fixe garantit qu'à saisies égales le résultat est égal.
- **Pas d'état de chargement** : le calcul tient sous 500 ms (AD-4).
- **Clavier** : tous les contrôles, dans l'ordre de lecture ; Entrée choisit une ligne de la comparaison, Échap ferme une fenêtre.
- **Lisibilité** : contrastes vérifiés (tableau dans DESIGN.md), focus toujours visible, texte de remplacement sur chaque graphique, aucune information portée par la seule couleur.

Règles complètes : [EXPERIENCE.md, Interaction Primitives](EXPERIENCE.md#interaction-primitives) et [Accessibility Floor](EXPERIENCE.md#accessibility-floor).

## Key system flows

Protagoniste : le PO d'une équipe. Parcours détaillés dans [EXPERIENCE.md, Key Flows](EXPERIENCE.md#key-flows).

| Parcours | Moment clé | Échec traité |
|---|---|---|
| UJ-1 Annoncer la date du MVP | Le P85 et les chances de tenir l'échéance, Monte Carlo à côté de Gauss | Saisie invalide signalée en rouge, avec sa raison ; brouillon restauré après rechargement |
| UJ-2 Arbitrer le périmètre pour une échéance imposée | La comparaison des cibles donne d'un coup d'œil ce qui tient en 5 sprints | JSON refusé en entier, avec la raison (INV-9) |

## Artifacts and handoffs

- [esquisses/mises-en-page.html](esquisses/mises-en-page.html) : trois mises en page comparées (une page, deux colonnes, étapes), avec les états prévision, premier lancement et erreurs de saisie, au poste et au vidéoprojecteur.
- [esquisses/ecran-principal.html](esquisses/ecran-principal.html) : écran principal en mise en page B, avec backlog éditable, comparaison des cibles, curseur d'échéance de 2 à 20 sprints, aide « Comment ça marche ? » (avec l'impact d'un changement d'équipe), et états prévision, premier lancement et erreurs de saisie. Référence de composition ; en cas d'écart, EXPERIENCE.md prime.
- [DESIGN.md](DESIGN.md) : jetons visuels et règles d'apparence, pour le développement Angular.
- [EXPERIENCE.md](EXPERIENCE.md) : comportement, microcopie, états et parcours.
- **Pour Sofia, au découpage de E01** :
  - la comparaison des cibles lance 4 à 5 simulations de 10 000 tirages à chaque changement ; le test de performance (AD-4, 500 ms) doit mesurer ce cas, pas une seule cible ;
  - les emplacements des epics suivants (run, feedback, équipe, import et export) sont visibles mais repliés dès E01.

## Open questions

Aucune.
