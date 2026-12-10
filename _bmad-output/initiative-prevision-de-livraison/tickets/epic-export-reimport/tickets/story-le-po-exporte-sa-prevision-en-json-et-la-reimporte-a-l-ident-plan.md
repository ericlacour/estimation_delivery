---
title: "Le PO exporte sa prévision en JSON et la réimporte à l'identique"
type: feature
ticket: '1'
created: '2026-12-10'
status: built
baseline_revision: 'd8780e698e854686b4236bd8f563492891a76887'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
  - contract/forecast.schema.json
  - contract/adr-validateur-sans-ajv.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E05-REQ-01, E05-REQ-02, E05-REQ-03, E05-REQ-04, E05-REQ-05, E05-REQ-06, E05-REQ-07, E05-REQ-08, E05-REQ-09, E05-REQ-10 · INV-6, INV-7, INV-8, INV-9, INV-10, INV-12 · OKR-1

**Problem:** Le PO ne peut ni garder une prévision annoncée ni la rejouer : il n'y a ni export ni import, et le format Prévision (v1) ne porte pas la date de l'export ni le nombre de tirages (INV-6).

**Approach:** Passer le format en `schemaVersion` 2 (`exportedAt`, `trials`) avec une conversion depuis la v1 dans `model` ; un module `export` sérialise et relit le fichier ; le bandeau gagne « Importer un JSON » et « Exporter » (menu → JSON), l'encart du premier lancement « Importer un JSON » ; la Prévision réimportée passe par `ForecastStore.load`.

## Boundaries & Constraints

**Always:** INV-6 (date de l'export, tirages, saisies et graine dans le fichier), INV-7 (mêmes P50, P85 et chances, Monte Carlo et Gauss, et même comparaison après réimport), INV-8 (backlog, technique, cible, historique, échéance et graine restitués à l'identique), INV-9 (fichier refusé en entier avec sa raison ; version contrôlée avant les champs), INV-10 (v1 convertie en v2, mêmes saisies et même graine), INV-12 (aucun appel réseau : `Blob` + URL `blob:` pour l'export, `File.text()` pour l'import). `export` ne dépend que de `model` ; seul `ForecastStore` écrit la Prévision (AD-11). Le schéma de `contract/` et `parseForecast` rendent le même verdict sur chaque exemple, v1 et v2.

**Never:** pas de PDF ni d'entrée PDF dans le menu « Exporter » (story 5.3). Pas de garde du brouillon de version plus récente, ni de rappel d'export dans « Nouvelle prévision » (story 5.2) : la lecture du brouillon garde son comportement actuel (seule la v1 est désormais convertie au passage). Pas d'ajv à l'exécution (CSP). Pas de stockage du Résultat dans le fichier.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E05-REQ-01, E05-REQ-02 | Export | Exemple chargé, « Exporter » → « JSON » | Fichier `prevision-AAAA-MM-JJ.json` (date locale du jour), `schemaVersion` 2, `exportedAt` du jour, `trials` 10000, graine et saisies ; valide pour `contract/forecast.schema.json` | — |
| E05-REQ-06, E05-REQ-07, INV-7, INV-8 | Aller-retour | Export de l'exemple, « Nouvelle prévision », import du fichier | 18 US, cible Must + Should, historique et échéance 5 ; MC P85 6, P50 5, 83 % ; Gauss P85 6, P50 5, 81 % ; même comparaison | — |
| E05-REQ-05 | Import sur prévision non vide | Prévision à l'écran, fichier valide | « Remplacer la prévision en cours ? », « Remplacer » remplace, « Annuler » ne change rien | — |
| E05-REQ-04 | Import sur écran vide | Premier lancement, fichier valide (bandeau ou encart) | Remplacement sans confirmation | — |
| E05-REQ-08 | Pas du JSON | Fichier texte | Refus : « ce n'est pas du JSON » | Prévision et brouillon inchangés |
| E05-REQ-08, INV-9 | Hors schéma | `contract/examples/invalide-*.json` | Refus nommant le premier champ fautif | Prévision et brouillon inchangés |
| E05-REQ-09 | Version plus récente | `schemaVersion` 9 et un champ inconnu | Refus : vient d'une version plus récente de l'outil | Version lue avant les champs |
| E05-REQ-10, INV-10 | Conversion | `contract/examples/valide-moscow.json` (v1) | Accepté, en v2 (`trials` 10000, `exportedAt` null), mêmes saisies, graine et résultats | — |
| E05-REQ-03, INV-12 | Réseau | Export puis import | Aucune requête hors origine (`blob:` et `data:` admis) | — |

