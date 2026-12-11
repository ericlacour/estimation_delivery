---
epic: epic-export-reimport
date: 2026-12-11
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Rétrospective — Exporter et réimporter une prévision (E05)

## Epic summary

**Epic :** [Exporter et réimporter une prévision](epic-export-reimport.md) (E05, CAP-6), OKR-1 et OKR-3. Rétrospective interactive, lancée sur « On continue » après la fusion de la [PR 21](https://github.com/ericlacour/estimation_delivery/pull/21) ; l'utilisateur n'a pas signalé de point à pondérer.

**Tickets** (ordre de construction de `tickets.py status`) :

| Ref | Ticket | `status` | `state` | Risque | Revue | Plage git (preuve) |
|---|---|---|---|---|---|---|
| 5.1 | [Le PO exporte sa prévision en JSON et la réimporte à l'identique](tickets/story-le-po-exporte-sa-prevision-en-json-et-la-reimporte-a-l-ident.md) ([plan](tickets/story-le-po-exporte-sa-prevision-en-json-et-la-reimporte-a-l-ident-plan.md)) | built | review | élevé | `quick`, épinglée | `d8780e6..711ffdb` (PR 19) |
| 5.2 | Le PO retrouve son brouillon, même écrit par une version plus récente (pas de fichier de story ; [plan](tickets/story-le-po-retrouve-son-brouillon-meme-ecrit-par-une-version-plus-plan.md)) | built | review | moyen | `quick`, épinglée | `711ffdb..6ce3947` (PR 20, plus les commits UX et architecture du PDF) |
| 5.3 | [Le PO exporte le PDF pour la direction de programme](tickets/story-le-po-exporte-le-pdf-pour-la-direction-de-programme.md) ([plan](tickets/story-le-po-exporte-le-pdf-pour-la-direction-de-programme-plan.md)) | built | review | moyen | `quick`, épinglée | `6ce3947..4a539e3` (PR 21), fin déduite : HEAD de `main` |

- Aucun ticket inachevé (`pending_tickets` vide). Les trois tickets sont encore à `built` : leur passage à `done` et la clôture de l'epic reviennent à Sofia, après cette rétrospective.
- Les trois bases (`baseline_revision`) sont sur l'historique de `main`, dans l'ordre 5.1 < 5.2 < 5.3 ; les plages sont donc contiguës. La plage 5.2 contient aussi les commits UX (OQ-4) et AD-12 qui préparent 5.3.
- Volume (commits hors fusions, `git_evidence.py`) : 5.1 — 7 commits ; 5.2 — 12 commits ; 5.3 — 6 commits. Diff de code de l'epic (`frontend/`, `contract/`) : 46 fichiers, +4 337 / −177 lignes, dont `package-lock.json`.

**Trace (`tickets.py trace`)** : propre. E05-REQ-01 à 26 couvertes, aucune référence pendante, aucun OKR sans exigence (OKR-1 → E05-REQ-07, story 5.1, revendiqué aussi par 5.2 ; OKR-3 → E05-REQ-19, story 5.3). Chaque plan reprend toutes les exigences de son ticket.

**Inventaire des preuves**

| Preuve | État |
|---|---|
| Fichier de l'epic (Requirements, Invariants, OKR, Done when) | lu en entier : critères **déclarés** |
| Fiches de story 5.1, 5.3 ; entrée 5.2 de `tickets.toml` | lues |
| Plans 5.1, 5.2, 5.3 (blocs figés, Design et Implementation Notes, Review Triage Log, Verification) | lus en entier |
| Diff et commits de chaque plage | `git_evidence.py` sur les trois plages ; diff de code dans `/tmp`, relu par trois lentilles |
| CI GitHub de chaque commit de la plage | lue par `gh api` : deux échecs en cours de route (voir constats P1, P2), `main` vert |
| Contrat UX du PDF, maquette, ADR AD-12 (compagnons) | ouverts pour les sections citées |
| Dossiers d'exécution (`<type>-*/`) | aucun, hormis le contrat UX `ux-epic-pdf-direction-de-programme/` (compagnon) |
| Rétrospective précédente | [E02](../epic-comparaison-gauss/epic-comparaison-gauss-retrospective.md) (dernière en date) et [E01](../epic-premiere-prevision/epic-premiere-prevision-retrospective.md) (précédente dans l'ordre des epics) |
| Journaux de session | **absents** : l'analyse des leçons de méthode s'appuie sur les plans, les commits et la CI seulement |

## Findings

Sources : vues d'ensemble calculées ici ; revue du diff de code `d8780e6..4a539e3` (`frontend/`, `contract/`, hors `package-lock.json`) par `bmad-review`, lentilles adversariale, cas limites et lacunes de vérification, lancées en sous-agents. Leurs rapports sont des constats non vérifiés : chacun de ceux retenus ci-dessous a été relu dans le code (« vérifié ») ou reste « plausible » quand seul un rendu PDF pourrait le confirmer. Dispositions : **corriger** (action), **reporter**, **accepter**.

### Vues d'ensemble

| # | Constat | Source | Disposition |
|---|---|---|---|
| G1 | **Frontières de modules tenues.** `export` n'importe que `model` (et jsPDF à la demande) ; `ui` assemble le rapport ; Chart.js reste dans `charts` ; seul `ForecastStore` écrit (lint et `check-lint-rules.mjs` verts). Seul trou : rien n'interdit d'importer jsPDF ailleurs, ni en valeur (voir V3). | `eslint.config.js:15-60` ; imports de `src/app/export/*.ts` | accepter (V3 traité à part) |
| G2 | **Même défaut corrigé deux fois.** L'alerte qui n'est pas réannoncée quand la même raison revient a été trouvée par la revue de 5.1 (refus d'import, triage n° 2) puis de nouveau par celle de 5.3 (échec PDF, triage n° 2). Le correctif `{ id, reason }` + `@for … track id` est recopié dans `ForecastStore.refuseImport` et `PdfExportService`, sans helper commun. De même, trois fenêtres modales recopient Échap, clic sur le voile et retour du focus : `app-header.ts`, `import-json.ts`, `export-pdf-dialog.ts`. | plans 5.1 et 5.3, Review Triage Log ; `forecast-store.ts:233`, `pdf-export.service.ts:74`, `app.html:2,9` | reporter (D1), leçon L9 |
| G3 | **Fichier le plus gros de l'application.** `export/forecast-pdf.ts` : 644 lignes, toutes de 5.3 ; il dessine les deux pages et ajuste les textes. La taille se justifie (mise en page à la main), mais les débordements trouvés (S3) sont tous dans ce fichier, et la hauteur des blocs n'y est jamais contrôlée. | `git_evidence.py` plage 5.3 ; `forecast-pdf.ts` | corriger dans A1 (gardes de hauteur), pas de découpage |
| G4 | **Test unitaire qui dépend du dossier e2e.** `forecast-pdf.spec.ts` importe `../../../e2e/pdf-text`. | `src/app/export/forecast-pdf.spec.ts:1` | accepter (extracteur partagé voulu) |
| G5 | **Promesse du pied du PDF non tenue (réconciliation de spécification).** Le pied dit « Le fichier JSON de la même date permet de rejouer la prévision ». Or le PDF est daté du jour de l'export PDF, `exportedAt` n'est pas lu, et aucun JSON n'est produit avec lui. Pour une prévision réimportée ou un PDF sans export JSON le même jour, ce fichier n'existe pas. Le texte vient du contrat UX ; c'est donc la spécification qui suppose un geste que l'outil n'assure pas, à la frontière 5.1 × 5.3. | `forecast-report.ts:71,107,150` ; contrat UX `ux-epic-pdf-direction-de-programme/EXPERIENCE.md:54` | corriger : décision A3 |
| G6 | **Done when, dernier point non vérifié.** « Sur le site Render, l'export puis le réimport de l'exemple redonnent les mêmes P50, P85 et probabilités » : rien dans les plans ni les commits ne le constate ; le bac à sable n'a pas accès à Render. | [epic](epic-export-reimport.md), Done when ; plans 5.1 à 5.3, Verification | **fait** : aller-retour constaté sur Render par l'utilisateur le 2026-12-11 (A5) |

### Revue du code (frontières entre stories)

| # | Constat | Source | Statut | Disposition |
|---|---|---|---|---|
| S1 | **Caractères hors Latin-1 remplacés en silence dans le PDF.** Nom d'équipe ou titre d'US avec €, grec, CJK ou émoji : « ? » (parcours C : « Équipe ? - ?? "Atlas" ? »). Un « é » décomposé (NFD, collé depuis macOS) donne « e? », alors qu'il existe en Latin-1 : pas de `normalize('NFC')`. Choix d'AD-12 (Helvetica), mais ni l'ADR ni l'écran ne le disent au PO. | `forecast-pdf.ts:118-142` ; parcours C | vérifié | corriger dans A1 (NFC) ; documenter (A6) |
| S2 | **Débordements de mise en page du PDF.** (a) Au plafond, « plus de 200 » en 20 pt suivi de « sprints au P85 · P50 : … » chevauche le pourcentage de la carte (mesure du sous-agent : le libellé finit à 102,8 mm, le pourcentage commence vers 81 mm). (b) L'hypothèse « Historique » liste toutes les vélocités sans borne ; l'encadré n'est jamais comparé à sa hauteur et déborde sur le pied (un long historique, puis les paramètres d'E03 et E04). (c) « voir le détail page 2 » est écrit en dur, alors que de longues comparaison et vélocité repoussent les saisies ignorées en page 3. (d) Le titre (`slice(0, 2)`) et la sous-ligne de la réponse (`lines(...)[0]`) sont coupés sans « ... ». | `forecast-pdf.ts:252,322,383-399,456-495` ; `forecast-report.ts:198` | plausible (code relu, rendu non reproduit) | corriger dans A1, avec tests au plafond et sur 300 sprints |
| S3 | **Échec de chargement du chunk jsPDF après un redéploiement.** Un onglet ouvert avant un déploiement Render demande un chunk haché qui n'existe plus : l'alerte recopie le message anglais du navigateur, avec l'URL. | `pdf-export.service.ts:82-85` (`reasonOf`) ; `forecast-pdf.ts:182-185` | plausible | corriger dans A1 (raison française : « rechargez la page ») |
| S4 | **Ligne du N saisi dans la comparaison du PDF, non rejouable.** La comparaison inclut `typedNoteMax`, gardé en mémoire de session et absent du JSON ; au réimport, `load` ne reprend que le N de la cible. Le PDF peut donc montrer une ligne que le JSON ne redonne pas. | `forecast.service.ts:94-102` ; `forecast-store.ts:108-115` | vérifié | décision A4 |
| S5 | **`exportedAt` survit aux modifications.** Une Prévision réimportée garde la date de son fichier dans l'état et le brouillon après toute saisie ; un fichier vide importé avec une date n'est jamais retiré du stockage, car `writeDraft` compare à la Prévision vide `exportedAt` compris. | `forecast-store.ts:112,287-299` | vérifié | reporter (D2) |
| S6 | **L'alerte d'échec PDF reste jusqu'au prochain export PDF**, même après « Nouvelle prévision » ou un import ; le refus d'import, lui, s'efface au prochain changement. Conforme à la matrice figée de 5.3 (« effacé au prochain export »). | `pdf-export.service.ts:43` ; plan 5.3, matrice | vérifié | accepter (conforme), à rediscuter avec A3 |
| S7 | **Export PDF non protégé contre un second clic** pendant le chargement de jsPDF : deux téléchargements possibles, ou une erreur tardive qui écrase un succès. | `pdf-export.service.ts:42-77` | plausible | corriger dans A1 (état « en cours ») |
| S8 | Divers, faibles : pas de limite de taille avant `file.text()` (fichier de plusieurs centaines de Mo) ; Entrée pendant une composition IME enregistre le PDF ; URL `blob:` révoquée au tour suivant ; `exportedAt` « 2026-13-45 » accepté (le schéma n'a qu'un motif) ; focus perdu après un import depuis l'encart, deux boutons « Importer un JSON » de même nom ; imports nus `html2canvas`, `canvg`, `dompurify` gardés dans le chunk jsPDF (choix d'AD-12, jamais exécutés tant que `doc.html` et le SVG ne servent pas). | `import-json.ts:40-47,95-109` ; `export-pdf-dialog.ts:45` ; `save-file.ts:16` ; `forecast-format.ts:70` ; `angular.json` | plausibles | reporter (D3) |
| S9 | **Déjà tranchés, re-signalés par la revue** : un import ou « Effacer » remplace le brouillon plus récent gardé sans confirmation (la matrice figée de 5.2 range l'import et « Effacer » parmi les premières saisies) ; « vide » ne regarde que les US et l'historique (rejet n° 7 de la revue de 5.1). | plan 5.2, matrice E05-REQ-13 ; plan 5.1, triage n° 7 | vérifiés | accepter, pour ne plus les re-signaler |

### Lacunes de vérification

| # | Constat | Source | Disposition |
|---|---|---|---|
| V1 | Aucun test ne vérifie que le PDF contient l'image du graphique (E05-REQ-20) : les tests ne lisent que le texte des `Tj`. | `e2e/pdf-text.ts` ; `forecast-pdf.spec.ts:108-113` ; `export-pdf.spec.ts:121-154` | corriger dans A1 |
| V2 | L'affichage de l'alerte d'échec PDF n'est testé nulle part, ni sa réannonce : le seul e2e vérifie son absence. | `export-pdf.spec.ts:158` | corriger dans A1 |
| V3 | La règle d'AD-12 (jsPDF importé par `export` seul, à la demande) n'est gardée ni par le lint ni par le build : un import en valeur ferait passer le bundle initial de 397 ko à environ 808 ko, sous le seuil d'erreur de 1 Mo. | `eslint.config.js:15` (seul Chart.js) ; `angular.json:37-41` | corriger : A2 |
| V4 | Aucun test ne croise deux stories : PDF d'une prévision réimportée, import avec un brouillon plus récent gardé. Les parcours A, B, B2 et C de cette rétrospective sont passés, mais ils ont été supprimés. | `e2e/` | corriger dans A1 |

### Méthode (plans, commits, CI)

| # | Constat | Source |
|---|---|---|
| P1 | Un échec propre à Firefox n'est apparu qu'en CI (5.1) : le second choix de fichier ne rouvre pas la fenêtre « Ouvrir » sous Playwright. Il a été corrigé au commit suivant. | CI `frontend` de `3bae371` en échec ; correctif `7f761b9` |
| P2 | Un test unitaire vert en local a échoué en CI (5.3) : il lisait le stockage avant que l'effet du brouillon ait tourné. | CI de `3c99b6c` en échec (`expected [] to deeply equal [ 'prevision-de-livraison.brouillon' ]`) ; correctif `cb143c0` |
| P3 | Troisième epic relu en `quick` seulement, épinglé, malgré L1 (E01) et L4 (E02). Les défauts G5, S2 et S4 sont aux frontières entre stories, comme dans les deux rétrospectives précédentes. | frontmatter des trois plans |
| P4 | Les plans finis ne passent pas à `done` : ceux de l'epic, et deux plans hors ticket (`plan-colonne-…`, `plan-ad11-…`). | frontmatter des plans |

## Behavior verification

Exécuté le 2026-12-11 sur `main` (`4a539e3`), dans le bac à sable, Chromium seul :

| Contrôle | Résultat |
|---|---|
| `npm run lint` (frontières de modules et règles AD-11 comprises) | vert |
| `npm run format:check` | vert |
| `npm test` (Vitest, perf comprise) | 19 fichiers, 254 tests verts |
| `npm run build` | vert ; jsPDF (412 ko) et jspdf-autotable (31 ko) en chunks chargés à la demande, hors du bundle initial (419 ko) : AD-12 tenu |
| `npx playwright test` (Chromium) | 95 tests verts, dont `export-import`, `brouillon`, `export-pdf` |
| CI GitHub de `main` après chaque PR (19, 20, 21), Chromium **et Firefox** | verte (job `frontend`) |

Parcours ajoutés pour la rétrospective, aux frontières entre stories qu'aucun test e2e ne couvre (fichier Playwright temporaire, supprimé ensuite) :

| Parcours | Stories | Observé |
|---|---|---|
| A. Exemple → PDF ; export JSON → « Nouvelle prévision » → réimport → PDF | 5.1 × 5.3 | texte des deux PDF identique : INV-7 tient jusque dans le PDF |
| B. Brouillon `schemaVersion` 9 → rechargement → import JSON valide sur écran vide | 5.2 × 5.1 | avertissement affiché, « PDF » grisé ; après l'import, le brouillon v9 est remplacé par la Prévision importée, l'avertissement disparaît (E05-REQ-13) |
| B2. Même brouillon v9 → import d'un fichier refusé (`invalide-v2-tirages.json`) | 5.2 × 5.1 | brouillon v9 intact ; deux alertes à la fois : le refus d'import et l'avertissement du brouillon |
| C. Import de l'exemple v1 `valide-moscow.json` → PDF nommé « Équipe Ω — 東京 “Atlas” 🚀 » | 5.1 × 5.3 | conversion v1 → v2 puis PDF sans erreur ; calcul partiel signalé ; titre rendu « Équipe ? - ?? "Atlas" ? » (constat S1) |

Non exercé ici : Firefox en local (navigateur non installable ; la CI le couvre). Le site Render a été contrôlé par l'utilisateur le 2026-12-11 (A5) : « Render OK ».

## Previous-retro follow-through

Rétrospective précédente par date : [E02](../epic-comparaison-gauss/epic-comparaison-gauss-retrospective.md) ; ses actions A1 à A5 étaient déjà notées faites dans son propre suivi. Restent à vérifier :

| Item (E02) | Responsable | A-t-il abouti ? | Preuve |
|---|---|---|---|
| A6 — découper le service `forecast` avant de découper E05 | Winston, puis dev | **oui** | commit `0ed5a3c` « découpe le module selon AD-11 », avant `d8780e6` ; `scripts/check-lint-rules.mjs` vérifie AD-11 (lint vert) |
| D1 — tester l'aide en 1160 × 630 | dev, à E03 ou E04 | pas encore dû | E05 ne touche pas l'aide |
| D2 — valider les entrées de `computeGauss` | PO, au découpage d'E05 | **oui, clos sans code** | [epic E05](epic-export-reimport.md), Notes, décision du 2026-12-10 : le réimport passe par la validation de l'écran |
| L4 — retirer l'épinglage `review: quick` ou faire une revue complète avant clôture | Amelia | **non** | les trois plans E05 : `review: quick`, `review_source: pinned`, y compris 5.1 à risque élevé ; la source de l'épinglage n'est pas dans le dépôt (`_bmad/custom/` vide hors `.gitignore`) |
| L5 — ne pas décrire un aléa d'un epic suivant | Sofia | **oui** | [epic E05](epic-export-reimport.md), Notes, 2026-12-11 : « run, feedback et équipe entrent aux hypothèses du PDF avec E03 et E04 ; S3 ne les invente pas » |
| L6 — clore l'epic après la rétrospective | Sofia | **oui** | l'epic E05 n'a pas de `status: done` à l'ouverture de cette rétrospective |
| L7 — passer à `done` le plan de la correction de mise en page | dev | **non** | `_bmad-output/plan-colonne-prevision-sans-defilement.md` : toujours `status: built` ; idem `plan-ad11-decoupage-forecast.md` |

Rétrospective précédente dans l'ordre des epics : [E01](../epic-premiere-prevision/epic-premiere-prevision-retrospective.md). Items qui visaient E05 :

| Item (E01) | Responsable | A-t-il abouti ? | Preuve |
|---|---|---|---|
| D2 — garder un brouillon de version plus récente et prévenir | Sofia, au découpage d'E05 | **oui** | story 5.2, commit `a5d948c` ; parcours B ci-dessus. Le second volet (autre onglet) est un non-objectif déclaré de l'epic |
| D4 — décider le découpage de `forecast` | Winston | **oui** | AD-11, commit `0ed5a3c` |
| A2 — retirer le rappel d'export jusqu'à E05 | dev | **oui, puis rétabli comme prévu** | E05-REQ-14, story 5.2, `app-header.html` |
| L1 — revue complète pour une story à risque élevé ou qui touche l'état partagé | Amelia | **non**, pour la troisième fois | 5.1 (risque élevé, `ForecastStore`) et 5.2 (brouillon) relues en `quick` seulement |

## Action items

Toutes les actions sont **proposées** : la rétrospective n'en applique aucune. Les corrections de code passent par `bmad-build`. Les changements de spécification passent par Sofia (`bmad-agent-po`), Sally (`bmad-agent-ux-designer`) ou Winston (`bmad-agent-architect`).

### À corriger maintenant (avant E03, qui ajoutera le run et le feedback aux hypothèses du PDF)

| # | Action | Constats | Responsable | Nature |
|---|---|---|---|---|
| A1 | Une story de correction du PDF : (1) `normalize('NFC')` avant `pdfText` ; (2) gardes de hauteur et de largeur : carte au plafond sur deux lignes ou en plus petit, encadré des hypothèses borné (historique abrégé, détail en page 2), renvoi « voir le détail » vers la bonne page, « ... » quand une ligne est coupée ; (3) raison française quand le chunk jsPDF ne se charge plus (« l'outil a été mis à jour : rechargez la page ») ; (4) un seul export PDF à la fois ; (5) tests : image du graphique présente (V1), alerte d'échec affichée et réannoncée (V2), PDF au plafond et avec 300 sprints, et les parcours croisés A, B, B2 et C de cette rétrospective (V4). | S1, S2, S3, S7, V1, V2, V4, G3 | dev (`bmad-build`), **revue complète** | remédiation |
| A2 | Faire garder AD-12 par le lint : `no-restricted-imports` sur `jspdf` et `jspdf-autotable` hors `export`, et import en valeur interdit (seul `import()` dynamique) ; abaisser le budget `initial` d'Angular sous la somme main + jsPDF. | V3, G1 | Winston pour le texte d'AD-12, dev pour la règle | remédiation + réconciliation |
| A3 | Décider le pied du PDF et sa date. Options : (a) le PDF reprend `exportedAt` quand la Prévision vient d'un fichier, et le pied dit « Exportez la prévision en JSON le même jour pour pouvoir la rejouer » ; (b) « Enregistrer le PDF » enregistre aussi le JSON du jour ; (c) le pied cite la graine et la date au lieu d'un fichier. Puis mettre à jour le contrat UX, l'epic et le code (dans A1). Revoir au passage S6 (durée de vie de l'alerte d'échec PDF). | G5, S6 | PO (Sofia) avec Sally, puis dev | réconciliation de spécification |
| A4 | Décider si la ligne du N saisi hors cible doit apparaître dans la comparaison du PDF, puisque le JSON ne la redonne pas. Options : la retirer du PDF, ou l'y marquer « ligne de session ». Une option `schemaVersion` 3 est écartée sauf demande explicite. | S4 | PO (Sofia) | réconciliation de spécification |
| A5 | Sur le site Render, après la fusion de cette rétrospective, charger l'exemple, exporter le JSON, « Nouvelle prévision », réimporter : P85 6, P50 5, 83 % ; Gauss 81 %. Le faire sous Chrome et sous Firefox, puis exporter le PDF. | G6, Done when | utilisateur | **fait le 2026-12-11** : « Render OK » |
| A6 | Compléter l'[ADR d'AD-12](../../../../frontend/src/app/export/adr-pdf-dessine-par-jspdf.md) : les caractères hors Latin-1 deviennent « ? », œ et Œ deviennent oe et OE, et les imports de `html2canvas`, `canvg` et `dompurify` restent nus tant que `doc.html` et le SVG ne servent pas. | S1, S8 | Winston | réconciliation |

### Reportés

| # | Action | Constats | Quand |
|---|---|---|---|
| D1 | Extraire un composant de fenêtre modale (Échap, voile, retour du focus) et un helper d'alerte `{ id, reason }`. | G2 | prochaine story qui ajoute une fenêtre ou une alerte (E03, E04 ou E07) |
| D2 | Remettre `exportedAt` à `null` au premier vrai changement d'une Prévision réimportée, et l'exclure du test « Prévision vide » de `writeDraft`. | S5 | E07, qui réimporte une prévision pour l'affiner |
| D3 | Limite de taille du fichier importé, Entrée pendant une composition IME, délai de révocation de l'URL `blob:`, date de l'export réelle (mois et jour), focus après un import depuis l'encart. | S8 | E06 (import de fichiers) pour la taille, sinon au fil des stories qui touchent ces écrans |

### Leçons de méthode

| # | Leçon | Source | Responsable |
|---|---|---|---|
| L8 | Troisième rappel de L1 et L4 : `review: quick` reste épinglée, et la rétrospective retrouve des défauts aux frontières (G5, S2, S4). Retirer l'épinglage (`bmad-customize`), ou lancer `bmad-review` sur tout le diff de l'epic avant la rétrospective. Si l'épinglage est voulu (coût), l'écrire comme décision, pour que les rétrospectives cessent de le relever. | P3 | utilisateur et Amelia |
| L9 | Quand une revue corrige un défaut par un motif réutilisable (alerte `{ id, reason }`), extraire ce motif ou l'écrire dans `AGENTS.md`, sinon la story suivante refait le même défaut. | G2 | dev |
| L10 | Un test qui lit le stockage après une mutation doit d'abord faire tourner les effets (`TestBed.tick()`). L'ajouter aux pièges de `AGENTS.md` (`bmad-project-context`). Firefox ne tournant qu'en CI, attendre la CI verte avant de déclarer une story vérifiée. | P1, P2 | dev |
| L11 | Passer les plans à `done` à la clôture, y compris les plans hors ticket (L7 d'E02, toujours ouverte). | P4 | Sofia à la clôture de l'epic |

## Decision records

Décisions des plans passées au test (difficile à défaire, surprenante sans contexte, issue d'un vrai arbitrage, pas déjà consignée) :

| Décision | Plan, commit | Proposée | Approuvée | Fichier |
|---|---|---|---|---|
| Un brouillon d'une version plus récente est gardé ; rien n'est écrit avant le premier vrai changement | plan 5.2, `a5d948c` | oui | oui (2026-12-11) | [`frontend/src/app/forecast/adr-brouillon-plus-recent-garde.md`](../../../../frontend/src/app/forecast/adr-brouillon-plus-recent-garde.md) |
| Format v2 : `trials` fixé à 10 000, `exportedAt`, version lue d'abord, v1 convertie | plan 5.1, `e70ba27` | oui | oui (2026-12-11) | [`contract/adr-format-v2-tirages-et-date-export.md`](../../../../contract/adr-format-v2-tirages-et-date-export.md) |
| jsPDF dans `export`, Helvetica | plan 5.3 | non : déjà consignée | — | [ADR d'AD-12](../../../../frontend/src/app/export/adr-pdf-dessine-par-jspdf.md) ; complément proposé en A6 |

Les autres décisions des plans (menu « Exporter » sans `popover`, composant d'import en deux instances, rapport formaté par `ui`) se défont facilement : pas d'ADR.

## Acceptance verdict

**accepted-with-open-items** — critères **déclarés** (Requirements, Invariants, OKR et Done when du fichier de l'epic). L'utilisateur a passé la question du verdict, puis a confirmé l'aller-retour sur Render (« Render OK », 2026-12-11), seule réserve qui pouvait le faire basculer en refus. Les réserves restantes sont des constats suivis, pas des critères manqués.

- **Tickets** : 5.1, 5.2 et 5.3 finis (`built`), `pending_tickets` vide.
- **Requirements** : E05-REQ-01 à 26 couvertes par le trace, chacune avec des tests Vitest ou Playwright verts ; parcours croisés A, B, B2 et C conformes.
- **Invariants** : INV-6 à INV-10 et INV-12 tenus par les tests du JSON et du réseau. INV-1, INV-2, INV-5 et INV-11 sont tenus dans le PDF, avec des réserves de mise en page (S2) qui ne touchent pas l'exemple.
- **OKR** : OKR-1 (aller-retour identique, Chromium et Firefox en CI) et OKR-3 (première phrase du PDF lue dans les deux navigateurs en CI) ont leur mesure outillée.
- **Done when** : les quatre premiers points sont démontrés (tests, CI de `main` verte sous Chromium et Firefox, comportement observé). Le cinquième, sur Render, est constaté par l'utilisateur le 2026-12-11 (A5).
- **Constats ouverts** : aucun ne bloque. G5, S1, S2, S3, S4 et V1 à V4 sont suivis par A1 à A4 et A6.

## Open questions

1. **Pied du PDF (A3)** : faut-il reprendre la date de l'export JSON dans le PDF, enregistrer le JSON avec le PDF, ou changer le texte du pied ?
2. **Ligne du N saisi (A4)** : la retirer de la comparaison du PDF, ou la marquer comme ligne de session ?
3. **Revue épinglée (L8)** : l'épinglage `review: quick` est-il un choix voulu (coût) ? Sa source n'est pas dans le dépôt.
