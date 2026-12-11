---
title: 'Le PO exporte le PDF pour la direction de programme'
type: feature
ticket: '3'
created: '2026-12-11'
status: in-review
baseline_revision: '6ce39478e9233ab68dc9a0a1a3644de976cc3fda'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
  - frontend/src/app/export/adr-pdf-dessine-par-jspdf.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/mockups/pdf-direction-de-programme.html
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E05-REQ-15, E05-REQ-16, E05-REQ-17, E05-REQ-18, E05-REQ-19, E05-REQ-20, E05-REQ-21, E05-REQ-22, E05-REQ-23, E05-REQ-24, E05-REQ-25, E05-REQ-26 · INV-1, INV-2, INV-5, INV-6, INV-11, INV-12 · OKR-3

**Problem:** Le menu « Exporter » ne propose que le JSON : le PO n'a pas de document lisible par la direction de programme, qui garde l'Excel en revue (OKR-3).

**Approach:** Entrée « PDF — pour la direction de programme » dans le menu, fenêtre « Exporter en PDF » (champ « Équipe et projet » gardé en mémoire), un rapport tout formaté construit par `ui`, l'image PNG du graphique produite par `charts`, puis deux pages A4 paysage dessinées par jsPDF et jspdf-autotable, chargés à la demande dans `export` (AD-12), enregistrées par `Blob` comme le JSON.

## Boundaries & Constraints

**Always:** INV-1 (toute durée avec sa probabilité ; « plus de 200 sprints » au plafond), INV-2 (carte Gauss « sans run, feedback ni équipe »), INV-5 (« Paramètres du modèle : par défaut », ou chaque paramètre modifié avec défaut et nouvelle valeur), INV-6 (cible et points, échéance, historique, 10 000 tirages, graine, date), INV-11 (calcul partiel signalé page 1, chaque saisie ignorée listée avec sa raison), INV-12 (aucune requête réseau ; CSP inchangée, sans `'unsafe-eval'`). `export` n'importe que `model`, jsPDF et jspdf-autotable ; Chart.js reste dans `charts` (AD-3). Texte en Helvetica, espaces insécables remplacées par des espaces normales (AD-12). Monte Carlo `#FF2822`, Gauss `#82072A`, aucun bleu.

**Never:** pas de `schemaVersion` 3 ni de nom d'équipe dans la Prévision, le JSON ou le stockage du navigateur. Pas d'hypothèses run, feedback ni équipe (E03, E04). Pas de changement de l'export ni du réimport JSON (stories 5.1, 5.2). Pas d'impression du navigateur, pas de html2canvas, canvg ni dompurify dans le build. Pas de texte de remplacement du graphique dans le PDF (décision du PO).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E05-REQ-15, 16, 19, 20 | Export nommé | Exemple, « Exporter » → « PDF », « Équipe Atlas », « Enregistrer le PDF » | `prevision-<date du jour>.pdf` ; titre « Équipe Atlas » ; « 83 % de chances de livrer Must + Should en 5 sprints » ; « 85 % de chances en 6 sprints, 50 % en 5 sprints » ; Gauss 81 % et « sans run, feedback ni équipe » | — |
| E05-REQ-21, 22 | Hypothèses | Même PDF | Historique (10 sprints, valeurs, moyenne), cible et points, échéance 5, 10 000 tirages, graine, date ; « Paramètres du modèle : par défaut » | — |
| E05-REQ-22 | Paramètre modifié | Rapport avec un paramètre modifié (Vitest) | Paramètre nommé avec valeur par défaut et nouvelle valeur | — |
| E05-REQ-16 | Nom vide | Champ vide | Titre « Prévision de livraison » seul | — |
| E05-REQ-16 | Annuler | « Annuler », puis Échap | Aucun téléchargement ; focus sur « Exporter » | — |
| E05-REQ-17 | Nom repris | Second export dans l'onglet ; puis rechargement | Champ prérempli « Équipe Atlas » ; vide après rechargement ; aucune clé ajoutée au stockage local | — |
| E05-REQ-18 | Prévision incomplète | Écran vide | « PDF » `aria-disabled`, raison « Complétez la prévision pour l'exporter en PDF. » ; « JSON » actif | Clic sur « PDF » sans effet |
| E05-REQ-23, 24, INV-11 | Calcul partiel | Exemple avec 2 US invalides | Page 1 : « Calculé sans 2 US invalides : voir le détail page 2. » (une partie à zéro est omise) ; détail : chaque US ignorée avec sa raison | — |
| E05-REQ-25 | Longue cible | Cible de plus de 40 US | US de la cible seules, ordre du backlog ; en-tête du tableau répété sur chaque page | — |
| E05-REQ-19, INV-1 | Plafond | Résultat avec P85 > 200 (Vitest) | « plus de 200 sprints » | — |
| E05-REQ-26 | Échec | Dessin ou enregistrement qui lève (Vitest) | Raison sous le bandeau ; Prévision inchangée | Message `alerte-erreur`, effacé au prochain export |
| INV-12, AD-7 | Réseau | Export PDF | Aucune requête hors origine (`blob:`, `data:` admis) ; aucune violation CSP en console | — |

