---
title: "Architecture — Prévision de livraison"
template: arch-spine
label: "Architecture Spine"
version: 1.3.0
status: final
created: "2026-12-08"
updated: "2026-12-14"
sources: [../prd-prevision-de-livraison/prd-prevision-de-livraison.md, ../../../contract/adr-saisies-brutes-dans-la-prevision.md, ../tickets/epic-premiere-prevision/epic-premiere-prevision-retrospective.md, ../tickets/epic-comparaison-gauss/epic-comparaison-gauss-retrospective.md, ../../../AGENTS.md, ../../../docs/ebauche/prevision-de-livraison.html, ../../../docs/charte-graphique-ovia.md, "ericlacour/planning-poker (ARCHITECTURE-SPINE.md, lecture seule)"]
---

# Architecture — Prévision de livraison

## Table of Contents

- [Context and inherited invariants](#context-and-inherited-invariants)
- [Coupling radar](#coupling-radar)
- [Design paradigm and boundaries](#design-paradigm-and-boundaries)
- [Invariants and decisions](#invariants-and-decisions)
- [Consistency conventions](#consistency-conventions)
- [Stack](#stack)
- [Structural seed and operations](#structural-seed-and-operations)
- [Contract index](#contract-index)
- [Capability map](#capability-map)
- [Explicitly deferred decisions](#explicitly-deferred-decisions)
- [Open questions](#open-questions)

## Context and inherited invariants

Ce document fixe ce que les sept epics de l'[initiative](../initiative-prevision-de-livraison.md) doivent construire de la même façon. Il s'appuie sur le [PRD](../prd-prevision-de-livraison/prd-prevision-de-livraison.md).

**Bornes chiffrées à tenir**
- **Réponse immédiate (OKR-5)** : prévision affichée en ≤ 2 s (Passable), ≤ 500 ms (Bon), après chaque changement de réglage, pour 10 000 tirages.
- **Calibration du P85 (OKR-1)** et **écart au P50 (OKR-2)** : mesurés à partir des exports JSON ; l'architecture doit rendre chaque prévision rejouable.

**Règles du PRD qui pèsent sur l'architecture** : 10 000 tirages (INV-3), paramètres par défaut et écarts visibles (INV-4, INV-5), hypothèses jointes aux exports (INV-6), prévision rejouable (INV-7), aller-retour sans perte (INV-8), format versionné et conversion (INV-9, INV-10), aucune erreur avalée (INV-11), rien ne quitte le poste (INV-12).

**Repris de planning-poker** (lecture de son `ARCHITECTURE-SPINE.md`) : découpage du dépôt (`frontend/`, `contract/`, `deploy/`), CI GitHub Actions, Vitest et Playwright, contrat d'abord dans `contract/`, hébergement Render en V1 puis OpenShift avec GitLab CI, images compatibles OpenShift.

**Usage simultané** : deux scrum masters peuvent utiliser l'outil en même temps, chacun pour son équipe. Chaque navigateur porte sa propre prévision ; rien n'est partagé.

## Coupling radar

| Note d'epic (PRD) | Signal transversal | Où c'est réglé |
|---|---|---|
| E01 : paramètres par défaut de l'ébauche (INV-4) | Une seule source de valeurs par défaut, lue par le moteur, l'écran et l'export | AD-6 |
| E03 : comparer le décalage à la marge de sécurité habituelle | Aucun : affaire d'écran dans E03 | Différé à E03 |
| E06 : correspondance des priorités Jira | Tous les imports produisent le même backlog, avec les mêmes erreurs par ligne | AD-9 |
| E07 : l'historique garde tous les sprints | Le format Prévision évolue epic par epic sans casser les anciens fichiers | AD-5 |

## Design paradigm and boundaries

Application monopage Angular, sans serveur applicatif en V1. Le cœur est un **moteur de prévision pur** en TypeScript : il ne connaît ni Angular, ni le navigateur, ni Chart.js. Autour de lui, des modules d'entrée (saisie et import du backlog), un service d'état unique, les écrans, les graphiques et l'export.

| Module | Rôle | Peut dépendre de |
|---|---|---|
| `engine` | Simulation Monte Carlo, loi de Gauss, modèle d'équipe, générateur avec graine | rien |
| `model` | Types de la Prévision, valeurs par défaut, format JSON et conversions de versions ; règles d'affichage partagées par `ui` et `charts` (nombres, pourcentages, plafond de sprints) | rien |
| `backlog-import` | Copier-coller, CSV, export Jira → backlog et erreurs par ligne | `model` |
| `forecast` | État de la Prévision en trois parts (AD-11) : `ForecastStore`, seul à l'écrire (mutations, brouillon local, chargement) ; fonctions de calcul pures (saisies validées → Résultat, comparaison) ; `ForecastService`, en lecture seule (signaux calculés, appel du moteur) | `engine`, `model`, `backlog-import` |
| `charts` | Composants de graphique, seuls à utiliser Chart.js | `model` |
| `export` | PDF et JSON, réimport | `model` |
| `ui` | Écrans et composants Angular | tous sauf `engine` directement |

```mermaid
flowchart TD
  UI[ui] --> FC[forecast]
  UI --> CH[charts]
  UI --> BI[backlog-import]
  UI --> EX[export]
  FC --> EN[engine]
  FC --> MO[model]
  FC --> BI
  BI --> MO
  CH --> MO
  EX --> MO
  EN -.port de calcul.-> SRV[webservice futur]
```

**Contrôle du tableau** : le lint refuse tout import contraire à la colonne « Peut dépendre de ». Une seule table de `frontend/eslint.config.js` décrit ces dépendances, et une règle `no-restricted-imports` en est déduite pour le dossier de chaque module.

**Pourquoi `forecast` lit `backlog-import`** : la Prévision v1 garde les saisies telles que le PO les a tapées ([décision](../../../contract/adr-saisies-brutes-dans-la-prevision.md)) ; le service les valide à chaque calcul par le validateur commun (AD-9). **Pourquoi l'affichage est dans `model`** : `charts` ne peut lire que `model`, et ses textes (« plus de 200 sprints », « > 99 % ») doivent être ceux de l'écran (INV-1).

**Propriété des données** : la Prévision appartient au `ForecastStore` du module `forecast` (AD-11) ; personne d'autre ne la modifie. Le Résultat est recalculé, jamais stocké.

**Pas d'authentification ni de compte** : chaque navigateur porte sa propre Prévision (usage simultané par plusieurs scrum masters sans conflit).

**Mesure des OKR** : aucune donnée d'usage n'est collectée (INV-12). OKR-1 et OKR-2 se mesurent avec les exports JSON ; OKR-5 avec un test de performance dans la CI.

## Invariants and decisions

### AD-1 — Prévision rejouable à l'identique dans tous les navigateurs
- **Binds:** all
- **Prevents:** un export JSON réimporté qui redonne d'autres P50, P85 ou probabilités selon le navigateur, ce qui casserait INV-7 et la mesure de OKR-1.
- **Rule:** Le moteur tire ses nombres d'un générateur avec graine en arithmétique entière 32 bits, écrit dans le dépôt. Le tirage du nombre d'US de feedback (loi de Poisson) utilise des seuils `exp(-λ)` précalculés pour les valeurs de λ autorisées, jamais `Math.exp` à l'exécution. `Math.random` est interdit dans tout le code par une règle de lint. La graine fait partie de la Prévision exportée.
- **Why:** la norme JavaScript ne fixe pas la précision de `Math.exp` ; deux moteurs peuvent donner des résultats différents.

### AD-2 — Brouillon dans le navigateur
- **Binds:** E01, E05, E07
- **Prevents:** une prévision perdue au rechargement de la page ; un brouillon envoyé à un serveur (INV-12).
- **Rule:** Le front enregistre la Prévision en cours dans le stockage local du navigateur, au même format que l'export JSON. Le bouton « Nouvelle prévision » efface ce brouillon.

### AD-3 — Graphiques Chart.js, enfermés dans des composants
- **Binds:** E01, E02, E03, E04, E07
- **Prevents:** une dépendance à Chart.js répandue dans les écrans, qui empêcherait de passer à des graphiques SVG maison ; un PDF flou ; un graphique illisible pour un lecteur d'écran.
- **Rule:** Seuls les composants du module `charts` importent Chart.js, qui est intégré au site, jamais chargé d'un CDN. Chaque graphique est dessiné avec `devicePixelRatio` au moins égal à 3. Chaque graphique porte un texte de remplacement qui donne ses chiffres (P50, P85, probabilité).
- **Why:** l'utilisateur a choisi Chart.js après un essai d'export PDF : la haute résolution donne un rendu net.

### AD-4 — Moteur pur, calcul dans le fil principal
- **Binds:** E01, E02, E03, E04, E07
- **Prevents:** des règles de calcul dispersées dans les composants ; une Prévision qui dépend de l'heure ou du navigateur ; un calcul trop lent qui viole OKR-5.
- **Rule:** Le module `engine` reçoit une Prévision et une graine et rend un Résultat, sans effet de bord ni import d'Angular ou du DOM (règle de lint). Il implémente la loi de Gauss de l'ébauche : écart-type d'échantillon (n − 1) et approximation de `erf`, sans run, feedback ni équipe (INV-2). Le calcul tourne dans le fil principal ; un test de la CI échoue si le meilleur de cinq calculs de 10 000 tirages dépasse 500 ms (OKR-5, niveau Bon).
- **Why:** 10 000 tirages prennent quelques millisecondes ; un Web Worker n'apporterait que de la complexité.

### AD-5 — Format Prévision : contrat d'abord, versionné
- **Binds:** all
- **Prevents:** un fichier JSON exporté par une version de l'outil et illisible par la suivante ; deux epics qui ajoutent le même champ sous deux noms.
- **Rule:** Le format de la Prévision est un schéma JSON dans `contract/`, avec un champ entier `schemaVersion`. Chaque ajout de champ par un epic crée une nouvelle version et une fonction de conversion depuis la précédente, qui donne la valeur par défaut. L'import valide le fichier contre le schéma, convertit les anciennes versions (INV-10) et refuse tout le fichier en cas d'erreur, avec la raison (INV-9). Le brouillon local (AD-2) et l'export JSON utilisent ce même format.
- **Why:** repris de planning-poker (contrat d'abord).

### AD-6 — Une seule source pour les paramètres du modèle
- **Binds:** E01, E03, E04, E05
- **Prevents:** des valeurs par défaut recopiées et divergentes entre moteur, écran et export (INV-4, INV-5).
- **Rule:** Les paramètres du modèle et leurs valeurs par défaut (celles de l'ébauche) sont définis une seule fois, dans `model`. La Prévision ne stocke que les paramètres modifiés ; l'écran et l'export les comparent aux valeurs par défaut pour les signaler.

### AD-7 — Aucun appel réseau en V1
- **Binds:** all
- **Prevents:** un backlog envoyé à un serveur (INV-12) ; une police ou une bibliothèque chargée depuis Internet (charte : aucune police web).
- **Rule:** Le site ne fait aucune requête hors de ses propres fichiers statiques. La politique de sécurité du contenu (CSP), écrite dans `index.html` pour être identique en local, sur Render et sur OpenShift, l'impose : `connect-src 'none'`, scripts, styles et polices limités à l'origine du site. Le jour où un webservice arrive (sauvegarde côté serveur), il passe par un port de `forecast`, sans toucher à `engine`.

### AD-8 — Un site statique, déployé sur Render puis OpenShift
- **Binds:** all
- **Prevents:** deux façons de construire le site selon l'hébergeur ; une image refusée par OpenShift.
- **Rule:** Le build produit un dossier statique unique. Render le sert comme site statique, décrit par un blueprint dans `deploy/`. Pour OpenShift, une image `nginx-unprivileged` sert ce même dossier, sous un UID arbitraire, en lecture seule.

### AD-9 — Un seul chemin d'import du backlog
- **Binds:** E01, E06
- **Prevents:** un CSV ou un export Jira traité avec d'autres règles que le copier-coller ; une ligne invalide ignorée sans le dire (INV-11).
- **Rule:** Toute source de backlog passe par un adaptateur qui produit des lignes brutes, puis par un seul validateur commun qui rend la liste des US et la liste des erreurs, chacune avec son numéro de ligne et sa raison.

### AD-10 — Le poste local reproduit la production
- **Binds:** all
- **Prevents:** une application qui marche en développement et casse sur Render (CSP, chemins, build de production) ; un déploiement non essayé.
- **Rule:** Deux commandes depuis `frontend/` : `npm start` lance le serveur de développement ; `npm run preview` construit le site de production et le sert en local tel que Render le servira, CSP comprise. La CI exécute les tests Playwright contre ce même build de production. Le `README.md` décrit ces commandes et les prérequis.
- **Why:** l'utilisateur teste sur son poste avant chaque déploiement sur Render.

### AD-11 — Le module `forecast` sépare l'écriture, le calcul et la lecture
- **Binds:** E03, E04, E05, E07
- **Prevents:** un service unique qui dépasse 900 lignes et que chaque story d'E03 à E07 retouche ; une deuxième source d'écriture de la Prévision (un service par epic) ; un réimport (E05) qui contourne la mémoire des N ou le brouillon ; un calcul testable seulement à travers Angular.
- **Rule:** Le module `forecast` a trois parts. (1) `ForecastStore` (`forecast-store.ts`) est le seul code qui modifie la Prévision : mutations nommées, mémoire des N, brouillon local (AD-2), et `load(forecast)` qui remplace toute la Prévision, pour « Effacer », l'exemple et le réimport d'E05 (Prévision déjà validée et convertie par `model`). (2) `forecast-calculation.ts` contient des fonctions pures qui transforment les saisies validées en Résultat, en comparaison des cibles et en clé de mémoïsation des tirages ; il n'importe ni Angular ni le DOM (règle de lint du fichier). (3) `ForecastService` est en lecture seule : il expose les signaux calculés (backlog validé, vélocité, cibles, Résultat, comparaison, futurs de l'aide) en appelant les fonctions pures et le moteur. Les composants lisent `ForecastService` et appellent les mutations de `ForecastStore`. Un epic ajoute une mutation au store, une fonction pure et un signal ; il ne crée pas de service. `export` reste sans dépendance vers `forecast` : l'écran lui passe la Prévision et le Résultat, et passe au store la Prévision réimportée.
- **Why:** le service faisait 576 lignes après E02, en quatre métiers mêlés (écriture, brouillon, lecture des saisies, calcul) ; E03, E04, E05 et E07 ajoutent chacun des saisies et du calcul. Séparer l'écriture de la lecture garde un seul point d'écriture (AGENTS.md) ; sortir le calcul en fonctions pures le teste sans TestBed. Choix du PO (2026-12-10), action A6 de la [rétrospective E02](../tickets/epic-comparaison-gauss/epic-comparaison-gauss-retrospective.md), reprise de D4 de la [rétrospective E01](../tickets/epic-premiere-prevision/epic-premiere-prevision-retrospective.md). Options écartées : extraire le calcul seulement (écriture et brouillon restent mêlés) ; un service par epic (plusieurs écrivains) ; ne rien découper.

### AD-12 — Le PDF est dessiné par jsPDF dans le module `export`
- **Binds:** E05, puis E03, E04 et E07 (leurs hypothèses entrent au PDF)
- **Prevents:** un PDF qui dépend des réglages d'impression du poste (imprimante par défaut, en-têtes du navigateur, nom de fichier) ; un export que la CI ne peut pas vérifier dans Chromium et Firefox ; une bibliothèque qui exige `'unsafe-eval'` dans la CSP (AD-7).
- **Rule:** L'export PDF utilise jsPDF et jspdf-autotable (licence MIT), intégrés au build et chargés à la demande au premier export PDF ; leurs imports facultatifs (html2canvas, canvg, dompurify) sont exclus du build. Seul le module `export` les importe, et seulement par `import()` (hors `import type`) ; le lint refuse tout autre import, et `scripts/check-lint-rules.mjs` vérifie que la règle reste active. Il reçoit de l'écran la Prévision, le Résultat, la comparaison des cibles et l'image PNG du graphique, produite par le composant de `charts` avec `devicePixelRatio` au moins égal à 3 (AD-3) ; `export` reste dépendant de `model` seul. Le texte est en Helvetica, police standard du PDF aux chasses d'Arial (charte : Arial en secours) ; l'espace fine insécable du format français est remplacée par une espace normale. Le fichier `prevision-AAAA-MM-JJ.pdf` est enregistré comme le JSON, par un `Blob` et une URL `blob:`. Les tests Playwright récupèrent le téléchargement et lisent son texte dans les deux navigateurs.
- **Why:** le PO obtient le même document en un clic, que la direction de programme compare d'une revue à l'autre (OKR-3), et la CI le vérifie comme le JSON (OKR-1). Choix du PO (2026-12-11), après le contrat UX du PDF ([ux-epic-pdf-direction-de-programme](../tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md)). Options écartées : l'impression du navigateur (fenêtre d'impression, nom de fichier seulement suggéré, rendu variable, non testable sous Firefox) ; pdf-lib (plus lourde, sans tableaux). Détail : [ADR du module `export`](../../../frontend/src/app/export/adr-pdf-dessine-par-jspdf.md).

## Consistency conventions

| Concern | Convention |
|---|---|
| Langue | Identifiants du code en anglais ; textes de l'interface, commentaires, documentation et messages de commit en français (AGENTS.md). |
| Nommage des notions | Les noms du PRD, traduits une fois : Prévision → `Forecast`, Cible livrée → `DeliveryTarget`, Historique de vélocité → `VelocityHistory`, Résultat → `ForecastResult`, Paramètres du modèle → `ModelParameters`. |
| Fichiers | `kebab-case`, un composant Angular autonome par dossier. |
| Nombres affichés | Format français : virgule décimale, espace insécable avant `%`. Sprints en entiers. |
| Dates dans le JSON | ISO 8601 (`2026-12-08T14:30:00Z`). |
| Erreurs de saisie | `{ line, field, reason }`, `reason` en français, montrée à l'utilisateur. |
| Aléa | Jamais `Math.random` ; toujours le générateur avec graine du moteur (AD-1). |
| État | Seul `ForecastStore` modifie la Prévision ; les composants la lisent par les signaux de `ForecastService` (AD-11). |
| Charte | Couleurs, typographie, formes et mouvement de la charte OVIA ; graphiques : Monte Carlo en Point `#FF2822`, Gauss en Cavalier `#82072A`. Aucun bleu, aucune police web. |
| Tests | Moteur : Vitest avec graine fixe et valeurs attendues. Parcours UJ-1 à UJ-4 : Playwright. Performance : test CI de OKR-5. |

## Stack

| Name | Version |
|---|---|
| Angular | 22.3 (vérifié sur npm le 2026-12-08 : 22.3.2) |
| TypeScript | 6.0 (Angular 22.3 exige `>=6.0 <6.1` ; la 7.0 n'est pas prise en charge) |
| Node.js (build) | 24 LTS, `>= 24.15.0` (exigence d'Angular 22 ; comme planning-poker) |
| Vitest | 5.1 |
| Playwright | 1.65 |
| Prettier | 3.10 |
| jsPDF, jspdf-autotable | 4.2, 5.0 (vérifié sur npm le 2026-12-11 : 4.2.1 et 5.0.9 ; ni `eval` ni `new Function`) |
| Hébergement V1 | Render, site statique |
| Cible entreprise | OpenShift + GitLab CI |

## Structural seed and operations

**Environnements** : un seul, la production. Pas de préproduction : il n'y a ni données ni serveur à protéger.

**Déploiement** : CI GitHub Actions à chaque pull request (lint, tests, build, Playwright). Déploiement sur Render à chaque fusion sur `main` : il n'y a ni séance ni donnée serveur à protéger.

**Test sur le poste avant Render** : l'utilisateur clone le dépôt et lance l'application sur son poste, en mode développement puis dans les conditions de la production (AD-10). Prérequis : Git et Node.js 24 LTS ; Docker seulement pour essayer l'image OpenShift.

**Exploitation** : aucun serveur à surveiller, aucune sauvegarde (les données sont dans le navigateur et les fichiers JSON de l'utilisateur), coût d'hébergement nul sur Render.

```text
contract/
  forecast.schema.json      # format Prévision, versionné (AD-5)
  examples/                 # exemples valides et invalides, testés
frontend/
  src/app/engine/           # moteur pur (AD-4, AD-1)
  src/app/model/            # types, valeurs par défaut, conversions (AD-5, AD-6)
  src/app/backlog-import/   # adaptateurs et validateur (AD-9)
  src/app/forecast/         # ForecastStore, calcul pur, ForecastService ; brouillon local (AD-2, AD-11)
  src/app/charts/           # composants Chart.js (AD-3)
  src/app/export/           # PDF, JSON, réimport
  src/app/ui/               # écrans
deploy/
  render.yaml               # site statique Render (AD-8)
  Dockerfile                # image nginx-unprivileged pour OpenShift (AD-8)
.github/workflows/ci.yml
```

```mermaid
erDiagram
  FORECAST ||--|{ USER_STORY : contient
  FORECAST ||--|| DELIVERY_TARGET : vise
  FORECAST ||--|| VELOCITY_HISTORY : utilise
  FORECAST ||--o| HAZARDS : inclut
  FORECAST ||--o| TEAM_COMPOSITION : inclut
  FORECAST ||--o| MODEL_PARAMETERS : modifie
  FORECAST ||--|| FORECAST_RESULT : produit
```

## Contract index

| Contract | Status | Owning epic | Canonical path |
|---|---|---|---|
| Format Prévision (JSON, versionné) | v6 livrée par la story 7.1 (annonce, US réalisées ; [arch-epic E07](../tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md), AD-13 ; `contract/adr-format-v6-affinage.md`) ; v1 à v5 figées | E01 (création), E05 (versions et import) ; chaque epic l'étend | `contract/forecast.schema.json` |

## Capability map

| Epic | Modules | Décisions |
|---|---|---|
| E01 — Première prévision | `engine`, `model`, `backlog-import`, `forecast`, `charts`, `ui` | AD-1 à AD-7, AD-9 |
| E02 — Comparaison avec Gauss | `engine`, `charts` | AD-3, AD-4 |
| E03 — Run et sprint reviews | `engine`, `model`, `forecast`, `charts` | AD-1, AD-4, AD-5, AD-6, AD-11 |
| E04 — Évolution de l'équipe | `engine`, `model`, `forecast`, `charts` | AD-4, AD-5, AD-6, AD-11 |
| E05 — Exporter et réimporter | `export`, `model`, `forecast` (chargement), `charts` (image du graphique) | AD-3, AD-5, AD-7, AD-11, AD-12 |
| E06 — Importer CSV et Jira | `backlog-import` | AD-9 |
| E07 — Affiner en cours de projet | `model`, `forecast`, `charts`, `export` | AD-2, AD-5, AD-11, AD-12 ; AD-13 à AD-20 dans l'[arch-epic E07](../tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md) |
| Hébergement et test local | `deploy/`, `frontend/` | AD-8, AD-10 |

## Explicitly deferred decisions

| Décision | Epic | Quand y revenir |
|---|---|---|
| Champs exacts du schéma Prévision | E01, puis chaque epic | À la création de chaque epic |
| Correspondance des priorités Jira | E06 (OQ-5 du PRD) | Avant E06 |
| ~~Comment E07 garde la prévision initiale pour la comparaison~~ | E07 | Tranchée le 2026-12-14 : copie entière dans `announcement` ([arch-epic E07](../tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md), AD-13, AD-14) |
| Webservice et PostgreSQL | Sauvegarde côté serveur (« plus tard ») | Quand l'export JSON ne suffit plus |
| Calcul dans un Web Worker | Tout epic | Si le test de OKR-5 dépasse 200 ms |
| Date du passage à OpenShift | Hébergement | Quand la plateforme de l'entreprise est prête |

## Open questions

Aucune. Le PRD (version 1.6.0) prévoit désormais l'usage simultané par deux scrum masters, chacun pour son équipe ; l'architecture n'en est pas modifiée.
