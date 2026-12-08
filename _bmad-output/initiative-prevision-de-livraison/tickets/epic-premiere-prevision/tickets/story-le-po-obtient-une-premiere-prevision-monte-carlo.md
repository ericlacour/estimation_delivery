---
id: 1
type: story
title: "Le PO obtient une première prévision Monte Carlo"
parent: epic-premiere-prevision
covers: [E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-12, E01-REQ-13, E01-REQ-14, E01-REQ-15, E01-REQ-32, E01-REQ-16, E01-REQ-17, E01-REQ-18, E01-REQ-19, E01-REQ-22, E01-REQ-23, E01-REQ-24, E01-REQ-30]
okrs: [OKR-5]
invariants: [INV-1, INV-3, INV-4, INV-11, INV-12]
context: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html, docs/ebauche/prevision-de-livraison.html]
after: []
refined: false
hitl: false
risk: high
---

# Le PO obtient une première prévision Monte Carlo

## Description

Le PO colle son backlog, choisit technique et cible, saisit vélocité et échéance, et lit P50, P85, chances et histogramme Monte Carlo. Pose le socle : Angular, moteur pur avec graine, format Prévision v1, CI avec test de performance.

## Requirements

- **E01-REQ-01 — Collage :** QUAND le PO colle des lignes « titre ; points ; priorité » (tabulations ou « ; »), l'outil doit créer une US par ligne.
- **E01-REQ-01 — Virgule décimale :** L'outil doit accepter « 2,5 » comme 2,5 points.
- **E01-REQ-02 — En-tête :** SI la première ligne porte des points non numériques, ALORS l'outil doit l'ignorer sans message.
- **E01-REQ-03 — Points invalides :** SI une US a des points nuls, négatifs ou non numériques, ALORS l'outil doit l'afficher en rouge avec sa raison.
- **E01-REQ-03 — Priorité invalide :** SI la priorité ne correspond pas à la technique, ALORS l'outil doit afficher l'US en rouge avec la priorité refusée.
- **E01-REQ-03 — Exclusion :** Le moteur doit exclure du calcul chaque US invalide.
- **E01-REQ-04 — Calcul partiel :** SI des US ou des sprints sont ignorés, ALORS la colonne de prévision doit afficher « Prévision calculée sans N US et M sprint(s) ».
- **E01-REQ-09 — Technique :** QUAND le PO change de technique, l'outil doit relire les priorités selon la nouvelle technique et proposer ses cibles.
- **E01-REQ-10 — MoSCoW :** L'outil doit lire Must, Should, Could et Won't par leur initiale, sans tenir compte de la casse.
- **E01-REQ-10 — Cibles MoSCoW :** L'outil doit proposer Les Must, Must + Should, Must + Should + Could et Tout le backlog.
- **E01-REQ-11 — MVP :** L'outil doit lire oui, o, x, 1, mvp, vrai comme MVP, et non, n, 0, faux, vide comme Hors MVP.
- **E01-REQ-11 — Cibles MVP :** L'outil doit proposer Le MVP et Tout le backlog.
- **E01-REQ-12 — Note :** L'outil doit accepter une note entière de 1 à 100.
- **E01-REQ-12 — Cibles Note :** L'outil doit proposer « les notes de 1 à N », N réglable de 1 à 100, et Tout le backlog.
- **E01-REQ-13 — Résumé :** QUAND la cible change, l'outil doit afficher ses points, son nombre d'US et sa part des points du backlog.
- **E01-REQ-13 — Cible en gras :** Le tableau du backlog doit afficher en gras les US de la cible.
- **E01-REQ-14 — Historique :** QUAND le PO quitte le champ d'historique, l'outil doit afficher le nombre de sprints, la moyenne et l'écart-type (n − 1).
- **E01-REQ-14 — Séparateurs :** L'outil doit accepter « ; », espaces et virgule décimale dans l'historique.
- **E01-REQ-32 — Vélocité invalide :** SI une valeur de l'historique n'est pas un nombre positif, ALORS l'outil doit citer le sprint et sa valeur refusée.
- **E01-REQ-15 — Historique insuffisant :** SI moins de trois vélocités valides restent, ALORS la colonne de prévision doit afficher « saisissez au moins trois sprints de vélocité ».
- **E01-REQ-16 — Échéance :** L'outil doit régler l'échéance de 2 à 20 sprints par glissement, boutons − et +, et flèches du clavier.
- **E01-REQ-17 — Tirage :** Pour chaque tirage, le moteur doit ajouter des vélocités tirées au hasard dans l'historique jusqu'à atteindre les points de la cible.
- **E01-REQ-17 — Plafond :** Le moteur doit arrêter un tirage à 200 sprints.
- **E01-REQ-17 — Nombre de tirages :** Le moteur doit faire exactement 10 000 tirages par cible.
- **E01-REQ-18 — Percentiles :** Le moteur doit rendre le P50 et le P85 comme les valeurs de rang ⌊0,50 × N⌋ et ⌊0,85 × N⌋ des tirages triés.
- **E01-REQ-18 — Chances :** Le moteur doit rendre la part des tirages finis en un nombre de sprints inférieur ou égal à l'échéance.
- **E01-REQ-18 — Affichage :** La carte Monte Carlo doit afficher le P85 en gros, le P50 à côté, et les chances en pourcentage et en barre.
- **E01-REQ-19 — Histogramme :** Le graphique doit afficher en barres Point la part des tirages finis en N sprints.
- **E01-REQ-19 — Échéance marquée :** Le graphique doit marquer et étiqueter l'échéance, et élargir son axe jusqu'à elle.
- **E01-REQ-19 — Texte de remplacement :** Le graphique doit porter un texte de remplacement donnant P50, P85 et chances.
- **E01-REQ-22 — Graine :** Le moteur doit tirer ses nombres du générateur entier 32 bits avec graine, jamais de `Math.random`.
- **E01-REQ-22 — Graine dans la Prévision :** La Prévision doit enregistrer la graine dans le format `contract/forecast.schema.json`, `schemaVersion` 1.
- **E01-REQ-23 — Recalcul :** QUAND le curseur d'échéance bouge, l'outil doit recalculer pendant le glissement.
- **E01-REQ-23 — Recalcul immédiat :** QUAND la technique, la cible ou le collage change, l'outil doit recalculer tout de suite.
- **E01-REQ-24 (OKR-5) — Performance :** La CI doit échouer si le meilleur de cinq calculs de 10 000 tirages dépasse 500 ms.
- **E01-REQ-30 — Réseau :** Le build de production doit porter une CSP `connect-src 'none'`, avec scripts, styles et polices limités à l'origine.

