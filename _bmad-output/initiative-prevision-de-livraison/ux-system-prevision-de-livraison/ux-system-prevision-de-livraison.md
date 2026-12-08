---
title: "Système UX — Prévision de livraison"
template: ux-system
label: "System UX Design"
version: 1.0.0
status: draft
created: "2026-12-08"
updated: "2026-12-08"
companions: [DESIGN.md, EXPERIENCE.md]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, docs/ebauche/prevision-de-livraison.html, docs/charte-graphique-ovia.md]
---

# Système UX — Prévision de livraison

## Table of Contents

## Design brief and foundation
<!-- open -->

- **Sources** : [PRD](../prd-prevision-de-livraison/prd-prevision-de-livraison.md), [épine d'architecture](../arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md), [ébauche](../../../docs/ebauche/prevision-de-livraison.html) (règles et contenu des écrans), [charte OVIA](../../../docs/charte-graphique-ovia.md) (couleurs, typographie, formes, mouvement).
- **Format** : poste de travail (à partir de 1280 px), et lisible au vidéoprojecteur en revue de programme. Ni tablette ni mobile. Pas de mode d'affichage dédié au vidéoprojecteur : l'écran affiché en 1920 × 1080 suffit (décision de l'utilisateur).
- **Système** : hérité de la charte OVIA ; ce document ne crée pas de nouvelle marque.
- **Habillage** : bandeau simple, sans le menu latéral du portail OVIA.
- **Accessibilité** : lisibilité de base (contrastes vérifiés, clavier, texte de remplacement des graphiques), sans norme formelle.

## Visual identity and tokens
<!-- open -->

## Information architecture
<!-- open -->

- **Mise en page retenue : B, deux colonnes.** Les saisies à gauche (backlog, cible livrée, vélocité et échéance, puis les emplacements des epics suivants). La prévision à droite, mise à jour à chaque réglage.
- **Colonne de la prévision toujours entière** : elle reste fixe pendant qu'on fait défiler les saisies, et sa hauteur s'adapte à la fenêtre ; le graphique prend la place qui reste. Vérifié de 1280 × 720 à 1920 × 1080, au poste et au vidéoprojecteur.

## Component and state patterns
<!-- open -->

- **Curseur d'échéance** : de 2 à 20 sprints, avec des boutons − et + et les flèches du clavier. Pendant qu'on le fait glisser, seule la prévision se met à jour ; la colonne des saisies n'est pas redessinée, pour que le glissement reste fluide. Le graphique s'élargit jusqu'à l'échéance choisie.
- **Backlog en tableau éditable** : le premier collage depuis Excel crée le tableau (titre, points, priorité, suppression). On ajoute une US, ou on colle d'autres lignes à la fin ou à la place du backlog. Une case invalide reste dans le tableau, en rouge, avec la raison dessous ; l'US est exclue du calcul jusqu'à correction.
- **Comparaison des cibles** : à côté des indicateurs Monte Carlo et Gauss, un tableau donne pour chaque cible ses points, son P85 Monte Carlo et ses chances de tenir l'échéance (Monte Carlo et Gauss). Un clic sur une ligne affiche cette cible.
- **Techniques de priorisation** : changer de technique change la colonne de priorité du tableau et les cibles proposées.
  - MoSCoW : Must, Should, Could, Won't. Cibles : Les Must, Must + Should, Must + Should + Could, tout le backlog.
  - MVP : MVP ou Hors MVP. Cibles : le MVP, tout le backlog.
  - Note de 1 à 100 : cible « les notes de 1 à N », N réglable. La comparaison propose 10, 25, 50, la valeur N choisie et tout le backlog.
- **Aide « Comment ça marche ? »** : un bouton du bandeau ouvre une fenêtre qui explique les deux méthodes côte à côte, avec les chiffres de la prévision en cours.
  - Monte Carlo : trois futurs tirés au hasard dans l'historique, puis le compte sur 10 000 futurs.
  - Gauss : moyenne, écart-type et courbe en cloche des points livrés à l'échéance.
  - En bas : le sens de P50 et P85, et pourquoi les deux méthodes peuvent s'écarter.
  - La fenêtre se ferme par ×, par Échap ou par un clic à côté ; le focus revient au bouton.

## Interaction and accessibility
<!-- open -->

## Key system flows
<!-- open -->

## Artifacts and handoffs
<!-- open -->

- [esquisses/mises-en-page.html](esquisses/mises-en-page.html) : trois mises en page comparées (une page, deux colonnes, étapes), avec les états prévision, premier lancement et erreurs de saisie, au poste et au vidéoprojecteur.
- [esquisses/ecran-principal.html](esquisses/ecran-principal.html) : écran principal en mise en page B, avec backlog éditable, comparaison des cibles, curseur d'échéance de 2 à 20 sprints, et états prévision, premier lancement et erreurs de saisie.

## Open questions
<!-- open -->
