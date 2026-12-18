---
epic: epic-run-et-feedback-observes
date: 2026-12-17
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Rétrospective — Run et feedback observés (E09)

## Epic summary

- **Epic :** [epic-run-et-feedback-observes.md](epic-run-et-feedback-observes.md). Exigences : [PRD d'epic](prd-epic-run-et-feedback-observes/prd-epic-run-et-feedback-observes.md), E09-REQ-01 à 23.
- **Aucun ticket :** l'epic a été construit sans `tickets.toml`, sans story ni plan. Le déroulé BMad de la rétrospective ne s'applique pas dans ce cas : ce document a été écrit à la main, sur le même modèle, à la demande du PO de clore l'epic.
- **Plages analysées :**

| Tranche du PRD | Plage | PR |
|---|---|---|
| S1, run et noms des sprints (format v8) | `3ec29c6..26fa01f` | #55 |
| S1, feedback et hors cible (format v9) | `26fa01f..7f68f8a` | #56 |
| S2, reprise des valeurs observées et PDF | `7f68f8a..2ba098e` | #57 |
| Choix confirmés, aide « Pendant le suivi » | `2ba098e..d086021` | #58, #59 |

- **Éléments manquants :** ni trace `tickets.py`, ni journal de revue, ni journaux de session consultés. Le statut de la CI n'a pas été vérifié. La couverture des exigences a été établie par lecture des tests.
- **Revue :** la même que celle d'[E07](../epic-affiner-en-cours-de-projet/epic-affiner-en-cours-de-projet-retrospective.md#epic-summary), trois lentilles sur `c22a15f..d086021`. C'est la première revue documentée du code d'E09.

## Findings

### Données perdues ou chiffres faux

1. **Faire glisser l'historique efface les noms et les parts de run.** Rejoué.
   - Constat : passer de `20 ; 22 ; 24 ; 26` à `22 ; 24 ; 26 ; 28` en une saisie efface les quatre noms, sans message, alors que trois sprints restent (`backlog-import/velocity-parser.ts`, `realignSprintDetails`). Avec des valeurs répétées, les détails peuvent passer au mauvais sprint, et le run observé devient faux (par lecture).
   - Disposition : **corriger** par un vrai alignement des deux listes. Contredit l'ADR du format v8, qui ne repart de zéro que « sans aucune valeur commune ».
2. **Après une réannonce, vider une part de run supprime son champ.** Rejoué.
   - Constat : le champ du sprint 12 disparaît et la valeur ne peut plus être ressaisie ; un sprint resté sans part de run ne peut plus en recevoir (`ui/velocity-card/velocity-card.ts:311-315`).
   - Disposition : **corriger** en comptant depuis la première annonce (E09-REQ-22).
3. **Le PDF annonce « observé : 0 US » quand aucune US n'est cochée.** Rejoué.
   - Constat : l'écran dit « Aucune US cochée » et garde le feedback ; le PDF écrit « observé : 0 US et 0 point par sprint review sur 10 sprints » (`ui/export-pdf/forecast-report.ts`).
   - Disposition : **corriger**. La direction de programme lirait une mesure que personne n'a faite, contre la décision du PO du 2026-12-16.
4. **Une part de run refusée manque dans les « Saisies ignorées » du PDF.** Par lecture.
   - Constat : le run observé porte alors sur moins de sprints, sans le dire.
   - Disposition : **corriger** (INV-11).
5. **Arrondi à un demi-pas du curseur.** Par lecture.
   - Constat : un même écart de 2,5 points donne +5 % ou « rien à ajuster » selon le réglage (`forecast-calculation.ts:458`).
   - Disposition : **corriger** avec le constat 1 ; effet faible.

### Textes et rattachement

6. **Numéro de sprint ambigu sur les US de feedback.** Par lecture.
   - Constat : « sprint fini n° 3 » compte depuis la première annonce, quand le tableau voisin appelle ce sprint 13. Retirer un « fini sans livraison » peut aussi laisser un rang plus grand que le nombre de sprints.
   - Disposition : **corriger** le libellé et borner le rang.
7. **US cochée mais invalide, annoncée « aucune US cochée ».** Par lecture (`forecast-calculation.ts`, `observedFeedbackOf`).
   - Disposition : **corriger** le message.
8. **Fichiers v6 à v8 : les US de feedback déjà présentes ne peuvent pas être cochées.** Par lecture.
   - Constat : les revues passées comptent, pas leurs US ; le feedback observé est donc trop bas.
   - Disposition : **reporter**, au PO de décider. La conversion suit E09-REQ-18 ; supprimer puis rajouter l'US contourne le problème.
9. **« Remplacer le backlog » efface aussi les marques de feedback.** Voir le constat 5 d'E07, traité là-bas.

### Trous de vérification

10. **Cas sans test :**
    - second clic sur « Reprendre les valeurs observées » quand une borne est atteinte ;
    - nouvelle prévision et JSON après la reprise ;
    - part de run à l'écran après une réannonce ;
    - sprint sans livraison puis réannonce.
    - Disposition : **corriger** avec les défauts ci-dessus.

### Processus

11. **Epic à risque moyen construit sans story ni plan.**
    - Constat : les choix du PO sont bien datés dans l'epic, mais aucune revue n'est consignée, alors que chaque revue des stories 7.1 à 7.4 avait trouvé au moins deux défauts de gravité moyenne.
    - Disposition : leçon.
    - Prévention : passer par `bmad-build`, ou au moins une revue, dès qu'un lot change le format Prévision.

## Behavior verification

Vérifications communes avec E07, le 2026-12-17 sur `d086021` : lint, format, Vitest, build et 244 tests Playwright (Chromium) verts. Constats 1, 2 et 3 reproduits sur le build de production. Firefox et Render non exercés.

## Previous-retro follow-through

L'epic précédent est E07, dont la rétrospective est écrite le même jour : rien à suivre encore.

## Action items

1. **Corriger les défauts de données et de calcul** (constats 1 à 5), avec leurs tests et ceux du constat 10. Responsable : Amelia (dev). *Proposé.*
2. **Corriger les textes** (constats 6 et 7). Responsable : Amelia. *Proposé.*
3. **Décider du cas des fichiers v6 à v8** (constat 8). Responsable : PO. *Fait le 2026-12-18 : toute US se coche dès un sprint fini.*
4. **Leçon : pas de changement de format sans plan ni revue** (constat 11), à porter dans AGENTS.md si le PO est d'accord. Responsable : PO. *Proposé.*

## Decision records

Aucune décision proposée : les formats v8 et v9 ont leur ADR dans `contract/`, les choix du PO sont datés dans les Notes de l'epic.

## Acceptance verdict

**accepted-with-open-items** (critères déclarés). Le PO a demandé la clôture le 2026-12-17, avant de connaître ces constats ; la fusion de la pull request de clôture vaut accord.

- « Après trois sprints saisis, l'écran montre l'observé à côté des hypothèses » : démontré (`e2e/feedback-observe.spec.ts`, `e2e/sprints-run.spec.ts`).
- « Reprendre les valeurs observées » signale les réglages modifiés à l'écran et dans le PDF : démontré. Le recalcul et le JSON après le clic ne sont pas vérifiés par un test dédié (constat 10).
- Chaque exigence a au moins un test.

## Open questions

- Choix de la story S1 encore notés « à confirmer par le PO » dans les Notes de l'epic : case « vient du feedback » visible dans « Suivi » seulement, revues comptées depuis la première annonce, « 0 US » affiché avec une part de run, points réels préférés aux estimés, US hors cible comptée aussi en feedback, question posée pour le feedback. Tranchés par le PO le 2026-12-18 (voir les Notes de l'epic).
- Deux choix de S2 sont dans le même cas : le texte affiché avant et après la reprise, et « comme à l'annonce » dans le PDF.
