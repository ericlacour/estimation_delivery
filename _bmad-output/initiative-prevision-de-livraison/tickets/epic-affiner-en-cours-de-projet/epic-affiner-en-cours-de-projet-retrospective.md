---
epic: epic-affiner-en-cours-de-projet
date: 2026-12-17
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Rétrospective — Affiner une prévision en cours de projet (E07)

## Epic summary

- **Epic :** [epic-affiner-en-cours-de-projet.md](epic-affiner-en-cours-de-projet.md), quatre stories construites dans l'ordre 7.1 à 7.4.
- **Tickets :** 7.1 « US réalisées et annonce gardée », 7.2 « Sprints finis », 7.3 « Comparer et réannoncer », 7.4 « Comparaison dans le PDF ». Toutes étaient à `status: built` au moment de l'analyse ; aucun ticket inachevé.
- **Plages analysées :**

| Story | Plage | PR |
|---|---|---|
| 7.1 | `61d9e5d..30e02e5` | #46 |
| 7.2 | `30e02e5..6f49c5c` | #47 |
| Hors tickets : onglets, points réels (format v7), seuil du bundle | `6f49c5c..6ecd8b3` | #48, #49, #50 |
| 7.3 | `6ecd8b3..90d56d1` | #51 |
| 7.4 | `90d56d1..fb63127` | #52 |

- **Trace (`tickets.py trace`) :** propre. E07-REQ-01 à 39 couvertes, aucun lien de plan manquant ; OKR-2, OKR-3 et OKR-5 reliés à une exigence.
- **Éléments disponibles :** epic, stories, quatre plans avec leur Review Triage Log, PRD d'epic, arch-epic, contrat UX, diffs et commits.
- **Éléments manquants ou réduits :**
  - Journaux de session : non consultés. Pas de leçon sur le déroulé des sessions.
  - Statut de la CI des PR : non vérifié (pas de `gh` sur ce poste). Les vérifications ont été relancées en local, sous Chromium seulement.
- **Revue :** trois lentilles (`bmad-review` : adversariale, cas limites, trous de vérification) en sous-agents sur `c22a15f..d086021`, donc sur le code d'E07 **et** d'E09. Les constats propres à E09 sont dans [sa rétrospective](../epic-run-et-feedback-observes/epic-run-et-feedback-observes-retrospective.md). Chaque défaut retenu comme « rejoué » a été reproduit le 2026-12-17 ; les autres sont établis par lecture du code.

## Findings

### Rapprochement spec / code

1. **La page 2 du PDF n'a pas suivi le passage aux « sprints depuis l'annonce ».** Rejoué.
   - Constat : la comparaison des cibles garde les points totaux, écrit le P85 décalé comme une durée (« 76 sprints » au lieu de « sprint 76 ») et donne « 0 % » quand la page 1 dit « échéance passée depuis 1 sprint » (`frontend/src/app/ui/export-pdf/forecast-report.ts:189-213`).
   - Origine : la revue de 7.2 a renvoyé le PDF à 7.4, dont le ticket et le contrat UX disent « la page 2 ne change pas ».
   - Disposition : **corriger**. Contredit E07-REQ-12, E07-REQ-36 et AD-20.
   - Prévention : un report vers une story suivante se vérifie dans le ticket de cette story.
2. **« Cible livrée au sprint N » change après la livraison.** Rejoué.
   - Constat : N est le nombre de sprints passés (`ui/format.ts`, `announcementGapText`). Une cible livrée au sprint 1 devient « livrée au sprint 2 » dès qu'un sprint de plus est ajouté, à l'écran comme dans le PDF.
   - Disposition : **corriger** ; cela fausse le relevé d'OKR-1 et d'OKR-2. Il faut garder le sprint de livraison, ou écrire « Cible livrée · N sprints passés ».
3. **Écart de chances (E07-REQ-29).**
   - Constat : le bandeau donne l'écart de P85 et les deux chances côte à côte, sans calculer leur écart.
   - Disposition : **accepter** ; les deux valeurs se lisent ensemble.
