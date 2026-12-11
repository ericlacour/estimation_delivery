---
name: Prévision de livraison
status: final
updated: "2026-12-08"
sources:
  - ../prd-prevision-de-livraison/prd-prevision-de-livraison.md
  - ../arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md
  - ../../../docs/ebauche/prevision-de-livraison.html
  - esquisses/ecran-principal.html
---

# Prévision de livraison — EXPERIENCE.md

## Foundation

Application web d'un seul écran, sur poste de travail, sans compte ni serveur : tout se calcule dans le navigateur (INV-12, AD-2). Elle est construite en Angular, sans bibliothèque de composants ; les graphiques utilisent Chart.js, confiné au module `charts` (AD-3).

Le visuel est dans [DESIGN.md](DESIGN.md) ; ce document fixe l'expérience. La référence de composition est l'esquisse [esquisses/ecran-principal.html](esquisses/ecran-principal.html). En cas de désaccord, ce document prime sur l'esquisse.

Deux scrum masters peuvent utiliser l'outil en même temps, chacun dans son navigateur : rien n'est partagé, donc aucun écran ne gère de conflit.

## Information Architecture

Un seul écran, en deux colonnes, sous un bandeau.

| Zone | Contenu | Epic |
|---|---|---|
| Bandeau | Logo, titre « Prévision de livraison », pastille des paramètres, « Comment ça marche ? », « Nouvelle prévision », « Importer un JSON », « Exporter » | E01 (bandeau, aide, nouvelle prévision), E05 (import, export) |
| Gauche · 1 Backlog | Technique de priorisation, tableau éditable des US, ajout, collage depuis Excel | E01 ; import CSV et Jira : E06 |
| Gauche · 2 Cible livrée | Choix de la cible, total de points, part du backlog | E01 |
| Gauche · 3 Vélocité et échéance | Historique de vélocité, curseur d'échéance, panneaux « Run et US de feedback » et « Composition de l'équipe » | E01 ; run et feedback : E03 ; équipe : E04 |
| Droite · La prévision | Indicateurs Monte Carlo et Gauss, comparaison des cibles, graphique, hypothèses | E01 (Monte Carlo), E02 (Gauss) |
| Fenêtre d'aide | Les deux méthodes expliquées avec les chiffres en cours | E01 |

Les saisies des epics à venir occupent un emplacement réservé et replié, déjà à sa place dans la colonne de gauche ; tant que E03 et E04 ne sont pas livrés, leurs panneaux en tiennent lieu. E07 (affiner en cours de projet) a son esquisse, `esquisses/suivi-en-cours.html` : voir « Suivi en cours de projet (E07) » plus bas.

Une seule fenêtre à la fois au-dessus de l'écran (l'aide, une confirmation). Jamais une fenêtre sur une autre.

## Voice and Tone

Phrases courtes, au présent, qui disent ce qui se passe et quoi faire. On vouvoie l'utilisateur. On écrit « US », « sprint », « points », « P50 », « P85 », comme l'équipe les dit.

| À écrire | À éviter |
|---|---|
| « 83 % en 5 sprints » | « Probabilité de succès estimée : 0,83 » |
| « US 5 : « 2l » n'est pas un nombre de points. » | « Erreur de format détectée » |
| « Prévision calculée sans 2 US et 1 sprint : corrigez les cases en rouge pour les inclure. » | « Certaines données ont été ignorées » |
| « La prévision apparaîtra ici » | « Aucune donnée disponible » |
| « Le calcul se fait sur votre poste ; rien n'est envoyé. » | « Vos données sont sécurisées » |
| « Chances de tenir 5 sprints, par cible » | « Analyse comparative des scénarios » |

Les nombres s'écrivent à la française : virgule décimale, espace avant « % ».

## Component Patterns

**Tableau éditable du backlog.**
- Le premier collage depuis Excel crée le tableau. Les colonnes d'Excel (tabulations) et le séparateur « ; » sont acceptés, et une ligne d'en-tête « Titre » est ignorée.
- Chaque US a son titre, ses points, sa priorité et un bouton de suppression ; chaque case se modifie sur place.
- « + Ajouter une US » ajoute une ligne vide en bas et place le curseur dans son titre.
- « Coller depuis Excel » ouvre une zone de collage avec deux choix : « Ajouter à la fin » ou « Remplacer le backlog ».
- Une ligne entièrement vide est ignorée sans message.
- Toutes les sources du backlog passent par le même validateur, qui rend les US valides et les erreurs avec leur numéro de ligne (AD-9).

