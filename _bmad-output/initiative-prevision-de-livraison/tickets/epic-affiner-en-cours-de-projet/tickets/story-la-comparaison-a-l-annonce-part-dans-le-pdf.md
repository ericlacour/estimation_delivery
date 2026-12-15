---
id: 4
type: story
title: "La comparaison à l'annonce part dans le PDF"
parent: epic-affiner-en-cours-de-projet
covers: [E07-REQ-19, E07-REQ-20, E07-REQ-21, E07-REQ-22, E07-REQ-37]
okrs: [OKR-2, OKR-3]
invariants: [INV-1, INV-2, INV-5, INV-6]
context: [_bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/mockups/affinage-ecran-et-pdf.html, _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md]
after: [3]
refined: true
hitl: false
risk: medium
---

# La comparaison à l'annonce part dans le PDF

## Description

Le PDF d'une Prévision affinée porte sur sa page 1 la même comparaison qu'à l'écran, avec la date de l'annonce, pour que la direction de programme lise l'écart d'une revue à l'autre. La story dessine la comparaison calculée pour le bandeau de la story 7.3.

## Requirements

Page 1 d'une Prévision affinée
- **E07-REQ-19 — Réponse datée :** WHILE une Prévision a une annonce, la page 1 du PDF doit commencer par la phrase d'écart de l'écran, datée de l'annonce, avec les chances avant et maintenant.
- **E07-REQ-19 — Sous-ligne :** La réponse de la page 1 doit être suivie des sprints passés, des points restants de la cible, des US réalisées et du nombre de tirages.
- **E07-REQ-21 (OKR-3) — Tableau de comparaison :** WHILE une Prévision a une annonce, la page 1 doit montrer un tableau « Annonce · {date} » et « Aujourd'hui » à la place des deux cartes de méthode.
- **E07-REQ-20 (OKR-2) — Annonce datée :** Le tableau de comparaison doit donner le P50, le P85, les chances et la cible de l'annonce, avec sa date d'export.
- **E07-REQ-20 — Annonce jamais exportée :** IF l'annonce n'a jamais été exportée, THEN la colonne de l'annonce doit dire « Annonce · gardée le {date} ».
- **E07-REQ-19 — Sprints depuis l'annonce :** Le tableau doit écrire les P50 et P85 d'aujourd'hui en sprints depuis l'annonce, avec sprints passés et restants.
- **E07-REQ-19 — Graphique :** La page 1 doit montrer sous le tableau le graphique Monte Carlo d'aujourd'hui, avec la zone des sprints passés.
- **E07-REQ-19 — Écart de cible :** IF la cible a changé depuis l'annonce, THEN la page 1 doit donner l'écart de cible avec le texte de l'écran.
- **E07-REQ-37 — Travail hors cible :** WHILE des US hors de la cible sont cochées depuis l'annonce, la page 1 doit donner la ligne du travail hors cible de l'écran.
- **E07-REQ-19 — Échéance passée :** IF l'échéance de l'annonce est passée et la cible n'est pas livrée, THEN la page 1 doit afficher « échéance passée depuis {n} sprints » à la place des chances d'aujourd'hui.
- **E07-REQ-19 — Cible livrée :** IF toutes les US de la cible sont cochées, THEN la page 1 doit donner le texte « cible livrée » de l'écran, sans graphique.
- **E07-REQ-19 — Une page :** La page 1 doit tenir sur une seule page dans chaque état de l'affinage.

Hypothèses du PDF
- **E07-REQ-19 — Gauss d'aujourd'hui :** Les hypothèses de la page 1 doivent donner le P85 et les chances de Gauss d'aujourd'hui, en précisant « sans run, feedback ni équipe ».
- **E07-REQ-22 — Paramètres de l'annonce :** IF un paramètre du modèle de l'annonce diffère de sa valeur par défaut, THEN les hypothèses du PDF doivent signaler ce paramètre avec la valeur de l'annonce et la valeur par défaut.
- **E07-REQ-22 — Run modifié depuis l'annonce :** IF le run ou le feedback d'aujourd'hui diffère de celui de l'annonce, THEN les hypothèses du PDF doivent donner la valeur de l'annonce et celle d'aujourd'hui.
- **E07-REQ-19 — Équipe déjà changée :** IF le changement d'équipe est passé, THEN les hypothèses du PDF doivent donner la limite d'AD-19, comme l'écran.
- **E07-REQ-19 — Run recalé :** WHILE des US de la cible sont cochées, les hypothèses du PDF doivent donner l'avancement de départ du run.

