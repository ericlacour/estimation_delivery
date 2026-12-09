---
epic: epic-premiere-prevision
date: 2026-12-09
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Rétrospective — Première prévision

## Epic summary

**Epic :** [Première prévision](epic-premiere-prevision.md) (E01), trois stories construites dans l'ordre 1.1 → 1.2 → 1.3, dans un seul couloir de code.

| Ref | Story | Risque | Statut | Plan |
|---|---|---|---|---|
| 1.1 | Le PO obtient une première prévision Monte Carlo | élevé | done | [plan](tickets/story-le-po-obtient-une-premiere-prevision-monte-carlo-plan.md) |
| 1.2 | Le PO édite son backlog et compare les cibles | moyen | done | [plan](tickets/story-le-po-edite-son-backlog-et-compare-les-cibles-plan.md) |
| 1.3 | Le PO retrouve sa prévision et l'utilise en ligne (hitl) | moyen | done | [plan](tickets/story-le-po-retrouve-sa-prevision-et-l-utilise-en-ligne-plan.md) |

- Aucune story à `built`, aucune story inachevée (`pending_tickets` vide).
- Rétrospective lancée sans préoccupation particulière de l'utilisateur.

### Plages de commits

Les trois `baseline_revision` sont sur l'historique de `main` ; chaque plage va d'une baseline à la suivante.

| Story | Plage | Commits | Remarques |
|---|---|---|---|
| 1.1 | `190ac91..c1663e1` | 15 (5 fusions : PR 1 à 5) | Contient aussi une esquisse UX (`cfde2d0`) et deux commits de CI (`e7d32fa`, `373b1db`) hors story. |
| 1.2 | `c1663e1..58a4464` | 7 (2 fusions : PR 6 et 7) | Contient la mise à jour Dependabot des actions (`ef0831f`) et le brouillon du plan 1.3 (`58a4464`). |
| 1.3 | `58a4464..bb98504` (`origin/main`) | 5 (2 fusions : PR 8 et 9) | Fin déduite : `main` au moment de la rétrospective ; la PR 9 ne change que le statut du plan. |

### Traçabilité (`tickets.py trace`)

- 32 exigences déclarées (E01-REQ-01 à 32), toutes couvertes par une story ; aucune couverture pendante ni dérive.
- Invariants déclarés : INV-1, INV-3, INV-4, INV-11, INV-12.
- OKR : OKR-3 → 1.3 (REQ-31), OKR-4 → 1.2 (REQ-20), OKR-5 → 1.1 et 1.2 (REQ-24) ; aucun OKR sans story. OKR-1 est mis de côté (propriétaire : E05).
- Chaque plan cite toutes les exigences de sa story ; rapport `clean: true`.

### Inventaire des preuves

| Preuve | Disponible | Source |
|---|---|---|
| Fichier de l'epic | oui | [epic-premiere-prevision.md](epic-premiere-prevision.md) |
| Fiches des stories | oui, 3 | `tickets/story-*.md` |
| Plans (intention figée, notes, triage, vérification) | oui, 3 | `tickets/story-*-plan.md` |
| Commits et volumes par fichier | oui | `git_evidence.py` sur les trois plages |
| Dossiers de run (`<type>-*/`) | aucun | — |
| Rétrospective précédente | aucune : premier epic de l'initiative | — |
| Journaux de session | partiels : seule la session des stories 1.2 et 1.3 est accessible ; la story 1.1 a été construite dans une autre session (branche `claude/nice-cerf-4toyjc`) | — |
| Déploiement Render | vérifié par l'utilisateur sous Chrome et Firefox ; l'adresse n'est pas consignée, à sa demande | message de l'utilisateur |

## Findings

Chaque constat cite sa source. Les constats des lentilles de revue (sous-agents) ont été revérifiés dans le code avant d'être retenus ; ceux qui n'ont pas pu l'être sont marqués « plausible ». Dispositions : **corriger** (action maintenant), **reporter** (avec l'epic qui le reprend), **accepter** (écart assumé, à ne plus relever).

### Vues d'ensemble

