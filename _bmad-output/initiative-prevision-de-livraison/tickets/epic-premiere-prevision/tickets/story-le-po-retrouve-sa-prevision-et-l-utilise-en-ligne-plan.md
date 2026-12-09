---
title: "Le PO retrouve sa prévision et l'utilise en ligne"
type: feature
ticket: '3'
created: '2026-12-09'
status: built
baseline_revision: '58a44644aaec5705a402a4d52e834233d94ad9e4'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-25, E01-REQ-26, E01-REQ-27, E01-REQ-28, E01-REQ-29, E01-REQ-31 · INV-4, INV-12 · OKR-3

**Problem:** Un rechargement perd tout, rien ne permet de repartir de zéro ni de démarrer avec un exemple, le calcul n'est pas expliqué, les hypothèses ne sont pas rappelées, et le site n'est publié nulle part.

**Approach:** Brouillon local au format v1 enregistré et relu par le service `forecast`, validé à la lecture par un validateur du schéma écrit à la main ; « Nouvelle prévision » avec confirmation ; « Créer le tableau » et « Charger l'exemple » au premier lancement ; fenêtre d'aide Monte Carlo avec les chiffres en cours ; pastilles d'hypothèses ; `deploy/render.yaml`, `deploy/Dockerfile` et README.

## Boundaries & Constraints

**Always:**
- INV-4 : l'exemple, l'aide et les hypothèses lisent les paramètres dans `model` (tirages, graine, bornes) ; aucune valeur recopiée.
- INV-12 : le brouillon reste dans le stockage local du navigateur ; aucune requête réseau ; la CSP de `index.html` reste inchangée (pas de `'unsafe-eval'`, donc pas d'ajv à l'exécution).
- Brouillon au format `schemaVersion` 1, identique au futur export JSON (AD-2, AD-5) ; un brouillon hors schéma est écarté, jamais corrigé en silence (INV-11).
- Seul `ForecastService` modifie la Prévision et écrit le brouillon.
- Une seule fenêtre à la fois (aide ou confirmation) ; Échap, × ou clic à côté la ferment et le focus revient au bouton.

**Never:**
- Partie Gauss de l'aide (E02), encadré « Et si l'équipe change ? » (E04), boutons Importer / Exporter actifs (E05).
- Modification des paramètres du modèle à l'écran.
- Changement du calcul, de l'édition ou de la comparaison des stories 1.1 et 1.2.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-25 | Rechargement | Exemple chargé, une US modifiée, rechargement | Mêmes saisies, mêmes P50, P85, chances | — |
| E01-REQ-25 | Brouillon illisible | Stockage : `{"schemaVersion":9}` ou texte non JSON | Premier lancement, message « Le brouillon enregistré était illisible et a été écarté » avec la raison | Brouillon supprimé |
| E01-REQ-25 | Stockage indisponible | `setItem` lève une exception | Calcul inchangé ; message « le brouillon n'a pas pu être enregistré » | Erreur montrée, pas avalée |
| E01-REQ-26 | Nouvelle prévision | « Annuler », puis « Effacer » | Prévision intacte ; puis premier lancement, stockage vide | Focus rendu au bouton |
| E01-REQ-27 | Premier lancement | Stockage vide | Zone de collage, « Créer le tableau », « Charger l'exemple » ; encart avec ce qui manque | « Créer le tableau » désactivé tant que le texte ne donne aucune US |
| E01-REQ-27 | Exemple | « Charger l'exemple » | 18 US MoSCoW, Must + Should, historique de 10 sprints, échéance 5 : P50 5, P85 6, 83 % | — |
| E01-REQ-28 | Aide | Exemple chargé, « Comment ça marche ? » | Trois futurs tirés (graine de la Prévision), 10 000 tirages, 83 % en 5 sprints, P50 et P85 expliqués | Sans prévision : explication sans chiffres et ce qui manque |
| E01-REQ-28 | Fermeture | Échap, ×, clic à côté | Fenêtre fermée ; focus sur « Comment ça marche ? » | — |
| E01-REQ-29 | Hypothèses | Prévision affichée | « Must + Should · 128 points », « 10 sprints d'historique », « Échéance 5 sprints », « Graine 20261208 » ; pastille « Paramètres par défaut » dans le bandeau | — |
| E01-REQ-31 | Image OpenShift | `docker build` puis `docker run --user 12345` | Site servi sur le port 8080, CSP présente | — |

</frozen-after-approval>

## Code Map

