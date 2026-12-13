---
id: 1
type: story
title: "Le PO indique un changement d'équipe et la prévision en tient compte"
parent: epic-evolution-equipe
covers: [E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-06, E04-REQ-07, E04-REQ-08, E04-REQ-09, E04-REQ-10, E04-REQ-11, E04-REQ-12, E04-REQ-13, E04-REQ-14, E04-REQ-15, E04-REQ-16, E04-REQ-20, E04-REQ-22, E04-REQ-23, E04-REQ-24, E04-REQ-25]
okrs: [OKR-1, OKR-2, OKR-5]
invariants: [INV-2, INV-3, INV-4, INV-7, INV-8, INV-9, INV-10]
context: [_bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html, _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, docs/ebauche/prevision-de-livraison.html, contract/forecast.schema.json, contract/adr-format-v4-prio-jira.md]
after: [epic-premiere-prevision]
refined: true
hitl: false
risk: high
---

# Le PO indique un changement d'équipe et la prévision en tient compte

## Description

Le PO saisit l'équipe pendant l'historique et à venir, le goulot et le sprint du changement ; Monte Carlo et la comparaison des cibles en tiennent compte, Gauss non. L'équipe entre dans le JSON (version 5) et revient au rechargement. Ce que le changement ajoute au P85, la capacité affichée sprint par sprint, le PDF et l'aide viennent avec la story 2.

## Requirements

Saisie de l'équipe
- **E04-REQ-01 — Composition :** L'écran doit afficher un bloc « Composition de l'équipe » dans la section « Vélocité et échéance », sous les curseurs du run et du feedback.
- **E04-REQ-01 — Quatre champs :** Le bloc doit faire saisir les développeurs et les testeurs, pendant l'historique et à venir.
- **E04-REQ-01 — Monte Carlo seulement :** Le bloc doit rappeler que l'équipe ne compte que pour Monte Carlo.
- **E04-REQ-02 — Bornes :** Chaque champ doit accepter un entier : de 1 à 30 développeurs pendant l'historique, de 0 à 30 à venir, de 0 à 15 testeurs.
- **E04-REQ-02 — Saisie hors bornes :** SI le PO saisit une valeur hors bornes ou non entière, ALORS l'écran doit montrer le champ en cause et la raison.
- **E04-REQ-03 — Goulot :** Le bloc doit proposer une liste « Qui était le goulot ? » : équilibré, les testeurs, ou les développeurs.
- **E04-REQ-04 — Sprint du changement :** Le bloc doit proposer un curseur « Nouvelle équipe à partir du sprint n° », de 1 à 12, réglable comme l'échéance.
- **E04-REQ-06 — Valeurs par défaut :** Au premier lancement, le bloc doit proposer 4 développeurs et 1 testeur, avant et après, un goulot équilibré et le sprint 1.
- **E04-REQ-12 — Sans testeur :** SI l'équipe avait des testeurs et n'en a plus, ALORS le bloc doit dire que les développeurs devront tester eux-mêmes.
- **E04-REQ-25 — Brouillon :** QUAND le PO recharge la page, l'outil doit restituer les quatre effectifs, le goulot et le sprint du changement.

Capacité de l'équipe (règles de `readTeam` dans l'ébauche)
- **E04-REQ-05 — Équipe inchangée :** SI la composition à venir égale celle de l'historique, ALORS le moteur doit appliquer la vélocité tirée sans facteur d'équipe ni tirage de plus.
- **E04-REQ-07 — Montée en compétence :** Le moteur doit compter chaque arrivant pour 30 %, 60 % puis 90 % d'un collègue sur ses trois premiers sprints, puis 100 %.
- **E04-REQ-08 — Accompagnement :** Le moteur doit retirer à son rôle 0,2, 0,2 puis 0,1 personne par arrivant sur ses trois premiers sprints.
- **E04-REQ-09 — Départ :** SI un rôle perd des personnes, ALORS le moteur doit baisser sa capacité dès le sprint du changement, sans rampe.
- **E04-REQ-09 — Avant le changement :** Avant le sprint du changement, le moteur doit appliquer la capacité de l'historique, 100 %, sans incertitude.
- **E04-REQ-10 — Rôle limitant :** Le moteur doit prendre pour capacité celle du rôle le plus limitant, rapportée à l'historique.
- **E04-REQ-10 — Réserve :** Le moteur doit majorer de 25 % la capacité du rôle qui n'était pas le goulot ; avec un goulot équilibré, aucun rôle n'a de réserve.
- **E04-REQ-10 — Sans testeur dans l'historique :** SI l'historique n'a aucun testeur, ALORS le moteur doit calculer la capacité sur les seuls développeurs.
- **E04-REQ-11 — Capacité plancher :** Le moteur doit relever à 5 % de l'historique toute capacité de sprint plus basse.
- **E04-REQ-13 — Incertitude :** Le moteur doit multiplier la capacité par un facteur tiré entre 0,8 et 1,2 sur les trois premiers sprints de la nouvelle équipe.
- **E04-REQ-13 — Incertitude ensuite :** À partir du quatrième sprint de la nouvelle équipe, le moteur doit tirer ce facteur entre 0,9 et 1,1.
- **E04-REQ-13 — Paramètres :** `model` doit définir une seule fois la rampe, l'accompagnement, la réserve, l'incertitude et le plancher, aux valeurs de l'ébauche (INV-4).

