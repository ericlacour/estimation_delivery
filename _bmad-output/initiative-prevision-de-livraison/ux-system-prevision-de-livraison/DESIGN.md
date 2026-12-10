---
name: Prévision de livraison
description: Outil autonome de prévision de livraison agile (Monte Carlo et loi de Gauss), habillé de la charte OVIA. Ce DESIGN.md applique la charte à l'outil ; il n'en crée pas une nouvelle.
status: final
updated: "2026-12-08"
sources: [../../../docs/charte-graphique-ovia.md, esquisses/ecran-principal.html]
colors:
  # Palette OVIA (charte, §1). Jamais de bleu, ni sarcelle, ni cyan.
  violine: '#511227'
  cavalier: '#82072A'
  point: '#FF2822'
  sable: '#C8B39F'
  ble: '#E2D3BF'
  page: '#F7F2EA'
  blanc: '#FFFFFF'
  # Textes
  texte: '#000000'
  texte-teinte: '#4A3A3F'
  texte-discret: '#6B5A5F'
  texte-estompe: '#8A7A7F'
  texte-sur-cavalier: '#F3E9DC'
  # Fonds teintés
  rose: '#F8E1E8'
  creme: '#FBF8F4'
  danger-pale: '#FFE9E8'
  succes: '#1F6E40'
  succes-pale: '#E6F4EC'
  # Rôles
  fond: '{colors.page}'
  surface: '{colors.blanc}'
  bordure: '{colors.ble}'
  primaire: '{colors.cavalier}'
  titre: '{colors.violine}'
  erreur: '{colors.point}'
  erreur-texte: '#B0130E'
  # Méthodes : couleurs imposées par AGENTS.md
  monte-carlo: '{colors.point}'
  monte-carlo-texte: '#B0130E'
  gauss: '{colors.cavalier}'
typography:
  # Aptos (police système Microsoft), puis Arial. Aucune police web.
  famille: { fontFamily: 'Aptos, "Aptos Display", Arial, Helvetica, sans-serif' }
  titre-page: { fontSize: 22px, fontWeight: '700', lineHeight: '1.15' }
  rubrique: { fontSize: 11px, fontWeight: '700', letterSpacing: 0.12em }
  titre-carte: { fontSize: 16px, fontWeight: '700' }
  texte: { fontSize: 14px, fontWeight: '400', lineHeight: '1.45' }
  libelle: { fontSize: 12px, fontWeight: '600' }
  meta: { fontSize: 11px, fontWeight: '400' }
  chiffre-cle: { fontSize: 28px, fontWeight: '700', lineHeight: '1.05' }
  pourcentage: { fontSize: 18px, fontWeight: '700' }
  saisie-brute: { fontFamily: 'Consolas, "Courier New", monospace', fontSize: 12.5px }
rounded:
  sm: 10px
  md: 12px
  lg: 14px
  xl: 18px
  full: 9999px
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '5': 20px
  gouttiere: 20px
  marge-page: 28px
  bandeau: 68px
components:
  bandeau:
    background: 'rgba(255,255,255,.85)'
    filet: 'linear-gradient(90deg, #511227 0%, #82072A 70%, #FF2822 100%)'
    hauteur-min: '{spacing.bandeau}'
  carte:
    background: '{colors.surface}'
    border: '1px solid {colors.bordure}'
    radius: '{rounded.lg}'
    padding: '18px 20px'
  bouton-principal:
    background: '{colors.primaire}'
    foreground: '{colors.texte-sur-cavalier}'
    radius: '{rounded.full}'
  bouton-secondaire:
    background: '{colors.surface}'
    border: '1px solid {colors.bordure}'
    radius: '{rounded.full}'
  bouton-discret:
    background: 'transparent'
    foreground: '{colors.primaire}'
  choix-segmente:
    background: '{colors.page}'
    actif-background: '{colors.primaire}'
    actif-foreground: '{colors.texte-sur-cavalier}'
    radius: '{rounded.full}'
  champ:
    background: '{colors.creme}'
    border: '1px solid {colors.bordure}'
    radius: '{rounded.sm}'
    focus: '0 0 0 4px rgba(255,40,34,.16)'
  champ-invalide:
    background: '{colors.danger-pale}'
    border: '1px solid {colors.erreur}'
    foreground: '{colors.erreur-texte}'
  alerte-erreur:
    background: '{colors.danger-pale}'
    filet-gauche: '4px solid {colors.erreur}'
    titre: '{colors.erreur-texte}'
  pastille:
    background: '{colors.rose}'
    foreground: '{colors.primaire}'
    radius: '{rounded.full}'
  pastille-defaut:
    background: '{colors.succes-pale}'
    foreground: '{colors.succes}'
  indicateur-methode:
    radius: '{rounded.lg}'
    filet-gauche-mc: '5px solid {colors.monte-carlo}'
    filet-gauche-gauss: '5px solid {colors.gauss}'
    chiffre: '{typography.chiffre-cle}'
  ligne-cible-active:
    background: '{colors.rose}'
    filet-gauche: '4px solid {colors.primaire}'
  curseur:
    piste: '{colors.ble}'
    piste-remplie: '{colors.primaire}'
    poignee: '24px, fond {colors.surface}, bord 3px {colors.primaire}'
  fenetre-aide:
    background: '{colors.surface}'
    voile: 'rgba(61,12,30,.35)'
    radius: '{rounded.xl}'
