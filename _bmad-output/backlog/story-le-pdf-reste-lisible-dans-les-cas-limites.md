---
id: 1
type: story
title: "Le PDF de la direction de programme reste lisible dans les cas limites"
okrs: [OKR-3]
invariants: [INV-1, INV-5, INV-6, INV-11, INV-12]
context: [_bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/epic-export-reimport-retrospective.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/epic-export-reimport.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md, frontend/src/app/export/adr-pdf-dessine-par-jspdf.md, _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md]
after: []
refined: true
hitl: false
risk: medium
---

# Le PDF de la direction de programme reste lisible dans les cas limites

## Description

Corrige les défauts du PDF que la rétrospective de l'epic E05 a trouvés (actions A1 à A4 et A6) : le PDF reste lisible au plafond, avec un long historique ou des caractères hors Latin-1, et dit pourquoi il échoue. Les cas qui croisent deux stories d'E05 sont désormais testés.

## Requirements

Texte
- **REQ-01 — Lettres composées :** L'export doit rendre un « é » décomposé (NFD) comme le « é » composé, dans le titre et les titres d'US.
- **REQ-02 — Caractère remplacé :** SI un texte du PDF contient un caractère hors Latin-1, ALORS l'export doit le remplacer par « ? », comme le dit l'ADR d'AD-12.

Mise en page (INV-1, INV-5, INV-11)
- **REQ-03 — Carte au plafond :** QUAND un P85 vaut « plus de 200 sprints », la carte de la méthode doit afficher le P85 sans chevaucher ses chances.
- **REQ-04 — Encadré des hypothèses :** L'encadré des hypothèses doit tenir dans son cadre, quel que soit le nombre de sprints de l'historique.
- **REQ-05 — Historique abrégé :** SI l'historique ne tient pas dans l'encadré, ALORS l'encadré doit l'abréger et renvoyer à la page du détail.
- **REQ-06 — Renvoi juste :** La ligne de calcul partiel de la page 1 doit renvoyer à la page qui contient les saisies ignorées.
- **REQ-07 — Coupure visible :** SI un titre ou une sous-ligne est coupé, ALORS l'export doit terminer la partie gardée par « ... ».

Échecs (E05-REQ-26, INV-11)
- **REQ-08 — Outil mis à jour :** SI le code de l'export PDF ne se charge plus, ALORS l'outil doit donner la raison « l'outil a été mis à jour : rechargez la page ».
- **REQ-09 — Un export à la fois :** TANT QU'un export PDF est en cours, l'outil doit refuser un second export PDF.

Contenu (décisions du PO du 2026-12-11)
- **REQ-12 — Pied du PDF :** Le pied de chaque page doit dire « Calculé sur le poste du PO avec l'outil Prévision de livraison. Exportez la prévision en JSON le même jour pour pouvoir la rejouer. »
- **REQ-13 — Date du jour :** Le PDF d'une prévision réimportée doit porter la date du jour de l'export PDF, comme aujourd'hui.
- **REQ-14 — Sans ligne du N saisi :** La comparaison des cibles du PDF ne doit montrer que les cibles qu'un réimport du JSON redonne.
- **REQ-15 — Ligne du N à l'écran :** L'écran doit garder la ligne du N saisi dans sa comparaison des cibles.

Frontières de modules (AD-12)
- **REQ-10 — jsPDF dans export :** Le lint doit refuser tout import de jsPDF ou de jspdf-autotable hors du module `export`.
- **REQ-11 — Chargé à la demande :** Le lint doit refuser un import en valeur de jsPDF ou de jspdf-autotable ; seul `import()` est admis.

## Invariants & Boundaries

- Binding invariants : `INV-1` (jamais une date sans probabilité), `INV-5` (paramètre modifié signalé), `INV-6` (hypothèses jointes), `INV-11` (aucune erreur avalée), `INV-12` (rien ne quitte le poste).
- Ne doit pas changer : le texte du PDF de l'exemple (`e2e/export-pdf.spec.ts`) hors du pied (REQ-12), le format Prévision, l'export et le réimport JSON.
- À mettre à jour avec le code : le pied dans le contrat UX du PDF (`EXPERIENCE.md` et maquette `pdf-direction-de-programme.html`).

## Verification

