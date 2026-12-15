---
id: 3
type: story
title: "Le PO compare la prévision à l'annonce et peut réannoncer"
parent: epic-affiner-en-cours-de-projet
covers: [E07-REQ-06, E07-REQ-11, E07-REQ-20, E07-REQ-25, E07-REQ-29, E07-REQ-30, E07-REQ-32, E07-REQ-33, E07-REQ-36, E07-REQ-37]
okrs: [OKR-2]
invariants: [INV-1, INV-2, INV-5]
context: [_bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/mockups/affinage-ecran-et-pdf.html, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md]
after: [2]
refined: true
hitl: false
risk: medium
---

# Le PO compare la prévision à l'annonce et peut réannoncer

## Description

En tête de la colonne de prévision, qui ne défile plus pendant l'affinage, le bandeau « Depuis l'annonce » donne l'écart à l'annonce, l'annonce et aujourd'hui côte à côte, l'écart de cible et le travail fait hors cible. « Run et feedback » signale ce qui a changé depuis l'annonce, et « Réannoncer… » remplace l'annonce après confirmation. La story lit l'avancement à mi-projet de la story 7.2 et pose la comparaison que la story 7.4 dessine dans le PDF.

## Requirements

Bandeau « Depuis l'annonce »
- **E07-REQ-11 — Bandeau :** WHILE une Prévision a une annonce, l'outil doit afficher en tête de la colonne de prévision un bandeau nommé « Écart à l'annonce ».
- **E07-REQ-11 — Côte à côte :** Le bandeau doit afficher le P85, le P50 et les chances Monte Carlo de l'annonce et d'aujourd'hui, sur deux lignes.
- **E07-REQ-11 — Sprints passés :** La ligne « Aujourd'hui » du bandeau doit afficher le nombre de sprints passés depuis l'annonce.
- **E07-REQ-20 (OKR-2) — Annonce datée :** La ligne de l'annonce du bandeau doit afficher la date d'export de l'annonce.
- **E07-REQ-20 — Annonce jamais exportée :** IF l'annonce n'a jamais été exportée, THEN la ligne de l'annonce doit dire « non exportée · gardée le {date} ».
- **E07-REQ-29 — Annonce tenue :** IF le P85 d'aujourd'hui égale celui de l'annonce, THEN le bandeau doit afficher en tête « Annonce tenue » et le sprint du P85.
- **E07-REQ-29 — Retard :** IF le P85 d'aujourd'hui dépasse celui de l'annonce, THEN le bandeau doit afficher en tête les sprints de retard sur l'annonce et les deux P85.
- **E07-REQ-29 — Avance :** IF le P85 d'aujourd'hui précède celui de l'annonce, THEN le bandeau doit afficher en tête les sprints d'avance sur l'annonce et les deux P85.
- **E07-REQ-29 — Écart de chances :** Le bandeau doit afficher les chances de tenir l'échéance de l'annonce, à l'annonce puis aujourd'hui.
- **E07-REQ-30 — Écart de cible :** IF la cible d'aujourd'hui diffère de celle de l'annonce, THEN le bandeau doit afficher l'écart de points et d'US depuis l'annonce.
- **E07-REQ-37 — Travail hors cible :** WHILE des US hors de la cible sont cochées depuis l'annonce, le bandeau doit afficher la somme de leurs points, « comptés dans la vélocité, pas dans la cible ».
- **E07-REQ-36 — Échéance passée :** IF l'échéance de l'annonce est passée et la cible n'est pas livrée, THEN la ligne « Aujourd'hui » doit afficher « échéance passée depuis {n} sprints » à la place des chances.
- **E07-REQ-06 — Cible livrée :** IF toutes les US de la cible sont cochées, THEN le bandeau doit afficher « Cible livrée au sprint {n} », puis le P85 et le P50 de l'annonce.
- **E07-REQ-11 — Monte Carlo seul :** Le bandeau doit exclure Gauss et tout graphique.
- **E07-REQ-11 — Écart annoncé :** WHEN une saisie change l'écart, l'outil doit annoncer le nouvel écart une fois, poliment, aux lecteurs d'écran.
- **E07-REQ-25 — Historique raccourci :** IF l'historique en cours compte moins de sprints que celui de l'annonce, THEN l'outil doit afficher l'alerte d'erreur à la place du bandeau.