---

# Prévision de livraison — DESIGN.md

Les règles d'écran, les états et les parcours sont dans [EXPERIENCE.md](EXPERIENCE.md). La référence visuelle est l'esquisse [esquisses/ecran-principal.html](esquisses/ecran-principal.html). En cas de désaccord, DESIGN.md et EXPERIENCE.md priment sur l'esquisse.

## Brand & Style

Un outil de travail du portail OVIA, sobre et chaleureux. Le fond Page crème porte des cartes blanches aux coins arrondis ; le Violine titre, le Cavalier agit, le Point signale. Les chiffres de la prévision sont le seul élément imposant de l'écran.

De la [charte OVIA](../../../docs/charte-graphique-ovia.md), l'outil reprend les couleurs, la typographie, les formes et le mouvement. Il ne reprend pas sa section « Socle technique » (shadcn/ui, Recharts, Lucide React), ni le menu latéral du portail : un bandeau simple suffit.

## Colors

- **Violine** `{colors.violine}` : titres de page et de carte, gros chiffres, trait d'échéance du graphique.
- **Cavalier** `{colors.cavalier}` : action principale, choix actif, focus, ligne de cible active, et tout ce qui touche la loi de Gauss.
- **Point** `{colors.point}` : la simulation Monte Carlo (barres, filets, pastilles) et les erreurs. Il n'est jamais utilisé pour du petit texte sur fond clair : son contraste sur blanc vaut 3,8:1. Le texte rouge utilise `{colors.monte-carlo-texte}` ou `{colors.erreur-texte}` (7,1:1 sur blanc, 5,8:1 sur rose).
- **Blé** `{colors.ble}` : bordures, pistes, séparateurs. **Sable** `{colors.sable}` : pointillés des emplacements réservés.
- **Page** `{colors.page}` : fond général. **Crème** `{colors.creme}` : fond des champs.
- **Vert** `{colors.succes}` : seulement la pastille « Paramètres par défaut ». L'orange de la charte n'est pas utilisé.

Contrastes vérifiés (texte courant, seuil 4,5:1) :

| Texte | Fond | Contraste |
|---|---|---|
| Violine | Blanc / Page | 14,3 / 12,9 |
| Cavalier | Blanc / Rose | 10,4 / 8,4 |
| Texte sur Cavalier | Cavalier | 8,7 |
| Texte discret | Blanc / Page / Rose | 6,5 / 5,8 / 5,2 |
| Rouge Monte Carlo et erreur | Blanc / Rose / Rouge pâle | 7,1 / 5,8 / 6,1 |
| Vert « par défaut » | Vert pâle | 5,5 |

Le gris estompé `{colors.texte-estompe}` (4,1:1) est réservé aux US hors de la cible, qui restent lisibles mais passent au second plan.

### Graphique

Monte Carlo en barres Point ; les barres au-delà de l'échéance passent à 45 % d'opacité. La loi de Gauss en ligne pointillée Cavalier avec des points. L'échéance est un trait vertical Violine, étiqueté. Le quadrillage est en `#EFE5D6`. Le graphique est dessiné avec `devicePixelRatio` au moins égal à 3 (AD-3) et porte un texte de remplacement qui donne P50, P85 et la probabilité.

## Typography

Aptos, puis Arial. Aucune police web n'est chargée (AGENTS.md).

| Rôle | Taille | Graisse |
|---|---|---|
| Titre de page | 22 px | 700, Violine |
| Rubrique (« PILOTAGE AGILE ») | 11 px, capitales, interlettrage 0,12em | 700, Cavalier, point rouge devant |
| Titre de carte | 16 px | 700, Violine |
| Texte courant | 14 px | 400 |
| Libellés, en-têtes de tableau | 12 px (11 px en capitales dans le backlog) | 600 |
| Chiffre clé (P85) | 28 px | 700, Violine |
| Pourcentage de chances | 18 px | 700, couleur de la méthode |

Les nombres des tableaux utilisent des chiffres à chasse fixe (`tabular-nums`) et sont alignés à droite.

