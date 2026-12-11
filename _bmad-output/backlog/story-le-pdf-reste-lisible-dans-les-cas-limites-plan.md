---
title: 'Le PDF de la direction de programme reste lisible dans les cas limites'
type: bugfix
ticket: '1'
created: '2026-12-11'
status: built
baseline_revision: 'f81f60560f622f3b1525fd2b1ff3fc73e374dee1'
route: full
route_source: auto
risk: medium
review: thorough
review_source: pinned
lenses_ran: [quick, edge-case-hunter, verification-gap]
review_loop_iteration: 1
context:
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/epic-export-reimport-retrospective.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/epic-export-reimport.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/mockups/pdf-direction-de-programme.html
  - frontend/src/app/export/adr-pdf-dessine-par-jspdf.md
  - _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** REQ-01 à REQ-15 de la story ; INV-1, INV-5, INV-6, INV-11, INV-12 ; OKR-3 ; E05-REQ-13, E05-REQ-20, E05-REQ-26, INV-7, INV-9, INV-10 (tests croisés)

**Problem:** La rétrospective d'E05 (A1 à A4, A6) a trouvé que le PDF déborde au plafond et avec un long historique, renvoie en dur à la page 2, coupe des textes sans le dire, rend « e? » pour un « é » NFD, recopie un message anglais quand le code d'export a changé, accepte deux exports à la fois, promet un JSON « de la même date » qui peut ne pas exister et montre la ligne du N saisi que le JSON ne redonne pas. Aucun test ne croise deux stories d'E05.

**Approach:** Corriger la mise en page dans `export/forecast-pdf.ts` (gardes de largeur et de hauteur, renvois de page calculés), le contenu dans `ui/export-pdf` (pied, comparaison sans ligne de session, état « en cours »), garder AD-12 par le lint, puis ajouter les tests unitaires et les parcours Playwright croisés.

## Boundaries & Constraints

**Always:** INV-1 (jamais une durée sans probabilité), INV-5 (paramètre modifié signalé), INV-6 (hypothèses jointes), INV-11 (aucune erreur avalée, raison en français), INV-12 (rien ne quitte le poste). `export` ne dépend que de `model` ; jsPDF et jspdf-autotable restent chargés par `import()`. Le texte du PDF de l'exemple ne change que dans son pied. Textes de l'interface et commentaires en français.