Prévision
- **E04-REQ-14 — Monte Carlo avec l'équipe :** À chaque sprint, le moteur doit multiplier la vélocité tirée par la capacité du sprint, avant d'en retirer le run.
- **E04-REQ-14 — Même résultat :** À saisies et graine égales, le moteur doit rendre les mêmes P50, P85 et chances, équipe comprise (INV-7).
- **E04-REQ-15 — Gauss sans l'équipe :** La loi de Gauss doit rendre les mêmes P50, P85 et chances, quelle que soit l'équipe saisie (INV-2).
- **E04-REQ-16 — Comparaison avec l'équipe :** La comparaison des cibles doit calculer chaque ligne avec le changement d'équipe saisi.
- **E04-REQ-16 — Ligne de la cible :** La ligne de la cible affichée doit donner le même P85 et les mêmes chances que la carte Monte Carlo.
- **E04-REQ-20 (OKR-5) — Temps de réponse réaliste :** La CI doit échouer si le cas réaliste de E03-REQ-27, plus un développeur au sprint 1, dépasse 500 ms.
- **E04-REQ-20 (OKR-5) — Temps de réponse au maximum :** La CI doit échouer si le cas maximal de E03-REQ-27, plus un développeur au sprint 1, dépasse 1 500 ms.

Format Prévision v5
- **E04-REQ-22 — JSON :** L'export JSON doit contenir les quatre effectifs, le goulot et le sprint du changement, en `schemaVersion` 5 (INV-6, INV-8).
- **E04-REQ-22 — Aller-retour :** QUAND le PO réimporte ce JSON, l'outil doit redonner la même équipe et les mêmes P50, P85 et chances.
- **E04-REQ-23 — Conversion :** QUAND l'outil lit un JSON ou un brouillon de version 1 à 4, il doit le convertir en version 5, avec l'équipe par défaut.
- **E04-REQ-23 — Mêmes chiffres :** Un fichier converti doit donner les mêmes P50, P85 et chances qu'avant la conversion (INV-7, INV-10).
- **E04-REQ-24 — JSON hors bornes :** SI un JSON v5 porte une équipe, un goulot ou un sprint hors bornes, ALORS l'outil doit refuser tout le fichier avec sa raison (INV-9).

## Invariants & Boundaries

