---
id: 2
type: story
title: "Le PO compare les cibles avec Gauss et comprend l'écart"
parent: epic-comparaison-gauss
covers: [E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-19, E02-REQ-20, E02-REQ-21, E02-REQ-22]
okrs: [OKR-4]
invariants: [INV-1, INV-2]
context: [_bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html, _bmad-output/initiative-prevision-de-livraison/tickets/epic-premiere-prevision/epic-premiere-prevision-retrospective.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# Le PO compare les cibles avec Gauss et comprend l'écart

## Description

Le PO lit les chances Gauss de chaque cible dans la comparaison, calculées par le moteur de la story 1, et l'aide lui explique Gauss avec ses chiffres et pourquoi les deux méthodes s'écartent. Corrige au passage la comparaison en Note (rétrospective E01, D3).

## Requirements

Comparaison des cibles
- **E02-REQ-13 (OKR-4) — Colonne Gauss :** La comparaison doit afficher, pour chaque cible, ses chances Gauss de tenir l'échéance, après les chances Monte Carlo.
- **E02-REQ-13 — Couleur de méthode :** La comparaison doit afficher les chances Monte Carlo en Point et les chances Gauss en Cavalier.
- **E02-REQ-13 — Même calcul :** Les chances Gauss d'une ligne doivent égaler celles de la carte Gauss quand cette ligne est la cible affichée.
- **E02-REQ-19 — Ordre des lignes Note :** En Note, la comparaison doit classer les lignes « 1 à N » par N croissant, avant Tout le backlog.
- **E02-REQ-20 — N saisi conservé :** QUAND le PO choisit une autre ligne de la comparaison, la comparaison doit garder la ligne du N saisi par le PO.
- **E02-REQ-21 — Retour à la technique Note :** QUAND le PO revient à une cible Note après « Tout le backlog », l'outil doit reprendre le dernier N choisi.
- **E02-REQ-22 — Champ N synchronisé :** QUAND le PO choisit une ligne Note de la comparaison, le champ N doit afficher le N de cette ligne.

Aide « Comment ça marche ? »
- **E02-REQ-14 — Colonne Gauss :** QUAND le PO ouvre l'aide, l'aide doit afficher une colonne Gauss à côté de la colonne Monte Carlo, à filet gauche Cavalier.
- **E02-REQ-14 — Chiffres en cours :** La colonne Gauss doit donner la moyenne, l'écart-type et le nombre de sprints d'historique de la prévision en cours.
- **E02-REQ-14 — Courbe en cloche :** La colonne Gauss doit montrer la courbe en cloche des points livrés à l'échéance, avec un texte de remplacement chiffré.
- **E02-REQ-14 — Résultat Gauss :** La colonne Gauss doit donner le P50, le P85 et les chances Gauss de la prévision en cours.
- **E02-REQ-15 — Écart entre méthodes :** Le bas de l'aide doit expliquer pourquoi Monte Carlo et Gauss peuvent donner des résultats différents.
- **E02-REQ-15 — Aléas :** L'explication de l'écart doit dire que seule la simulation Monte Carlo tient compte du run, du feedback et de l'équipe.

## Invariants & Boundaries

- Binding invariants: `INV-1` (jamais une date sans probabilité), `INV-2` (Gauss sans aléas)
- Must not change: le calcul Gauss de la story 1 ; la comparaison reste triée et cliquable comme dans E01 (E01-REQ-20, E01-REQ-21) pour MoSCoW et MVP.
- Les textes de l'aide lisent leurs chiffres dans le résultat et les paramètres dans `model` (AD-6) ; ils ne recopient aucune valeur.
- Pas d'encadré « Et si l'équipe change ? » : il arrive avec E04.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-13 | Exemple, échéance 5 | 4 lignes MoSCoW avec chances Monte Carlo (Point) et Gauss (Cavalier) | Playwright |
| E02-REQ-13 | Ligne « Must + Should » affichée | Chances Gauss de la ligne = chances de la carte Gauss | Playwright |
| E02-REQ-19, 20 | Note, N = 30, puis clic sur « 1 à 10 » | Lignes 1 à 10, 25, 30, 50, Tout ; la ligne 30 reste | Vitest + Playwright |
| E02-REQ-21 | Note N = 30, « Tout le backlog », puis retour à une cible Note | N = 30 | Playwright |
| E02-REQ-22 | Clic sur « 1 à 25 » | Champ N = 25, sans message d'erreur | Playwright |
| E02-REQ-14 | Exemple, ouvrir l'aide | Colonne Gauss : μ 28,6, σ ≈ 7,6, 10 sprints, courbe en cloche, P50, P85, chances | Playwright |
| E02-REQ-15 | Exemple, ouvrir l'aide | Bas de l'aide : explication de l'écart, mention du run, du feedback et de l'équipe | Playwright |

Verify: Sur l'exemple, la comparaison montre les chances Gauss des quatre cibles MoSCoW, et l'aide donne μ, σ, la courbe en cloche et l'explication de l'écart. Avec un backlog en Note, N = 30 reste dans la comparaison, entre 25 et 50, après un clic sur « 1 à 10 ».

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-comparaison-gauss/epic-comparaison-gauss.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#component-patterns
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
- retrospective — _bmad-output/initiative-prevision-de-livraison/tickets/epic-premiere-prevision/epic-premiere-prevision-retrospective.md (R13, R14, D3)

## Notes

- Decision: 2026-12-09 — R13 et R14 (rétrospective E01) traités ici, car la story retouche la comparaison.
