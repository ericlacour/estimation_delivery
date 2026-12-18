---
name: Affiner une prévision en cours de projet
status: final
updated: "2026-12-15"
sources:
  - ../epic-affiner-en-cours-de-projet.md
  - ../prd-epic-affiner-en-cours-de-projet/prd-epic-affiner-en-cours-de-projet.md
  - ../arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md
  - ../../../ux-system-prevision-de-livraison/DESIGN.md
  - ../../../ux-system-prevision-de-livraison/EXPERIENCE.md
  - ../../epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md
---

# Affiner une prévision en cours de projet — EXPERIENCE.md

Contrat UX de l'epic E07. Il hérite des jetons du [DESIGN.md du système](../../../ux-system-prevision-de-livraison/DESIGN.md), des règles de l'[EXPERIENCE.md du système](../../../ux-system-prevision-de-livraison/EXPERIENCE.md) et du [contrat du PDF](../../epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md), sans les recopier. La maquette [mockups/affinage-ecran-et-pdf.html](mockups/affinage-ecran-et-pdf.html) illustre ce contrat ; en cas de désaccord, ce contrat prime.

## Foundation

- Lecteur de l'écran : le PO, à mi-projet, qui veut savoir si son annonce tient. Lecteur du PDF : la direction de programme, qui compare d'une revue à l'autre (OKR-2, OKR-3).
- Aucun nouveau jeton ni composant global : E07 réutilise `carte`, `indicateur-methode`, `pastille`, `alerte-erreur`, `fenetre-aide`, `bouton-principal`, `bouton-secondaire`, `bouton-discret`, `champ` et `champ-invalide`.
- Une seule unité à l'écran pendant l'affinage : les sprints depuis l'annonce (AD-20). « Sprint 8 » veut dire « 8 sprints après l'annonce ».
- « Annonce » est le mot de l'écran pour la prévision initiale ; « aujourd'hui » désigne la nouvelle prévision.

## Information Architecture

| Surface | Atteinte depuis | Rôle | Exigences |
|---|---|---|---|
| Colonne « réalisée » du tableau du backlog | Carte 1 Backlog | Marquer et démarquer une US finie | E07-REQ-01, 04, 05, 34 |
| Résumé de la cible | Carte 2 Cible livrée | Points restants, US réalisées, cible livrée | E07-REQ-05, 06 |
| Bloc « Sprints depuis l'annonce » | Carte 3, sous l'historique de vélocité | Ajouter un sprint fini ou un sprint fini sans livraison ; compter les sprints passés | E07-REQ-01, 07, 08, 09, 25, 26, 35 |
| Rappel de l'équipe | Carte 3, « Composition de l'équipe » | Sprint du changement en sprints de l'annonce, ou déjà passé | E07-REQ-28 |
| Bandeau « Depuis l'annonce » | Colonne de prévision, en tête | Écart en tête, annonce et aujourd'hui côte à côte, écart de cible, « Réannoncer… » | E07-REQ-11, 12, 13, 20, 29, 30, 36 |
| Cartes de méthode, comparaison des cibles, graphique, hypothèses | Colonne de prévision, sous le bandeau | Prévision d'aujourd'hui, en sprints depuis l'annonce | E07-REQ-10, 12, 13, 22 |
| Fenêtre « Réannoncer la prévision ? » | Bouton « Réannoncer… » du bandeau | Confirmer et saisir la nouvelle échéance | E07-REQ-32, 33 |
| PDF, page 1 | Menu « Exporter », entrée « PDF » | La même comparaison, sur une page | E07-REQ-19, 20, 21 |

Exigences sans écran : copie entière de l'annonce, rejeu, JSON v6, conversion, brouillon, refus d'un fichier abîmé (E07-REQ-02, 03, 14, 15, 16, 17, 23, 24, 31). Elles relèvent de l'[arch-epic E07](../arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md) et de la story S1. Leur seul effet visible : un import refusé affiche sa raison comme aujourd'hui (INV-9).

## Component Patterns

### Colonne « réalisée » du tableau du backlog

