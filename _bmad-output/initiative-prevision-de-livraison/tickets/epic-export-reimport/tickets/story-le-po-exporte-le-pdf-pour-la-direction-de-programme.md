---
id: 3
type: story
title: "Le PO exporte le PDF pour la direction de programme"
parent: epic-export-reimport
covers: [E05-REQ-15, E05-REQ-16, E05-REQ-17, E05-REQ-18, E05-REQ-19, E05-REQ-20, E05-REQ-21, E05-REQ-22, E05-REQ-23, E05-REQ-24, E05-REQ-25, E05-REQ-26]
okrs: [OKR-3]
invariants: [INV-1, INV-2, INV-5, INV-6, INV-11, INV-12]
context: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, frontend/src/app/export/adr-pdf-dessine-par-jspdf.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/mockups/pdf-direction-de-programme.html, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# Le PO exporte le PDF pour la direction de programme

## Description

Le PO enregistre en un clic un PDF de deux pages que la direction de programme lit sans connaître l'outil : la réponse en une phrase, les deux méthodes, le graphique et toutes les hypothèses, puis le détail de la cible. C'est le document qui remplace l'Excel en revue de programme (OKR-3).

## Requirements

Lancer l'export
- **E05-REQ-15 — Entrée PDF :** Le menu « Exporter » doit proposer « PDF — pour la direction de programme » en plus du JSON.
- **E05-REQ-15 — Fichier :** QUAND le PO choisit « Enregistrer le PDF », l'outil doit enregistrer `prevision-AAAA-MM-JJ.pdf`, daté du jour de l'export.
- **E05-REQ-16 — Équipe et projet :** La fenêtre « Exporter en PDF » doit proposer un champ « Équipe et projet » facultatif, de 80 caractères au plus.
- **E05-REQ-16 — Titre :** Le PDF doit porter en titre le nom saisi, ou « Prévision de livraison » seul si le champ est vide.
- **E05-REQ-16 — Annuler :** QUAND le PO choisit « Annuler » ou appuie sur Échap, l'outil doit fermer la fenêtre sans enregistrer de fichier.
- **E05-REQ-17 — Nom repris :** QUAND le PO rouvre la fenêtre dans le même onglet, le champ doit afficher le dernier nom saisi.
- **E05-REQ-17 — Rien d'enregistré :** L'outil ne doit enregistrer le nom ni dans le stockage du navigateur, ni dans la Prévision, ni dans le JSON.
- **E05-REQ-18 — Prévision incomplète :** SI la prévision n'est pas calculée, ALORS l'entrée « PDF » doit être grisée, avec « Complétez la prévision pour l'exporter en PDF. »
- **E05-REQ-18 — JSON toujours :** L'entrée « JSON » doit rester active quand l'entrée « PDF » est grisée.

Page 1 — Synthèse
- **E05-REQ-19 (OKR-3) — Réponse (INV-1) :** La page 1 doit ouvrir sur « {chances} % de chances de livrer {cible} en {échéance} sprints », calculé par Monte Carlo.
- **E05-REQ-19 — Sous-ligne (INV-1) :** La page 1 doit donner sous la réponse « 85 % de chances en {P85} sprints, 50 % en {P50} sprints ».
- **E05-REQ-19 — Plafond :** SI P85 dépasse 200 sprints, ALORS la sous-ligne doit dire « plus de 200 sprints », comme l'écran.
- **E05-REQ-20 — Deux méthodes (INV-1) :** La page 1 doit montrer P85, P50 et chances dans l'échéance pour Monte Carlo et pour Gauss.
- **E05-REQ-20 — Gauss (INV-2) :** La carte Gauss doit rappeler « sans run, feedback ni équipe ».
- **E05-REQ-20 — Graphique :** La page 1 doit contenir le graphique de l'écran, Monte Carlo en `#FF2822` et Gauss en `#82072A`.
- **E05-REQ-21 — Hypothèses (INV-6) :** La page 1 doit lister la cible et ses points, l'échéance, l'historique, le nombre de tirages, la graine et la date de la prévision.
- **E05-REQ-22 — Paramètres (INV-5) :** SI un paramètre du modèle est modifié, ALORS le PDF doit le nommer avec sa valeur par défaut et sa nouvelle valeur.
- **E05-REQ-22 — Par défaut :** SI aucun paramètre n'est modifié, ALORS le PDF doit dire « Paramètres du modèle : par défaut ».
- **E05-REQ-23 — Calcul partiel (INV-11) :** SI des US ou des sprints sont ignorés, ALORS la page 1 doit dire « Calculé sans {n} US et {m} sprint(s) invalides ».

