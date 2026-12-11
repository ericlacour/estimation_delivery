---
name: PDF pour la direction de programme
status: final
updated: "2026-12-11"
sources:
  - ../epic-export-reimport.md
  - ../../../prd-prevision-de-livraison/prd-prevision-de-livraison.md
  - ../../../ux-system-prevision-de-livraison/DESIGN.md
  - ../../../ux-system-prevision-de-livraison/EXPERIENCE.md
  - ../../../../../docs/charte-graphique-ovia.md
---

# PDF pour la direction de programme — EXPERIENCE.md

Contrat de l'export PDF de l'epic E05 (story 5.3). Il hérite des jetons du [DESIGN.md du système](../../../ux-system-prevision-de-livraison/DESIGN.md) et des règles de l'[EXPERIENCE.md du système](../../../ux-system-prevision-de-livraison/EXPERIENCE.md), sans les recopier. La maquette [mockups/pdf-direction-de-programme.html](mockups/pdf-direction-de-programme.html) illustre ce contrat ; en cas de désaccord, ce contrat prime.

## Foundation

- Lecteur : la direction de programme. Elle ne connaît pas l'outil ; elle juge une date et sa fiabilité, et compare d'une revue à l'autre (OKR-3).
- Le PO produit le PDF sur son poste, sans réseau (INV-12), et l'envoie lui-même avec le JSON s'il le veut.
- Format : A4 paysage, sans menu ni bouton, couleurs conservées (charte OVIA, §6). Aptos, puis Arial. Monte Carlo en `{colors.monte-carlo}`, Gauss en `{colors.gauss}` ; aucun bleu.

## Information Architecture

| Surface | Atteinte depuis | Rôle | Exigences |
|---|---|---|---|
| Menu « Exporter », entrée « PDF — pour la direction de programme » | Bandeau | Lancer l'export PDF | E05-REQ-01 (menu Exporter) |
| Fenêtre « Exporter en PDF » | Entrée « PDF » | Saisir « Équipe et projet », puis « Enregistrer le PDF » | E05 S3 |
| PDF, page 1 — Synthèse | Fichier enregistré | Réponse, deux méthodes, graphique, hypothèses | INV-1, INV-5, INV-6, OKR-3 |
| PDF, page 2 et suivantes — Détail | Fichier enregistré | Comparaison des cibles, US de la cible, historique, saisies ignorées | INV-6, INV-11 |

Le PDF n'est jamais réimporté : seul le JSON l'est (E05-REQ-04).

## Component Patterns

### Fenêtre « Exporter en PDF »

- Même forme que les confirmations existantes (`fenetre-aide`, voile, coins `{rounded.xl}`).
- Un champ « Équipe et projet », facultatif, 80 caractères au plus. Le champ a le focus à l'ouverture.
- Le champ reprend le dernier nom saisi tant que l'onglet reste ouvert ; rien n'est enregistré dans le navigateur ni dans la Prévision (décision du PO).
- Boutons « Enregistrer le PDF » (principal) et « Annuler ». Entrée valide, Échap annule ; le focus revient au bouton « Exporter ».
- Le fichier s'appelle `prevision-AAAA-MM-JJ.pdf`, daté du jour de l'export, comme le JSON.

### Page 1 — Synthèse

De haut en bas :