**Never:** Changer le format Prévision, l'export ou le réimport JSON ; enregistrer un JSON avec le PDF ; lire `exportedAt` dans le PDF ; griser l'entrée « PDF » pendant un export (le second clic est ignoré) ; abaisser le budget `initial` d'Angular (hors story) ; extraire le composant modal ou le helper d'alerte (D1) ; ajouter run, feedback ou équipe aux hypothèses (E03, E04).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| REQ-01 | « é » décomposé | Titre « Équipe » en NFD | Titre « Équipe » dans le PDF, comme en NFC | — |
| REQ-02 | Hors Latin-1 | « Budget 5 k€ », « Équipe Ω » | « Budget 5 k? », « Équipe ? » | — |
| REQ-03, INV-1 | Carte au plafond | P85 Monte Carlo et Gauss « plus de 200 » | La suite du P85 finit avant le pourcentage des chances (positions mesurées) ; P85 et chances restent écrits | — |
| REQ-04, REQ-05 | Long historique | 300 sprints | Encadré borné ; « Historique : 300 sprints, moyenne … (détail page N) » ; les 300 vélocités en page de détail | — |
| REQ-06 | Renvoi juste | Comparaison et historique longs, 2 US invalides | « voir le détail page N », N = page du tableau des saisies ignorées | — |
| REQ-07 | Coupure visible | Titre sur plus de 2 lignes ; sous-ligne trop longue | La dernière ligne gardée finit par « ... » | — |
| REQ-08 | Code d'export absent | `import()` de jsPDF rejeté | Alerte « Le PDF n'a pas pu être enregistré : l'outil a été mis à jour : rechargez la page. » | Jamais le message anglais ni l'URL |
| REQ-09 | Double clic | Deux `exportPdf` pendant le chargement | Un seul fichier enregistré ; le second appel ne fait rien | — |
| REQ-12 | Pied | Tout PDF | Chaque page finit par « Calculé sur le poste du PO avec l'outil Prévision de livraison. Exportez la prévision en JSON le même jour pour pouvoir la rejouer. » | — |
| REQ-13 | Prévision réimportée | JSON d'un autre jour réimporté, puis PDF | « Prévision du <jour> », `prevision-<jour>.pdf` | — |
| REQ-14, REQ-15 | Ligne du N saisi | Note, N = 7 saisi, puis cible « Notes 1 à 10 » | L'écran garde la ligne 1 à 7 ; la comparaison du PDF ne l'a pas | — |
| REQ-10, REQ-11 | Garde d'AD-12 | `import { jsPDF } from 'jspdf'` dans `ui`, puis dans `export` | `npm run lint` en erreur dans les deux cas ; `import type` admis dans `export` | — |
| E05-REQ-20 | Image | PDF de l'exemple | La page 1 contient une image (`/Subtype /Image`) | — |
| E05-REQ-26 | Échec répété | Enregistrement qui échoue deux fois | L'alerte s'affiche, puis est réannoncée | — |
| INV-7 | Aller-retour | Exemple → PDF ; JSON exporté, « Nouvelle prévision », réimporté → PDF | Même texte dans les deux PDF | — |
| E05-REQ-13, INV-9 | Brouillon v9 | Brouillon `schemaVersion` 9 gardé, import valide puis import refusé | Valide : brouillon remplacé, avertissement retiré ; refusé : brouillon inchangé octet pour octet | — |
| INV-10 | Exemple v1 | `contract/examples/valide-moscow.json` importé, puis PDF | PDF enregistré, calcul partiel signalé | — |

</frozen-after-approval>

## Code Map

