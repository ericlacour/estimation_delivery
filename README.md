# estimation_delivery

Création d'une application permettant d'estimer et de simuler le nombre de sprint ou le délai pour livrer un module ou une fonctionnalité
On utilise la méthode de Monte Carlo ou la Loi de Gauss sur la vélocité des sprints passés
On peut viser tout le backlog ou seulement une partie : les Must, les priorités Jira les plus hautes, les US les mieux notées. 
Tant que tout est stable, les deux méthodes disent la même chose. 
Dès qu'arrivent les demandes issues des sprint reviews et le run, seule la simulation Monte Carlo en tient compte.

## Lancer l'outil sur son poste

Le site est statique : tout se calcule dans le navigateur, rien n'est envoyé sur le réseau.

**Prérequis** : Git et Node.js 24 LTS (`>= 24.15.0` ; Node.js 22 à partir de `22.22.3` convient aussi). Docker n'est utile que pour essayer l'image OpenShift.

Depuis le dossier `frontend/` :

| Commande | Rôle |
|---|---|
| `npm ci` | Installe les dépendances. |
| `npm start` | Serveur de développement sur http://localhost:4200/. La politique de sécurité du contenu bloque le rechargement automatique : rechargez la page à la main après une modification. |
| `npm run preview` | Construit le site de production et le sert en local sur http://127.0.0.1:4173/, tel que Render le servira (CSP comprise). |
| `npm test` | Tests unitaires Vitest : moteur, validateur du backlog, contrat JSON, performance (10 000 tirages en moins de 500 ms). |
| `npm run lint` | ESLint, dont les règles d'architecture (moteur pur, `Math.random` interdit, Chart.js confiné à `charts`). |
| `npm run format:check` | Vérifie la mise en forme Prettier (`npm run format` la corrige). |
| `npm run build` puis `npm run e2e` | Parcours Playwright contre le build de production. |

Pour Playwright, installez d'abord les navigateurs : `npx playwright install chromium firefox`. Localement, seul Chromium est lancé ; `PW_FIREFOX=1` ajoute Firefox, comme en CI. Si le Chromium de Playwright ne peut pas être installé, `PW_CHROMIUM_EXECUTABLE` donne le chemin d'un autre Chromium.

Le navigateur garde la prévision en cours dans son stockage local : elle revient après un rechargement. « Nouvelle prévision » l'efface.

## Mise en ligne

**Render (V1).** Le site statique est décrit par `deploy/render.yaml`. À faire une fois, par une personne qui a un compte Render :

1. Dans le tableau de bord Render : *New* > *Blueprint*, choisir le dépôt GitHub `estimation_delivery`.
2. Indiquer le chemin du blueprint : `deploy/render.yaml`, puis valider la création du site `prevision-de-livraison`.
3. Vérifier sur le site publié : « Charger l'exemple », recharger la page (la prévision revient), ouvrir « Comment ça marche ? », puis « Nouvelle prévision » ramène au premier lancement.

Ensuite, chaque fusion sur `main` publie le site, une fois la CI au vert (`autoDeployTrigger: checksPass`). Render construit le site avec Node.js 24 : `npm ci && npm run build` dans `frontend/`.

**OpenShift (plus tard).** `deploy/Dockerfile` construit le même site, puis le sert par `nginx-unprivileged` sur le port 8080, sous un UID arbitraire. Pour l'essayer, depuis la racine du dépôt :

```bash
docker build -f deploy/Dockerfile -t prevision-de-livraison .
```

```bash
docker run --rm --user 12345 -p 8080:8080 prevision-de-livraison
```

Le site est alors sur http://localhost:8080/.

## Organisation du dépôt

- `contract/` : format Prévision (schéma JSON versionné) et exemples valides et invalides.
- `frontend/` : application Angular. Le moteur de calcul pur est dans `src/app/engine/`, les paramètres et valeurs par défaut dans `src/app/model/`.
- `deploy/` : blueprint Render (`render.yaml`), image OpenShift (`Dockerfile`, `nginx.conf`).
- `.github/workflows/ci.yml` : intégration continue à chaque pull request.
- `_bmad-output/initiative-prevision-de-livraison/` : PRD, architecture, système UX et tickets.

## Fonctionnement prévu

Les options de simulation : 
La priorisation du backlog, ce que l'on veut livrer et qui fait parti du backlog
La liste des US priorisés
Historique de vélocité : Points livrés par sprint, séparés par des virgules.
Echéance : Le nombre de sprints dont on dispose pour livrer la cible.
Nouvelles US en moyenne après chaque sprint review (de 3 à 13 points). Chacune entre dans la cible avec la même probabilité que les US actuelles.
Run au départ du projet en %
Run en fin de projet en %

On peut calculer à partir d'une des trois méthodes
MoSCoW : on vise les Must, les Must + Should, les Must + Should + Could, ou tout le backlog.
Prio Jira : on vise les Critique, puis jusqu'à Haute, Moyenne ou Faible, ou tout le backlog (Critique, Haute, Moyenne, Faible, Mineure, sans tenir compte des majuscules ni des accents). Un ancien fichier en MVP s'ouvre en MoSCoW : « Oui » devient Must, « Non » devient Won't.
Prio Points (note de 1 à 100) : on vise une plage, par exemple les notes 1 à 10. Tu choisis aussi le sens : est-ce la note 1 ou la note 100 qui passe en premier ?

On prend en compte l'équipe dans l'estimation
Les réglages pour l'équipe
Nombre de développeurs et de testeurs pendant l'historique, puis pour la suite (4 + 1 par défaut).
Le goulot passé : équilibré, testeurs ou développeurs.
Le sprint où le changement arrive.
Le calcul pour l'équipe
Goulot : à terme, la capacité suit le rôle le plus limitant. Si tu indiques qu'un rôle avait de la marge, on lui compte 25 % de capacité en réserve.
Montée en compétence : un nouveau arrivant compte pour 30 %, puis 60 %, puis 90 % d'un collègue sur ses trois premiers sprints. Il occupe aussi ceux qui l'accompagnent : 0,2 personne aux deux premiers sprints, 0,1 au troisième. Un départ compte tout de suite.
Incertitude : la vitesse tirée varie de ±20 % en plus sur les trois premiers sprints après le changement, puis de ±10 %.