</frozen-after-approval>

## Code Map

- `contract/forecast.schema.json` -- passe en v2 : `schemaVersion` const 2, `trials` const 10000, `exportedAt` chaîne `^\d{4}-\d{2}-\d{2}$` ou `null`, tous deux requis.
- `contract/forecast.schema.v1.json` (nouveau) -- copie figée du schéma v1 (`$id` propre), pour juger les exemples v1.
- `contract/examples/` -- garder les exemples v1 ; ajouter `valide-v2-export.json`, `valide-v2-brouillon.json` (`exportedAt` null), `invalide-v2-tirages.json`, `invalide-v2-date-export.json`, `invalide-version-plus-recente.json` (version 9 + champ inconnu).
- `frontend/src/app/model/forecast.ts` -- `Forecast` : `schemaVersion: 2`, `trials: number`, `exportedAt: string | null`.
- `frontend/src/app/model/forecast-format.ts` -- `SCHEMA_VERSION = 2`, `createEmptyForecast` (`trials: TRIAL_COUNT`, `exportedAt: null`), `parseForecast` : lit d'abord la version (plus récente → refus dédié ; 1 → valide les clés v1 puis `upgradeV1` ; 2 → valide les clés v2 ; sinon « version inconnue »). Réutiliser les contrôles existants, paramétrés par la liste de clés.
- `frontend/src/app/model/model-parameters.ts` -- `TRIAL_COUNT` (déjà là), réutilisé, pas recopié.
- `frontend/src/app/model/forecast-schema.spec.ts` -- choisir le schéma d'ajv par `schemaVersion` de l'exemple (1 → v1, sinon courant).
- `frontend/src/app/forecast/forecast-store.ts` -- `load` existe ; ajouter `importRefusal` (signal) + `refuseImport(reason)`, effacé par `load` et `update`. `readDraft` inchangé.
- `frontend/src/app/forecast/forecast.service.ts` -- exposer `importRefusal` en lecture ; `isBlank` sert de critère « prévision vide ».
- `frontend/src/app/export/` (nouveau, dépend de `model` seul, règle de lint déjà prévue) -- `forecast-file.ts` : `exportFileName(date)`, `serializeForecast(forecast, date)`, `readForecastFile(text)` ; `save-file.ts` : `saveTextFile(document, name, text)` (Blob + ancre `download`) ; `index.ts`.
- `frontend/src/app/ui/import-json/` (nouveau) -- composant `app-import-json` : bouton « Importer un JSON », `<input type="file" hidden>`, dialogue de confirmation calqué sur celui de `app-header`.
- `frontend/src/app/ui/app-header/app-header.{html,ts}` -- ajouter `app-import-json` et « Exporter » (bouton principal, menu avec « JSON »), après « Nouvelle prévision ».
- `frontend/src/app/ui/forecast-panel/forecast-panel.html` -- `app-import-json` à côté de « Charger l'exemple » (ligne ~97).
- `frontend/src/app/app.html` / `app.ts` -- alerte du refus d'import (`role="alert"`, `data-testid="import-refusal"`) sous le bandeau.
- `frontend/src/styles.css` -- menu d'export et alerte d'import ; classes `.alert`, `.confirm-dialog`, `.header-actions` réutilisées.
- `frontend/e2e/export-import.spec.ts` (nouveau) -- parcours Playwright ; `helpers.ts` réutilisé.