- `frontend/src/app/export/forecast-pdf.ts` -- tout le dessin. `pdfText` (l. 136) : ajouter `normalize('NFC')` en tête. `drawHeader` (l. 252, `slice(0, 2)`) et `drawSummary` (l. 322, `[0]`) : coupure sans « ... ». `drawMethodCard` (l. 365) : `p85Label` à `x + 5 + p85Width` chevauche les chances. `drawHypotheses` (l. 456) : aucune borne de hauteur. `drawDetail` (l. 524) : sait où tombent l'historique et les saisies ignorées. `buildForecastPdf` (l. 181) : `import()` sans garde. `ForecastReport` (l. 61) : `hypotheses: string[]`, `partialNotice: string | null`.
- `frontend/src/app/ui/export-pdf/forecast-report.ts` -- `partialNotice` (l. 192, « page 2 » en dur), hypothèse « Historique » (l. 103), `footer` (l. 149), `comparison` (l. 121, toutes les lignes, dont celle du N saisi).
- `frontend/src/app/ui/export-pdf/pdf-export.service.ts` -- `exportPdf` (l. 282) sans état « en cours » ; `reasonOf` (l. 322) recopie le message du navigateur.
- `frontend/src/app/model/targets.ts` -- `comparisonTargetsFor(technique, current, keptNoteMax)` et `isSameTarget` : réutiliser avec `keptNoteMax = null` pour savoir quelles cibles un réimport redonne.
- `frontend/eslint.config.js` -- `chartJsImports` et `moduleBoundaries` : modèle de la garde jsPDF ; `frontend/scripts/check-lint-rules.mjs` vérifie déjà AD-11 par `lintText` : y ajouter les cas d'AD-12.
- `frontend/e2e/pdf-text.ts` -- extracteur de texte par `Tj` ; y ajouter la lecture des positions (`Tf`, `Td`) et la présence d'une image.
- Tests existants à étendre : `src/app/export/forecast-pdf.spec.ts`, `src/app/ui/export-pdf/forecast-report.spec.ts`, `src/app/ui/export-pdf/pdf-export.service.spec.ts`, `e2e/export-pdf.spec.ts` (helpers `loadExample`, `openPdfDialog`, `savePdf`, `readPdf`) ; `e2e/brouillon.spec.ts` (`NEWER_DRAFT`, lecture du brouillon) et `e2e/export-import.spec.ts` pour les parcours croisés.
- Ne pas toucher : `contract/`, `forecast/` (le store garde `typedNoteMax` pour l'écran), `charts/`.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/app/export/forecast-pdf.ts` -- NFC dans `pdfText` ; helper `fitLines(doc, text, width, size, bold, maxLines)` qui finit la dernière ligne gardée par « ... » (titre, sous-ligne, suite du P85, hypothèses) ; carte : suite du P85 enveloppée dans la place laissée à gauche des chances (2 lignes, puis 8 pt, puis « ... ») ; encadré des hypothèses : texte complet s'il tient en six lignes au plus et dans le cadre, sinon version abrégée des hypothèses qui en ont une, sinon coupure à la hauteur du cadre avec « ... » ; `PDF_PAGE` (« {page} ») remplacé par la page de l'historique ou des saisies ignorées ; garde du chargement -- REQ-01 à REQ-08
- [x] `frontend/src/app/export/forecast-pdf.ts` -- types : `hypotheses: readonly PdfHypothesis[]` (`{ text; abbreviated?: string }`), `partialNotice` avec `{page}` ; `buildForecastPdf(report, chart, load = loadPdfLibraries)` -- testabilité de REQ-08 sans mock de module
- [x] `frontend/src/app/ui/export-pdf/forecast-report.ts` -- notice et historique abrégé avec `PDF_PAGE` ; nouveau pied ; comparaison filtrée sur `comparisonTargetsFor(technique, target)` -- REQ-05, REQ-06, REQ-12, REQ-14
- [x] `frontend/src/app/ui/export-pdf/pdf-export.service.ts` -- `#exporting` : un appel pendant un export revient sans rien faire -- REQ-09
- [x] `frontend/eslint.config.js`, `frontend/scripts/check-lint-rules.mjs` -- `@typescript-eslint/no-restricted-imports` : jsPDF et jspdf-autotable refusés hors `export`, et en valeur dans `export` (`allowTypeImports`) ; le script vérifie les deux refus et l'acceptation d'`import type` -- REQ-10, REQ-11
- [x] `frontend/e2e/pdf-text.ts` -- `pdfTextRuns(buffer)` (page, texte, x, y, taille) et `pdfHasImage(buffer, page)` -- mesures de REQ-03 et E05-REQ-20
- [x] `frontend/src/app/export/forecast-pdf.spec.ts`, `frontend/src/app/ui/export-pdf/forecast-report.spec.ts`, `frontend/src/app/ui/export-pdf/pdf-export.service.spec.ts` -- un test par ligne Vitest de la matrice (REQ-01 à 09, 12, 14, E05-REQ-20)
- [x] `frontend/e2e/export-pdf.spec.ts` (et un fichier `e2e/pdf-croise.spec.ts` pour les parcours entre stories) -- lignes Playwright de la matrice : 300 sprints, image, alerte réannoncée (`URL.createObjectURL` qui lève), INV-7, E05-REQ-13, INV-9, INV-10, REQ-12, REQ-13 (horloge réglée au jour du JSON puis au lendemain), REQ-14/15 ; mise à jour du pied attendu
- [x] `_bmad-output/.../ux-epic-pdf-direction-de-programme/EXPERIENCE.md`, `ux-epic-pdf-direction-de-programme.md`, `mockups/pdf-direction-de-programme.html` -- nouveau pied -- REQ-12
- [x] `frontend/src/app/export/adr-pdf-dessine-par-jspdf.md` -- action A6 : NFC, « ? » pour tout caractère hors Latin-1 (œ/Œ en oe/OE), imports nus de html2canvas, canvg, dompurify gardés, garde du lint -- REQ-02, REQ-11

**Acceptance Criteria:**
- OKR-3 : Le PDF de l'exemple doit toujours commencer, après l'en-tête, par la réponse de Monte Carlo.
- INV-6 : QUAND l'historique est abrégé, la page de détail doit lister toutes les vélocités.
- Quand la story est finie, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` et `npx playwright test` doivent être verts.

## Implementation Notes

- Chargement : `loadPdfLibraries(importModules?)` traduit tout rejet des deux `import()` en `PDF_TOOL_UPDATED`, l'erreur du navigateur gardée en `cause` ; `PdfExportService` reçoit le chargeur par le jeton `PDF_LIBRARY_LOADER` (valeur par défaut `loadPdfLibraries`), ce qui teste REQ-08 et REQ-09 sans mock de module.
- Carte de méthode : la place de la suite du P85 va de la fin du P85 au pourcentage des chances moins 3 mm ; une ligne garde sa position d'avant (texte de l'exemple inchangé), deux lignes commencent plus haut pour rester dans la carte.
- Encadré des hypothèses : les paramètres du modèle (INV-5) gardent toujours leur place ; seules les hypothèses sont abrégées puis coupées. Avec des vélocités à deux chiffres, 300 sprints tiendraient en entier (environ 20 lignes) : un plafond de six lignes (`MAX_FULL_HYPOTHESIS_LINES`) abrège aussi ce cas, attendu par la vérification de la story. Le test Vitest garde des vélocités de 100 à 139 (débordement du cadre) ; le test Playwright suit le cas de la story (10 à 49 points, dont un à 1).
- `pdfTextRuns` lit `Tf`, `TL`, `Td` et `T*` (jsPDF passe à la ligne par `T*` pour un texte aligné à gauche, par `Td` relatif pour un texte aligné à droite).
- Les helpers PDF de `e2e/export-pdf.spec.ts` sont passés dans `e2e/helpers.ts`, partagés avec `e2e/pdf-croise.spec.ts`.
- Non refait : l'image `mockups/pdf-direction-de-programme.png` garde l'ancien pied ; la maquette HTML et le contrat sont à jour.

## Plan Change Log

- 2026-12-11, revue n° 1. Constat : l'abréviation au-delà de six lignes contredisait la tâche « texte complet s'il tient », écrite avant ce choix ; la vérification de la story (300 sprints à deux chiffres, historique abrégé avec renvoi) ne passait pas sans lui. Modifié : texte de la tâche de `forecast-pdf.ts` et note d'implémentation. État évité : un historique de 300 valeurs en mur de chiffres sur la page 1, qui prend la place des paramètres d'E03 et E04. KEEP : le code relu tel quel (deux passes de dessin, `PDF_PAGE`, `fitLines`, plafond de six lignes, tests) ; pas de redérivation, le code suit déjà la tâche corrigée.

## Review Triage Log

Revue n° 1 (complète, demandée par la story : quick, edge-case-hunter, verification-gap). Verdicts : 0 high, 1 medium, 4 low, 6 false, 1 maybe-false.

| # | Lentille | Constat | Verdict | Route | Preuve ou action |
|---|---|---|---|---|---|
| 1 | quick, edge | Paramètres modifiés coupés si à eux seuls plus hauts que le cadre ; hypothèses effacées sans « ... » si la place restante fait moins d'une ligne (INV-5, INV-6) | maybe-false (medium si atteint) | defer | Aucun paramètre n'est modifiable aujourd'hui (`modifiedParameters: []`) ; atteignable avec E03/E04, qui devront dire où va le surplus (page de détail ?). Entrée dans `deferred-work.md`. |
| 2 | quick, edge (claim) | Plafond de six lignes non écrit dans le plan | medium | bad_plan | Plan corrigé (voir Plan Change Log) ; code gardé. |
| 3 | quick | « ... » ajouté à une hypothèse complète dont seul l'espace après dépasse | low | patch | `cutBlocks` garde entier un bloc dont toutes les lignes tiennent. |
| 4 | quick | AD-12 du spine ne dit pas la garde du lint | low | patch | Règle d'AD-12 complétée : `import()` seul, lint et `check-lint-rules.mjs`. |
| 5 | quick | `check-lint-rules.mjs` ne vérifie pas jspdf-autotable hors `export` | low | patch | Cas ajouté (`import type` de jspdf-autotable dans `ui`, refusé). |
| 6 | quick | Maquette HTML : « page 2 » en dur ; PNG avec l'ancien pied | low | rejeté | Exemple de maquette ; le contrat `EXPERIENCE.md` donne la règle « page {k} » ; PNG noté non refait. |
| 7 | quick | Tout rejet d'`import()` devient « l'outil a été mis à jour » | false | rejeté | Conforme à REQ-08 (« SI le code de l'export PDF ne se charge plus ») ; l'erreur d'origine reste en `cause`. |
| 8 | edge | `labelRoom` nul ou négatif dans la carte | false | rejeté | Textes bornés (« plus de 200 », « 100 % », « de chances en 200 sprints ») : environ 35 mm de place au pire. |
| 9 | edge | Version abrégée plus longue que la complète pour un historique court | false | rejeté | L'abréviation n'est tentée que si l'encadré déborde ; les autres hypothèses sont fixes et courtes : inatteignable. |
| 10 | edge | `partialNotice` présent mais `ignored` vide : renvoi vers l'historique | false | rejeté | Même source : `invalidNumbers` et `velocity.errors` alimentent le compte et la liste. |
| 11 | edge | `defaultParameters` ou titre des paramètres plus large que le cadre | false | rejeté | Textes constants d'environ 55 mm pour un cadre de 90 mm. |
| 12 | verification-gap | Aucun trou de vérification | — | — | — |

## Design Notes

**Renvois de page sans changer l'ordre de lecture.** La page 1 est dessinée avant le détail, qui seul sait où tombent l'historique et les saisies ignorées. Dessiner le document une fois avec la page 2 supposée, relever les pages réelles dans `drawDetail`, et le redessiner une seule fois si elles diffèrent : la page 1 ne change pas la pagination du détail, donc deux passes suffisent, et l'ordre des textes de la page 1 reste celui d'aujourd'hui (le texte de l'exemple ne bouge pas).

**Le rapport garde son texte, `export` sa mise en page.** `ui` écrit les deux versions de l'historique et le renvoi avec le jeton `PDF_PAGE` exporté par `export` ; `export` choisit la version qui tient et remplace le jeton. Aucune règle d'affichage n'est recopiée dans `export`.

```ts
hypotheses: [
  { text: `Cible : ${target} · ${storiesAndPoints}` },
  { text: `Historique : 10 sprints (28 ; 35 ; …), moyenne 28,6`,
    abbreviated: `Historique : 300 sprints, moyenne 28,6 (détail page ${PDF_PAGE})` },
]
```

**Garde du chargement.** `loadPdfLibraries` attrape le rejet des deux `import()` et lève `Error("l'outil a été mis à jour : rechargez la page")` ; toute autre erreur garde sa raison.

## Verification

**Commands:**
- `cd frontend && npm run lint` -- expected: vert, et `check-lint-rules.mjs` annonce AD-11 et AD-12 vérifiés
- `cd frontend && npm run format:check` -- expected: vert
- `cd frontend && npm test` -- expected: tous verts, dont les nouveaux tests du PDF
- `cd frontend && npm run build` -- expected: vert ; jsPDF toujours dans un chunk à la demande
- `cd frontend && npx playwright test` -- expected: tous verts (Chromium)

**Manual checks (if no CLI):**
- Avec `npm run preview` : exemple, 300 sprints dont un à 1 point, PDF « Équipe Ω » : cartes sans chevauchement, historique abrégé avec renvoi, titre « Équipe ? ».
