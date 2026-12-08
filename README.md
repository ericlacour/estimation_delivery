# estimation_delivery
Création d'une application permettant d'estimer et de simuler le nombre de sprint ou le délai pour livrer un module ou une fonctionnalité
On utilise la méthode de Monte Carlo ou la Loi de Gauss sur la vélocité des sprints passés
On peut viser tout le backlog ou seulement une partie : les Must, le MVP, les US les mieux notées. 
Tant que tout est stable, les deux méthodes disent la même chose. 
Dès qu'arrivent les demandes issues des sprint reviews et le run, seule la simulation Monte Carlo en tient compte.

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
MVP : on vise le MVP ou tout le backlog.
Note de 1 à 100 : on vise une plage, par exemple les notes 1 à 10. Tu choisis aussi le sens : est-ce la note 1 ou la note 100 qui passe en premier ?

On prend en compte l'équipe dans l'estimation
Les réglages pour l'équipe
Nombre de développeurs et de testeurs pendant l'historique, puis pour la suite (4 + 1 par défaut).
Le goulot passé : équilibré, testeurs ou développeurs.
Le sprint où le changement arrive.
Le calcul pour l'équipe
Goulot : à terme, la capacité suit le rôle le plus limitant. Si tu indiques qu'un rôle avait de la marge, on lui compte 25 % de capacité en réserve.
Montée en compétence : un nouveau arrivant compte pour 30 %, puis 60 %, puis 90 % d'un collègue sur ses trois premiers sprints. Il occupe aussi ceux qui l'accompagnent : 0,2 personne aux deux premiers sprints, 0,1 au troisième. Un départ compte tout de suite.
Incertitude : la vitesse tirée varie de ±20 % en plus sur les trois premiers sprints après le changement, puis de ±10 %.