## Invariants & Boundaries

- Binding invariants: `INV-1` (jamais une date sans probabilité), `INV-3` (10 000 tirages), `INV-4` (paramètres par défaut), `INV-11` (aucune erreur avalée), `INV-12` (rien ne quitte le poste)
- Must not change: aucun code existant ; la story crée `frontend/` et `contract/`.
- Le module `engine` n'importe ni Angular, ni le DOM, ni Chart.js (règle de lint, AD-4).
- Les paramètres du modèle et leurs valeurs par défaut sont définis une seule fois, dans `model` (AD-6).
- Pas de colonne Gauss : la carte Gauss garde son emplacement vide (E02).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-01, 02 | Collage « Titre;Points;Priorité » puis 3 lignes valides | 3 US, aucun message | Vitest (validateur) |
| E01-REQ-03 | US 2 avec « 8? » points | US 2 en rouge, raison citée, exclue du total | Vitest + Playwright |
| E01-REQ-04 | 1 US et 1 sprint invalides | « Prévision calculée sans 1 US et 1 sprint » | Playwright |
| E01-REQ-09 à 12 | Même backlog en MoSCoW, MVP, Note | Cibles proposées conformes à chaque technique | Playwright |
| E01-REQ-14, 32, 15 | Historique « 20;abc;22 » | « abc » cité ; « au moins trois sprints » ; pas de résultat | Playwright |
| E01-REQ-17, 18 | Historique [10,10,10], cible 30 points, échéance 3 | P50 = P85 = 3, chances 100 % | Vitest |
| E01-REQ-22 | Même Prévision et même graine, deux appels | Résultats identiques | Vitest + Playwright (Chromium et Firefox) |
| E01-REQ-19 | Prévision affichée | Échéance marquée ; texte de remplacement avec P50, P85, chances | Playwright |
| E01-REQ-24 | 5 calculs de 10 000 tirages | Meilleur temps ≤ 500 ms | Test CI |
| E01-REQ-30 | Build de production sous Playwright | Zéro requête vers une autre origine ; CSP présente | Playwright |

Verify: Avec `npm run preview`, coller un backlog MoSCoW de dix US dont une invalide, choisir « Must + Should », saisir dix sprints : l'US invalide est en rouge, P50, P85, chances et histogramme s'affichent, et les mêmes saisies redonnent les mêmes chiffres.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-premiere-prevision/epic-premiere-prevision.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#component-patterns
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#state-patterns
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#interaction-primitives
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md (AD-1, AD-3, AD-4, AD-5, AD-6, AD-7, AD-9, AD-10)

## Notes

- Decision: 2026-12-08 — le socle (Angular 22.3, TypeScript 6.0, Node 24, Vitest, Playwright, CI GitHub Actions, `npm start` et `npm run preview`) entre dans cette story, la première qui en a besoin (AD-10).
- Risque élevé : un moteur faux fausse toutes les prévisions. Contrôle en plus des critères : comparer, sur trois jeux de données, P50 et P85 du moteur à ceux de l'ébauche sans run, feedback ni équipe ; écart toléré ≤ 1 sprint.
