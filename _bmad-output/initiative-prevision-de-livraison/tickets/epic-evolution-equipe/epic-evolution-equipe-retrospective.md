---
epic: epic-evolution-equipe
date: 2026-12-14
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Rétrospective — Évolution de l'équipe (E04)

## Epic summary

- **Epic :** [epic-evolution-equipe.md](epic-evolution-equipe.md), deux stories construites dans l'ordre 4.1 puis 4.2.
- **Tickets :**
  - 4.1 « Le PO indique un changement d'équipe et la prévision en tient compte » : `status: built`, `state: review` ([plan](tickets/story-le-po-indique-un-changement-d-equipe-et-la-prevision-en-tien-plan.md)).
  - 4.2 « Le PO voit ce que le changement d'équipe change à sa prévision » : `status: built`, `state: review` ([plan](tickets/story-le-po-voit-ce-que-le-changement-d-equipe-change-a-sa-previsi-plan.md)).
  - Aucun ticket inachevé (`pending_tickets` vide). Les deux restent à `built` : leur passage à « done » revient à Sofia (`bmad-agent-po`).
- **Plages analysées :**
  - 4.1 : `f5d80d7..f50d993` (de la base du plan à la fusion de la PR #39), commits `7081f16`, `cae612b`, `354dd25`, `7a4eadc`, `29b44ce`.
  - 4.2 : `19b4d5d..976c025` (de la base du plan à la fusion de la PR #40), commits `8a2a6c7`, `1199009`.
  - Retours du PO après l'epic : `976c025..2c35a0e` (PR #41), commits `c56edb3`, `c0a1bd8`. Hors tickets, mais ils changent une règle de E03 et un libellé de E08 : analysés ici.
- **Trace (`tickets.py trace`) :** propre. E04-REQ-01 à 27 couvertes, aucune exigence orpheline, aucun lien de plan manquant. OKR-4 → E04-REQ-19 (4.2), OKR-5 → E04-REQ-20 (4.1) ; OKR-1 et OKR-2 « parked » (mesurés hors de l'outil, UJ-3).
- **Éléments disponibles :** fichier d'epic, entrées des tickets, story 4.1, les deux plans (Review Triage Log compris), diffs et commits des trois plages, statut CI des trois fusions (Chromium et Firefox verts), EXPERIENCE.md, DESIGN.md, l'esquisse, l'ébauche.
- **Éléments manquants :**
  - Journal de session de la story 4.1 : absent. Les leçons de processus de 4.1 se limitent à ce que dit son plan.
  - Pas de dossier de run (`<type>-*/`) dans l'epic.
  - Pas de rétrospective pour l'epic précédent dans l'ordre des epics (`epic-retours-du-po`).
- **Périmètre réduit :**
  - Vues agrégées calculées sur place, sans sous-agent.
  - `bmad-review` non lancé sur le diff de l'epic. Chaque story a eu sa revue « quick », et la frontière entre 4.1 et 4.2 a été relue sur place : la règle des variantes « toutes avec l'équipe » (4.1) est remplacée par « chaque facteur seul » (4.2), et le test qui fixait l'ancienne règle a été réécrit dans `1199009` (`forecast-calculation.spec.ts`).

## Findings

### Rapprochement spec / code

1. **« Prio Points » reste dans les documents de planification.**
   - Constat : la technique s'appelle « Points Jira » depuis `c56edb3`, mais l'ancien nom reste dans le [PRD](../../prd-prevision-de-livraison/prd-prevision-de-livraison.md) (6 occurrences, plus sa version HTML), le [ticket de l'initiative](../../initiative-prevision-de-livraison.md), [epic-premiere-prevision.md](../epic-premiere-prevision/epic-premiere-prevision.md), [epic-retours-du-po.md](../epic-retours-du-po/epic-retours-du-po.md), sa story, `tickets.toml` et la story 4.1. EXPERIENCE.md est à jour.
   - Disposition : **corriger** par un rapprochement de spec, à appliquer par Sofia (tickets) et John (PRD).
   - Prévention : un renommage demandé par le PO met à jour le PRD dans la même PR.
2. **Règle « ils se renforcent » changée après l'epic.**
   - Constat : E03-REQ-17 ([epic-run-et-sprint-reviews.md](../epic-run-et-sprint-reviews/epic-run-et-sprint-reviews.md), ligne 57) dit « SI l'ajout des deux dépasse la somme des ajouts seuls ». Depuis `c56edb3` (`forecast-calculation.ts`, `reinforce`), la phrase exige en plus que le run et le feedback soient réglés tous les deux, même avec un changement d'équipe (décision du PO du 2026-12-14).
   - Disposition : **corriger** par un rapprochement de spec, avec une note de décision dans l'epic E03 ou E04.
   - Prévention : —.
3. **Sections repliables sans exigence.**
   - Constat : la liste des US, le run et le feedback, et l'équipe se replient (`c56edb3`, `c0a1bd8`). EXPERIENCE.md a reçu la règle, mais aucun REQ ne la porte.
   - Disposition : **accepter**, décision du PO ; EXPERIENCE.md fait foi.
   - Prévention : —.
4. **P85 au-delà de 200 sprints.**
   - Constat : si la base sans facteur est au plafond et que l'équipe ramène le P85 en dessous, la ligne « équipe » dit « porte le P85 à plus de 200 sprints » (`forecast-calculation.ts`, `addition` : `capped = baseCapped || …`). Les chiffres affichés restent justes.
   - Disposition : **accepter** comme limite connue (décision du PO du 2026-12-14, PR #41).
   - Prévention : —.
5. **Done when de l'epic : tenu.**
   - Capacité 100 / 102 / 110 / 120 / 125 % : `format.spec.ts`, `equipe.spec.ts`.
   - P85 Monte Carlo qui bouge et Gauss qui ne bouge pas : `forecast.service.spec.ts`, `equipe.spec.ts`.
   - JSON v4 qui s'ouvre avec les mêmes chiffres : `contract-examples.spec.ts`.
   - Aller-retour v5 : `equipe.spec.ts`.
   - Perf avec changement d'équipe : cinq tests dans `forecast.service.spec.ts`.
   - CI verte sur `f50d993`, `976c025` et `2c35a0e`.

### Taille et structure

6. **`velocity-card` porte quatre blocs.**
   - Constat : vélocité, échéance, run et feedback, équipe dans un seul composant de 389 lignes TS et 287 lignes HTML. Les plages 4.1 et PR #41 y ajoutent +169 et +20 lignes au TS, +111/−44 et +146/−117 au HTML.
   - Disposition : **reporter** ; extraire le bloc de l'équipe en composant à la prochaine story qui touche ce bloc.
   - Prévention : —.
7. **`forecast-calculation.ts` atteint 747 lignes.**
   - Constat : +89 (4.1) et +140/−51 (4.2). Les variantes des ajouts au P85 (`hazardVariantsOf`, `simulateHazardVariants`, `buildHazardContributions`) forment un sous-ensemble cohérent.
   - Disposition : **reporter** ; candidat à un module `hazard-contributions.ts` si E06 ou E07 y ajoute un facteur.
   - Prévention : —.
8. **`styles.css` atteint 2 140 lignes.**
   - Constat : +208 (4.2), +57 (PR #41). Le fichier unique est voulu (CSP, en-tête du fichier).
   - Disposition : **accepter**.
   - Prévention : —.

### Duplication et motifs

9. **Deux définitions de « équipe inchangée » : corrigé.**
   - Constat : la revue de 4.2 avait trouvé un `teamChanged` privé dans `ui/format.ts`, copie de `teamChangeOf`. Il est remplacé par `teamChangeOf` dans `1199009`.
   - Disposition : clos.
   - Prévention : —.
10. **`teamBottleneckAfter` recalcule les rapports d et t.**
    - Constat : la fonction recalcule ces rapports à part de `teamCapacities` (`engine/team-capacity.ts`). Les deux suivent l'ébauche (`readTeam`, `lim`) et des tests séparés les couvrent.
    - Disposition : **accepter** (deux fonctions pures, courtes).
    - Prévention : —.

### Processus

11. **Débordement de mise en page trouvé en revue, pas au plan.**
    - Constat : le plan de 4.2 n'avait pas prévu de scénario de mise en page. L'implémentation a laissé un débordement de 14 px à 1160 × 630, run, feedback et équipe réglés ; la revue l'a fait corriger (Review Triage Log de 4.2). Même schéma en E03 : décision du 2026-12-12 dans epic-run-et-sprint-reviews.md, débordement de 11 px.
    - Disposition : leçon.
    - Prévention : tout plan qui ajoute du texte à la colonne de la prévision ajoute un scénario à `mise-en-page.spec.ts`.
12. **Marge de mise en page très faible.**
    - Constat : avec run, feedback et équipe réglés, le graphique fait 122 px à 1160 × 630 pour un minimum de 120 (rapport d'implémentation de 4.2). Les CI Chromium et Firefox de `976c025` et `2c35a0e` passent.
    - Disposition : **reporter** ; toute ligne de plus sous la carte Monte Carlo fera échouer ce scénario.
    - Prévention : voir le point 11.
13. **Story 4.2 construite sans affinage.**
    - Constat : `tickets.py find 4.2` donne `refine: true`, `refined: false`, et aucune story file. Le plan a tenu lieu d'affinage : le PO a validé les trois choix de formulation au point de contrôle.
    - Disposition : **accepter**.
    - Prévention : pour une story à `refine: true`, l'affiner avec Sofia avant `bmad-build`, ou noter dans le plan que le point de contrôle en tient lieu.

## Behavior verification

Le 2026-12-14, sur le build de production (`npm run preview`, Chromium), avec l'exemple MoSCoW, +1 développeur, goulot « les développeurs » et sprint du changement 2 :
- Monte Carlo passe de P85 6 sprints et 83 % à P85 5 sprints et 94 % ; Gauss reste à P85 6 sprints et 81 % (INV-2).
- Capacité : « avant le changement (sprint 1) : 100 % · sprint 2 : 102 % · sprint 3 : 110 % · sprint 4 : 120 % · à partir du sprint 5 : 125 %. À terme, le goulot sera les développeurs. »
- Ajouts au P85 : « Sans changement d'équipe : P85 6 sprints. Le changement d'équipe retire 1 sprint. »
- Pastilles : « Équipe 4 + 1 → 5 + 1 dès le sprint 2 », « Paramètres par défaut » (INV-5) et la note Gauss.
- Aide : encadré « Et si l'équipe change ? » avec 30 / 60 / 90 %, 0,2 / 0,2 / 0,1, 25 %, ±20 % puis ±10 %, et barres 100 / 102 / 110 / 120 / 125 %.
- PDF : non exercé à la main ; couvert par `export-pdf.spec.ts`, vert en CI.

## Previous-retro follow-through

L'epic précédent dans l'ordre des epics, `epic-retours-du-po`, n'a pas de fichier de rétrospective : il n'y a rien à suivre, et c'est l'absence du fichier, pas une liste vide.

## Action items

1. **Rapprochement de spec : « Points Jira »** (point 1). Mettre à jour le PRD et sa version HTML, le ticket de l'initiative, les epics E01 et E08, la story E08 et les `tickets.toml`. Les plans livrés gardent l'historique. Responsables : Sofia pour les tickets, John pour le PRD. *Appliqué le 2026-12-14 à la demande du PO : PRD 1.9.0, epics E01 et E08, story E08, `tickets.toml` ; les décisions datées gardent l'ancien nom.*
2. **Rapprochement de spec : E03-REQ-17** (point 2). Ajouter la condition « run et feedback réglés tous les deux » et une note de décision datée du 2026-12-14. Responsable : Sofia. *Appliqué le 2026-12-14 à la demande du PO : epic E03, story 3.2 et son tableau de vérification.*
3. **Leçon : scénario de mise en page obligatoire** (points 11 et 12). Les plans qui ajoutent du texte à la colonne de la prévision ajoutent un scénario à `mise-en-page.spec.ts`. À porter dans les pièges de l'AGENTS.md avec `bmad-project-context`. Responsable : le PO, qui décide de l'ajout. *Proposé.*
4. **Extraire le bloc de l'équipe de `velocity-card`** (point 6), à la prochaine story qui touche ce bloc. Responsable : Amelia (dev). *Reporté.*

## Decision records

- **Proposé : « Les ajouts au P85 comparent chaque facteur seul à une base sans run, feedback ni changement d'équipe ».**
  - Source : plan 4.2 (Design Notes, tableau des variantes) et commit `1199009`.
  - Exigences régies : E03-REQ-14 à 17, E04-REQ-19.
  - Pourquoi c'est un vrai choix : ce n'est pas évident sans contexte, puisque 4.1 gardait l'équipe dans chaque variante. Le choix coûte au pire une simulation de plus, et il faut le changer en bloc si un quatrième facteur arrive.
  - Approbation : approuvé par le PO le 2026-12-14 ; écrit dans [frontend/src/app/forecast/adr-ajouts-p85-par-facteur.md](../../../../frontend/src/app/forecast/adr-ajouts-p85-par-facteur.md).
- Les autres décisions de l'epic ont déjà leur trace : format v5 dans `contract/adr-format-v5-equipe.md`, identifiant `note` gardé pour Points Jira dans `contract/adr-format-v4-prio-jira.md`. Les autres décisions sont réversibles sans coût et ne passent pas le test.

## Acceptance verdict

**accepted-with-open-items** (critères déclarés), proposé par la machine et validé par le PO le 2026-12-14.

- Exigences E04-REQ-01 à 27 : couvertes et testées (trace propre).
- Invariants : INV-2 vérifié à l'écran et en test, INV-4 (paramètres lus dans `model`, aide comprise), INV-5, INV-6, et INV-7 à 10 (contrats et conversions de 4.1).
- OKR : OKR-4 (E04-REQ-19) livré ; OKR-5 (E04-REQ-20) mesuré par la CI.
- Done when : les six points sont tenus (point 5).
- Aucun ticket inachevé.
- Points ouverts suivis : actions 1, 2 et 4, et la marge de mise en page (point 12). Aucun n'est bloquant.

## Open questions

- Faut-il passer les stories 4.1 et 4.2 à « done » et clore l'epic ? C'est la décision du PO avec Sofia.
- Faut-il ajouter la leçon de mise en page (action 3) aux pièges de l'AGENTS.md ?