Pages de détail
- **E05-REQ-25 — Comparaison :** La page 2 doit montrer la comparaison des cibles de l'écran, avec la cible du PDF surlignée.
- **E05-REQ-25 — US de la cible :** Le PDF doit lister les US de la cible seules, dans l'ordre du backlog, avec numéro, titre, points et priorité.
- **E05-REQ-25 — En-tête répété :** QUAND la liste des US continue sur une autre page, le PDF doit y répéter l'en-tête du tableau.
- **E05-REQ-25 — Historique :** Le PDF doit lister les vélocités du plus ancien au plus récent sprint, avec la moyenne et l'écart-type.
- **E05-REQ-24 — Saisies ignorées (INV-11) :** SI des US ou des sprints sont ignorés, ALORS le PDF doit lister chacun avec sa raison.
- **E05-REQ-26 — Échec :** SI l'enregistrement du PDF échoue, ALORS l'outil doit afficher la raison sous le bandeau sans changer la Prévision.

## Invariants & Boundaries

- Binding invariants: `INV-1` (jamais une date sans probabilité), `INV-2` (Gauss sans aléas), `INV-5` (paramètre modifié signalé), `INV-6` (hypothèses jointes), `INV-11` (aucune erreur avalée), `INV-12` (rien ne quitte le poste)
- AD-12 fixe la technique : jsPDF et jspdf-autotable, chargés à la demande, importés par `export` seul, qui reste dépendant de `model` seul ; le PNG du graphique vient de `charts` (AD-3).
- AD-7 : aucun appel réseau à l'export, et la CSP garde `connect-src 'none'` sans `'unsafe-eval'`.
- Le format Prévision ne change pas : pas de `schemaVersion` 3, le nom « Équipe et projet » n'y entre pas.
- L'export et le réimport JSON des stories 1 et 2 gardent leur comportement.
- Le run, le feedback et l'équipe n'entrent au PDF qu'avec les epics E03 et E04.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-15, 16, 19, 20 | Exemple chargé, « Exporter », « PDF », « Équipe Atlas », « Enregistrer le PDF » | `prevision-<date du jour>.pdf` ; titre « Équipe Atlas » ; « 83 % de chances de livrer Must + Should en 5 sprints » ; P85 6 et P50 5 ; Gauss 81 % | Playwright (téléchargement, texte du PDF), Chromium et Firefox |
| E05-REQ-21, 22 | Même PDF | Historique, cible, échéance 5, 10 000 tirages, graine, date ; « Paramètres du modèle : par défaut » | Playwright (texte du PDF) |
| E05-REQ-16 | Champ vide | Titre « Prévision de livraison » seul | Playwright |
| E05-REQ-16 | « Annuler » puis Échap | Aucun téléchargement | Playwright |
| E05-REQ-17 | Second export dans le même onglet ; puis rechargement | Champ prérempli « Équipe Atlas » ; vide après rechargement, rien dans le stockage local | Playwright |
| E05-REQ-18 | Écran vide | « PDF » grisé avec sa raison ; « JSON » actif | Playwright |
| E05-REQ-23, 24 | Exemple avec 2 US invalides | Ligne « Calculé sans 2 US… » en page 1 ; chaque US ignorée avec sa raison | Playwright (texte du PDF) |
| E05-REQ-25 | Cible de plus de 40 US | US de la cible seules, ordre du backlog, en-tête répété à chaque page | Vitest (mise en page) + Playwright |
| E05-REQ-19 | Historique qui donne P85 > 200 | « plus de 200 sprints » | Vitest |
| E05-REQ-26 | Échec simulé de l'enregistrement | Raison sous le bandeau, Prévision inchangée | Vitest |
| INV-12, AD-7 | Export PDF | Aucune requête réseau ; aucune violation de CSP en console | Playwright (écoute des requêtes) |

Verify: Avec `npm run preview`, charger l'exemple, cliquer « Exporter » puis « PDF », saisir « Équipe Atlas » et choisir « Enregistrer le PDF ». Ouvrir `prevision-<date>.pdf` : la première ligne dit « 83 % de chances de livrer Must + Should en 5 sprints », la carte Gauss donne 81 %, les hypothèses et la liste des US de la cible suivent.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/epic-export-reimport.md, section Requirements
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md (AD-3, AD-7, AD-11, AD-12)
- architecture — frontend/src/app/export/adr-pdf-dessine-par-jspdf.md
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/mockups/pdf-direction-de-programme.html
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md

## Notes

- Decision: 2026-12-11 — le texte du PDF est en Helvetica, et l'espace fine insécable est remplacée par une espace normale (AD-12) ; le contrat UX, qui dit Aptos, cède sur ce point. Confirmé par le PO.
- Decision: 2026-12-11 — le texte de remplacement du graphique n'est pas exigé dans le PDF : jsPDF ne produit pas de PDF balisé, et les chiffres sont déjà écrits en texte à côté. Écart au contrat UX accepté par le PO.