- Une case à cocher en première colonne, avant le numéro de l'US. En-tête « ✓ », libellé lu « US 5 réalisée ».
- Cochée, la ligne reste à sa place. Titre, points et priorité sont barrés et passent en `{colors.texte-estompe}`. Le filet gauche de la cible passe en `{colors.sable}`.
- Décochée, la ligne retrouve son aspect d'avant : gras et filet Cavalier si elle est dans la cible.
- Les cases de la ligne restent modifiables, même cochée.
- La première case cochée garde l'annonce ; l'écran n'affiche aucun message pour cela, le bandeau « Depuis l'annonce » apparaît.
- La case et ses règles sont les mêmes pour les trois techniques de priorisation (MoSCoW, Prio Jira, Points Jira). Changer de technique pendant l'affinage garde les cases cochées : la marque tient à la ligne, pas à sa priorité (E07-REQ-04).
- Le bouton « Liste des US » du système (chevron Point) replie et rouvre la liste pendant l'affinage, comme avant. Replié, il rappelle à côté du bouton : « {n} US · {k} réalisées ({p} points) · {r} points restants dans la cible ». Replier ne change ni les marques ni la prévision.
- Le sous-titre de la carte garde sa forme actuelle et, dès qu'une US est cochée, se termine par « · barrées, les US réalisées ».
- Sous le tableau, une phrase discrète : « Cochez une US quand elle est finie. Une US livrée en partie ne se coche pas : elle compte quand elle est finie. »
- Pendant l'affinage, le backlog reste modifiable comme avant : « + Ajouter une US », « Coller depuis Excel » et la suppression d'une ligne restent disponibles (E07-REQ-18).
- Une US ajoutée ou collée arrive non cochée.
- Une US ajoutée dans la cible augmente le reste à faire ; le bandeau affiche l'écart de cible (E07-REQ-30). Une US ajoutée hors de la cible ne change pas la comparaison.
- Une US hors de la cible peut être marquée réalisée (un Should fait en avance, une US de feedback ou une US non prévue). Elle ne change pas le reste à faire de la cible ; ses points comptent dans la vélocité du sprint, qui est la capacité totale (décision du PO du 2026-12-15).
- La suppression d'une US cochée est acceptée sans message particulier : ses points sortent du réalisé et de la cible, et l'écart de cible le montre (« −1 US »).
- L'annonce ne change pas : elle garde le backlog du jour de l'annonce (E07-REQ-03).

### Résumé de la cible

- Pendant l'affinage, le chiffre clé devient « {n} points restants », suivi de « sur {total} · {k} US réalisées ({p} points) ».
- Quand toutes les US de la cible sont cochées : « Cible livrée », suivi de « {total} points sur {total} · {k} US réalisées ».

### Bloc « Sprints depuis l'annonce »

- Dans la carte 3, sous l'historique, à filet gauche Cavalier de 4 px.
- Une ligne : champ « Vélocité du sprint fini » (`champ`, 90 px), bouton « Ajouter » (`bouton-principal`), bouton « Fini sans livraison » (`bouton-discret`).
- « Ajouter » ou Entrée ajoute la valeur à la fin de l'historique, puis vide le champ et y garde le focus.
- Dans le champ d'historique, les valeurs ajoutées depuis l'annonce sont surlignées en `{colors.rose}`. Le PO peut toujours les corriger dans le champ.
- Le compteur dit : « {n} sprints depuis l'annonce, dont {m} sans livraison ». Sans annonce, il dit « Aucune annonce : ajouter un sprint fini garde la prévision actuelle comme annonce. »
- « Fini sans livraison » ajoute 1 au compteur. Tant que {m} > 0, un lien « Retirer un sprint sans livraison » apparaît à côté du compteur.
- Le bloc est visible dès qu'un historique existe, même sans annonce : c'est l'une des deux façons de commencer l'affinage.

### Rappel de l'équipe

- Le rappel replié de « Composition de l'équipe » compte en sprints de l'annonce : « Équipe 4 + 1 → 5 + 1 dès le sprint 5 de l'annonce (dans 2 sprints) ».
- Changement déjà passé : « … au sprint 2 de l'annonce (déjà passé depuis 2 sprints) ». Après une réannonce, le sprint du changement peut valoir 0 ou moins (AD-17, AD-18) : l'écran dit alors « déjà passé depuis {n} sprints », jamais un numéro de sprint négatif.
- Le champ du sprint du changement, déplié, garde ses bornes de 1 à 12. Si le changement est déjà passé, le champ affiche « passé » et se désactive ; le PO le réactive en saisissant une nouvelle composition d'équipe. (décision du PO du 2026-12-15)

### Bandeau « Depuis l'annonce »

