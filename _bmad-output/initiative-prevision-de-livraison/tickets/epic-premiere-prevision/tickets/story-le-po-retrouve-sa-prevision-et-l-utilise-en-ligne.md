---
id: 3
type: story
title: "Le PO retrouve sa prévision et l'utilise en ligne"
parent: epic-premiere-prevision
covers: [E01-REQ-25, E01-REQ-26, E01-REQ-27, E01-REQ-28, E01-REQ-29, E01-REQ-31]
okrs: [OKR-3]
invariants: [INV-4, INV-12]
context: [_bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html]
after: [2]
refined: true
hitl: true
risk: medium
---

# Le PO retrouve sa prévision et l'utilise en ligne

## Description

Le PO retrouve sa prévision après un rechargement, démarre avec l'exemple, comprend le calcul grâce à l'aide, et utilise le site publié sur Render. Une personne relie le dépôt à Render.

## Requirements

- **E01-REQ-25 — Enregistrement :** QUAND une saisie change, l'outil doit enregistrer la Prévision dans le stockage local, au format `schemaVersion` 1.
- **E01-REQ-25 — Restitution :** QUAND la page se recharge, l'outil doit restituer toutes les saisies et la même prévision.
- **E01-REQ-25 — Brouillon illisible :** SI le brouillon local ne respecte pas le schéma, ALORS l'outil doit l'écarter et ouvrir le premier lancement avec un message.
- **E01-REQ-26 — Confirmation :** QUAND le PO clique « Nouvelle prévision », l'outil doit demander « Effacer la prévision en cours ? Exportez-la en JSON si vous voulez la garder. ».
- **E01-REQ-26 — Effacer :** QUAND le PO confirme « Effacer », l'outil doit vider le brouillon local et afficher le premier lancement.
- **E01-REQ-26 — Annuler :** QUAND le PO choisit « Annuler », l'outil doit garder la prévision intacte.
- **E01-REQ-27 — Premier lancement :** QUAND aucun brouillon n'existe, la colonne de gauche doit afficher la zone de collage, « Créer le tableau » et « Charger l'exemple ».
- **E01-REQ-27 — Encart :** QUAND des saisies manquent, la colonne de prévision doit afficher « La prévision apparaîtra ici » et la liste de ce qui manque.
- **E01-REQ-27 — Exemple :** QUAND le PO clique « Charger l'exemple », l'outil doit remplir backlog, technique, cible, historique et échéance d'un exemple intégré au build.
- **E01-REQ-28 — Ouverture de l'aide :** QUAND le PO clique « Comment ça marche ? », l'outil doit ouvrir une fenêtre expliquant Monte Carlo avec les chiffres en cours.
- **E01-REQ-28 — Contenu :** L'aide doit montrer trois futurs tirés de l'historique, puis le compte sur 10 000 futurs, et le sens de P50 et P85.
- **E01-REQ-28 — Fermeture :** QUAND le PO appuie sur Échap, clique × ou clique à côté, l'outil doit fermer l'aide et rendre le focus au bouton.
- **E01-REQ-29 — Hypothèses :** Sous le graphique, l'écran doit afficher la cible et ses points, le nombre de sprints d'historique, l'échéance et la graine.
- **E01-REQ-29 — Paramètres :** La pastille du bandeau doit afficher « Paramètres par défaut » tant qu'aucun paramètre du modèle n'est modifié.
- **E01-REQ-31 (OKR-3) — Publication :** QUAND une pull request fusionne sur `main`, Render doit publier le site décrit par `deploy/render.yaml`.
- **E01-REQ-31 — Image OpenShift :** Le `Dockerfile` de `deploy/` doit servir le même dossier statique par `nginx-unprivileged`, sous un UID arbitraire.
- **E01-REQ-31 — README :** Le `README.md` doit décrire les prérequis, `npm start` et `npm run preview`.

## Invariants & Boundaries

- Binding invariants: `INV-4` (paramètres par défaut), `INV-12` (rien ne quitte le poste)
- Must not change: le calcul et l'édition des stories 1 et 2.
- Le brouillon reste dans le navigateur ; aucune donnée n'est envoyée (AD-2, AD-7).
- Pas de partie Gauss dans l'aide : elle arrive avec E02. Pas d'encadré « Et si l'équipe change ? » : il arrive avec E04. Pas de boutons d'import ni d'export actifs : ils arrivent avec E05.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-25 | Saisir une prévision, recharger | Mêmes saisies, mêmes P50, P85, chances | Playwright |
| E01-REQ-25 | Brouillon local corrompu | Premier lancement avec message | Playwright |
| E01-REQ-26 | « Nouvelle prévision » puis « Annuler », puis « Effacer » | Prévision intacte, puis premier lancement | Playwright |
| E01-REQ-27 | Stockage vide, « Charger l'exemple » | Prévision complète affichée | Playwright |
| E01-REQ-28 | Ouvrir l'aide, Échap | Chiffres en cours affichés ; focus sur le bouton | Playwright (clavier) |
| E01-REQ-29 | Prévision affichée | Hypothèses et « Paramètres par défaut » visibles | Playwright |
| E01-REQ-31 | Fusion sur `main` | Site à jour sur Render | Contrôle manuel |
| E01-REQ-31 | `docker build` puis `docker run --user 12345` | Site servi | Contrôle manuel |

Verify: Sur le site Render : charger l'exemple, recharger la page (la prévision revient), ouvrir « Comment ça marche ? », puis « Nouvelle prévision » ramène au premier lancement.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-premiere-prevision/epic-premiere-prevision.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#state-patterns
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md#voice-and-tone
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/esquisses/ecran-principal.html
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md (AD-2, AD-5, AD-6, AD-8, AD-10)

## Notes

- Personne : relier le dépôt GitHub au compte Render et créer le site depuis `deploy/render.yaml` (une fois).
- Decision: 2026-12-08 — la mise en service entre dans la dernière story de l'epic, comme le veut la découpe ; la CI construit le build de production dès la story 1 (AD-10).
