---
title: "La comparaison à l'annonce part dans le PDF"
type: feature
ticket: '4'
created: '2026-12-16'
status: built
baseline_revision: '90d56d1566ddc84c7d45d2f98342fe441751a482'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/mockups/affinage-ecran-et-pdf.html
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E07-REQ-19, E07-REQ-20, E07-REQ-21, E07-REQ-22, E07-REQ-37 · INV-1, INV-2, INV-5, INV-6 · OKR-2, OKR-3

**Problem:** Le PDF d'une Prévision affinée donne des sprints depuis l'annonce sans dire l'annonce : la direction de programme ne lit pas l'écart d'une revue à l'autre. Une cible livrée n'a pas de PDF.

**Approach:** WHILE une Prévision a une annonce, la page 1 remplace la réponse et les deux cartes par la phrase d'écart datée et le tableau « Annonce / Aujourd'hui », à partir de la comparaison de la story 7.3 ; les hypothèses parlent en sprints de l'annonce.

## Boundaries & Constraints

**Always:** INV-1, INV-2, INV-5, INV-6. La comparaison vient de `compareToAnnouncement`, sans recalcul. Textes formatés par `ui`, mis en page par `export` (AD-12). Page 1 sur une seule page.

**Never:** Page 2 modifiée ; PDF sans annonce modifié ; Gauss dans le tableau (E07-OQ-3) ; moteur, format ou chiffres modifiés.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E07-REQ-19, 20, 21 | Affinage | `valide-v6-affinee.json` | Phrase d'écart datée du 14/11/2026, chances 31 % puis 64 % ; tableau : P85 12 et 10 (0 + 10), P50 9 et 8 (0 + 8), cible | — |
| E07-REQ-19 | Sous-ligne | Même PDF | Sprints passés, points restants, US réalisées, « Monte Carlo, 10 000 tirages » ; graphique sous le tableau | — |
| E07-REQ-20 | Jamais exportée | `exportedAt` nul | Colonne « Annonce · gardée le {date} » | — |
| E07-REQ-19 | Retard | P85 un sprint plus tard | « 1 sprint de retard sur l'annonce du {date} : sprint 9 au P85 au lieu du sprint 8 » | — |
| E07-REQ-19, 37 | Cible changée, hors cible | Must ajouté ; 8 points cochés hors cible | Les deux lignes de l'écran | — |
| E07-REQ-19 | Échéance passée | 11 passés, échéance 9 | « échéance passée depuis 2 sprints » à la place des chances d'aujourd'hui | — |
| E07-REQ-19 | Cible livrée | Toutes les US cochées | PDF proposé, texte de l'écran, ni graphique ni chiffres d'aujourd'hui | — |
| E07-REQ-11 | Annonce sans prévision | Saisie manquante à l'annonce | « Annonce du {date} sans prévision », tirets | — |
| E07-REQ-19 | Gauss | Affinage | « Gauss d'aujourd'hui : sprint {P85} au P85, {c} % (sans run, feedback ni équipe) » | Au plafond : « plus de 200 » |
| E07-REQ-22 | Run ou feedback modifié | Run 10 → 40 % | « Run : 10 % → 30 % à l'annonce, 10 % → 40 % aujourd'hui » | — |
| E07-REQ-19 | Équipe changée, run recalé | Changement passé ; US cochées | Limite d'AD-19 ; avancement du run | — |
| E07-REQ-19 | Sans annonce | Exemple | PDF identique à l'existant | — |

</frozen-after-approval>

## Code Map

- `frontend/src/app/ui/export-pdf/forecast-report.ts` -- `buildForecastReport` : textes du rapport ; `pdf-export.service.ts` : `canExport`, `exportPdf`.
- `frontend/src/app/export/forecast-pdf.ts` -- `drawSummary`, `drawChart`, `drawHypotheses` ; `LATIN1_REPLACEMENTS`. `drawDetail` ne change pas.
- `frontend/src/app/ui/format.ts` -- `announcementGapText`, `comparedP85`, `targetGapText`, `outOfTargetText`, `refinedTeamTag`, `runProgressTag`, `hazardContributionsText(…, refining)` : à reprendre.
- `frontend/src/app/forecast/forecast.service.ts` -- `announcementComparison`, `changedHazards`, `refinement`, `teamChangePassedSince`.
- `frontend/e2e/pdf-text.ts`, `helpers.ts` -- lecture du PDF.