</frozen-after-approval>

## Code Map

- `frontend/package.json` -- ajouter `jspdf` `~4.2.1` et `jspdf-autotable` `~5.0.9` (dépendances).
- `frontend/angular.json` -- `build.options.externalDependencies: ["html2canvas", "canvg", "dompurify"]` : les `import()` facultatifs de jsPDF restent hors build, jamais exécutés.
- `frontend/src/app/export/forecast-pdf.ts` (nouveau) -- `ForecastReport` (interface tout en chaînes et nombres, définie ici : `export` ne voit ni `forecast` ni `backlog-import`), `pdfFileName(date)`, `buildForecastPdf(report, chartPng): Promise<Blob>` qui fait `await import('jspdf')` et `import('jspdf-autotable')`, `pdfText(s)` (espaces insécables → espace, « — » → « - », « ’ » → « ' », « … » → « ... », hors Latin-1 → « ? »).
- `frontend/src/app/export/save-file.ts` -- généraliser : `saveBlob(document, name, blob)` ; `saveTextFile` l'appelle (comportement JSON inchangé).
- `frontend/src/app/export/forecast-file.ts` -- réutiliser `localIsoDate` pour `pdfFileName`.
- `frontend/src/app/charts/histogram-chart/histogram-chart.ts` -- extraire la configuration en fonction (`histogramConfiguration(data, options)`), ajouter `renderHistogramPng(document, result, widthPx, heightPx): string` : canevas détaché, `responsive: false`, `animation: false`, `devicePixelRatio: 3`, `toBase64Image()`, `destroy()`. Le composant garde son rendu et ses infobulles.
- `frontend/src/app/ui/export-pdf/forecast-report.ts` (nouveau, pur) -- `buildForecastReport({ teamName, date, forecast, result, summary, comparison, backlog, velocity, velocityStats, ignored })` → `ForecastReport` ; réutilise `targetLabel`, `priorityLabel`, `formatPercent`, `formatSprintCount`, `formatPoints`, `formatInteger`, `formatNumber`, `PARAMETERS_LABEL`-like constante ; raisons des US regroupées comme `BacklogCard.ignoredStories` (`;` entre raisons).
- `frontend/src/app/ui/export-pdf/pdf-export.service.ts` (nouveau, `providedIn: 'root'`) -- `teamName` (signal en mémoire), `error` (signal), `canExport` (= `result() !== null`), `exportPdf(teamName)` : rapport → PNG → `buildForecastPdf` → `saveBlob` ; `try/catch` → `error.set('Le PDF n'a pas pu être enregistré : <raison>.')`. Ne touche jamais `ForecastStore`.
- `frontend/src/app/ui/export-pdf/export-pdf-dialog.{ts,html}` (nouveau) -- `<dialog>` calqué sur la confirmation de `app-header` (`modal confirm-dialog`, Échap, clic sur le voile, focus sur le champ à l'ouverture, `maxlength="80"`, Entrée = enregistrer) ; méthode `open(returnFocus)`.
- `frontend/src/app/ui/app-header/app-header.{ts,html}` -- item « **PDF** — pour la direction de programme » après JSON ; `aria-disabled` + `aria-describedby` vers la raison affichée sous l'item quand `!canExport()` ; clic → ferme le menu, ouvre la fenêtre.
- `frontend/src/app/app.{html,ts}` -- alerte `role="alert"`, `data-testid="pdf-export-error"`, sous le bandeau, à côté du refus d'import.
- `frontend/src/styles.css` -- item grisé, raison, champ de la fenêtre (classes existantes `.export-menu-item`, `.confirm-dialog`, `.alert`).
- `frontend/e2e/pdf-text.ts` (nouveau) -- `pdfText(buffer)` : décodage latin1, chaînes des opérateurs `(...) Tj` (échappements `\(`, `\)`, `\\`, octal), jointes par des espaces ; nombre de pages (`/Type /Page\b`).
- `frontend/e2e/export-pdf.spec.ts` (nouveau) -- parcours Playwright ; réutiliser `helpers.ts` et le motif de téléchargement de `export-import.spec.ts`.
- `_bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md` -- refléter l'entrée PDF du menu (« System impact » du contrat UX).

## Tasks & Acceptance

**Execution:**
- [x] `frontend/package.json`, `package-lock.json`, `angular.json` -- installer jsPDF et jspdf-autotable, exclure les imports facultatifs -- AD-12.
- [x] `frontend/src/app/export/forecast-pdf.ts`, `save-file.ts`, `index.ts` + `forecast-pdf.spec.ts` -- dessin des deux pages et enregistrement ; tests : texte attendu (réponse, sous-ligne, cartes, hypothèses, « par défaut » / paramètre modifié, calcul partiel), 45 US → en-tête « N° Titre Points Priorité » sur chaque page de détail, « Page k / N » juste, `pdfText` -- E05-REQ-19 à 25.
- [x] `frontend/src/app/charts/histogram-chart/histogram-chart.ts` + spec -- `renderHistogramPng` rend une URL `data:image/png` (Chart.js simulé en jsdom si le canevas manque) ; le rendu à l'écran ne change pas -- AD-3.
- [x] `frontend/src/app/ui/export-pdf/forecast-report.ts` + `forecast-report.spec.ts` -- rapport de l'exemple (83 %, P85 6, P50 5, Gauss 81 %), plafond « plus de 200 sprints », US hors cible absentes, ordre du backlog, raisons des saisies ignorées -- E05-REQ-19, 23 à 25.
- [x] `frontend/src/app/ui/export-pdf/pdf-export.service.ts` + spec -- échec simulé : `error` renseigné, `forecast()` identique ; nom gardé en mémoire, rien dans le stockage -- E05-REQ-17, 26.
- [x] `frontend/src/app/ui/export-pdf/export-pdf-dialog.*`, `ui/app-header/*`, `app.html`, `app.ts`, `styles.css` -- menu, fenêtre, alerte -- E05-REQ-15 à 18, 26.
- [x] `frontend/e2e/pdf-text.ts`, `frontend/e2e/export-pdf.spec.ts` -- lignes de la matrice : export nommé, nom vide, Annuler/Échap, nom repris puis rechargement, entrée grisée, 2 US invalides, cible longue (deux pages de détail au moins), aucune requête hors origine ni erreur de console -- Chromium, Firefox en CI.
- [x] `_bmad-output/.../ux-system-prevision-de-livraison/EXPERIENCE.md` -- « Exporter » propose JSON et PDF.

**Acceptance Criteria:**
- E05-REQ-18 : QUAND l'entrée « PDF » est grisée, elle garde le focus clavier et annonce sa raison (`aria-describedby`).
- E05-REQ-16 : QUAND la fenêtre « Exporter en PDF » se ferme, le focus revient au bouton « Exporter ».
- AD-12 : Le build initial ne contient ni jsPDF ni jspdf-autotable (chunk chargé à la demande) ; aucun fichier de `dist/` ne contient le code de html2canvas, canvg ni dompurify (seuls restent trois `import("…")` externes, jamais exécutés).
- OKR-3 : QUAND le PDF de l'exemple est lu dans Chromium puis Firefox (CI), la première phrase de la page 1 est « 83 % de chances de livrer Must + Should en 5 sprints ».

## Implementation Notes

- **Exclusion des imports facultatifs** : `externalDependencies` laisse hors du build le code de html2canvas, canvg et dompurify (le fichier `browser-stats.json` du build ne les a pas en entrée, `3rdpartylicenses.txt` ne les liste pas ; le chunk jsPDF garde trois `import("…")` externes, jamais exécutés). Le chunk jsPDF contient pourtant ces mots, dans ses noms d'options (`html2canvas: {}`) et ses messages d'erreur : la commande `! grep -rlE "html2canvas|canvg|dompurify" dist/` de la vérification ne peut pas être vide. Le critère AD-12 se vérifie par les entrées du build, pas par ce grep.
- **Ordre de lecture** : l'en-tête de chaque page est dessiné avant son contenu ; seuls « Page k / N » et le pied sont écrits à la fin, une fois le nombre de pages connu. Le texte extrait de la page 1 commence donc par la rubrique, le titre et la date, puis la réponse.
- **Graphique du PDF** : 1100 × 560 px à `devicePixelRatio` 3, textes agrandis 1,6 fois (`fontScale`) pour rester lisibles une fois l'image réduite à 165 mm.
- **Historique en page 2** : chaque colonne porte le numéro de sprint saisi (`S1`, `S3`…), un sprint ignoré est sauté, comme dans la liste des saisies ignorées.
- **Firefox** : non lancé sur le poste (navigateur Playwright non téléchargeable dans l'environnement) ; il tourne en CI.

## Plan Change Log

## Review Triage Log

### Passe 1 (quick) — 2026-12-11

Verdicts : high 0, medium 3, low 0, false 2, maybe-false 0.

| # | Constat | Verdict | Route | Preuve / action |
|---|---------|---------|-------|-----------------|
| 1 | Critère AD-12 « aucun fichier de `dist/` ne contient html2canvas… » non tenu à la lettre | false | rejet | Aucun défaut de code : le chunk jsPDF ne garde que trois `import("…")` externes et des noms d'options (vérifié par grep et par `3rdpartylicenses.txt`) ; le code des trois bibliothèques est absent. Libellé du critère et commande de vérification précisés. |
| 2 | Deux échecs identiques du PDF de suite : l'alerte n'est ni recréée ni annoncée | medium | patch | `set(null)` puis `set(même texte)` dans le même tour : `@if` garde le nœud. Erreur `{ id, reason }` et `@for … track id`, comme le refus d'import. |
| 3 | La raison de « PDF » grisé est un `<p>` enfant de `role="menu"` | medium | patch | ARIA n'admet que des `menuitem` dans un menu ; la raison passe hors du `role="menu"`, toujours liée par `aria-describedby`. |
| 4 | Règles d'affichage (calcul partiel, chiffres des cartes, plafond) recopiées de `ForecastPanel` | medium | patch | Dérive possible entre écran et PDF sur le plafond (INV-1) ; helpers partagés dans `ui`. |
| 5 | Vérification d'OKR-3 sous Firefox non lancée en local | false | rejet | Pas un défaut du code : Firefox tourne en CI (`playwright.config.ts`), navigateur non téléchargeable ici. |

## Design Notes

- **Frontière** : `ui` formate tout (libellés, pourcentages, « plus de 200 sprints ») dans `ForecastReport` ; `export` ne fait que la mise en page. Pas de recopie des règles d'affichage : elles restent dans `model` et `ui`.
- **Calcul partiel** : la ligne reprend les parties présentes, comme `ForecastPanel.ignoredText` : « Calculé sans 2 US invalides : voir le détail page 2. », « … sans 2 US et 1 sprint invalides … », « … sans 1 sprint invalide … ».
- **Date** : « Prévision du JJ/MM/AAAA » et la date des hypothèses sont le jour de l'export PDF, comme le nom du fichier.
- **Paramètres** : aucun n'est modifiable aujourd'hui ; `ForecastReport.modifiedParameters` est une liste `{ name, defaultValue, value }` que `ui` laisse vide, que `export` dessine en `#B0130E` quand elle ne l'est pas.
- **Mise en page** (mm, A4 paysage 297 × 210) : page 1 — en-tête et filet, bloc réponse (pourcentage en `#B0130E`, reste en Violine), ligne d'alerte éventuelle, deux cartes, graphique à gauche (≈ 165 × 85 mm, PNG rendu à 3× de 1100 × 560 px), hypothèses à droite, pied. Page 2 et suivantes — comparaison (ligne de la cible surlignée Rose `ligne-cible-active`), historique, saisies ignorées, puis US de la cible (`autoTable`, `showHead: 'everyPage'`). « Page k / N » écrit en fin de dessin, sur chaque page.
- **Test de texte** : jsPDF écrit sans compression (`compress: false`, par défaut) ; la réponse est dessinée en deux morceaux (pourcentage coloré puis suite) : l'extraction joint les morceaux par une espace.
- **Échec** : toute exception de `exportPdf` (chargement du chunk, dessin, `Blob`) est rendue au PO avec son message ; rien n'est avalé (INV-11).

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucune erreur, frontières de modules comprises.
- `cd frontend && npx ng test --watch=false --include 'src/app/{export,charts,ui}/**/*.spec.ts'` -- expected: verts.
- `cd frontend && npm test` -- expected: toute la suite verte, perf comprise.
- `cd frontend && npm run build && grep -oE 'import\("(html2canvas|canvg|dompurify)"\)' dist/prevision-de-livraison/browser/*.js` -- expected: build sans erreur de budget ; jsPDF dans un chunk à la demande ; seuls trois `import("…")` externes, jamais exécutés, restent de ces bibliothèques (leurs noms apparaissent aussi dans les options de jsPDF).
- `cd frontend && PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium npx playwright test` -- expected: tous verts, dont `e2e/export-pdf.spec.ts`.