## Layout & Spacing

Deux colonnes sous un bandeau collant de 68 px minimum :

- à gauche, les saisies, de 380 à 460 px de large ;
- à droite, la prévision, sur toute la largeur restante.

Écart de 20 px entre colonnes et entre cartes de 14 px. Marges de page de 28 px, contenu limité à 1440 px.

La colonne de la prévision reste collée sous le bandeau et prend la hauteur de la fenêtre moins 22 px ; le graphique occupe la hauteur restante (150 px au minimum, 120 px sous 700 px de haut). L'écran vise 1280 px de large et plus ; il reste sans débordement à partir de 1160 × 630.

## Elevation & Depth

Ombres teintées Violine uniquement : bandeau sans ombre, avec flou de fond ; fenêtre d'aide `0 24px 48px rgba(81,18,39,.28)`. Les cartes n'ont qu'une bordure Blé.

## Shapes

Cartes 14 px, champs 10 px, encadrés internes 12 px, fenêtre d'aide 18 px. Boutons, pastilles, choix segmentés et poignée du curseur entièrement arrondis.

## Components

- **Bandeau** : logo OVIA, rubrique et titre à gauche. À droite, la pastille d'état des paramètres, puis « Comment ça marche ? », « Nouvelle prévision », « Importer un JSON » et « Exporter » (bouton principal). Filet dégradé de 3 px dessous.
- **Carte numérotée** : pastille ronde Violine avec le numéro, titre, sous-titre discret.
- **Tableau éditable du backlog** : cases sans bordure qui se révèlent au survol (fond crème) et au focus (bord Cavalier, halo). Les US de la cible ont leur numéro en Cavalier, un filet gauche Cavalier et un titre en gras. Les autres sont en gris estompé. Une case invalide passe en `champ-invalide`.
- **Indicateur de méthode** : carte à filet gauche de 5 px (Point ou Cavalier). Elle contient le nom de la méthode, le P85 en chiffre clé suivi du P50, puis le pourcentage de chances avec une barre de progression de la couleur de la méthode.
- **Tableau de comparaison des cibles** : une ligne par cible avec la cible et ses points, le P85 Monte Carlo, puis les chances Monte Carlo et Gauss dans la couleur de chaque méthode. La ligne active suit `ligne-cible-active`.
- **Curseur d'échéance** : piste de 8 px, poignée de 24 px, boutons ronds − et + de 34 px, repères 2, 5, 10, 15, 20.
- **Pastilles d'hypothèses** : sous le graphique, en rose. La pastille « Paramètres par défaut » est verte ; un paramètre modifié la remplace par une pastille rose qui le nomme (INV-5).
- **Emplacement réservé** : bloc repliable à bord pointillé Sable, pour les saisies des epics à venir (import CSV et Jira).
- **Panneau d'aléas** : bloc repliable blanc à bord Blé, sous l'échéance, pour le run et le feedback (E03) et la composition de l'équipe (E04). L'en-tête porte la pastille « Monte Carlo seulement » et résume la saisie ; un filet gauche Point signale un panneau actif. Le panneau de l'équipe montre la capacité sprint par sprint en barres Point (la barre « Avant » en rose pâle). Dans la prévision, un bandeau rose à filet Point chiffre ce que Monte Carlo ajoute : part du run, points de feedback, P85 avec et sans le changement d'équipe.
- **Fenêtre d'aide** : voile Violine, carte blanche de 900 px au plus, deux colonnes Monte Carlo et Gauss à filet gauche. Dessous, sur toute la largeur, l'encadré « Et si l'équipe change ? » à filet Point : la liste des effets à gauche, l'exemple de capacité en barres Point à droite (la barre « Avant » en rose pâle).

## Do's and Don'ts

| À faire | À éviter |
|---|---|
| Point pour Monte Carlo, Cavalier pour Gauss, partout : indicateurs, tableau, graphique, aide | Inverser ou mélanger les couleurs des deux méthodes |
| Montrer chaque nombre de sprints avec sa probabilité (INV-1) | Un nombre de sprints seul, sans P50, P85 ou pourcentage |
| Rouge foncé `#B0130E` pour le petit texte rouge | Point `#FF2822` pour du texte de moins de 18 px |
| Laisser une donnée invalide visible, en rouge, avec sa raison | Effacer ou corriger en silence une donnée de l'utilisateur |
| Couper toutes les animations si l'utilisateur réduit les mouvements | Animer les chiffres de la prévision |
| Aptos puis Arial, intégrés au poste | Police web, CDN, icônes chargées de l'extérieur |
| Les couleurs de la charte OVIA | Bleu, sarcelle ou cyan, sous aucune forme |