En tête de la colonne de prévision, au-dessus des cartes de méthode : une carte compacte à bord `{colors.ble}` et filet gauche Violine de 5 px, d'environ 110 px de haut. Région nommée « Écart à l'annonce ».

1. **Écart en tête** (E07-REQ-29), sur une ligne, avec « Réannoncer… » (`bouton-secondaire`, petit) à droite :

   | Écart de P85 | En gras, 20 px | À côté |
   |---|---|---|
   | 0 | « Annonce tenue » (Violine) | « sprint 8 au P85, comme annoncé » |
   | Retard | « 1 sprint de retard sur l'annonce » (`{colors.erreur-texte}`) | « sprint 9 au P85 au lieu du sprint 8 » |
   | Avance | « 1 sprint d'avance sur l'annonce » (Violine) | « sprint 7 au P85 au lieu du sprint 8 » |

   « sprint » et « sprints » s'accordent avec le nombre.
2. **Annonce et aujourd'hui côte à côte** (E07-REQ-11, 20) : un petit tableau de deux lignes et quatre colonnes.

   | | P85 | P50 | Chances de tenir le sprint {échéance} |
   |---|---|---|---|
   | Annonce du {date} | sprint 8 | sprint 7 | 92 % |
   | **Aujourd'hui · {n} sprints passés** | **sprint 8** | **sprint 7** | **90 %** |

   La ligne « Aujourd'hui » est en gras Violine. Une échéance passée remplace ses chances par « échéance passée depuis {n} sprints », en `{colors.erreur-texte}`.
3. **Écart de cible** (E07-REQ-30), seulement si la cible a changé : une ligne sur fond `{colors.rose}`, « Cible : 120 → 128 points, +1 US depuis l'annonce ».
4. **Travail hors cible** (E07-REQ-37), seulement si des US hors de la cible sont réalisées : une ligne discrète à filet `{colors.sable}`, « **8 points faits hors cible** depuis l'annonce · comptés dans la vélocité, pas dans la cible ». Ce n'est ni du run ni du feedback : une US du backlog faite parce qu'elle s'est révélée nécessaire, ou parce qu'il restait du temps en fin de sprint et qu'elle était prête. Le PO juge s'il doit en tenir compte.

Monte Carlo seul (E07-OQ-3). Le bandeau n'a pas de graphique.

### Tenir sans défilement

Pendant l'affinage, l'écran se comporte comme une application : le bandeau de l'application reste en haut, seule la colonne de gauche (cartes 1 à 4) défile, dans son propre ascenseur ; la colonne de prévision occupe toute la hauteur restante et n'a jamais de défilement, quelle que soit la position dans la colonne de gauche (demande du PO du 2026-12-15). Une colonne simplement « collée » ne suffit pas : elle se décale sous le bandeau selon la largeur. Le bandeau « Depuis l'annonce » prend sa place au graphique, qui garde sa hauteur souple et au moins 120 px.

- **Fenêtre de 700 px de haut ou plus** : bandeau complet, comme ci-dessus.
- **Fenêtre de moins de 700 px** : le titre « La prévision » se masque. Le bandeau passe à une ou deux lignes : « Annonce tenue · P85 sprint 8 → 8 · P50 sprint 7 → 7 · chances de tenir le sprint 9 : 92 % → **90 %** · 3 sprints passés », puis « Réannoncer… ». Les cartes de méthode et le tableau des cibles se resserrent (chiffre clé à 18 px, sans ligne discrète).
- **Les pastilles d'hypothèses ne s'affichent pas pendant l'affinage** (voir « Hypothèses »).
- **Vérifié sur la maquette** à 1920 × 1080, 1440 × 900, 1280 × 800, 1280 × 720 et 1160 × 630, dans les états affinage, cible changée, équipe déjà changée et échéance passée : aucune hauteur ni largeur ne dépasse ; le graphique garde au moins 180 px.
- La story S2 garde ce contrôle dans ses tests Playwright, aux mêmes tailles.

### Cartes de méthode, comparaison des cibles, graphique