- Binding invariants: `INV-2` (Gauss sans aléas), `INV-3` (10 000 tirages), `INV-4` (paramètres par défaut), `INV-7` (prévision rejouable), `INV-8` (aller-retour sans perte), `INV-9` (format versionné), `INV-10` (conversion des anciennes versions) ; `INV-6` (hypothèses jointes) pour le JSON seulement.
- Must not change: la loi de Gauss, ses chiffres et sa carte ; les chiffres de l'exemple quand l'équipe est inchangée ; le run et le feedback, appliqués après la capacité comme avant.
- La composition, le goulot et le sprint du changement sont des saisies du PO, pas des paramètres du modèle : les changer ne signale aucun paramètre modifié (INV-5).
- Un seul changement d'équipe par prévision (décision du PO du 2026-12-13).
- Hors story (story 2) : la capacité sprint par sprint et le goulot à venir à l'écran, la ligne « équipe » dans les ajouts au P85, les hypothèses de l'écran et du PDF, le PDF et l'encadré d'aide.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-01, 03, 04, 06 | Premier lancement | Bloc sous le run et le feedback : 4 et 1, 4 et 1, « Équilibré », sprint 1 ; curseur réglable au clavier | Playwright |
| E04-REQ-02 | 0 développeur pendant l'historique, puis 16 testeurs, puis 2,5 | Champ en cause et raison affichés pour chaque saisie | Playwright |
| E04-REQ-05 | Exemple, équipe inchangée, autre goulot, autre sprint | P85 6, P50 5 et chances d'avant la story ; Gauss inchangé | Vitest + Playwright |
| E04-REQ-07, 08, 10 | 4 dév et 1 testeur, puis 5 dév ; goulot : les développeurs ; sprint 1 | Capacité 1,025 ; 1,10 ; 1,20 ; 1,25 aux sprints 1 à 4 | Vitest (moteur) |
| E04-REQ-10 | Même équipe, goulot équilibré | Capacité 1 à chaque sprint : le testeur limite | Vitest (moteur) |
| E04-REQ-09 | 4 dév puis 3, goulot : les développeurs, sprint 3 | Capacité 1 aux sprints 1 et 2, 0,75 dès le sprint 3 | Vitest (moteur) |
| E04-REQ-10 | 4 dév et 0 testeur, puis 4 dév et 2 testeurs | Capacité 1 à chaque sprint | Vitest (moteur) |
| E04-REQ-11, 12 | 1 testeur puis 0, goulot équilibré | Capacité 0,05 ; message « les développeurs devront tester eux-mêmes » | Vitest + Playwright |
| E04-REQ-13 | 4 puis 5 dév, goulot : les développeurs, graine fixe | Facteur d'incertitude dans [0,8 ; 1,2] aux sprints 1 à 3, dans [0,9 ; 1,1] ensuite | Vitest (moteur) |
| E04-REQ-14 | Exemple, 4 puis 5 dév, goulot : les développeurs, sprint 1 | P85 Monte Carlo < 6 ; même P85 sur deux calculs à graine égale | Vitest + Playwright |
| E04-REQ-14 | Même équipe, puis run 10 % → 30 % en plus | P85 avec équipe et run ≥ P85 avec l'équipe seule ; run toujours plafonné à 90 % | Vitest (moteur) |
| E04-REQ-15 | Exemple, avec et sans changement d'équipe | Gauss : mêmes P50, P85 et chances | Vitest |
| E04-REQ-16 | Exemple, 4 puis 5 dév, goulot : les développeurs | Ligne « Must + Should » = carte Monte Carlo (P85, chances) | Playwright |
| E04-REQ-20 | Meilleur de cinq calculs, Note, run 20 → 40 %, feedback 2, +1 dév au sprint 1 | ≤ 500 ms | Vitest (perf) |
| E04-REQ-20 | Meilleur de cinq calculs, Note, run et feedback au maximum, +1 dév au sprint 1 | ≤ 1 500 ms | Vitest (perf) |
| E04-REQ-22 | Équipe changée, export JSON, « Nouvelle prévision », réimport | `schemaVersion` 5 ; même équipe, mêmes P50, P85 et chances | Playwright |
| E04-REQ-23 | `contract/examples/valide-v4-jira.json`, brouillon v4 | Converti en v5, équipe par défaut, mêmes chiffres | Vitest + Playwright |
| E04-REQ-24 | JSON v5 avec 31 développeurs, puis goulot « chefs », puis sprint 13 | Fichier refusé, raison affichée, prévision inchangée | Vitest + exemples invalides dans `contract/examples/` |
| E04-REQ-25 | Équipe changée, rechargement de la page | Mêmes effectifs, goulot et sprint | Playwright |

Verify: Avec `npm run preview`, charger l'exemple, passer de 4 à 5 développeurs (goulot : les développeurs) au sprint 1 : le P85 Monte Carlo baisse, Gauss ne bouge pas, la comparaison suit ; un JSON exporté puis réimporté redonne les mêmes chiffres ; un JSON v4 s'ouvre avec les mêmes chiffres qu'avant.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-evolution-equipe/epic-evolution-equipe.md, section Requirements
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md (emplacement réservé)
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md (section « Vélocité et échéance »)
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html (« Composition de l'équipe · Monte Carlo seulement »)
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md (AD-1, AD-4, AD-5, AD-6, AD-11)
- contract — contract/forecast.schema.json ; contract/adr-format-v4-prio-jira.md (conversion des anciennes versions)
- draft — docs/ebauche/prevision-de-livraison.html (fonctions `readTeam` et `simulate`, bloc « Composition de l'équipe »)

## Notes

- Decision: 2026-12-13 — risque élevé : la story change le moteur, le format Prévision (v5) et le temps de calcul de la comparaison. Contrôle au-delà des critères : le build terminé, rejouer à la main sur le site de preview le cas de l'epic (+1 dév, goulot : les développeurs) et mesurer le temps de réponse, run et feedback au maximum, technique Prio Points.
- Decision: 2026-12-13 — une seule montée de version (v5) porte toute l'équipe ; la story 2 n'ajoute aucun champ au format.
- Decision: 2026-12-13 — les contrôles sont ceux de l'ébauche : quatre champs numériques, une liste pour le goulot et un curseur pour le sprint du changement.
- Decision: 2026-12-13 — une saisie hors bornes à l'écran est montrée en rouge avec sa raison (comme une vélocité invalide, INV-11), et Monte Carlo garde la dernière équipe valide jusqu'à correction ; l'ébauche, elle, corrigeait en silence.
- Decision: 2026-12-13 — E04-REQ-13 « les trois sprints qui suivent le changement » se lit comme dans l'ébauche : le sprint du changement et les deux suivants.
- Decision: 2026-12-13 — un brouillon ou un JSON de version 1 à 3 passe d'abord par sa conversion actuelle en v4, puis en v5.