4. **Réglages modifiés (E07-REQ-22).**
   - Constat : le texte demande l'écart à la valeur par défaut ; le code signale « modifié depuis l'annonce ».
   - Disposition : **corriger la spec** si le PO confirme la lecture du code.

### Données perdues ou chiffres faux

5. **« Remplacer le backlog » efface le suivi sans prévenir.** Rejoué.
   - Constat : les coches, les points réels et les marques de feedback disparaissent, sans confirmation ni annulation ; l'annonce et les sprints passés restent, donc la prévision repart du périmètre entier (`forecast/forecast-store.ts:168`). Toutes les US collées peuvent alors être cochées « vient du feedback ».
   - Disposition : **corriger** : confirmation qui nomme ce qui sera perdu, ou marques reprises par le titre. Le remplacement sans confirmation avait été accepté en E01, avant que ces marques existent.
6. **Sprints passés faux quand l'historique d'avant l'annonce est modifié.** Par lecture.
   - Constat : seuls les nombres de valeurs sont comparés (AD-15, `forecast-calculation.ts`, `refinementOf`). Retirer le plus ancien sprint et ajouter un sprint fini donne 0 sprint passé, sans alerte ; ajouter quatre vieux sprints en donne 4 de trop.
   - Disposition : **corriger** par un message quand les valeurs de l'annonce ne sont plus au début de l'historique.
7. **L'annonce perd sa date d'export pour un simple nom de sprint.** Rejoué.
   - Constat : nommer un sprint efface `exportedAt` (`forecast-store.ts`, `update`). Une prévision exportée le 01/12 puis affinée s'affiche « non exportée · gardée le 17/12/2026 ».
   - Disposition : **corriger** (E07-REQ-20, OKR-2).
8. **« dont N depuis l'annonce » compte une vélocité corrigée comme un sprint ajouté.** Rejoué.
   - Constat : corriger « 2O » en « 20 » donne « dont 1 depuis l'annonce » sans sprint ajouté (`forecast-report.ts:322`). C'est un trou du correctif de la revue de 7.4.
   - Disposition : **corriger**.
9. **Hors cible faux quand deux US ont le même titre.** Par lecture (`forecast-calculation.ts`, `doneSince`).
   - Disposition : **reporter** ; cas rare, limite du rapprochement par titre déjà assumée en 7.3.
10. **« > 99 % » au lieu de « 100 % » quand le curseur d'échéance a bougé.** Par lecture.
    - Constat : les parts sont additionnées en virgule flottante (`comparedForecastOf`) et la somme peut passer juste sous 1.
    - Disposition : **corriger**, en additionnant des nombres de tirages.

### Affichage

11. **L'aide écrit une phrase vide quand la cible est livrée.** Rejoué.
    - Constat : « Pour voir ces étapes avec vos chiffres : . » (`ui/labels.ts`, `help-dialog.ts:358`).
    - Disposition : **corriger**.
12. **Un lecteur d'écran entend « aucune US » pour une cible livrée.** Par lecture (`ui/target-comparison/target-comparison.html:74-83`).
    - Disposition : **corriger**.

### Trous de vérification

13. **Cas sans test :**
    - colonne « Annonce » du PDF quand la cible a changé ;
    - US de la cible réestimée, dans l'écart de cible ;
    - page 2 du PDF pendant l'affinage ;
    - remplacement du backlog avec des US marquées (seules les coches sont contrôlées).
    - Disposition : **corriger** avec les défauts ci-dessus.

### Taille et structure

14. **Plusieurs fichiers ont presque doublé entre `c22a15f` et `d086021` (E07 et E09 ensemble).**