**Technique de priorisation.** Choix segmenté MoSCoW, MVP ou Note 1 à 100. Changer de technique change la colonne de priorité du tableau et les cibles proposées.

| Technique | Valeur dans le tableau | Cibles proposées |
|---|---|---|
| MoSCoW | Must, Should, Could, Won't | Les Must, Must + Should, Must + Should + Could, Tout le backlog |
| MVP | MVP, Hors MVP | Le MVP, Tout le backlog |
| Note 1 à 100 | Note entière de 1 à 100 | Les notes de 1 à N (N réglable), Tout le backlog |

**Cible livrée.** Une liste déroulante (une saisie de N pour la technique Note) qui donne aussi les points de chaque cible. Sous la liste : total de points de la cible, nombre d'US et part du backlog. Dans le tableau du backlog, les US de la cible sont en gras.

**Historique de vélocité.** Un champ, une valeur par sprint, du plus ancien au plus récent, séparées par « ; » ou des espaces. La virgule décimale est acceptée. Sous le champ : nombre de sprints, moyenne et écart-type.

**Curseur d'échéance.** De 2 à 20 sprints. Il se règle par glissement, par les boutons − et + ou par les flèches du clavier ; la valeur est affichée en clair au-dessus.

**Run et US de feedback (E03).** Panneau repliable sous l'échéance, marqué « Monte Carlo seulement ». Replié, son en-tête résume la saisie (« aucun », ou « run 10 → 30 %, 1 US par review »).
- Run au départ : curseur de 0 à 30 %, par pas de 5. Run en fin de projet : de 0 à 60 %, par pas de 5. Le run glisse de l'un à l'autre à mesure que la cible avance ; le plafond du modèle (90 %) est rappelé.
- US de feedback par sprint review : curseur de 0 à 3, par pas de 0,5. L'aide dit la taille des US (3, 5, 8 ou 13 points) et la chance qu'une US entre dans la cible : la part des US du backlog qui y sont.

**Composition de l'équipe (E04).** Panneau repliable, marqué « Monte Carlo seulement ». Son en-tête résume le changement (« inchangée », ou « 4 → 5 dév, sprint 3 »).
- Une grille Dév / Testeurs, pendant l'historique et à venir. Une saisie invalide est montrée en rouge, et le changement d'équipe est ignoré jusqu'à correction ; la prévision le dit.
- « Pendant l'historique, qui était le goulot ? » : équilibré, les testeurs ou les dév.
- Sprint du changement : curseur de 1 à 12.
- Dessous, la capacité par rapport à l'historique, sprint par sprint en barres, puis le rôle qui sera le goulot. Sans testeur à venir, un avertissement dit que la capacité s'effondre.
- Les paramètres du modèle (rampe, accompagnement, réserve) sont rappelés en clair, lus dans `model`. Ils ne se règlent pas en V1.

**Effets dans la prévision.** Dès qu'un run, du feedback ou un changement d'équipe est saisi :
- la carte Monte Carlo dit « avec run, feedback et équipe » (ce qui est saisi), la carte Gauss « sans run, feedback ni équipe » (INV-2) ;
- un bandeau rose à filet Point, sous les indicateurs, chiffre ce que Monte Carlo ajoute : part moyenne du run, points de feedback entrés dans la cible, P85 avec et sans le changement d'équipe ;
- les pastilles d'hypothèses nomment le run, le feedback et l'équipe (INV-6).

**Suivi en cours de projet (E07).** Après réimport du JSON de l'annonce (E05), même bandeau et mêmes deux colonnes.
- Gauche, 1 « Prévision initiale » : en lecture seule, le fichier réimporté, la cible, l'historique, le sprint annoncé (P85), le run, le feedback et le plan d'équipe.
- Gauche, 2 « Sprints réalisés » : une ligne par sprint fini. On y saisit les points de run, les US de feedback reçues (dans la cible ou non), et le nombre de dév et de testeurs. Les points projet et les points de feedback dans la cible se calculent depuis les US. Une case invalide est en rouge, et son sprint est ignoré (avec les suivants) jusqu'à correction. Une équipe différente du plan est signalée en rose.
- Gauche, 3 « US de la cible » : les US de la cible, puis les US de feedback ajoutées (avec le sprint de leur review).
  - On coche une US terminée et on choisit son sprint de réalisation ; seules les US terminées comptent.
  - La colonne Macro garde l'estimation de départ ; la colonne Points se corrige à tout moment, avant ou après réalisation, car les estimations de départ sont des macro-estimations. L'écart s'affiche à côté (+3, −3).
  - « Sortir » retire de la cible une US non réalisée (Must ou Should affiché à côté du titre) : elle reste visible, barrée, marquée « Hors cible », et ne compte plus dans le reste à faire. « Remettre » l'y replace.
  - « + US de feedback reçue au sprint N » ajoute une ligne à titrer et à chiffrer. Des points ou un titre invalides sont en rouge, et l'US est ignorée jusqu'à correction.