- Les P50 et P85 des deux cartes et du tableau des cibles s'écrivent « Sprint {n} », en sprints depuis l'annonce (AD-20). Une ligne discrète le rappelle sous la carte Monte Carlo : « en sprints depuis l'annonce ».
- Les chances portent sur l'échéance de l'annonce : « de tenir le sprint {échéance} ».
- Le graphique garde sa forme (barres Monte Carlo, courbe Gauss pointillée, échéance marquée), avec trois changements :
  - l'axe des sprints se titre « Sprints depuis l'annonce du {date} » ;
  - les sprints passés (1 à {n}) forment une zone sur fond `{colors.creme}`, à bord pointillé `{colors.ble}`, étiquetée « {n} sprints passés » ; aucune barre ni courbe n'y tombe, et leurs numéros passent en `{colors.texte-estompe}` ;
  - l'échéance garde son trait et son étiquette, « Échéance : sprint {e} », au numéro de l'annonce.
- La légende ajoute « Sprints passés ». Le texte de remplacement dit aussi « Sprints comptés depuis l'annonce ; {n} sprints passés. »
- Le PDF reprend le même graphique, sous le tableau de comparaison.

### Hypothèses

Pendant l'affinage, la colonne de prévision n'affiche plus les pastilles d'hypothèses sous le graphique : le bandeau « Depuis l'annonce » prend leur place (demande du PO du 2026-12-15, pour tenir sans défilement). Hors affinage, elles restent comme aujourd'hui.

Chaque information garde une place visible :

| Information | Où elle reste pendant l'affinage |
|---|---|
| Cible et points restants | Carte 2 Cible livrée ; tableau des cibles |
| Historique et sprints depuis l'annonce | Carte 3 : historique surligné et compteur |
| Échéance de l'annonce | Bandeau « Depuis l'annonce » ; carte 3 |
| Graine | Export JSON et PDF |
| Paramètres du modèle (INV-5) | Pastille d'état des paramètres du bandeau de l'application ; les paramètres modifiés de l'annonce y sont signalés comme ceux d'aujourd'hui (E07-REQ-22) |
| Run recalé (avancement {p} %) | Rappel replié de « Run et feedback » : « Run 10 % → 30 % · recalé à 28 % d'avancement » |
| Limite d'AD-19 (équipe déjà changée) | Sous le rappel de l'équipe, une phrase discrète : « Les sprints ajoutés depuis le changement sont comptés tels quels : la prévision surestime un peu la vélocité de la nouvelle équipe. » ; et une phrase dans l'aide, « Et si l'équipe change ? » |

Le PDF garde toutes les hypothèses, avec ces mêmes lignes (INV-6).

### Fenêtre « Réannoncer la prévision ? »

- Même forme que la confirmation de « Nouvelle prévision » (`fenetre-aide`).
- Texte : « La prévision d'aujourd'hui devient l'annonce. L'annonce du {date} (sprint {P85} au P85) sera perdue : exportez le JSON avant si vous voulez la garder. » (E07-REQ-33)
- Champ « Nouvelle échéance, en sprints à partir d'aujourd'hui », avec − et +, de 2 à 20. Valeur proposée : l'échéance de l'annonce moins les sprints passés, ramenée entre 2 et 20. Sous le champ, une ligne recalculée à chaque changement de la valeur : « soit le sprint {v + n} de l'annonce du {date} », {v} étant la valeur du champ et {n} les sprints passés. Le PO lit ainsi l'échéance dans les deux comptes, sans soustraction (AD-18). À l'ouverture, la valeur proposée donne « soit le sprint {e} de l'annonce du {date} », l'échéance actuelle.
- Boutons « Annuler » et « Réannoncer » (principal). Le focus va sur le champ à l'ouverture. Échap annule ; le focus revient sur « Réannoncer… ».
- Après « Réannoncer » : le bandeau montre « 0 sprint passé », « Annonce tenue » et la date du jour comme date d'annonce.

### PDF, page 1

Pendant l'affinage, la page 1 du [contrat du PDF](../../epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md) change ainsi. La page 2 suit la comparaison de l'écran (correction du 2026-12-17) : points restants sur le total, P85 en sprints de l'annonce, échéance atteinte ou passée à la place des chances, « livrée » pour une cible livrée, US réalisées signalées. La page 1 :

