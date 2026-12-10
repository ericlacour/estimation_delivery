<!-- bmad:context -->
<!-- Verified 2026-12-08 against f9affa5. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## estimation_delivery

Outil de prévision de livraison agile : à partir de l'historique de vélocité et d'un backlog priorisé (MoSCoW, MVP ou note), il estime en combien de sprints une cible sera livrée, par simulation Monte Carlo et par loi de Gauss. Site statique Angular, sans webservice en V1 : tout se calcule dans le navigateur. Déployé sur Render à chaque fusion sur `main`, puis sur OpenShift. Le PRD et l'architecture sont dans `_bmad-output/initiative-prevision-de-livraison/`.

## Policy

- Ne jamais pousser directement sur `main` : passer par une branche et une pull request.
- Écrire en français la documentation, les livrables BMad, les commentaires, les messages de commit et les textes de l'interface ; nommer les identifiants du code (classes, méthodes, variables) en anglais, comme dans planning-poker.
- Ne faire aucun appel réseau depuis le site : ni API, ni CDN, ni police web. Rien ne quitte le poste de l'utilisateur ; tout est intégré au build.

## Where things are

- Décisions d'architecture (modules, format Prévision, AD-1 à AD-10) : `_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md`. À lire avant de toucher aux frontières entre modules ou au format JSON.
- Règles absolues du produit (INV-1 à INV-12) : `_bmad-output/initiative-prevision-de-livraison/prd-prevision-de-livraison/prd-prevision-de-livraison.md`.
- Première ébauche fonctionnelle : `docs/ebauche/prevision-de-livraison.html`. Référence pour les règles de calcul, pas pour l'apparence.
- Charte graphique : `docs/charte-graphique-ovia.md`. Elle prime sur l'apparence de l'ébauche.

## Running and verifying

- Depuis `frontend/` (AD-10) : `npm start` (développement, http://localhost:4200/, sans rechargement automatique : la CSP le bloque) et `npm run preview` (build de production servi sur http://127.0.0.1:4173/ par `scripts/preview.mjs`).
- Vérifier avant toute pull request : `npm run lint`, `npm run format:check`, `npm test` (Vitest, perf comprise), puis `npm run build` et `npx playwright test`. Sans Chromium Playwright installé, passer `PW_CHROMIUM_EXECUTABLE=<chemin>` ; Firefox ne tourne qu'en CI (ou avec `PW_FIREFOX=1`).
- Garder TypeScript en 6.0 : Angular 22 refuse la 7.0, pourtant la dernière publiée. Node.js 24 LTS.

## Conventions that differ from defaults

- Garder le module `engine` pur : aucun import d'Angular, du DOM ni de Chart.js. Seuls les composants de `charts` importent Chart.js, qui est intégré au build.
- Ne jamais utiliser `Math.random` : tirer avec le générateur entier avec graine du moteur. Pour la loi de Poisson, utiliser les seuils `exp(-λ)` précalculés, jamais `Math.exp` à l'exécution ; sinon une prévision réimportée diffère d'un navigateur à l'autre.
- Lancer 10 000 tirages par simulation Monte Carlo.
- Garder la loi de Gauss sans feedback, sans run et sans effet d'équipe : seule la simulation Monte Carlo en tient compte, et l'écart entre les deux méthodes est le résultat attendu.
- Définir les paramètres du modèle et leurs valeurs par défaut (celles de l'ébauche : rampe 30/60/90 %, accompagnement 0,2/0,2/0,1, réserve de 25 %, bruit ±20 % puis ±10 %, run plafonné à 90 %, US de feedback de 3, 5, 8 ou 13 points) une seule fois, dans `model`. Tout paramètre modifié est signalé à l'écran et dans les exports.
- Modifier la Prévision uniquement par `ForecastStore` (AD-11) : `ForecastService` ne fait que lire, et `forecast-calculation.ts` reste pur, sans Angular ni DOM.
- Pour tout champ ajouté au format Prévision : incrémenter `schemaVersion` dans `contract/forecast.schema.json` et écrire la conversion depuis la version précédente.
- N'utiliser aucun bleu (ni sarcelle ni cyan) : prendre les couleurs de la charte. Monte Carlo en Point `#FF2822`, Gauss en Cavalier `#82072A`, graphiques dessinés avec `devicePixelRatio` ≥ 3.
- N'utiliser aucune police web : Aptos, puis Arial en secours. De la charte, ne reprendre que les couleurs, la typographie, les formes et le mouvement ; sa section « Socle technique » (shadcn/ui, Recharts, Lucide React) ne s'applique pas.

<!-- /bmad:context -->