- `frontend/src/app/forecast/forecast.service.ts` -- `state` initialisé par `createEmptyForecast()` ; ajouter lecture du brouillon au démarrage, `effect` d'écriture, `reset()`, `loadExample()`. Les tests créent le service par `TestBed.inject` ou `new ForecastService()` en contexte d'injection.
- `frontend/src/app/model/forecast-format.ts` -- `SCHEMA_VERSION`, `createEmptyForecast` ; y ajouter `parseForecast(value: unknown)` (miroir de `contract/forecast.schema.json`) et `EXAMPLE_FORECAST` (backlog de `e2e/helpers.ts` `EXAMPLE_MOSCOW`, historique `EXAMPLE_HISTORY`).
- `frontend/src/app/model/forecast-schema.spec.ts` -- ajv sur `contract/examples/*` : ajouter l'accord `parseForecast` ⇔ ajv sur chaque exemple, et la validité de `EXAMPLE_FORECAST`.
- `frontend/src/app/engine/` -- ajouter `sampleFutures` (pur, graine) pour les trois futurs de l'aide.
- `frontend/src/app/ui/app-header/` -- bandeau statique ; y ajouter la pastille, « Comment ça marche ? », « Nouvelle prévision ».
- `frontend/src/app/ui/backlog-card/` -- zone `#backlog-paste` du premier collage (collage immédiat) : y ajouter « Créer le tableau », « Charger l'exemple » et le message de brouillon écarté.
- `frontend/src/app/ui/forecast-panel/` -- encart vide (`missingText`) ; graphique dans `figure.chart-figure` : hypothèses dessous.
- Esquisse : `.hbox`, `.hcol.mc`, `.fut`, `.hread`, `.hyp .tag` ; `helpHtml()` (Monte Carlo seulement).
- `frontend/e2e/prevision.spec.ts:31` -- `page.reload()` servait à repartir de zéro : le brouillon le rend faux ; passer par un nouveau contexte ou « Nouvelle prévision ».
- `frontend/angular.json` -- sortie `dist/prevision-de-livraison/browser`.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/app/model/forecast-format.ts` (+ spec) -- `parseForecast` rend la Prévision ou la raison du refus ; `EXAMPLE_FORECAST` -- REQ-25, 27.
- [x] `frontend/src/app/engine/sample-futures.ts` (+ spec) -- futurs tirés avec le générateur à graine, bornés au plafond -- REQ-28.
- [x] `frontend/src/app/forecast/forecast.service.ts`, `draft-storage.ts` (+ spec) -- jeton `DRAFT_STORAGE` (défaut `localStorage`, remplaçable en test) ; clé `prevision-de-livraison.brouillon` ; lecture au démarrage, `draftNotice` (brouillon écarté, enregistrement impossible) ; `effect` qui écrit, ou supprime la clé si la Prévision est vide ; `reset()`, `loadExample()` -- REQ-25..27.
- [x] `frontend/src/app/ui/app-header/` -- pastille « Paramètres par défaut », « Comment ça marche ? », « Nouvelle prévision » et la confirmation -- REQ-26, 29.
- [x] `frontend/src/app/ui/help-dialog/` -- `<dialog>` modal : trois futurs, compte sur 10 000, P50 / P85 ; fermeture Échap, ×, clic sur le fond ; focus rendu -- REQ-28.
- [x] `frontend/src/app/ui/backlog-card/`, `forecast-panel/` -- « Créer le tableau », « Charger l'exemple » (aussi dans l'encart vide), message de brouillon ; pastilles d'hypothèses sous le graphique -- REQ-25, 27, 29.
- [x] `frontend/src/styles.css` -- fenêtres, pastilles, boutons du bandeau, illustration des futurs.
- [x] `frontend/e2e/brouillon.spec.ts`, `aide.spec.ts`, specs existantes -- parcours de la matrice ; plus aucun `page.reload()` pour repartir de zéro.
- [x] `deploy/render.yaml` -- site statique : `rootDir: frontend`, `npm ci && npm run build`, publication de `dist/prevision-de-livraison/browser`, réécriture `/*` → `/index.html`, branche `main`, déploiement après la CI au vert, `NODE_VERSION` 24 -- REQ-31.
- [x] `deploy/Dockerfile`, `deploy/nginx.conf`, `.dockerignore` -- build Node 24 puis `nginxinc/nginx-unprivileged`, port 8080, repli sur `index.html`, fichiers en lecture seule, compatible UID arbitraire -- REQ-31.
- [x] `README.md` -- section Mise en ligne (Render, image OpenShift : `docker build -f deploy/Dockerfile .`, `docker run --user 12345 -p 8080:8080`) -- REQ-31.

**Acceptance Criteria:**
- E01-REQ-25 : QUAND une saisie change, le stockage local doit contenir une Prévision valide contre `contract/forecast.schema.json`.
- E01-REQ-26 : QUAND le PO a confirmé « Effacer », la clé du brouillon doit être absente du stockage local.
- E01-REQ-28 : L'aide doit tenir dans une fenêtre de 1280 × 900 et défiler en dessous.
- E01-REQ-31 : Une personne doit pouvoir créer le site Render depuis `deploy/render.yaml` avec les seules étapes du README.

## Implementation Notes

- Implémenté directement dans la session de planification (contexte déjà chargé).
- `parseForecast` comparé à ajv sur les 9 exemples du contrat et 16 variantes (champ en trop, graine décimale, note 0 / 100…) : même verdict partout.
- Fenêtres en `<dialog>` natif (`showModal`) : Échap, fond inerte et une seule fenêtre à la fois viennent du navigateur ; le clic à côté se lit sur la cible `dialog`, le focus est rendu à l'ouvreur sur l'événement `close`. `tabindex="-1"` sur `dialog` pour la règle `interactive-supports-focus`.
- Les trois futurs de l'aide viennent du service (`illustrativeFutures`, `sampleFutures` du moteur, graine de la Prévision) : l'interface n'importe pas le moteur. Au plus 12 cases par futur, puis « +k ».
- `missingInputsText` déplacé dans `labels.ts`, partagé par l'encart et l'aide.
- Spec du service : stockage en mémoire par `DRAFT_STORAGE`, rechargement simulé par un nouvel injecteur.
- `prevision.spec.ts` : le rechargement qui remettait à zéro vide d'abord le stockage local.
- Docker : Docker Hub limite ce bac à sable (429) et le proxy bloque `npm ci` dans un conteneur. L'étage de service a été vérifié avec le site construit en local et les mêmes images (via `mirror.gcr.io`) : sous `--user 12345`, 200 sur `/` et sur une adresse inconnue (repli), CSP présente, `nosniff` et `no-referrer`, aucune erreur nginx. L'étage de build (`npm ci && npm run build`, Node 24) est celui de la CI ; `docker build` complet reste un contrôle manuel.

## Plan Change Log

## Review Triage Log

Passe 1 (lentille quick) : high 0 · medium 2 · low 4 · false 0 · maybe-false 0.

| # | Constat | Verdict | Route | Preuve / action |
|---|---|---|---|---|
| 1 | « Charger l'exemple » de l'encart écrase un backlog saisi sans confirmation | medium | patch | L'encart s'affiche dès qu'une saisie manque ; `loadExample` remplace la Prévision et le brouillon. Bouton proposé seulement quand il n'y a rien à perdre (`isBlank` : aucune US, historique vide), dans l'encart et la carte 1 ; parcours ajouté. |
| 2 | « Créer le tableau » jamais cliqué : l'événement `change` crée le tableau et le focus se perd | medium | patch | Le `change` de `#backlog-paste` retiré : un texte saisi attend « Créer le tableau » ; le collage reste immédiat ; focus sur le titre de l'US 1. Test 1.1 « en quittant la zone » remplacé par le parcours au clavier. |
| 3 | Couleurs des pastilles inversées par rapport à DESIGN.md | low | patch | `pastille` rose / Cavalier, `pastille-defaut` `succes-pale` / `succes` ; jetons `--succes` ajoutés. |
| 4 | Le test du brouillon ne valide pas le JSON enregistré contre le schéma | low | patch | Spec : `parseForecast(saved)` (accord avec ajv testé ailleurs) rend la Prévision en cours. |
| 5 | `prevision.spec.ts` repart de zéro par un rechargement | low | patch | Passe par « Nouvelle prévision » puis « Effacer ». |
| 6 | Futur arrêté au plafond affiché « N sprints » dans l'aide | low | patch | « plus de 200 sprints » quand le total n'atteint pas la cible ; parcours ajouté. |

## Design Notes

- **Validateur écrit à la main** : ajv compile des fonctions (`new Function`), refusé par la CSP sans `'unsafe-eval'`. `parseForecast` suit le schéma champ par champ ; la spec le compare à ajv sur chaque fichier de `contract/examples/`, ce qui empêche les deux de diverger.
- **Brouillon vide = pas de brouillon** : l'`effect` supprime la clé quand la Prévision égale `createEmptyForecast()`. « Effacer » revient donc à remettre la Prévision vide, et le premier lancement se reconnaît à l'absence d'US.
- **Aide sans prévision** : la fenêtre explique la méthode sans chiffres et rappelle ce qui manque, plutôt que d'inventer des chiffres d'exemple.
- **Importer / Exporter absents** du bandeau et de l'encart jusqu'à E05 (l'epic permet absents ou désactivés).
- **Pastille des paramètres** : texte fixe « Paramètres par défaut » ; aucun paramètre n'est modifiable en E01 ni stocké dans la Prévision v1.
- **Render après la CI** : `autoDeployTrigger: checksPass`, pour ne jamais publier un build que la CI refuse. La personne qui relie le dépôt vérifie le blueprint au premier déploiement (story `hitl`).

## Verification

**Commands:**
- `cd frontend && npm run lint && npm run format:check` -- expected: aucune erreur.
- `cd frontend && npm test` -- expected: au vert, dont l'accord `parseForecast` ⇔ ajv sur tous les exemples.
- `cd frontend && npm run build && PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome npx playwright test --project=chromium` -- expected: parcours au vert.
- `docker build -f deploy/Dockerfile -t prevision . && docker run --rm -d --user 12345 -p 8080:8080 prevision` puis `curl -sI http://localhost:8080/` -- expected: 200 (si Docker et le registre sont joignables ; sinon contrôle manuel).

**Manual checks (if no CLI):**
- Sur Render, après le premier déploiement : charger l'exemple, recharger (la prévision revient), ouvrir l'aide, « Nouvelle prévision » → premier lancement.
