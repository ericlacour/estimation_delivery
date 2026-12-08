---
id: 2
type: story
title: "Le PO édite son backlog et compare les cibles"
parent: epic-premiere-prevision
covers: [E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-08, E01-REQ-20, E01-REQ-21, E01-REQ-24]
okrs: [OKR-4, OKR-5]
invariants: [INV-1, INV-3, INV-11]
context: [_bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html]
after: [1]
refined: false
hitl: false
risk: medium
---

# Le PO édite son backlog et compare les cibles

## Description

Le PO corrige, ajoute, supprime et recolle des US dans le tableau, et compare d'un coup d'œil les chances de chaque cible de tenir l'échéance. S'appuie sur le moteur et le validateur de la story 1.

## Requirements

- **E01-REQ-05 — Case éditable :** QUAND le PO quitte une case modifiée (Tab, Entrée, clic ailleurs), l'outil doit recalculer la prévision.
- **E01-REQ-05 — Pas de recalcul à la frappe :** L'outil doit ne pas recalculer à chaque touche dans une case.
- **E01-REQ-05 — Focus conservé :** QUAND la prévision se recalcule, l'outil doit garder le focus et la position du curseur dans la case en cours.
- **E01-REQ-05 — Correction :** QUAND le PO corrige une case en rouge avec une valeur valide, l'outil doit inclure l'US dans le calcul.
- **E01-REQ-06 — Ajout :** QUAND le PO clique « + Ajouter une US », l'outil doit ajouter une ligne vide en bas et placer le curseur dans son titre.
- **E01-REQ-06 — Ligne vide :** L'outil doit ignorer sans message une ligne entièrement vide.
- **E01-REQ-07 — Suppression :** QUAND le PO clique le bouton de suppression d'une US, l'outil doit la retirer et recalculer.
- **E01-REQ-08 — Zone de collage :** QUAND le PO clique « Coller depuis Excel », l'outil doit ouvrir une zone de collage avec « Ajouter à la fin » et « Remplacer le backlog ».
- **E01-REQ-08 — Ajout à la fin :** QUAND le PO choisit « Ajouter à la fin », l'outil doit ajouter les lignes collées après les US existantes.
- **E01-REQ-08 — Remplacement :** QUAND le PO choisit « Remplacer le backlog », l'outil doit remplacer toutes les US par les lignes collées.
- **E01-REQ-08 — Même validateur :** L'outil doit valider les lignes collées et les cases modifiées par le validateur commun (AD-9).
- **E01-REQ-20 (OKR-4) — Lignes MoSCoW :** En MoSCoW, la comparaison doit afficher Les Must, Must + Should, Must + Should + Could et Tout le backlog.
- **E01-REQ-20 (OKR-4) — Lignes MVP :** En MVP, la comparaison doit afficher Le MVP et Tout le backlog.
- **E01-REQ-20 (OKR-4) — Lignes Note :** En Note, la comparaison doit afficher 1 à 10, 1 à 25, 1 à 50, 1 à N si N diffère, et Tout le backlog.
- **E01-REQ-20 (OKR-4) — Colonnes :** Chaque ligne doit afficher la cible, ses points, son P85 Monte Carlo et ses chances de tenir l'échéance.
- **E01-REQ-20 — 10 000 tirages par ligne :** Le moteur doit calculer chaque ligne avec 10 000 tirages et la graine de la Prévision.
- **E01-REQ-21 — Choix d'une ligne :** QUAND le PO clique une ligne, ou appuie sur Entrée ou Espace dessus, l'outil doit en faire la cible affichée.
- **E01-REQ-21 — Ligne active :** La comparaison doit distinguer la ligne de la cible affichée.
- **E01-REQ-24 (OKR-5) — Performance avec comparaison :** La CI doit échouer si le meilleur de cinq calculs, comparaison de cinq cibles comprise, dépasse 500 ms.

## Invariants & Boundaries

- Binding invariants: `INV-1` (jamais une date sans probabilité), `INV-3` (10 000 tirages), `INV-11` (aucune erreur avalée)
- Must not change: les règles de calcul et de validation de la story 1 ; seule l'interface de saisie change.
- Pas de colonne Gauss dans la comparaison : elle arrive avec E02.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-05 | Modifier les points d'une US puis Tab | Prévision recalculée ; focus sur la case suivante | Playwright |
| E01-REQ-05 | Corriger « 8? » en « 8 » | Case plus en rouge ; US dans le total | Playwright |
| E01-REQ-06, 07 | Ajouter une US, puis la supprimer | Ligne ajoutée avec focus ; puis retirée, prévision recalculée | Playwright |
| E01-REQ-08 | Coller 2 lignes avec « Ajouter à la fin », puis avec « Remplacer » | 12 US, puis 2 US | Playwright |
| E01-REQ-20 | Backlog MoSCoW, échéance 5 | 4 lignes avec points, P85 et chances | Playwright |
| E01-REQ-20 | Même Prévision, deux calculs | Comparaison identique | Vitest |
| E01-REQ-21 | Entrée sur « Les Must » | Cible affichée : Les Must | Playwright (clavier) |
| E01-REQ-24 | 5 calculs avec 5 cibles | Meilleur temps ≤ 500 ms | Test CI |

Verify: Corriger une US en rouge, en ajouter une, en supprimer une : la prévision suit à chaque fois. La comparaison montre chaque cible MoSCoW avec points, P85 et chances ; Entrée sur « Les Must » l'affiche.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-premiere-prevision/epic-premiere-prevision.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#component-patterns
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#key-flows
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md (AD-4, AD-9)

## Notes

- Decision: 2026-12-08 — le test de performance mesure la comparaison de cinq cibles (4 à 5 simulations par changement), pas une seule cible, comme le demande le système UX.