1. **Réponse** : la phrase de l'écran, datée : « **Annonce du {date} tenue** : sprint {P85} au P85, comme annoncé », ou « **{d} sprint(s) de retard** sur l'annonce du {date} : sprint {x} au P85 au lieu du sprint {y} », ou « d'avance ». Puis « · chances de tenir le sprint {e} : {a} % à l'annonce → **{b} %** aujourd'hui ». Sous-ligne : « {n} sprints passés depuis l'annonce · {cible} : {r} points restants sur {total}, {k} US réalisées · Monte Carlo, 10 000 tirages ».
2. **Tableau de comparaison** à gauche, à la place des deux cartes de méthode : colonnes « Annonce · {date} » et « Aujourd'hui » ; lignes P85, P50 (« sprint 8 (3 + 5) »), chances, cible. Dessous, le graphique Monte Carlo d'aujourd'hui.
3. **Hypothèses** à droite, comme à l'écran, plus une ligne « Gauss d'aujourd'hui : sprint {P85} au P85, {c} % (sans run, feedback ni équipe) » : Gauss reste dans le PDF, hors de la comparaison (INV-2).
4. **Écart de cible**, **travail hors cible** et **échéance passée** : mêmes textes qu'à l'écran.
5. **Annonce jamais exportée** : la colonne dit « Annonce · gardée le {date} ».

Tout tient sur la page 1 (E07-REQ-19, 21).

### Run et feedback pendant l'affinage

- La carte « Run et feedback » reste modifiable pendant l'affinage, comme hors affinage : on la déplie, on change le run de départ, le run d'arrivée ou la part de feedback. Le PO décide en voyant les sprints passés ; l'outil ne recalcule ni le run ni le feedback à partir des sprints réalisés (ce serait une nouvelle exigence, hors E07).
- Seule la prévision d'aujourd'hui change. L'annonce garde ses propres valeurs (E07-REQ-03) ; l'écart du bandeau montre donc aussi l'effet du nouveau réglage.
- Le run modifié repart de l'avancement recalé (AD-16) : seules ses bornes changent.
- Le rappel replié le dit : « Run 10 % → **40 %** · modifié depuis l'annonce (était 10 % → 30 %) · recalé à 28 % d'avancement · Feedback 1 US par sprint ». Même forme pour le feedback.
- La pastille d'état des paramètres du bandeau de l'application passe en rose : « Paramètres modifiés : run » (INV-5, E07-REQ-22). Le PDF écrit, dans ses hypothèses, la valeur de l'annonce et celle d'aujourd'hui.
- Sous le rappel, une phrase discrète : « Vélocité : capacité totale du sprint, run compris. » La vélocité saisie est la capacité totale de l'équipe, run compris (décision du PO du 2026-12-15) : le moteur a raison d'en retirer le run, il n'y a pas de double compte.
- « Réannoncer… » fait du réglage d'aujourd'hui celui de l'annonce : la mention « modifié depuis l'annonce » disparaît.

## State Patterns

| État | Colonne de gauche | Colonne de prévision | PDF |
|---|---|---|---|
| Sans annonce | Cases « réalisée » vides ; bloc « Sprints depuis l'annonce » avec « Aucune annonce… » | Comme avant E07, sans bandeau | Comme avant E07 |
| Affinage | Lignes barrées, points restants, sprints ajoutés surlignés, compteur | Bandeau « Depuis l'annonce » puis la prévision d'aujourd'hui, sans défilement | Page 1 de comparaison |
| Vélocité ajoutée invalide (vide, 0, négative, texte) | Champ en `champ-invalide`, raison dessous ; rien n'est ajouté (E07-REQ-09) | Inchangée | — |
| Historique plus court que celui de l'annonce | Champ d'historique en `champ-invalide` : « L'historique a {k} sprints de moins que celui de l'annonce : remettez-les pour compter les sprints passés. » | `alerte-erreur` à la place du bandeau ; pas de prévision (AD-15, INV-11) | « PDF » grisé, même raison |
| Cible changée (US ajoutée, supprimée ou modifiée, autre cible choisie) | US ajoutée non cochée ; reste à faire recalculé | Ligne d'écart de cible dans le bandeau | Même ligne |
| Échéance passée, cible non livrée | — | « Échéance passée depuis {n} sprints » à la place des chances, dans le bandeau et les cartes (E07-REQ-36) ; P50 et P85 restent | Même texte |
| Cible livrée | Résumé « Cible livrée » | Bandeau : « Cible livrée », puis « annoncée au sprint {P85} au P85, sprint {P50} au P50 · {n} sprints passés » ; pas de sprint de livraison, que l'outil n'enregistre pas (correction du 2026-12-17) ; pas de cartes ni de graphique (E07-REQ-06) | Même texte, sans graphique |
| Annonce jamais exportée | — | En-tête : « non exportée · gardée le {date} » | « Annonce · gardée le {date} » |
| Run ou feedback modifié depuis l'annonce | Rappel « modifié depuis l'annonce (était …) » et rappel « capacité totale, run compris » dessous ; pastille « Paramètres modifiés : run » | Prévision d'aujourd'hui recalculée ; l'écart en tient compte | Hypothèse : valeur de l'annonce → valeur d'aujourd'hui |
| Changement d'équipe passé | Rappel « déjà passé depuis {n} sprints » et phrase d'AD-19 dessous | — | Ligne d'hypothèse |
| Réimport d'un JSON affiné | L'annonce revient avec le reste (E07-REQ-14, 31) | Bandeau identique à celui de l'export | — |
| JSON v1 à v5 | Sans annonce, sans message de plus (E07-REQ-16) | Comme avant E07 | — |
| Rechargement de la page | Le brouillon redonne annonce et marques (E07-REQ-23) | Identique | — |

