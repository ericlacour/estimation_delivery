---
type: epic
title: "Run et feedback observés"
parent: initiative-prevision-de-livraison
covers: [E09, CAP-4]
okrs: [OKR-2]
invariants: [INV-2, INV-4, INV-5, INV-6, INV-7, INV-8, INV-9, INV-10, INV-11]
sources: [_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md]
companions: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md]
after: [epic-affiner-en-cours-de-projet]
refined: false
status: done
risk: medium
---

# Run et feedback observés

## Description

Pendant l'affinage, le PO indique la part de run de chaque sprint fini et marque les US nées du feedback ; l'outil compare le run et le feedback observés aux hypothèses, et le PO reprend ou non les valeurs observées. Epic E09 de l'[Epic map du PRD](../../prd-prevision-de-livraison/prd-prevision-de-livraison.md#epic-map). Exigences détaillées : [PRD d'epic E09](prd-epic-run-et-feedback-observes/prd-epic-run-et-feedback-observes.md).

## Outcome

Les hypothèses de run et de feedback de la prévision se rapprochent de ce que vit l'équipe.

## OKRs

Ligne OKR-2 du [ticket de l'initiative](../../initiative-prevision-de-livraison.md#okrs).

## Invariants

INV-2, INV-4, INV-5, INV-6, INV-7, INV-8, INV-9, INV-10, INV-11 : voir le [ticket de l'initiative](../../initiative-prevision-de-livraison.md#invariants).

## Done when

- Après trois sprints saisis, l'écran montre le run et le feedback observés à côté des hypothèses.
- « Reprendre les valeurs observées » recalcule la prévision, avec le run et le feedback signalés modifiés à l'écran et dans les exports.

## Boundaries

- Non-goal: part de run des sprints d'avant la première annonce.
- Non-goal: recalage automatique des hypothèses.
- Non-goal: changement des tailles d'US de feedback (3, 5, 8, 13).

## References

- parent — _bmad-output/initiative-prevision-de-livraison/initiative-prevision-de-livraison.md, section Capabilities
- prd — _bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md, section Epic map
- prd-epic — _bmad-output/initiative-prevision-de-livraison/tickets/epic-run-et-feedback-observes/prd-epic-run-et-feedback-observes/prd-epic-run-et-feedback-observes.md

## Notes

- Decision: 2026-12-15 — epic de suite d'E07 : E07 garde l'ajustement manuel du run et du feedback ; le calcul de l'observé vient ici. Livré après E07, avant E06. Choix du PO.
- Decision: 2026-12-15 — la vélocité saisie est la capacité totale du sprint, run compris ; la part de run se saisit en points, pour les sprints ajoutés depuis l'annonce seulement. Choix du PO.
- Decision: 2026-12-15 — feedback observé en nombre d'US et en points réels par revue ; US rattachée au dernier sprint fini ; observé affiché dès un sprint, avec un avertissement en dessous de trois. Choix du PO.
- Decision: 2026-12-15 — « Reprendre les valeurs observées » décale la rampe de run et règle le nombre d'US de feedback ; les points réels sont affichés seulement. Recalage automatique écarté. Choix du PO.
- Decision: 2026-12-15 — les points des US hors cible réalisées depuis l'annonce s'affichent à part, hors du run observé et non repris par le bouton : ce n'est ni du run ni du feedback (US faite par nécessité ou avec du temps restant en fin de sprint). Écartée : les compter dans le run observé. Choix du PO.
- Decision: 2026-12-15 — l'observé porte sur tous les sprints qui ont une part de run, réannonces comprises. Choix du PO.
- Decision: 2026-12-16 — retours du PO après essai : chaque sprint de l'historique a un nom ; un sprint fini s'ajoute avec son nom, sa vélocité et sa part de run en points ; « Suivi » compare le run observé au run estimé et pose la question « faut-il augmenter ou réduire la part de run ? ». Livré en avance sur la story S1, sans le feedback : E09-REQ-01 à 04, 07, 08, 10, 11, 20 et 22 pour le run, 17 et 18 pour la part de run (format v8). Restent la marque et le feedback observé, le hors cible à part, puis S2 (« Reprendre les valeurs observées », PDF).
- Decision: 2026-12-16 — E09-OQ-2 : l'observé est comparé au run estimé à l'avancement actuel, comme dans E09-UJ-1. Écartée : la moyenne de la rampe sur les sprints observés. Choix du PO.
- Decision: 2026-12-16 — fin de la story S1 (format v9) : E09-REQ-05, 06, 07, 09, 10, 11, 17, 18 et 23 pour le feedback et le hors cible. Reste la story S2. Choix faits pendant la réalisation, à confirmer par le PO :
  - la case « vient du feedback » n'apparaît que dans « Suivi », sous le titre des US ajoutées après un sprint fini ; une US rattachée le reste au sprint de son ajout, même cochée plus tard ;
  - le feedback observé compte les revues depuis la première annonce, réannonces comprises, comme le run ;
  - sans aucune part de run ni US cochée, aucun feedback observé n'est affiché ; avec une part de run mais aucune US cochée, l'écran donne « 0 US » et rappelle la case ;
  - les points d'une US de feedback sont ses points réels s'ils sont saisis, sinon ses points estimés ;
  - une US de feedback réalisée hors cible compte aussi dans la ligne « Hors cible », pour donner le même chiffre que le bandeau d'écart ;
  - le feedback pose la même question que le run (« faut-il augmenter le feedback ? »), avec un lien vers son curseur.
- Decision: 2026-12-16 — story S2 : E09-REQ-12 à 16, 19 et 21. Format inchangé (v9) : la reprise règle les curseurs existants. L'epic est complet. Choix faits pendant la réalisation, à confirmer par le PO :
  - sans aucune US cochée « vient du feedback », le bouton reprend le run et garde le feedback, et l'écran le dit ; un feedback à 0 se règle au curseur ;
  - l'écran dit avant le clic ce que la reprise donnerait, bornes comprises, puis après le clic ce qui a changé et les anciennes valeurs, jusqu'au changement suivant ;
  - quand rien ne changerait, le bouton reste affiché mais inactif ;
  - quand une seule borne du run est ramenée à son maximum, l'estimé peut rester sous l'observé : un nouveau clic décale encore l'autre borne ;
  - le PDF donne l'observé sur les lignes du run et du feedback ; si la valeur n'a pas changé, il dit « comme à l'annonce ».
- Decision: 2026-12-16 — trois choix de la story S2 confirmés par le PO :
  - sans aucune US cochée « vient du feedback », « Reprendre les valeurs observées » reprend le run et garde le feedback, et l'écran le dit. Écartée : mettre le feedback à 0, car un oubli de la case rendrait la prévision trop optimiste. Précise E09-REQ-15 ;
  - quand une borne du run est ramenée à la limite de son curseur et que l'estimé reste loin de l'observé, un nouveau clic décale encore l'autre borne. Écartée : un seul clic, puis le réglage au curseur ;
  - quand rien ne changerait, le bouton reste affiché mais inactif. Écartée : le masquer.
- Decision: 2026-12-17 — epic clos à la demande du PO, après la rétrospective ([epic-run-et-feedback-observes-retrospective.md](epic-run-et-feedback-observes-retrospective.md), verdict accepted-with-open-items). Construit sans tickets : PR #55, #56, #57, choix confirmés en PR #58. Défauts, tests manquants et choix encore à confirmer suivis dans la rétrospective.
- Decision: 2026-12-18 — huit choix de la réalisation tranchés par le PO :
  - confirmés : points d'une US de feedback (réels s'ils sont saisis, sinon estimés) ; question posée pour le feedback, avec son lien ; reprise dite avant et après le clic ; observé dans le PDF, avec « comme à l'annonce » ;
  - revues comptées depuis la première annonce, réannonces comprises, comme le run : confirmé sur recommandation (un observé remis à zéro à chaque réannonce redeviendrait peu fiable). Écartée : repartir de l'annonce en cours ;
  - US de feedback réalisée hors cible comptée aussi dans « Hors cible » : confirmé sur recommandation, pour donner le chiffre du bandeau d'écart. Écartées : feedback seul, hors cible seul ;
  - changé : toute US se coche « vient du feedback » dès un sprint fini, même présente avant ; sans rattachement, elle est rattachée au dernier sprint fini au moment où elle est cochée (précise E09-REQ-05, 06). Les US des fichiers v6 à v8 deviennent ainsi cochables. La case reste dans « Suivi » seulement ;
  - changé : sans US cochée, l'écran ne donne plus « 0 US » face à l'estimé, seulement le rappel de la case, comme le PDF (sur recommandation : c'est le plus souvent un oubli, pas un feedback nul).
