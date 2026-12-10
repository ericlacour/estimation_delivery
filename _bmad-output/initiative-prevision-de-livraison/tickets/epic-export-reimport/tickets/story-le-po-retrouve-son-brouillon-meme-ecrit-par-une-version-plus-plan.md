---
title: "Le PO retrouve son brouillon, même écrit par une version plus récente"
type: feature
ticket: '2'
created: '2026-12-10'
status: built
baseline_revision: '711ffdbc64566bba01710d877fde17e73af51a0f'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
  - contract/forecast.schema.json
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-premiere-prevision/epic-premiere-prevision-retrospective.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E05-REQ-11, E05-REQ-12, E05-REQ-13, E05-REQ-14 · INV-9, INV-10, INV-12 · OKR-1

**Problem:** Un brouillon local d'une version plus récente de l'outil (build en cache, retour arrière du déploiement) est supprimé au démarrage : la prévision est perdue pour de bon (R4 et D2 de la rétrospective E01). Le brouillon et l'import lisent le texte JSON par deux chemins distincts, et « Nouvelle prévision » ne rappelle pas d'exporter avant d'effacer.

**Approach:** Une seule lecture « texte → Prévision » dans `model`, utilisée par l'import et par le brouillon. Le refus distingue la version plus récente ; dans ce cas le store garde le brouillon, démarre vide, prévient le PO et n'écrit plus le brouillon avant le premier changement de la Prévision. La confirmation de « Nouvelle prévision » ajoute le rappel d'export.

## Boundaries & Constraints

**Always:** INV-9 (un brouillon hors schéma reste écarté avec sa raison, comme aujourd'hui, E01-REQ-25), INV-10 (un brouillon v1 revient converti en v2, mêmes saisies et même graine, donc mêmes résultats), INV-12 (tout reste dans le stockage local du navigateur). Seul `ForecastStore` écrit la Prévision et le brouillon (AD-11) ; `forecast` ne dépend pas d'`export`.

**Never:** pas d'avertissement quand un autre onglet modifie le brouillon (R11, non-objectif de l'epic). Pas de PDF (story 5.3). Pas de conversion vers le bas d'un brouillon plus récent ni de lecture partielle de ses champs. Pas de nouvelle version du format.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E05-REQ-11 | Même lecture | Même texte passé à l'import et au brouillon | Même verdict et même raison, même Prévision convertie | — |
| E05-REQ-11, INV-10 | Brouillon v1 | `contract/examples/valide-moscow.json` dans le stockage, rechargement | Saisies revenues, converties en v2, mêmes résultats ; pas d'avertissement | — |
| E05-REQ-12 | Brouillon plus récent | `{"schemaVersion":9,…}` dans le stockage, rechargement | Écran vide, avertissement qui dit que le brouillon vient d'une version plus récente et qu'il est gardé ; brouillon toujours présent, octet pour octet | Aucune écriture du brouillon avant le premier changement |
| E05-REQ-13 | Première saisie | Après l'avertissement, le PO saisit (collage, historique, exemple, import, « Effacer ») | Le brouillon plus récent est remplacé par la Prévision en cours (ou retiré si elle est vide) ; l'avertissement disparaît | — |
| INV-9 | Brouillon illisible | Texte non JSON ou hors schéma (version 1 ou 2) | Écarté et supprimé avec sa raison, comme avant | — |
| E05-REQ-14 | Rappel d'export | « Nouvelle prévision » | « Effacer la prévision en cours ? Exportez-la en JSON si vous voulez la garder. », « Effacer » ou « Annuler » | — |

</frozen-after-approval>

## Code Map