## Invariants & Boundaries

- Binding invariants: `INV-1` (jamais une date sans probabilité), `INV-2` (Gauss sans aléas), `INV-5` (paramètre modifié signalé), `INV-6` (hypothèses jointes)
- Must not change: la page 2 du PDF ; le PDF d'une Prévision sans annonce ; les chiffres et la comparaison calculés par les stories 7.1 à 7.3. Le PDF reprend la comparaison de la story 7.3, sans la recalculer.
- PDF dessiné par jsPDF, polices et graphique intégrés au build, sans appel réseau (AD-12, AGENTS.md).
- Hors story : Gauss dans le tableau de comparaison (E07-OQ-3) ; un résumé PDF différent de l'écran.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-19, 20, 21 | `valide-v6-affinee.json`, exporter le PDF | Page 1 : phrase d'écart datée et « chances de tenir le sprint {e} : {a} % à l'annonce → {b} % aujourd'hui », valeurs de l'ADR du format v6 ; tableau Annonce · {date} / Aujourd'hui ; P50 écrit « sprint {x} ({n} + {r}) » | Playwright (texte du PDF) |
| E07-REQ-19 | Même PDF | Sous-ligne : sprints passés, points restants, US réalisées, « Monte Carlo, 10 000 tirages » ; graphique sous le tableau | Playwright |
| E07-REQ-20 | Annonce jamais exportée | Colonne « Annonce · gardée le {date} » | Playwright |
| E07-REQ-19 | Retard de 1 sprint | « 1 sprint de retard sur l'annonce du {date} : sprint 9 au P85 au lieu du sprint 8 » | Playwright |
| E07-REQ-19 | Cible changée | Ligne d'écart de cible identique à l'écran | Playwright |
| E07-REQ-37 | US hors de la cible cochées pour 8 points | « 8 points faits hors cible depuis l'annonce · comptés dans la vélocité, pas dans la cible » | Playwright |
| E07-REQ-19 | Échéance passée | « échéance passée depuis {n} sprints » à la place des chances d'aujourd'hui | Playwright |
| E07-REQ-19 | Cible livrée | Texte « cible livrée », sans graphique | Playwright |
| E07-REQ-19 | Chaque état : affinage, cible changée, équipe déjà changée, échéance passée, cible livrée | Page 1 sur une seule page ; page 2 inchangée | Playwright (`pdf-croise`, `export-pdf`) |
| E07-REQ-19 | Affinage | Hypothèse « Gauss d'aujourd'hui : sprint {P85} au P85, {c} % (sans run, feedback ni équipe) » | Playwright |
| E07-REQ-22 | Annonce dont un paramètre du modèle diffère de sa valeur par défaut | Paramètre signalé dans les hypothèses, avec les deux valeurs | Playwright |
| E07-REQ-22 | Run passé de 10 % → 30 % à 10 % → 40 % | Hypothèse « run : 10 % → 30 % à l'annonce, 10 % → 40 % aujourd'hui » | Playwright |
| E07-REQ-19 | Changement d'équipe passé | Ligne d'hypothèse d'AD-19 | Playwright |
| E07-REQ-19 | Prévision sans annonce | PDF identique à celui d'avant E07 | Playwright |

Verify: Sur une Prévision affinée, exporter le PDF : la page 1 donne l'écart à l'annonce datée, le tableau Annonce · Aujourd'hui (P85, P50, chances, cible), le graphique d'aujourd'hui et les hypothèses, sur une seule page.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/epic-affiner-en-cours-de-projet.md, section Requirements
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md#component-patterns (PDF, page 1 ; hypothèses)
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md#state-patterns (colonne PDF)
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/mockups/affinage-ecran-et-pdf.html
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md#component-patterns (page 1 — synthèse)
- architecture — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md (Story seam contracts, comparaison ; AD-12 hérité)
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md

## Notes

- Decision: 2026-12-14 — même contenu dans le PDF qu'à l'écran, sur une page, Monte Carlo seul dans la comparaison (E07-OQ-3). Choix du PO.
- Mesure d'OKR-2 et OKR-3 hors de l'outil, à la revue trimestrielle, à partir de ce PDF (INV-12 : aucune donnée d'usage collectée).
- Depuis la story 7.2, le Résultat (ForecastResult.pastSprints, announcedOn) est compté depuis l'annonce : forecast-report.ts écrit encore ces chiffres comme des durées (« en N sprints »), sans « échéance passée depuis {n} sprints » ni la limite d'AD-19 dans les hypothèses ; à reprendre avec la page 1.
