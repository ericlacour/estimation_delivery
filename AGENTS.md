<!-- bmad:context -->
<!-- Verified 2026-12-08 against 5a2ed10. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## estimation_delivery

Outil de prévision de livraison agile : à partir de l'historique de vélocité et d'un backlog priorisé (MoSCoW, MVP ou note), il estime en combien de sprints une cible sera livrée, par simulation Monte Carlo et par loi de Gauss. Stack prévue identique à celle du projet `ericlacour/planning-poker` (front Angular, webservice Java / Spring Boot en architecture hexagonale, contrat OpenAPI) ; le besoin d'une base PostgreSQL reste à trancher avec l'architecte. Le besoin fonctionnel est dans `README.md`, la planification BMad dans `_bmad-output/`.

## Policy

- Ne jamais pousser directement sur `main` : passer par une branche et une pull request.
- Écrire en français la documentation, les livrables BMad, les commentaires, les messages de commit et les textes de l'interface ; nommer les identifiants du code (classes, méthodes, variables) en anglais, comme dans planning-poker.

## Where things are

- Première ébauche fonctionnelle (page HTML autonome) : `docs/ebauche/prevision-de-livraison.html`. Elle sert de référence pour les règles de calcul tant qu'aucune spécification ne la remplace, pas pour l'apparence.
- Charte graphique : `docs/charte-graphique-ovia.md`. Elle prime sur l'apparence de l'ébauche.

## Running and verifying

- TODO : aucune commande n'existe encore. À écrire une fois le front Angular et le webservice Spring Boot créés, sur le modèle de planning-poker (JDK 25, Node.js ≥ 24.15).

## Conventions that differ from defaults

- Garder la loi de Gauss sans feedback, sans run et sans effet d'équipe : seule la simulation Monte Carlo en tient compte, et l'écart entre les deux méthodes est le résultat attendu.
- Lancer 10 000 tirages par simulation Monte Carlo ; dans les tests, injecter une source aléatoire avec graine au lieu d'appeler `Math.random` directement.
- Reprendre les paramètres de l'ébauche sans les changer en silence : rampe 30/60/90 %, accompagnement 0,2/0,2/0,1, réserve de 25 % du rôle non limitant, bruit ±20 % puis ±10 %, run plafonné à 90 %, US de feedback de 3, 5, 8 ou 13 points. Tout écart est une décision à consigner dans la planification.
- N'utiliser aucun bleu (ni sarcelle ni cyan) : prendre les couleurs de la charte, et pour les graphiques suivre son ordre (Point, Cavalier, Sable, Violine, gris). Monte Carlo et Gauss ne reprennent pas les couleurs de l'ébauche.
- N'utiliser aucune police web : Aptos, puis Arial en secours. De la charte, ne reprendre que les couleurs, la typographie, les formes et le mouvement ; sa section « Socle technique » (shadcn/ui, Recharts, Lucide React) ne s'applique pas, le choix des bibliothèques revient à l'architecte.

<!-- /bmad:context -->