- `frontend/src/app/model/forecast-format.ts` -- `parseForecast` : le refus « version plus récente » (ligne `version > SCHEMA_VERSION`) porte en plus `newerVersion: number` ; ajouter `parseForecastText(text): ParsedForecast` (JSON.parse + `parseForecast`, raison « ce n'est pas du JSON »), repris de `export/forecast-file.ts`.
- `frontend/src/app/export/forecast-file.ts` -- `readForecastFile` délègue à `parseForecastText` (garder le nom, appelé par `ui/import-json`).
- `frontend/src/app/forecast/forecast-store.ts` -- `readDraft` utilise `parseForecastText` ; sur `newerVersion`, ne pas appeler `removeDraft`, poser le message et un drapeau privé `keepNewerDraft` ; `writeDraft` ne fait rien tant que le drapeau est posé ; `update` et `load` le lèvent avant d'écrire.
- `frontend/src/app/ui/app-header/app-header.html` -- texte du dialogue `#confirm-text`.
- `frontend/src/app/ui/backlog-card/backlog-card.html` -- affiche déjà `draftNotice` quand le tableau est vide ; rien à changer.
- `frontend/src/app/forecast/forecast.service.spec.ts` -- tests du brouillon (ligne ~100 : version 9 aujourd'hui écartée, à changer).
- `frontend/src/app/model/forecast-schema.spec.ts`, `frontend/src/app/export/forecast-file.spec.ts` -- `parseForecastText`, `newerVersion`.
- `frontend/e2e/brouillon.spec.ts` -- ligne ~108 (`{"schemaVersion":9}` écarté : devient le cas gardé) et ~139 (texte de la confirmation).

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/app/model/forecast-format.ts` + `forecast-schema.spec.ts` -- `newerVersion` sur le refus, `parseForecastText` -- E05-REQ-11, 12.
- [x] `frontend/src/app/export/forecast-file.ts` + spec -- délègue à `parseForecastText` -- une seule lecture.
- [x] `frontend/src/app/forecast/forecast-store.ts` + `forecast.service.spec.ts` -- garde du brouillon plus récent, drapeau d'écriture, message ; tests : brouillon gardé tel quel après démarrage, remplacé à la première mutation (et retiré par `reset`), brouillon v1 converti, brouillon illisible écarté.
- [x] `frontend/src/app/ui/app-header/app-header.html` -- rappel d'export -- E05-REQ-14.
- [x] `frontend/e2e/brouillon.spec.ts` -- lignes de la matrice : v9 gardé puis remplacé, v1 converti avec les chiffres de l'exemple v1 identiques à son import, illisible écarté, texte de la confirmation.

**Acceptance Criteria:**
- E05-REQ-12 : QUAND le brouillon vient d'une version plus récente, le message dit qu'il est gardé et que la première saisie le remplacera.
- E05-REQ-12 : TANT QUE le PO n'a rien changé, recharger la page redonne le même avertissement et le même brouillon.

## Implementation Notes

- `contract/examples/invalide-version-inconnue.json` porte la version 99 : elle est donc, elle aussi, « plus récente » et marquée `newerVersion` (raison inchangée). Le test des exemples invalides en tient compte.
- `shownFigures` (chiffres affichés) passe de `e2e/export-import.spec.ts` à `e2e/helpers.ts`, pour comparer dans `brouillon.spec.ts` les chiffres du brouillon v1 à ceux de son import.
- Le drapeau `keepNewerDraft` est déclaré avant `state` dans `ForecastStore` : l'initialisation de `state` lit le brouillon et le pose.

## Plan Change Log

## Review Triage Log

### Passe 1 (quick) — 2026-12-10

Verdicts : high 1, medium 0, low 0, false 0, maybe-false 0.

| # | Constat | Verdict | Route | Preuve / action |
|---|---------|---------|-------|-----------------|
| 1 | Un collage sans US (ou une autre mutation sans effet) lève la garde et efface le brouillon plus récent | high | patch | `replaceBacklogFromPaste` appelle `update({ userStories: [] })`, l'effet écrit la Prévision vide et retire la clé. `update` ne lève la garde et le message que si la Prévision change ; l'état reçoit toujours un nouvel objet, pour la resynchronisation des champs (E02-REQ-22, test `comparaison.spec.ts:134`). Spec ajoutée. |


## Design Notes

- **Refus typé** : `{ ok: false; reason; newerVersion?: number }` plutôt qu'un code d'erreur général : seule la version plus récente change le traitement ; les autres refus restent des raisons.
- **Message** : « Le brouillon enregistré vient d'une version plus récente de l'outil (version 9) : il est gardé, mais cette version ne sait pas le lire. Votre première saisie le remplacera. » Affiché par `draftNotice`, effacé à la première saisie comme aujourd'hui.
- **Drapeau** : l'effet d'écriture tourne au démarrage avec la Prévision vide et retirerait la clé ; le drapeau l'en empêche. Le lever dans `update` et `load` (donc aussi « Effacer », l'exemple, l'import), avant `state.set`, pour que l'effet qui suit écrive.
- **Lecture partagée dans `model`** : `forecast` ne peut pas importer `export` (tableau des modules) ; `model` est le seul module commun.

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucune erreur.
- `cd frontend && npm test` -- expected: suite verte, perf comprise.
- `cd frontend && npm run build && PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium npx playwright test` -- expected: tous verts.