## Tasks & Acceptance

**Execution:**
- [x] `ui/format.ts` -- phrase d'écart datée ; hypothèses de l'affinage.
- [x] `ui/export-pdf/forecast-report.ts`, `pdf-export.service.ts` -- partie `announcement` du rapport ; PDF d'une cible livrée.
- [x] `export/forecast-pdf.ts` -- page 1 de l'affinage ; `adr-pdf-dessine-par-jspdf.md` : flèche « → ».
- [x] Tests Vitest et `e2e/pdf-annonce.spec.ts` -- lignes de la matrice.

**Acceptance Criteria:**
- E07-REQ-19: WHILE une Prévision a une annonce, the system shall garder la page 1 sur une seule page dans chaque état de l'affinage, hypothèses complètes ou abrégées, jamais coupées.

## Implementation Notes

- Pas d'arrêt pour relecture du plan : le PO l'a demandée pour les stories 1 et 2 seulement (mémoire de l'epic, 2026-12-15).
- Construit dans la session, sans sous-agent : le contexte y était déjà chargé. Relecture par un sous-agent neuf.
- `frontend/angular.json` porte une ligne locale `"analytics": false`, hors de la story.

- Aides e2e de l'affinage sorties de `annonce.spec.ts` vers `e2e/refined-helpers.ts`, partagées avec `pdf-annonce.spec.ts`.
- E03-REQ-27 (durée de calcul) a dépassé sa borne sur le poste chargé ; le fichier lancé seul passe deux fois sur deux. Moteur, `forecast` et `model` inchangés.

## Plan Change Log

## Review Triage Log

| Constat | Verdict | Suite |
|---------|---------|-------|
| « dont N depuis l'annonce » compte les vélocités ignorées | `medium` : `addedSprints` vient de `entryCount`, valides ou non, alors que le total ne compte que les valides | patch : valides seulement ; test ajouté |
| Hypothèses coupées dans l'état le plus chargé | `medium` : environ 1,7 mm de marge estimés ; l'état testé n'était pas le pire | patch : forme courte de la limite d'AD-19 ; test e2e au run maximal, avec sprint sans livraison et hors cible. Une cible réestimée en plus n'est pas testée |
| Échéance déplacée : chances Monte Carlo de la nouvelle échéance en page 2 seulement | `low` : choix de la maquette, l'échéance de l'annonce garde la phrase et le tableau ; la ligne Gauss nomme son échéance | rejet, signalé au PO |
| Texte de la ligne Gauss différent de la matrice | `low` : réel | patch : texte approuvé ; l'échéance n'est nommée que si elle a bougé |
| Cible livrée : limite d'AD-19 sur une prévision absente | `low` : réel | patch : ligne retirée ; test complété |

## Design Notes

- **Flèche « → » :** hors du Latin-1 d'Helvetica, elle deviendrait « ? ». L'export l'écrit « -> », comme les tirets et guillemets typographiques (AD-12).
- **Paramètre du modèle de l'annonce (E07-REQ-22) :** aucun paramètre n'est modifiable ni enregistré dans le format aujourd'hui (INV-4) : rien ne peut différer. Le rendu « {valeur} (défaut {défaut}) » existe déjà et reste testé.
- **« (n + r) » :** sprints passés et restants, 0 compris ; absent au plafond (INV-1).
- **Échéance déplacée :** la phrase et le tableau gardent celle de l'annonce, comme le bandeau ; l'hypothèse donne les deux.
- **Changement d'équipe passé avant une réannonce** (sprint nul ou négatif) : capacité à terme seule, sans numéro de sprint.

## Verification

**Commands:**
- `cd frontend; npm run lint; npm run format:check; npm test` -- expected: succès.
- `cd frontend; npm run build; npx playwright test` -- expected: tout vert.