| # | Constat | Source | Disposition |
|---|---|---|---|
| G1 | **Le service `forecast` dépend de `backlog-import`**, alors que le tableau des modules de l'architecture ne lui permet que `engine` et `model`. La dépendance est nécessaire : la Prévision v1 garde les saisies brutes, et le service doit les valider avant de calculer. Aucune règle de lint ne contrôle ce tableau, seulement les frontières de `engine` et de `charts`. | `frontend/src/app/forecast/forecast.service.ts:2-8` (depuis `cdde606`, story 1.1) ; tableau « Peut dépendre de » de l'[architecture](../../arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md) ; `frontend/eslint.config.js` | corriger : mettre l'architecture en accord avec le code, puis faire contrôler tout le tableau par le lint |
| G2 | **Une même règle d'affichage écrite à quatre endroits.** « plus de 200 sprints » est recodé dans le panneau, la comparaison, l'aide et l'histogramme ; l'arrondi « > 99 % / < 1 % » est recopié dans l'histogramme, car `charts` ne peut pas importer `ui/format.ts`. L'aide a d'ailleurs oublié la règle pour P50 et P85 (voir R3). | `ui/forecast-panel/forecast-panel.ts:69-73`, `ui/target-comparison/target-comparison.ts:39-46`, `ui/help-dialog/help-dialog.ts:54`, `charts/histogram-chart/histogram-chart.ts:221-238`, `ui/format.ts:14-24` | corriger, avec R3 : une seule fonction, placée là où `ui` et `charts` peuvent la lire (`model`) |
| G3 | **Le service `forecast` grossit à chaque story** : +230 lignes (1.1), +175 (1.2), +108 (1.3), 484 lignes aujourd'hui. Il porte l'état, la validation, les simulations, la comparaison, les futurs de l'aide et le brouillon local. Les epics E02 (Gauss), E03 (run), E04 (équipe) et E05 (export) passeront tous par lui. | `git_evidence.py` sur les trois plages ; `wc -l` | reporter : décider avant E02 comment le découper (par exemple, sortir le brouillon local dans sa propre classe) |
| G4 | `styles.css` fait 1 370 lignes, toutes globales. C'est voulu : la CSP sans `'unsafe-inline'` interdit les styles de composant. | plan 1.1, Design Notes « CSP sans 'unsafe-inline' » | accepter ; à consigner comme décision (voir Decision records) |
| G5 | **Écarts entre le texte des exigences et le livré.**<br>• **REQ-31** dit « Render doit publier le site construit par la CI ». En réalité, Render construit le site lui-même, après le passage de la CI (`autoDeployTrigger: checksPass`), et seulement quand `frontend/` change (`rootDir`) : la PR 9 n'a rien redéployé.<br>• **REQ-02** : une première ligne dont les points ne contiennent aucun chiffre (« ? », « TBD ») est prise pour un en-tête et ignorée sans message, comme le dit le texte de REQ-02, mais au détriment d'INV-11. | `deploy/render.yaml` ; message de l'utilisateur après la PR 9 ; plan 1.1, Plan Change Log ; `backlog-import/paste-adapter.ts` (`isHeader`) | REQ-31 : corriger le texte (PO) ; REQ-02 : reporter à E06, qui reprend le validateur commun |

### Revue du diff de l'epic (lentilles adversarial, edge-case, verification-gap)

Revue lancée par `bmad-review` sur `190ac91..origin/main` (hors `package-lock.json`), en insistant sur les frontières entre stories. 36 constats bruts, regroupés ci-dessous après vérification ; les doublons entre lentilles sont fusionnés et signalés.