- Gauche, 4 « Nouvelle prévision » : corriger ou non les US pas encore réestimées par l'écart mesuré entre points et macro-estimations, sur les US réalisées ou réestimées ; reprendre ou non le run et le feedback mesurés ; geler le feedback jusqu'à la livraison (plus aucune US de feedback n'entre dans la cible, la nouvelle prévision n'en tire plus). Le reste à faire est la somme des US non cochées et gardées dans la cible, feedback compris. Le feedback mesuré est arrondi au demi, parce que les seuils de Poisson sont précalculés. L'historique garde tous les sprints, anciens et nouveaux ; chaque sprint réalisé est ramené à l'équipe d'origine avant le tirage.
- Droite, « Où en est-on ? » :
  - un verdict : l'annonce tient (nouveau P85 au plus tard au sprint annoncé), est fragile (au moins 50 % de chances) ou est menacée ;
  - quand le nouveau P85 dépasse l'annonce, « Pour réagir » propose deux voies :
    - décaler l'annonce au nouveau P85, sur le périmètre actuel ;
    - garder le sprint annoncé en réduisant le périmètre : l'outil calcule combien de points sortir pour retrouver 85 % de chances au sprint annoncé, et « Proposer les US à sortir » sort d'abord les Should les moins prioritaires, puis les US de feedback, jamais les Must. Le PO corrige la proposition dans le tableau. Si même sans Should ni feedback l'annonce ne tient pas, l'écran le dit ;
    - une fois le périmètre réduit, le bandeau le rappelle (US sorties, points, feedback gelé), avec « Revenir au périmètre complet » ;
  - la prévision initiale (Sable) à côté de la nouvelle (Point), en numéros de sprint depuis le début du projet, avec l'écart de P85 et les chances de tenir le sprint annoncé ;
  - un burn-up des points livrés réels face à la fourchette P15–P85 de l'annonce et à celle de la nouvelle prévision, avec la cible qui grossit du feedback réel ;
  - un tableau « prévu à l'annonce / réel / écart » pour les points livrés, l'estimation des US réalisées (macro-estimation contre points), la capacité, la part du run, les US de feedback, les points de feedback dans la cible et l'effet du changement d'équipe.