## Tasks & Acceptance

**Execution:**
- [x] `contract/forecast.schema.v1.json`, `contract/forecast.schema.json`, `contract/examples/*` -- figer la v1, écrire la v2 et les exemples v2 -- AD-5.
- [x] `frontend/src/app/model/forecast.ts`, `forecast-format.ts` -- type v2, Prévision vide, `parseForecast` version d'abord + conversion v1 -- INV-9, INV-10.
- [x] `frontend/src/app/model/forecast-schema.spec.ts` -- même verdict qu'ajv (schéma choisi par version) ; raisons : version plus récente, version inconnue, tirages, date ; conversion de `valide-moscow.json` (champs v1 identiques, `trials` 10000, `exportedAt` null).
- [x] `frontend/src/app/export/forecast-file.ts`, `save-file.ts`, `index.ts` + `forecast-file.spec.ts` -- nom daté, contenu valide pour le schéma (ajv), relecture « ce n'est pas du JSON », aller-retour `readForecastFile(serializeForecast(f))` = f aux champs `exportedAt` près.
- [x] `frontend/src/app/forecast/forecast-store.ts`, `forecast.service.ts` -- `importRefusal`, `refuseImport` ; spec du service : la Prévision v1 convertie donne le même Résultat que l'originale.
- [x] `frontend/src/app/ui/import-json/*`, `ui/app-header/*`, `ui/forecast-panel/forecast-panel.html`, `app.html`, `app.ts`, `styles.css` -- boutons, menu « Exporter », confirmation, alerte de refus.
- [x] `frontend/e2e/export-import.spec.ts` -- lignes de la matrice : export (téléchargement lu et validé), aller-retour avec les chiffres, Annuler, écran vide, texte, `invalide-*.json` (brouillon du stockage local inchangé), `valide-moscow.json`, aucune requête hors origine.

**Acceptance Criteria:**
- E05-REQ-01 : Le bandeau affiche « Importer un JSON » et « Exporter » ; l'encart du premier lancement affiche « Importer un JSON ».
- E05-REQ-08 : QUAND un import est refusé, l'outil affiche « Fichier refusé : <raison>. » jusqu'au prochain changement de la Prévision.
- E05-REQ-04 : QUAND le PO choisit deux fois de suite le même fichier, l'outil le relit à chaque fois.
- OKR-1 : QUAND un fichier exporté est réimporté dans Chromium puis Firefox (CI), P50, P85 et chances sont identiques.

## Implementation Notes

- `parseForecast` lit `schemaVersion` seule d'abord ; puis, en v2, les clés, `trials` et `exportedAt` (ordre du schéma), puis les saisies communes (`parseInputs`, partagé avec la v1). La Prévision rendue est recopiée dans l'ordre des clés du schéma, quel que soit l'ordre du fichier.
- `contract/examples/invalide-version-inconnue.json` (version 99) est désormais refusé comme « version plus récente de l'outil (version 99) ». Le brouillon de version 9 garde son comportement (écarté avec un message) ; seule la raison affichée change.
- La commande `npx vitest run src/app/...` de la Vérification échoue hors du constructeur Angular (`describe is not defined`) : lancer `npx ng test --watch=false --include 'src/app/model/**/*.spec.ts'` à la place.
- Menu « Exporter » : fermé par Échap, par le choix, par un focus qui passe hors du menu et par un clic hors du menu (`document:pointerdown`, pour les navigateurs où un clic ne donne pas le focus).
- Firefox n'a pas été lancé en local (aucun Firefox Playwright installé) : la vérification d'OKR-1 dans Firefox repose sur la CI.

## Plan Change Log

## Review Triage Log

### Passe 1 (quick) — 2026-12-10