| # | Constat | Source | Lentilles | Disposition |
|---|---|---|---|---|
| R1 | **« Nouvelle prévision » ne vide pas la zone de premier collage.** Après un collage, « Effacer » ramène au premier lancement avec l'ancien texte dans la zone et « Créer le tableau » actif. Même effet après la suppression de la dernière US. Frontière 1.2 × 1.3 : le texte vit dans le composant, `reset()` dans le service. Aucun test ne le voit : le test de REQ-26 part de l'exemple, qui vide la zone. | `ui/backlog-card/backlog-card.ts:147-157` (`firstPasteText` gardé après un collage réussi) ; `forecast/forecast.service.ts` `reset()` ; `e2e/brouillon.spec.ts:134-152` | les trois | corriger |
| R2 | **La confirmation de « Nouvelle prévision » renvoie à un export qui n'existe pas** : « Exportez-la en JSON si vous voulez la garder. » L'export arrive avec E05. Un test e2e vérifie ce texte. | `ui/app-header/app-header.html:58` ; `e2e/brouillon.spec.ts:131-133` | adversarial | corriger : retirer la phrase jusqu'à E05 |
| R3 | **L'aide affiche « Ici : 200 sprints » au plafond**, là où le panneau dit « plus de 200 sprints » : P50 et P85 y sont mis en forme sans la règle du plafond (INV-1 dans l'aide). | `ui/help-dialog/help-dialog.ts:62-63` | adversarial | corriger, avec G2 |
| R4 | **Un brouillon refusé par `parseForecast` est supprimé**, même s'il est seulement d'une version plus récente (`schemaVersion` 2 lu par un build v1 resté en cache, ou après un retour arrière du déploiement). La perte est définitive ; le test e2e `{"schemaVersion":9}` la tient pour normale. | `forecast/forecast.service.ts:428-443` ; `e2e/brouillon.spec.ts:100-108` | adversarial, edge-case | reporter à E05, qui introduit les conversions de version : garder un brouillon de version plus récente |
| R5 | **Lecture de la priorité MoSCoW par la seule initiale** : « Critique » est lu Could, « Mineur » Must, « Moyenne » Must, sans message (INV-11). | `backlog-import/backlog-validator.ts:91-96` | adversarial, edge-case | reporter à E06 (validateur commun) ; question au PO, voir Open questions |
| R6 | **Cellules Excel entre guillemets non gérées** : un titre sur plusieurs lignes (Alt+Entrée) donne plusieurs US cassées, et les guillemets restent dans les titres. | `backlog-import/paste-adapter.ts` (`splitPastedText`) | adversarial, edge-case | reporter à E06 |
| R7 | **Nombres trop grands** : des points ou une vélocité de plus de 308 chiffres passent l'expression régulière et deviennent `Infinity` (« NaN % », écart-type NaN). | `backlog-import/backlog-validator.ts:20,74-86` ; `velocity-parser.ts:11` | adversarial, edge-case | reporter à E06 (cas rare) |
| R8 | **Historique « 28,35 »** : lu comme une seule vélocité de 28,35, sans avertissement d'ambiguïté. | `backlog-import/velocity-parser.ts` | edge-case | plausible ; reporter à E06 |
| R9 | **L'image OpenShift n'est jamais construite en CI**, et son `docker build` complet n'a jamais tourné (bloqué par le proxy du bac à sable). `.dockerignore` exclut aussi tout `*.png`, y compris un futur `frontend/public/*.png`, qui serait alors servi en HTML avec un code 200 à cause du repli `try_files`. | `.github/workflows/ci.yml` ; `deploy/Dockerfile` ; `.dockerignore` ; plan 1.3, Implementation Notes | verification-gap, adversarial | corriger : un job CI qui construit et démarre l'image sous UID arbitraire, et `*.png` limité à la racine |
| R10 | **Le brouillon ne vient qu'après la sortie de la case** (`change`) : une saisie non validée est absente si l'onglet se ferme ou se recharge avant. | `ui/backlog-card/backlog-card.html` et `velocity-card.html` (`(change)`) ; `forecast.service.ts:310` | edge-case | plausible ; accepter (REQ-05 fixe le recalcul en quittant la case) |
| R11 | **Deux onglets ouverts** : le dernier qui écrit gagne, sans avertissement ; « Effacer » dans un onglet est défait par une édition dans l'autre. | `forecast.service.ts:308-311` (pas d'écouteur `storage`) | adversarial, edge-case | reporter (E05 ou plus tard) |
| R12 | **Échec d'écriture du brouillon** : le message dit « la prévision sera perdue au rechargement », mais l'ancien brouillon reste et revient au rechargement. | `forecast.service.ts:447-462` | adversarial | corriger avec R1 (message ou suppression de l'ancien brouillon) |
| R13 | **Comparaison en Note** : un N personnalisé est ajouté après 10, 25 et 50, sans tri ; il disparaît de la comparaison dès qu'on choisit une autre ligne. Revenir aux notes après « Tout le backlog » remet N à 10. | `model/targets.ts:68-70` ; `forecast.service.ts:134-136, 410-413` | adversarial, edge-case | reporter (petit correctif ; E02 retouche la comparaison) |
| R14 | **Champ N resté à « 0 » sans erreur** après un clic sur une ligne de la comparaison (le `linkedSignal` efface l'erreur, la valeur liée ne change pas). Le message d'erreur cite « «  » » quand le champ numérique contient du texte. | `ui/target-card/target-card.ts:39,49-56` ; `target-card.html:23,75` | adversarial, edge-case | plausible ; reporter avec R13 |
| R15 | **Toutes les simulations relancées à chaque cran de l'échéance** : l'échéance fait partie de la clé de mémoïsation, alors que les nombres de sprints n'en dépendent pas. Le test de performance passe malgré tout. | `forecast.service.ts:187-209` | adversarial, edge-case | reporter à E02 (Gauss ajoute un calcul par cran) |
| R16 | **« Charger l'exemple »** est proposé quand le backlog et l'historique sont vides, même si la technique, la cible, l'échéance ou un texte tapé dans la zone de collage seraient perdus. | `forecast.service.ts:119-122` (`isBlank`) ; `ui/forecast-panel/forecast-panel.ts:46-48` | adversarial, edge-case | reporter (perte faible) |
| R17 | **« Remplacer le backlog » sans confirmation ni annulation**, à côté de « Ajouter à la fin » ; un premier collage remplace aussi un texte tapé dans la zone. | `ui/backlog-card/backlog-card.ts:147-157, 202-205` | adversarial | accepter pour E01 (la story fixe le choix « à la fin / à la place ») ; à rediscuter si un PO perd un backlog |
| R18 | **Clickjacking** : `frame-ancestors` est ignoré dans une balise `meta`, et ni Render ni nginx n'envoient `X-Frame-Options`. | `src/index.html:9-12` ; `deploy/render.yaml` ; `deploy/nginx.conf` | adversarial | reporter (petit correctif d'en-têtes, à grouper avec R9) |
| R19 | **Trous de tests aux frontières** : aucun test ne vérifie que les futurs de l'aide suivent la cible affichée (1.2 × 1.3), ni qu'un rechargement restitue cases rouges, option « ? », N personnalisé et comparaison. | `e2e/aide.spec.ts:13, 61-74` ; `e2e/brouillon.spec.ts` | verification-gap, adversarial | corriger avec R1 (un parcours de rechargement aux frontières) |
| R20 | Divers, faible : `isSameForecast` dépend de l'ordre des clés ; « 0,01 point » s'affiche « 0 point » ; « corrigez les US en rouge » apparaît quand seules des lignes vides existent ; un nombre de points négatif est annoncé « n'est pas un nombre de points » au lieu de « doit être supérieur à zéro ». | `model/forecast-format.ts:126-127` ; `ui/format.ts` ; `ui/labels.ts:20-21` ; `backlog-import/backlog-validator.ts:79` | adversarial, edge-case, vérification de comportement | accepter pour l'instant |

Rejeté à la vérification : rien. Un constat déjà tranché par la story 1.1 n'est pas repris : la priorité MVP vide lue « Hors MVP » (REQ-11 le dit explicitement ; triage 1.1, ligne 8).

## Behavior verification

Exercé le 2026-12-09 sur `main` (`bb98504`), contre le build de production servi par `npm run preview`, sous Chromium 1243 :

- `npm test` : 117 tests verts (dont les deux tests de performance sous 500 ms) ; `npm run build` : réussi ; `npx playwright test` : 41 parcours verts sous Chromium. Firefox n'est pas installable ici : ses parcours tournent en CI, où le job `frontend` de `main` est vert.
- Parcours scripté (Playwright, hors suite) :
  - « Charger l'exemple » → P85 **6**, P50 **5 sprints**, chances **83 %**, conformes aux valeurs connues des plans ;
  - comparaison : 4 lignes (Must 81 pts, P85 4, > 99 % ; Must + Should 128, 6, 83 % ; Must + Should + Could 157, 7, 21 % ; Tout le backlog 183, 8, < 1 %) ;
  - points de l'US 2 mis à « -3 » → case en rouge, raison citée, bandeau « Prévision calculée sans 1 US » (INV-11) ;
  - rechargement → la valeur « -3 » est restituée telle quelle, toujours en rouge ; chances recalculées (95 %) ;
  - aucune requête hors de l'origine pendant tout le parcours (INV-12).
- Sur Render : l'utilisateur a vérifié le site publié sous Chrome et Firefox après la fusion de la PR 8. Non exercé ici : `render.com` n'est pas joignable depuis la session, et l'adresse du site n'est pas consignée, à la demande de l'utilisateur.
- Non exercé : la publication automatique après la CI (aucune PR touchant `frontend/` depuis), et le `docker build` complet de l'image OpenShift.

## Previous-retro follow-through

Rien à suivre : il n'existe aucune rétrospective précédente, car cet epic est le premier de l'initiative.

## Action items

Toutes les actions sont **proposées** : aucune n'est appliquée par la rétrospective. Les corrections de code passent par `bmad-build` ; les changements de spécification, par Sofia (`bmad-agent-po`) ou Winston (`bmad-agent-architect`).

### À corriger maintenant (avant ou au début de l'epic suivant)

| # | Action | Constats | Responsable | Nature |
|---|---|---|---|---|
| A1 | Vider la zone de premier collage (et la zone « Coller depuis Excel ») quand le backlog redevient vide : « Effacer », suppression de la dernière US. Corriger le message d'échec d'écriture du brouillon. Ajouter un parcours e2e de rechargement aux frontières : cases rouges, option « ? », N personnalisé, comparaison, futurs de l'aide qui suivent la cible affichée. | R1, R12, R19 | dev (`bmad-build`, une story de correction) | remédiation |
| A2 | Retirer « Exportez-la en JSON si vous voulez la garder. » de la confirmation jusqu'à E05, et adapter `e2e/brouillon.spec.ts`. | R2 | dev, dans la même story qu'A1 | remédiation |
| A3 | Écrire une seule fois les règles d'affichage « plus de 200 sprints » et « > 99 % / < 1 % », dans un module lisible par `ui` et `charts`, et les appliquer aussi aux P50 et P85 de l'aide. | G2, R3 | dev, dans la même story qu'A1 | remédiation |
| A4 | Ajouter `backlog-import` aux dépendances permises de `forecast` dans le tableau des modules de l'architecture, puis faire contrôler tout le tableau par ESLint (`no-restricted-imports` par module). | G1 | architecte (Winston) pour le texte, dev pour la règle de lint | réconciliation de spécification + remédiation |
| A5 | Réécrire E01-REQ-31 selon le livré : Render construit le site lui-même après le passage de la CI, quand `frontend/` change. | G5 | PO (Sofia) | réconciliation de spécification |
| A6 | Vérifier dans l'onglet Events de Render, à la prochaine PR qui touche `frontend/`, qu'un déploiement démarre seul après la CI de `main`. | G5, verdict | utilisateur | vérification ouverte |
| A7 | Ajouter un job CI qui construit l'image `deploy/Dockerfile`, la démarre sous un UID arbitraire et vérifie `/` et le repli ; limiter `*.png` à la racine dans `.dockerignore` ; ajouter `X-Frame-Options` / `frame-ancestors` dans `render.yaml` et `nginx.conf`. | R9, R18 | dev | remédiation |

**Suivi (2026-12-09) :**
- A1, A2 et A3 sont faites, par la [PR 11](https://github.com/ericlacour/estimation_delivery/pull/11) (plan `_bmad-output/plan-e01-retro-corrections-a1-a3.md`).
- A6 est vérifiée : à la fusion de cette PR, qui modifie `frontend/`, Render a redéployé le site de lui-même (constaté par l'utilisateur).
- A4 est faite : le tableau des modules de l'[architecture](../../arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md) (version 1.1.0) autorise `forecast` → `backlog-import` et note le rôle d'affichage de `model` ; `frontend/eslint.config.js` fait contrôler tout le tableau par une table unique.
- A5 est faite : E01-REQ-31 est réécrite dans le [fichier de l'epic](epic-premiere-prevision.md), avec une ligne `Decision:` datée.
- A7 est faite en partie : `.dockerignore` n'exclut plus que les `*.png` de la racine, et Render, nginx et `npm run preview` envoient `frame-ancestors 'none'` et `X-Frame-Options: DENY` (test e2e dans `reseau.spec.ts`). La construction de l'image OpenShift en CI est reportée par l'utilisateur jusqu'à ce que le passage à OpenShift soit planifié ; d'ici là, un `docker build` manuel suffit.
- Reste en report : l'axe de l'histogramme au plafond (`_bmad-output/deferred-work.md`).

### Reportés, avec l'epic qui les reprend

| # | Action | Constats | Responsable |
|---|---|---|---|
| D1 | Robustesse du collage et de la vélocité : priorité MoSCoW lue par mots entiers, cellules Excel entre guillemets, nombres infinis, « 28,35 » ambigu, première ligne sans chiffre prise pour un en-tête. À reprendre dans le découpage d'E06 (import du backlog, validateur commun). | R5, R6, R7, R8, G5 (REQ-02) | PO (Sofia), au découpage d'E06 |
| D2 | Garder un brouillon de version plus récente au lieu de le supprimer, et prévenir l'utilisateur ; avertir si un autre onglet modifie le brouillon. À reprendre dans E05 (conversions de version). | R4, R11 | PO (Sofia), au découpage d'E05 |
| D3 | Sortir l'échéance de la clé de mémoïsation des simulations ; trier et garder le N personnalisé dans la comparaison ; resynchroniser le champ N. À reprendre dans E02, qui retouche la comparaison. | R13, R14, R15 | PO (Sofia), au découpage d'E02 |
| D4 | Décider comment découper le service `forecast` avant qu'E02 à E05 ne l'agrandissent. | G3 | architecte (Winston) |

### Leçons de méthode

| # | Leçon | Source | Responsable |
|---|---|---|---|
| L1 | Les trois stories ont été revues avec la seule lentille rapide (`review: quick`, épinglée), y compris la story 1.1 à risque élevé. La revue complète de l'epic a trouvé trois défauts moyens réels, tous aux frontières entre stories (R1 à R3). Pour une story à risque élevé, ou qui touche l'état partagé (`forecast`, brouillon), demander la revue complète. | frontmatter des trois plans (`review: quick`, `review_source: pinned`) ; R1 à R3 | dev (Amelia) |
| L2 | Les frontières de modules ne sont tenues que là où le lint les contrôle (`engine`, `charts`) ; ailleurs, la story 1.1 a franchi le tableau sans que personne ne le voie. Toute règle d'architecture qui peut être un test de lint doit l'être. | G1 | architecte (Winston) |
| L3 | Une vérification qui dépend d'un service extérieur (Render, Docker Hub) ne peut pas se faire depuis le bac à sable : l'écrire comme étape `hitl` explicite dans la story, avec le contrôle attendu. La story 1.3 l'a fait pour Render, pas pour l'image OpenShift. | plan 1.3, Implementation Notes ; R9 | PO (Sofia) |

## Decision records

Aucun fichier `adr-*.md` n'existe dans le dépôt. Trois décisions passent le test (difficiles à revenir en arrière, surprenantes sans contexte, issues d'un vrai compromis). L'utilisateur a approuvé les trois ; elles sont écrites.

| # | Décision proposée | Plan et commit | Exigences | Fichier proposé | Accord |
|---|---|---|---|---|---|
| ADR-1 | La Prévision v1 garde les saisies brutes (titres, points et priorités en texte, historique en texte), pas des valeurs validées. | plan 1.1, Design Notes ; `cdde606` | INV-11, AD-5 | [`contract/adr-saisies-brutes-dans-la-prevision.md`](../../../../contract/adr-saisies-brutes-dans-la-prevision.md) | approuvée, écrite |
| ADR-2 | Le format Prévision est validé dans le navigateur par un validateur écrit à la main, tenu en accord avec ajv par un test, car ajv a besoin de `'unsafe-eval'`, que la CSP refuse. | plan 1.3, Design Notes ; `d49e1fb` | INV-12, E01-REQ-25 | [`contract/adr-validateur-sans-ajv.md`](../../../../contract/adr-validateur-sans-ajv.md) | approuvée, écrite |
| ADR-3 | Aucun style de composant : toute la feuille de style est globale (`styles.css`), et les styles dynamiques passent par `[style.x]`, pour garder une CSP sans `'unsafe-inline'`. | plan 1.1, Design Notes ; `cdde606` | INV-12, E01-REQ-30 | [`docs/decisions/adr-styles-globaux-sous-csp.md`](../../../../docs/decisions/adr-styles-globaux-sous-csp.md) | approuvée, écrite |

## Acceptance verdict

**Verdict : accepted-with-open-items** (critères déclarés). Verdict machine et décision de l'utilisateur concordent.

Contrôle des critères « Done when » de l'epic :

| Critère | Résultat | Preuve |
|---|---|---|
| Sur Render, coller l'exemple, « Must + Should », dix sprints → P50, P85, chances, histogramme (INV-1, INV-3) | tenu | vérification de l'utilisateur sous Chrome et Firefox ; parcours scripté (P85 6, P50 5, 83 %) |
| US invalide en rouge avec sa raison, bandeau de calcul partiel (INV-11) | tenu | parcours scripté (« -3 ») ; `e2e/prevision.spec.ts` |
| Comparaison d'au moins deux cibles avec leurs chances (OKR-4) | tenu | parcours scripté (4 lignes) ; `e2e/comparaison.spec.ts` |
| Test de performance sous 500 ms, comparaison comprise (OKR-5) | tenu | `forecast.service.spec.ts:382-397`, vert en local et en CI |
| Aucune requête réseau, vérifiée par Playwright sur le build de production (INV-12) | tenu | `e2e/reseau.spec.ts` ; parcours scripté (0 requête hors origine) |
| Mêmes P50, P85 et chances dans Chromium et Firefox (AD-1) | tenu | valeurs connues vérifiées par les mêmes parcours dans les deux projets Playwright de la CI ; job `frontend` vert sur `main` |

- **Exigences :** les 32 sont couvertes par une story (`trace` propre). E01-REQ-31 est tenue dans les faits (site publié par Render), mais pas telle qu'écrite, et sa partie automatique n'est pas encore observée (A5, A6).
- **Invariants :** tenus, à deux réserves près : INV-1 dans l'aide au plafond (R3) ; INV-11 pour les priorités lues par l'initiale et la ligne d'en-tête sans chiffre (R5, G5), reportés à E06.
- **OKR :** OKR-5 est mesuré en CI. OKR-3 et OKR-4 se mesurent en revue de programme, pas dans le code : rien à instrumenter en E01.
- **Points ouverts qui empêchent un « accepted » sans réserve :** actions A1 à A7 (dont les défauts moyens R1 à R3), publication automatique non observée (A6), image OpenShift jamais construite en entier (A7).
- Aucune story inachevée (`pending_tickets` vide).

Décision de l'utilisateur (2026-12-09) : **accepté avec réserves** ; les actions A1 à A7 restent suivies ici.

## Open questions

1. **Priorités MoSCoW (R5) :** faut-il refuser toute valeur qui n'est pas M, S, C, W, Must, Should, Could ou Won't, au risque de mettre en rouge des backlogs écrits « Must have » ou « Should-have » ? La réponse fixe la règle du validateur commun d'E06.
2. **Ligne d'en-tête (REQ-02, G5) :** faut-il ne reconnaître l'en-tête que par ses mots (« Titre », « Points », « Priorité ») plutôt que par l'absence de chiffre ?
3. **Publication Render (A6) :** le déploiement automatique après la CI reste à observer à la prochaine PR qui touche `frontend/`.
4. **Image OpenShift (A7) :** voulez-vous un job CI Docker, ou un `docker build` manuel suffit-il tant qu'OpenShift n'est pas la cible ?
