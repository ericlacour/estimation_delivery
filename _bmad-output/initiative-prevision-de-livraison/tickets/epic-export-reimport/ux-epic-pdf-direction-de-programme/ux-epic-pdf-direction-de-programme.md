---
title: "PDF pour la direction de programme"
template: ux-epic
label: "Epic UX Design"
version: 1.1.0
status: final
created: "2026-12-10"
updated: "2026-12-11"
sources: [../epic-export-reimport.md, ../../../prd-prevision-de-livraison/prd-prevision-de-livraison.md, ../../../ux-system-prevision-de-livraison/DESIGN.md, ../../../ux-system-prevision-de-livraison/EXPERIENCE.md, ../../../../../docs/charte-graphique-ovia.md]
companions: [EXPERIENCE.md]
---

# PDF pour la direction de programme


## Table of Contents

- [Context and inherited system](#context-and-inherited-system) — epic, système UX hérité, charte
- [Screens and IA](#screens-and-ia) — menu, fenêtre d'export, pages 1 et 2
- [Flows and journeys](#flows-and-journeys) — Lina prépare la revue
- [States and edge cases](#states-and-edge-cases) — incomplet, partiel, plafond, nom vide
- [Component and visual deltas](#component-and-visual-deltas) — réponse en phrase, tableaux du PDF
- [Microcopy and accessibility](#microcopy-and-accessibility) — textes exacts
- [Mockups and visual references](#mockups-and-visual-references) — maquette promue
- [System impact and deferred](#system-impact-and-deferred) — entrée PDF du menu, Winston
- [Open questions](#open-questions)

## Context and inherited system

- Epic : [Exporter et réimporter une prévision](../epic-export-reimport.md), story 5.3 ; règle OQ-4 du [PRD](../../../prd-prevision-de-livraison/prd-prevision-de-livraison.md).
- Hérite en lecture seule du [DESIGN.md](../../../ux-system-prevision-de-livraison/DESIGN.md) et de l'[EXPERIENCE.md](../../../ux-system-prevision-de-livraison/EXPERIENCE.md) du système, et de la [charte OVIA](../../../../../docs/charte-graphique-ovia.md) (§6 : A4 paysage, sans menu ni boutons, couleurs conservées).
- Pas de `DESIGN.md` local : aucun jeton nouveau. Le contrat détaillé est dans [EXPERIENCE.md](EXPERIENCE.md).
- Contraintes : INV-1 (jamais un nombre de sprints sans probabilité), INV-2, INV-5, INV-6, INV-11, INV-12, OKR-3. La technique de production du PDF reste à choisir avec Winston.
## Screens and IA

- Décision du PO (2026-12-10) : le PDF a deux pages (option B) — page 1 de synthèse ; page 2 de détail (comparaison des cibles, liste des US de la cible, historique de vélocité).
- Décision du PO (2026-12-10) : le nom de l'équipe et du projet est saisi à l'export, pour le PDF seulement (hors format Prévision).
- Décision du PO (2026-12-10) : la phrase vient de Monte Carlo ; « PDF » est grisé tant que la prévision est incomplète ; une ligne rouge signale le calcul partiel ; « Équipe et projet » est facultatif et repris tant que l'onglet reste ouvert.
- Décision du PO (2026-12-10) : la page 1 ouvre sur la réponse en une phrase, puis Monte Carlo et Gauss en deux petites cartes (variante 1 du croquis).
- Surfaces : menu « Exporter » (entrée PDF), fenêtre « Exporter en PDF », page 1 Synthèse, pages 2 et suivantes Détail — voir [EXPERIENCE.md#information-architecture](EXPERIENCE.md#information-architecture).

## Flows and journeys

Un parcours : Lina exporte le PDF pour la revue de programme (UJ-1), avec ses branches prévision incomplète, calcul partiel et second export — voir [EXPERIENCE.md#key-flows](EXPERIENCE.md#key-flows).
## States and edge cases

Prévision incomplète (PDF grisé avec sa raison), calcul partiel (ligne rouge et détail en page 2), paramètre modifié (INV-5), nom vide, plafond, échec de l'enregistrement — voir [EXPERIENCE.md#state-patterns](EXPERIENCE.md#state-patterns).
## Component and visual deltas

- Réponse en une phrase : bloc `{colors.creme}`, filet gauche `{colors.monte-carlo}`, pourcentage en `{colors.monte-carlo-texte}` — voir [EXPERIENCE.md#page-1--synthèse](EXPERIENCE.md#page-1--synthèse).
- Tableaux du PDF (comparaison, US, historique) : reprennent `ligne-cible-active` et `bordure` ; en-tête répété à chaque page.
- Aucun jeton nouveau.
## Microcopy and accessibility

| Où | Texte |
|---|---|
| Menu | « PDF — pour la direction de programme » |
| Entrée grisée | « Complétez la prévision pour l'exporter en PDF. » |
| Fenêtre | « Exporter en PDF », « Équipe et projet », « Facultatif. Repris au prochain export tant que l'onglet reste ouvert. », « Enregistrer le PDF », « Annuler » |
| Réponse | « {chances} % de chances de livrer {cible} en {échéance} sprints » |
| Calcul partiel | « Calculé sans {n} US et {m} sprint(s) invalides : voir le détail page {k}. » ({k} : page des saisies ignorées) |
| Pied | « Calculé sur le poste du PO avec l'outil Prévision de livraison. Exportez la prévision en JSON le même jour pour pouvoir la rejouer. » |

Accessibilité : celle des fenêtres existantes ; entrée grisée focalisable avec sa raison ; texte du PDF sélectionnable, ordre de lecture visuel — voir [EXPERIENCE.md#accessibility-floor](EXPERIENCE.md#accessibility-floor).
## Mockups and visual references

- [mockups/pdf-direction-de-programme.html](mockups/pdf-direction-de-programme.html) ([aperçu PNG](mockups/pdf-direction-de-programme.png)) : menu, fenêtre, page 1, calcul partiel, page 2. Liée depuis [EXPERIENCE.md](EXPERIENCE.md). Le graphique et les « … » sont indicatifs ; le contrat prime.
## System impact and deferred

- L'entrée « PDF » du menu « Exporter » (posé par la story 5.1) et la note du système « Exporter ouvre le choix entre PDF et JSON » : à refléter dans l'[EXPERIENCE.md du système](../../../ux-system-prevision-de-livraison/EXPERIENCE.md) à la livraison de la story 5.3.
- Les hypothèses run, feedback et équipe du PDF arrivent avec E03 et E04.
## Open questions

- Technique de production du PDF (impression du navigateur ou bibliothèque intégrée au build), y compris le graphique à `devicePixelRatio` ≥ 3 et la répétition des en-têtes de tableau : Winston, avant la story 5.3.