| Fichier | Avant | Après |
|---|---|---|
| `forecast/forecast-calculation.ts` | 747 | 1 456 |
| `ui/velocity-card/velocity-card.ts` | 389 | 782 |
| `ui/velocity-card/velocity-card.html` | 287 | 622 |
| `model/forecast-format.ts` | 629 | 1 027 |
| `ui/format.ts` | 353 | 735 |
| `forecast/forecast-store.ts` | 437 | 732 |
| `ui/export-pdf/forecast-report.ts` | 317 | 599 |
| `styles.css` | 2 140 | 2 915 |

Disposition du constat 14 : **reporter** le découpage de `velocity-card` et de `forecast-calculation` à une story technique, avant tout nouvel ajout au suivi. `styles.css` reste un fichier unique (ADR « styles globaux sous CSP »).
15. **Frontières des modules tenues.** Le lint passe ; `engine` n'importe ni Angular, ni Chart.js, ni jsPDF ; aucun `Math.random` ni appel réseau dans `frontend/src`.

## Behavior verification

Le 2026-12-17, sur `d086021` :
- `npm run lint`, `npm run format:check` et `npm test` (perf comprise) : succès.
- `npm run build` et `npx playwright test` : 244 tests passés, Chromium seulement.
- Script Playwright temporaire, supprimé ensuite, sur le build de production : constats 1, 2, 5, 7, 8 et 11 reproduits. La page 1 du PDF donne bien l'écart daté, le tableau Annonce / Aujourd'hui et les hypothèses.
- Non exercé : Firefox, et le site en ligne sur Render.

## Previous-retro follow-through

Source : [rétrospective E04](../epic-evolution-equipe/epic-evolution-equipe-retrospective.md), section Action items.

| Action | Faite ? | Source |
|---|---|---|
| 1 — « Points Jira » dans les documents (Sofia, John) | oui | notée appliquée dans la rétrospective E04 |
| 2 — E03-REQ-17 (Sofia) | oui | notée appliquée dans la rétrospective E04 |
| 3 — Leçon « scénario de mise en page » dans AGENTS.md (PO) | aucune preuve trouvée | `AGENTS.md` ne cite pas `mise-en-page.spec.ts` |
| 4 — Extraire le bloc de l'équipe de `velocity-card` (Amelia) | non | `velocity-card.ts` passe de 389 à 782 lignes (constat 14) |

## Action items

1. **Corriger les données perdues et les chiffres faux** (constats 2, 5, 6, 7, 8, 10), avec leurs tests. Responsable : Amelia (dev). *Proposé.*
2. **Adapter la page 2 du PDF au suivi** (constat 1) et corriger la phrase « la page 2 ne change pas » du contrat UX. Responsables : PO pour l'accord, Sally pour le contrat, Amelia pour le code. *Proposé.*
3. **Corriger les textes de l'aide et du lecteur d'écran** (constats 11 et 12) et **ajouter les tests manquants** (constat 13). Responsable : Amelia. *Proposé.*
4. **Préciser E07-REQ-22** (constat 4). Responsable : Sofia. *Proposé.*
5. **Découper `velocity-card` et `forecast-calculation`** (constat 14). Responsables : Winston, puis Amelia. *Proposé.*

## Decision records

Aucune décision proposée. Les choix structurants ont déjà leur trace : AD-13 à AD-20 dans l'[arch-epic](arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md), formats v6 et v7 dans `contract/adr-format-v6-affinage.md` et `contract/adr-format-v7-points-reels.md`.

## Acceptance verdict

**accepted-with-open-items** (critères déclarés), verdict de la machine. Le PO a demandé la clôture le 2026-12-17, avant de connaître ces constats ; la fusion de la pull request de clôture vaut accord.

- Les six points du « Done when » sont démontrés par des tests, verts en local.
- Aucun ticket inachevé ; chaque exigence a au moins un test.
- Restent ouvertes les actions 1 à 5. Les plus gênantes pour un suivi réel sont les constats 1, 2 et 5.

## Open questions

- Page 2 du PDF : le PO veut-il les mêmes unités et les mêmes points restants qu'à l'écran ?
- Remplacement du backlog : confirmation, ou marques reprises par le titre ?