Verdicts : high 0, medium 1, low 5, false 3, maybe-false 0.

| # | Constat | Verdict | Route | Preuve / action |
|---|---------|---------|-------|-----------------|
| 1 | `exportedAt` décrit « null dans le brouillon » alors qu'une Prévision réimportée garde sa date | low | patch | `load` garde `exportedAt`, l'effet l'écrit dans le brouillon ; descriptions du schéma et du type corrigées. |
| 2 | Un second refus pour la même raison ne recrée pas l'alerte | medium | patch | `signal.set` avec la même chaîne ne notifie pas ; refus `{ id, reason }` et `@for … track id`, test e2e ajouté. |
| 3 | Refus précédent encore affiché après un fichier valide puis « Annuler » | low | rejet | Cas rare ; le correctif demande une méthode de plus sur le store. Conforme à « jusqu'au prochain changement de la Prévision ». |
| 4 | `errorsOf` peut montrer des erreurs v1 périmées | low | patch | Diagnostic de test seulement ; lit désormais le validateur de la version. |
| 5 | `aria-controls` vers un élément absent menu fermé | low | patch | Attribut lié à `exportMenuOpen()`. |
| 6 | `<dialog>` dans un `<p>` (encart) | low | patch | `<p class="empty-state-actions">` devient `<div>`. |
| 7 | Échéance, technique ou cible seules remplacées sans confirmation | false | rejet | « Vide » est `isBlank` (ni US ni historique), la même règle que « Charger l'exemple » : rien à perdre au sens du produit. |
| 8 | Test e2e daté autour de minuit | low | rejet | Fenêtre de quelques ms ; le correctif ajoute une branche. |
| 9 | OKR-1 Chromium/Firefox seulement indirect | false | rejet | Chaque projet Playwright contrôle les mêmes chiffres fixes ; Firefox tourne en CI. |


## Design Notes

- **Champs v2** : `trials` est `const 10000` (INV-3 : toujours 10 000 tirages) ; un autre nombre est refusé. `exportedAt` vaut `null` dans le brouillon et la Prévision vide, la date locale `AAAA-MM-JJ` dans un fichier exporté ; un pattern suffit (pas de `format`, absent d'ajv sans ajv-formats). La Prévision réimportée garde son `exportedAt` ; le prochain export l'écrase.
- **Version d'abord** : `schemaVersion` entier > `SCHEMA_VERSION` → « il vient d'une version plus récente de l'outil (version 9) » ; autre valeur ≠ 1, 2 → « version … inconnue » ; aucune clé lue avant.
- **Raisons** : reprendre celles de `parseForecast`, qui nomment déjà le champ en français ; nouvelles : « le nombre de tirages doit être 10 000 », « la date de l'export doit être une date AAAA-MM-JJ ou null ».
- **Conversion** : `upgradeV1(v1) → { ...v1, schemaVersion: 2, trials: TRIAL_COUNT, exportedAt: null }`, après validation v1 ; ordre des clés du fichier : celui du schéma.
- **Composant d'import partagé** : deux instances (bandeau, encart), chacune avec son `input` et son dialogue ; le refus passe par `ForecastStore.refuseImport`, pour qu'une seule alerte s'affiche sous le bandeau. Remettre `input.value = ''` après lecture.
- **Menu « Exporter »** : bouton `aria-haspopup="menu"`, `aria-expanded` ; un item « JSON — prévision rejouable » ; fermé par Échap, par le choix ou à la perte du focus. Pas d'attribut `popover` (positionnement par ancre absent de Firefox).

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucune erreur (frontières de modules comprises).
- `cd frontend && npx vitest run src/app/model src/app/export src/app/forecast` -- expected: verts.
- `cd frontend && npm test` -- expected: toute la suite verte, perf comprise.
- `cd frontend && npm run build && PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium npx playwright test` -- expected: tous verts, dont `e2e/export-import.spec.ts`.