- Questions ouvertes : où le JSON garde la prévision initiale et les points réestimés à côté des macro-estimations (avec l'architecte, avant E07) ; compter ou non une US à moitié faite ; pour garder l'annonce en réduisant le périmètre, quelles US sortir en premier, où vont les US sorties et le feedback gelé (cible suivante, backlog), qui valide la réduction, et comment le rapport présente une annonce tenue sur un périmètre réduit (OQ-7) ; ramener les sprints réalisés à l'équipe d'origine, ou ne garder que ceux de l'équipe actuelle ; seuils du verdict.

**Indicateurs de méthode.** Une carte par méthode. Elle donne le P85 en gros, le P50 à côté, puis les chances de livrer la cible dans l'échéance, en pourcentage et en barre. Jamais un nombre de sprints sans sa probabilité (INV-1).

**Comparaison des cibles.** Un tableau, à côté des indicateurs, avec une ligne par cible de la technique en cours.
- Chaque ligne donne la cible et ses points, le P85 Monte Carlo, puis les chances Monte Carlo et Gauss de tenir l'échéance.
- Un clic ou la touche Entrée sur une ligne en fait la cible affichée.
- Pour la technique Note, les lignes sont 1 à 10, 1 à 25, 1 à 50, la valeur N choisie (si elle est différente) et Tout le backlog.

**Graphique.**
- Monte Carlo en barres : la part des 10 000 tirages qui finissent en N sprints.
- La loi de Gauss en courbe pointillée sur les mêmes sprints.
- L'échéance est marquée et étiquetée. L'axe des sprints s'élargit jusqu'à l'échéance.

**Hypothèses.** Sous le graphique, les pastilles rappellent :
- la cible et ses points ;
- le nombre de sprints d'historique ;
- l'échéance ;
- la graine du tirage ;
- l'état des paramètres du modèle.

Une note rappelle que Gauss est calculée sans run, feedback ni équipe (INV-2). Tout paramètre modifié est nommé avec sa valeur par défaut et sa nouvelle valeur (INV-5).

**Aide « Comment ça marche ? ».** Une fenêtre en deux colonnes, avec les chiffres de la prévision en cours.
- Monte Carlo : trois futurs tirés dans l'historique, puis le compte sur 10 000 futurs.
- Gauss : moyenne, écart-type et courbe en cloche des points livrés à l'échéance.
- « Et si l'équipe change ? » (E04), sous les deux colonnes, à filet Point : ce que Monte Carlo fait d'un changement d'équipe, en quatre lignes, avec les paramètres du modèle.
  - Arrivée : le nouveau vaut 30 %, 60 % puis 90 % d'un collègue sur ses trois premiers sprints, et son accompagnement coûte 0,2 / 0,2 / 0,1 personne.
  - Départ : effet dès le sprint du changement.
  - Goulot : la capacité suit le rôle le plus limitant ; un rôle qui avait de la marge garde 25 % de réserve.
  - Incertitude : ±20 % sur les trois sprints qui suivent, puis ±10 %.
  - Un exemple chiffré l'illustre : un dév arrive dans une équipe de 4 dont les dév étaient le goulot, capacité 100 %, 102 %, 110 %, 120 %, puis 125 %. Il porte un texte de remplacement.
- En bas : le sens de P50 et P85, et pourquoi les deux méthodes peuvent s'écarter.
- Les textes de l'aide lisent les paramètres du modèle dans `model` (AD-6) ; ils ne recopient aucune valeur.
- La fenêtre tient entière à partir de 1280 × 900 ; en dessous, elle défile.
- Fermeture par ×, par Échap ou par un clic à côté. Le focus revient au bouton.

**Nouvelle prévision.** Une confirmation demande avant d'effacer : « Effacer la prévision en cours ? Exportez-la en JSON si vous voulez la garder. » Elle propose « Effacer » ou « Annuler ». « Effacer » vide le brouillon local (AD-2) et ramène l'écran à son premier lancement.

## State Patterns

| État | Colonne de gauche | Colonne de la prévision |
|---|---|---|
| Premier lancement (aucun brouillon) | Zone « Collez votre backlog depuis Excel », boutons « Créer le tableau » et « Charger l'exemple » ; cible désactivée ; historique vide | « La prévision apparaîtra ici », avec ce qui manque, « Le calcul se fait sur votre poste ; rien n'est envoyé. », et les boutons « Charger l'exemple » et « Importer un JSON » |
| Saisie incomplète (backlog sans historique, cible vide…) | Saisies faites | Même encart, qui dit précisément ce qui manque |
| Prévision | Tableau, cible, historique, échéance | Indicateurs, comparaison, graphique, hypothèses |
| Saisies invalides | Cases en rouge ; sous le tableau ou le champ, la liste des US ou des sprints ignorés, chacun avec sa raison (INV-11) | Bandeau rouge « Prévision calculée sans N US et M sprint(s) : corrigez les cases en rouge pour les inclure. », puis la prévision sur les données valides |
| Rechargement de la page | Le brouillon local revient tel qu'il était (AD-2) | La prévision revient, identique grâce à la graine |
| Import JSON refusé (E05) | Rien ne change | Message qui donne la raison du refus ; le fichier entier est refusé (INV-9) |

Pas d'état de chargement : le calcul tient sous 500 ms (AD-4, OKR-5) et s'affiche directement. Pas d'état hors ligne ni de droits : l'outil ne dépend d'aucun réseau ni d'aucun compte.

## Interaction Primitives

- **Mise à jour automatique, sans bouton « Relancer ».** Toute modification relance le calcul, au moment qui suit.
  - Pendant le glissement du curseur d'échéance, la prévision change cran par cran.
  - Au changement de cible, de technique ou de ligne active dans la comparaison, elle change tout de suite.
  - Pour une case du tableau ou le champ d'historique, elle change quand on quitte la case (Tab, Entrée, clic ailleurs), jamais à chaque touche.
  - Au collage, à l'ajout ou à la suppression d'une US, elle change tout de suite.
- **Pas de nouveau tirage sans changement.** La graine est fixe (AD-1) : à saisies égales, résultat égal. Aucune commande ne propose de « relancer ».
- **Le curseur reste fluide.** Pendant un réglage, seule la colonne de la prévision est redessinée ; la case en cours garde le focus et la position du curseur de texte.
- **La prévision reste visible.** La colonne de droite reste collée sous le bandeau pendant qu'on fait défiler les saisies, et tient entière dans la fenêtre.
- **Clavier.** Tous les contrôles s'atteignent au clavier, dans l'ordre de lecture. Les lignes de la comparaison se choisissent avec Entrée ou Espace, et Échap ferme la fenêtre ouverte.

## Accessibility Floor

Lisibilité de base, sans norme formelle (décision de l'utilisateur).

- **Contrastes.** Le texte courant atteint au moins 4,5:1 (voir le tableau de DESIGN.md). Le rouge Point ne sert jamais au petit texte.
- **Focus.** Le focus est toujours visible : contour Cavalier, avec un halo sur les champs.
- **Graphiques.** Chaque graphique porte un texte de remplacement qui donne P50, P85 et la probabilité pour les deux méthodes (AD-3).
- **Libellés.** Chaque case du tableau a un libellé lisible par un lecteur d'écran, par exemple « Points de l'US 5 ».
- **Mouvement.** Toutes les animations sont coupées si l'utilisateur demande de réduire les mouvements.
- **Couleur.** Elle ne porte jamais seule une information : une erreur a son texte, et la cible active est aussi en gras.

## Responsive & Platform

Poste de travail, à partir de 1280 px de large, testé de 1160 × 630 à 1920 × 1080. Ni tablette ni mobile. En dessous de 700 px de haut, le graphique descend à 120 px de haut pour que la prévision tienne entière.

Pas de mode vidéoprojecteur : l'écran affiché en 1920 × 1080 sert en revue de programme (décision de l'utilisateur).

## Inspiration & Anti-patterns

- **Repris de l'ébauche** : les règles de calcul, les techniques de priorisation, les cibles et le contenu des écrans.
- **Abandonné de l'ébauche** :
  - le bouton « Relancer 10 000 simulations », remplacé par la mise à jour automatique ;
  - la zone de texte comme seul éditeur du backlog, remplacée par le tableau éditable ;
  - la police web et le bleu sarcelle.
- **Anti-patterns** :
  - une donnée invalide corrigée ou effacée en silence ;
  - un nombre de sprints sans probabilité ;
  - un résultat qui change sans qu'aucune saisie n'ait changé ;
  - une prévision qui sort de l'écran pendant un réglage.

## Key Flows

### Flow 1 — Annoncer la date du MVP (UJ-1)

Le PO d'une équipe prépare la revue de programme de la semaine suivante.

1. Il ouvre l'outil. Au premier lancement, il copie dans Excel les colonnes Titre, Points et Priorité et les colle dans la zone de collage.
2. Le tableau apparaît. Une ligne est en rouge : « US 12 : « 8? » n'est pas un nombre de points. » Il corrige la case ; la ligne passe en gras, dans la cible.
3. Il choisit la technique MVP puis la cible « Le MVP ».
4. Il colle l'historique de ses dix derniers sprints et règle l'échéance sur 6 sprints.
5. **Moment clé.** La prévision affiche : Monte Carlo, 6 sprints au P85 et 88 % en 6 sprints ; Gauss, chiffres voisins.
6. Il ouvre « Comment ça marche ? » pour pouvoir expliquer l'écart, puis exporte le PDF et le JSON (E05) et envoie le PDF à la direction de programme.

Échecs :
- si l'historique compte moins de trois sprints, l'encart dit « saisissez au moins trois sprints de vélocité » ;
- s'il recharge la page par erreur, le brouillon local revient tel quel.

### Flow 2 — Arbitrer le périmètre pour une échéance imposée (UJ-2)

La direction de programme impose 5 sprints. Le PO cherche ce qu'il peut promettre.

1. Il réimporte le JSON de sa dernière prévision (E05) ; les saisies et le résultat reviennent à l'identique (INV-7, INV-8).
2. Il amène le curseur d'échéance sur 5 sprints ; la prévision suit pendant le glissement.
3. **Moment clé.** Le tableau de comparaison répond d'un coup d'œil : Must 100 %, Must + Should 83 %, Must + Should + Could 21 %.
4. Il clique « Must + Should » pour voir sa distribution et son P85, puis retire une US Should du tableau et voit la ligne passer à 91 %.
5. Il exporte la variante retenue (E05).

Échec : si le JSON est abîmé ou d'une version inconnue, rien ne change à l'écran et un message donne la raison du refus (INV-9).