Pas d'état de chargement, de hors-ligne ni de droits : ceux du système s'appliquent.

## Accessibility Floor

Lisibilité de base du système, sans norme formelle. En plus :

- Chaque case « réalisée » a son libellé « US {n} réalisée ». Le barré n'est jamais seul : la case cochée porte l'information.
- Le bandeau « Depuis l'annonce » est une région nommée « Écart à l'annonce » ; un changement d'écart est annoncé poliment (`aria-live="polite"`), une fois par changement de saisie.
- « Fini sans livraison » et « Ajouter » s'atteignent au clavier dans l'ordre de lecture, après le champ de vélocité.
- La fenêtre de réannonce suit celle de « Nouvelle prévision » : focus piégé, Échap, retour du focus.
- Écart positif : le texte « +1 sprint » porte l'information, la couleur rouge seulement la renforce.

## Key Flows

### Flow 1 — Lina vérifie son annonce à mi-projet (E07-UJ-1)

Lina, PO de l'équipe Atlas, a annoncé les Must au sprint 8 au P85, trois sprints plus tôt.

1. Elle importe le JSON de l'annonce. L'écran revient tel qu'à l'export (E07-REQ-14).
2. Elle coche les 5 US finies. Les lignes se barrent ; la cible affiche « 86 points restants ». Le bandeau « Depuis l'annonce » apparaît (E07-REQ-01, 04, 05).
3. Dans « Sprints depuis l'annonce », elle saisit 21, Entrée, 18, Entrée, 24, Entrée. Le compteur dit « 3 sprints depuis l'annonce, dont 0 sans livraison » (E07-REQ-07, 25, 26).
4. **Moment clé.** Le bandeau dit « Annonce tenue — sprint 8 au P85, comme annoncé », puis « Chances de tenir le sprint 9 : 92 % à l'annonce → 90 % aujourd'hui » (E07-REQ-11, 12, 13, 29).
5. Elle exporte le JSON, puis le PDF pour la revue (E07-REQ-15, 19).

Branches :
- Elle tape « 0 » pour un sprint sans rien de livré : le champ passe en rouge et propose « Fini sans livraison » ; elle clique dessus, le compteur passe à « dont 1 sans livraison » (E07-REQ-09, 35).
- Elle coche une US par erreur : elle la décoche, la ligne et les points reviennent (E07-REQ-34).
- Un Must est ajouté en sprint review : elle clique « + Ajouter une US » et saisit « Paiement fractionné », 8 points, Must. La ligne arrive non cochée ; la cible passe à « 94 points restants sur 128 », et le bandeau affiche « Cible : 120 → 128 points, +1 US depuis l'annonce » (E07-REQ-18, 30).

### Flow 2 — Lina réannonce après la revue (E07-UJ-2)

1. La direction accepte un glissement au sprint 10. Lina clique « Réannoncer… ».
2. La fenêtre propose 6 sprints à partir d'aujourd'hui, « soit le sprint 9 de l'annonce du 14/11/2026 ». Elle clique +, la ligne dit « soit le sprint 10 de l'annonce du 14/11/2026 », puis elle valide (E07-REQ-32, 33).
3. Le bandeau repart : « 0 sprint passé », annonce datée du jour.

Branche : elle annule ; rien ne change.

### Flow 3 — La direction de programme lit l'écart (E07-UJ-3)

1. Elle ouvre le PDF : la première ligne donne l'écart à l'annonce et les chances, avant et maintenant (E07-REQ-19, 20, 21).
2. Si la cible a changé, la ligne d'écart de cible est juste dessous.