1. **En-tête.** Rubrique « Prévision de livraison », puis le nom saisi en titre (`{colors.titre}`). Sans nom, le titre est « Prévision de livraison » seul. À droite : « Prévision du JJ/MM/AAAA » et « Page 1 / N ». Filet dégradé du bandeau dessous.
2. **Réponse.** Une phrase, issue de Monte Carlo : « {chances} % de chances de livrer {cible} en {échéance} sprints ». Le pourcentage en `{colors.monte-carlo-texte}`. Sous-ligne : « 85 % de chances en {P85} sprints, 50 % en {P50} sprints · {n} US, {points} points · Monte Carlo, 10 000 tirages ». Au plafond, « en plus de 200 sprints » (règle de l'écran).
3. **Calcul partiel.** Si des saisies sont ignorées, une ligne `alerte-erreur` sous la réponse : « Calculé sans {n} US et {m} sprint(s) invalides : voir le détail page {k}. », {k} étant la page des saisies ignorées (INV-11).
4. **Deux cartes de méthode,** petites : Monte Carlo puis Gauss, chacune avec P85, P50 et chances dans l'échéance (INV-1). La carte Gauss rappelle « sans run, feedback ni équipe » (INV-2).
5. **Graphique** à gauche, comme à l'écran : barres Monte Carlo, courbe Gauss pointillée, échéance marquée. Dessiné avec `devicePixelRatio` ≥ 3.
6. **Hypothèses** à droite (INV-6) : cible et points, échéance, historique (nombre de sprints, valeurs, moyenne), run, feedback et équipe quand les epics E03 et E04 les livrent, nombre de tirages, graine, date de la prévision. Puis « Paramètres du modèle : par défaut », ou chaque paramètre modifié avec sa valeur par défaut et sa nouvelle valeur, en `{colors.erreur-texte}` (INV-5). L'encadré ne déborde jamais : un historique qui n'y tient pas devient « Historique : {n} sprints, moyenne {m} (détail page {k}) », toutes les valeurs restant en page de détail ; un texte coupé finit par « ... ».
7. **Pied.** « Calculé sur le poste du PO avec l'outil Prévision de livraison. Exportez la prévision en JSON le même jour pour pouvoir la rejouer. » À droite : « OVIA · Pilotage agile ». Le PDF n'enregistre pas de JSON et reste daté du jour de l'export PDF, même pour une prévision réimportée (décisions du PO du 2026-12-11).

### Page 2 et suivantes — Détail

Même en-tête réduit (titre et « Page k / N »), puis :

1. **Comparaison des cibles.** Le tableau de l'écran : cible, points, P85 Monte Carlo, chances Monte Carlo et Gauss dans l'échéance. La cible du PDF est surlignée (`ligne-cible-active`). Seules y figurent les cibles qu'un réimport du JSON redonne : la ligne d'un N saisi puis quitté reste à l'écran, pas dans le PDF.
2. **US de la cible.** Tableau numéro, titre, points, priorité, dans l'ordre du backlog. Le tableau continue sur les pages suivantes si besoin ; son en-tête se répète à chaque page. Les US hors cible ne figurent pas.
3. **Historique de vélocité.** Sprint 1 à n, du plus ancien au plus récent, avec la moyenne et l'écart-type.
4. **Saisies ignorées** (seulement en calcul partiel) : chaque US ou sprint ignoré, avec sa raison, comme à l'écran (INV-11).

## State Patterns

| État | Menu « Exporter » | PDF |
|---|---|---|
| Prévision calculée | « PDF » actif | Pages 1 et 2 complètes |
| Prévision incomplète (backlog, cible ou historique manquant) | « PDF » grisé, raison au survol et au focus : « Complétez la prévision pour l'exporter en PDF. » ; « JSON » reste actif | — |
| Calcul partiel | « PDF » actif | Ligne rouge sous la réponse, qui renvoie à la page de la liste « Saisies ignorées » |
| Paramètre modifié | « PDF » actif | Paramètre nommé avec défaut et nouvelle valeur (INV-5) |
| Nom vide | « Enregistrer le PDF » actif | Titre « Prévision de livraison » seul |
| Résultat au plafond (> 200 sprints) | « PDF » actif | « plus de 200 sprints », comme à l'écran |
| Échec de l'enregistrement | Message `alerte-erreur` sous le bandeau, avec la raison ; la Prévision ne change pas | — |

Pas d'état de chargement visible : la page est produite sur le poste, sans réseau.

## Accessibility Floor

- La fenêtre d'export suit celle de « Nouvelle prévision » : focus piégé, Échap, retour du focus.
- L'entrée « PDF » grisée garde le focus clavier et annonce sa raison (`aria-disabled`, `aria-describedby`).
- Le PDF garde le texte sélectionnable et un ordre de lecture identique à l'ordre visuel ; le graphique porte le texte de remplacement de l'écran (P50, P85 et probabilités des deux méthodes).

## Key Flows

**Lina prépare la revue de programme (UJ-1).**

1. Lina a sa prévision à l'écran : 83 % de chances de livrer Must + Should en 5 sprints.
2. Elle clique « Exporter », puis « PDF — pour la direction de programme ».
3. La fenêtre propose « Équipe et projet ». Elle saisit « Équipe Atlas — Projet Portail client » et choisit « Enregistrer le PDF ».
4. Le fichier `prevision-2026-12-10.pdf` est enregistré sur son poste. Elle exporte aussi le JSON pour pouvoir rejouer la prévision.
5. Elle envoie le PDF à la direction de programme, qui lit la réponse en première ligne.

Branches :
- Prévision incomplète : l'entrée « PDF » est grisée et dit quoi compléter ; Lina complète, puis exporte.
- Deux US invalides : le PDF part, avec la ligne rouge sous la réponse et le détail à la page qu'elle cite.
- Second export dans le même onglet : le champ reprend « Équipe Atlas — Projet Portail client ».