Tenir sans défilement ([contrat UX](../ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md#component-patterns), « Tenir sans défilement » et « Hypothèses »)
- **UX — Colonne fixe :** WHILE une Prévision a une annonce, seule la colonne de gauche doit défiler ; la colonne de prévision doit tenir dans la hauteur restante.
- **UX — Petite fenêtre :** WHILE la fenêtre fait moins de 700 px de haut, l'outil doit masquer le titre « La prévision » et resserrer le bandeau sur une ou deux lignes.
- **UX — Graphique minimal :** WHILE une Prévision a une annonce, le graphique doit garder au moins 120 px de haut.
- **UX — Pastilles masquées :** WHILE une Prévision a une annonce, l'outil doit masquer les pastilles d'hypothèses sous le graphique.

Run et feedback pendant l'affinage ([contrat UX](../ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md#component-patterns), « Run et feedback pendant l'affinage »)
- **UX — Run modifié depuis l'annonce :** IF le run ou le feedback d'aujourd'hui diffère de celui de l'annonce, THEN le rappel de « Run et feedback » doit dire « modifié depuis l'annonce » avec la valeur de l'annonce.
- **UX — Pastille du réglage modifié :** IF le run ou le feedback d'aujourd'hui diffère de celui de l'annonce, THEN la pastille d'état des paramètres doit nommer le réglage modifié.
- **UX — Capacité totale :** WHILE une Prévision a une annonce, l'outil doit afficher sous le rappel « Vélocité : capacité totale du sprint, run compris », et le renvoi à l'epic E09.

Réannoncer (AD-18)
- **E07-REQ-33 — Confirmation :** WHEN le PO clique « Réannoncer… », l'outil doit ouvrir une fenêtre qui dit que l'annonce du {date} sera perdue et propose d'exporter le JSON avant.
- **E07-REQ-33 — Nouvelle échéance proposée :** La fenêtre doit proposer une nouvelle échéance égale à l'échéance de l'annonce moins les sprints passés, ramenée entre 2 et 20.
- **E07-REQ-33 — Deux comptes :** WHEN le PO change la nouvelle échéance, la fenêtre doit afficher le sprint correspondant de l'annonce en cours.
- **E07-REQ-33 — Annuler :** WHEN le PO clique « Annuler » ou appuie sur Échap, l'outil doit fermer la fenêtre sans rien changer et rendre le focus à « Réannoncer… ».
- **E07-REQ-32 — Réannoncer :** WHEN le PO confirme « Réannoncer », l'outil doit écrire la nouvelle échéance, recaler le sprint du changement d'équipe, puis remplacer l'annonce par une copie de la Prévision en cours.
- **E07-REQ-32 — Date de l'annonce :** WHEN l'outil réannonce, il doit dater la nouvelle annonce du jour.
- **E07-REQ-32 — Après réannonce :** WHEN l'outil a réannoncé, le bandeau doit afficher « 0 sprint passé », « Annonce tenue » et la date du jour.
- **E07-REQ-32 — Changement d'équipe passé :** IF la réannonce rend le sprint du changement d'équipe nul ou négatif, THEN l'écran doit le dire « déjà passé » et garder le champ désactivé.

## Invariants & Boundaries

- Binding invariants: `INV-1` (jamais une date sans probabilité), `INV-2` (Gauss sans aléas), `INV-5` (paramètre modifié signalé)
- Must not change: les chiffres calculés par les stories 7.1 et 7.2 ; le format v6 ; la mise en page hors affinage, pastilles d'hypothèses comprises.
- La comparaison est une fonction pure de `forecast-calculation` (Story seam contracts de l'arch-epic) ; la story 7.4 la reprend telle quelle pour le PDF.
- `reannounce` passe par `ForecastStore` seul (AD-11) ; aucune autre mutation ne modifie l'annonce (AD-14).
- Hors story : PDF (story 7.4) ; run et feedback observés (epic E09) ; Gauss dans la comparaison (E07-OQ-3).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-11, 20, 29 | `valide-v6-affinee.json` (story 7.1) | Phrase d'écart en tête ; tableau Annonce du {date} / Aujourd'hui · {n} sprints passés ; P85, P50 et chances égaux aux valeurs notées dans l'ADR du format v6 | Vitest + Playwright |
| E07-REQ-29 | P85 aujourd'hui sprint 9, annonce sprint 8 | « 1 sprint de retard sur l'annonce » ; « sprint 9 au P85 au lieu du sprint 8 » | Vitest |
| E07-REQ-29 | P85 aujourd'hui sprint 6, annonce sprint 8 | « 2 sprints d'avance sur l'annonce » | Vitest |
| E07-REQ-20 | Annonce gardée depuis un brouillon jamais exporté | « non exportée · gardée le {date} » | Playwright |
| E07-REQ-30 | Ajouter un Must de 8 points pendant l'affinage | « Cible : 120 → 128 points, +1 US depuis l'annonce » | Playwright |
| E07-REQ-37 | Cocher une Should de 5 et une US de feedback de 3, hors de la cible Must | « 8 points faits hors cible depuis l'annonce · comptés dans la vélocité, pas dans la cible » ; pas d'écart de cible | Vitest + Playwright |
| E07-REQ-37 | Aucune US hors de la cible cochée | Pas de ligne hors cible | Playwright |
| E07-REQ-37 | US hors de la cible cochées, puis réannoncer | Ligne hors cible disparue (les US cochées sont dans la nouvelle annonce) | Vitest |
| E07-REQ-11 | Bandeau affiché | Aucun chiffre de Gauss ni graphique dans le bandeau | Playwright |
| E07-REQ-36 | Échéance passée, cible non livrée | Ligne « Aujourd'hui » : « échéance passée depuis {n} sprints » ; P50 et P85 restent | Playwright |
| E07-REQ-06 | Toutes les US de la cible cochées | « Cible livrée au sprint {n} » puis P85 et P50 de l'annonce ; ni cartes ni graphique | Playwright |
| E07-REQ-25 | Historique raccourci sous celui de l'annonce | Alerte d'erreur à la place du bandeau | Playwright |
| E07-REQ-11 | Bandeau affiché | Région « Écart à l'annonce » ; `aria-live="polite"` ; une annonce par changement | Playwright |
| UX | 1920 × 1080, 1440 × 900, 1280 × 800, 1280 × 720, 1160 × 630, états affinage, cible changée, équipe déjà changée, échéance passée | Colonne de prévision sans défilement ni débordement ; graphique ≥ 120 px ; colonne de gauche qui défile seule | Playwright (`mise-en-page`) |
| UX | 1160 × 630 | Titre « La prévision » masqué ; bandeau sur une ou deux lignes | Playwright |
| UX | Affinage, puis « Nouvelle prévision » | Pastilles d'hypothèses masquées, puis revenues | Playwright |
| UX | Feedback passé de 1 à 2 US par sprint | Rappel « modifié depuis l'annonce (était 1) » ; pastille qui nomme le feedback | Playwright |
| UX | Run modifié, 34 points cochés sur 120 | Run de départ passé au moteur recalculé à 28 % d'avancement entre les nouvelles bornes | Vitest |
| UX | Run passé de 10 % → 30 % à 10 % → 40 % | Rappel « Run 10 % → 40 % · modifié depuis l'annonce (était 10 % → 30 %) · recalé à {p} % d'avancement » ; pastille « Paramètres modifiés : run » ; phrase « capacité totale, run compris » | Playwright |
| E07-REQ-33 | Échéance 9, 3 sprints passés, cliquer « Réannoncer… » | Texte « L'annonce du {date} … sera perdue » ; 6 proposé, « soit le sprint 9 de l'annonce du {date} » ; focus sur le champ | Playwright |
| E07-REQ-33 | Cliquer + | « soit le sprint 10 de l'annonce du {date} » | Playwright |
| E07-REQ-33 | Échap | Rien ne change ; focus sur « Réannoncer… » | Playwright |
| E07-REQ-32 | Confirmer avec 7 | Échéance 7 ; « 0 sprint passé », « Annonce tenue », date du jour ; mention « modifié depuis l'annonce » disparue | Vitest + Playwright |
| E07-REQ-32 | Changement d'équipe au sprint 2, 3 sprints passés, réannoncer | Sprint du changement à −1 dans la Prévision ; rappel « déjà passé depuis 2 sprints » ; champ « passé » désactivé | Vitest + Playwright |
| E07-REQ-32 | Réannoncer, exporter le JSON, réimporter | La nouvelle annonce revient, datée du jour de la réannonce | Playwright |

Verify: Sur une Prévision affinée, le bandeau dit « Annonce tenue » ou l'écart en sprints, avec P85, P50 et chances de l'annonce et d'aujourd'hui ; à 1160 × 630 la colonne de prévision ne défile pas ; « Réannoncer… » avec la nouvelle échéance remet le bandeau à « 0 sprint passé ».

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/epic-affiner-en-cours-de-projet.md, section Requirements
- architecture — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md (AD-14, AD-18 ; Story seam contracts, comparaison)
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md#component-patterns (bandeau « Depuis l'annonce », tenir sans défilement, hypothèses, fenêtre « Réannoncer la prévision ? », run et feedback pendant l'affinage)
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md#state-patterns
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md#accessibility-floor
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/mockups/affinage-ecran-et-pdf.html
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md

## Notes

- Decision: 2026-12-15 — bandeau compact en tête de la colonne de droite ; seule la colonne de gauche défile ; pastilles d'hypothèses masquées pendant l'affinage ; « Run et feedback » reste modifiable et signale ce qui a changé depuis l'annonce ; la vélocité saisie est la capacité totale de l'équipe, run compris. Choix du PO, dans le contrat UX.
- La story S2 du contrat UX (« garde ce contrôle dans ses tests Playwright ») est cette story 7.3, depuis le découpage en quatre.
- Assumption: dans « Cible livrée au sprint {n} », {n} vaut les sprints passés depuis l'annonce.
- Assumption: une US hors de la cible déjà cochée qui entre dans une cible élargie compte comme réalisée dans la cible et quitte la ligne hors cible.
- Les lignes « UX — » viennent du contrat UX sans exigence du PRD d'epic propre ; elles lient la story au même titre que les exigences. La pastille du réglage modifié suit INV-5.
- 7.1 : pastille des paramètres laissée statique (E07-REQ-22 au sens littéral, décision du PO du 2026-12-15) ; la pastille rose « Paramètres modifiés : run » quand le run ou le feedback diffère de l'annonce revient à 7.3.