| Cas | Entrée | Résultat attendu | Contrôle |
| --- | --- | --- | --- |
| REQ-01 | Nom d'équipe « Équipe » (NFD) | Titre « Équipe » | Vitest `forecast-pdf.spec.ts` |
| REQ-02 | Nom « Budget 5 k€ » | « Budget 5 k? » | Vitest |
| REQ-03 | Résultat avec P85 Monte Carlo et Gauss au plafond | Aucun chevauchement des textes de la carte (positions mesurées) | Vitest |
| REQ-04, REQ-05 | Historique de 300 sprints | Encadré borné ; historique abrégé avec renvoi ; détail complet en page de détail | Vitest et Playwright |
| REQ-06 | Comparaison et historique longs, 2 US invalides | La ligne de calcul partiel nomme la page qui liste les US ignorées | Vitest |
| REQ-08 | Chargement du code d'export qui échoue | Alerte « Le PDF n'a pas pu être enregistré : l'outil a été mis à jour : rechargez la page. » | Vitest |
| REQ-09 | Deux clics sur « Enregistrer le PDF » pendant le chargement | Un seul fichier enregistré | Vitest |
| E05-REQ-20 | PDF de l'exemple | La page 1 contient l'image du graphique | Vitest et Playwright |
| E05-REQ-26 | Échec d'enregistrement, deux fois de suite | L'alerte s'affiche, puis est réannoncée | Playwright |
| INV-7 | Exemple → PDF ; JSON exporté, réimporté → PDF | Même texte dans les deux PDF | Playwright |
| E05-REQ-13 | Brouillon `schemaVersion` 9 gardé, puis import d'un JSON valide | Brouillon remplacé ; avertissement retiré | Playwright |
| INV-9 | Brouillon `schemaVersion` 9 gardé, puis import refusé | Brouillon inchangé, octet pour octet | Playwright |
| INV-10 | `contract/examples/valide-moscow.json` importé, puis PDF | PDF enregistré, calcul partiel signalé | Playwright |
| REQ-12 | PDF de l'exemple | Chaque page se termine par le nouveau pied, sans « fichier JSON de la même date » | Vitest et Playwright |
| REQ-13 | JSON daté d'un autre jour, réimporté, puis PDF | « Prévision du <date du jour> » et `prevision-<date du jour>.pdf` | Playwright |
| REQ-14, REQ-15 | Technique Note, N = 7 saisi, puis cible « Notes 1 à 10 », puis PDF | L'écran montre la ligne 1 à 7 ; la comparaison du PDF ne la montre pas | Playwright |
| REQ-10, REQ-11 | `import { jsPDF } from 'jspdf'` dans `ui`, puis dans `export` | `npm run lint` en erreur dans les deux cas | lint |

Verify: avec `npm run preview`, coller l'exemple, saisir un historique de 300 sprints dont un à 1 point, exporter le PDF nommé « Équipe Ω » : la page 1 reste lisible, les cartes ne se chevauchent pas, l'historique est abrégé avec un renvoi, et le titre est « Équipe ? ».

## References

- retrospective — _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/epic-export-reimport-retrospective.md, sections Findings (S1, S2, S3, S7, V1 à V4) et Action items (A1, A2, A3, A4, A6)
- epic — _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/epic-export-reimport.md, Requirements E05-REQ-19 à 26
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-export-reimport/ux-epic-pdf-direction-de-programme/EXPERIENCE.md, contrat du PDF
- architecture — frontend/src/app/export/adr-pdf-dessine-par-jspdf.md ; _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md (AD-3, AD-12)

## Notes

- Decision: 2026-12-11 — story isolée dans `backlog/`, car l'epic E05 est close à la demande du PO ; elle suit l'epic E05, déjà livrée (pas de prérequis à déclarer), et passe avant l'epic E03, qui ajoute le run et le feedback aux hypothèses du PDF.
- Decision: 2026-12-11 — pied du PDF (action A3 de la rétrospective) : le texte change, l'outil n'enregistre pas de JSON avec le PDF. Choix du PO.
- Decision: 2026-12-11 — date d'un PDF tiré d'un JSON réimporté (action A3) : la date du jour seule, comme aujourd'hui ; `exportedAt` reste hors du PDF. Choix du PO.
- Decision: 2026-12-11 — ligne du N saisi (action A4) : retirée de la comparaison du PDF, gardée à l'écran, car un réimport du JSON ne la redonne pas. Choix du PO.
- Decision: 2026-12-11 — l'action A6 (compléter l'ADR d'AD-12 sur le remplacement par « ? » et les imports nus de jsPDF) se fait dans cette story, car elle décrit REQ-02 et REQ-11. Confirmé par le PO.
- Decision: 2026-12-11 — le refus d'un second export (REQ-09) ne grise pas l'entrée « PDF » ; il ignore le second clic tant que le premier export n'est pas fini. Confirmé par le PO.
- Decision: 2026-12-11 — story approuvée par le PO. Revue complète demandée à la construction (leçon L8 de la rétrospective E05).
