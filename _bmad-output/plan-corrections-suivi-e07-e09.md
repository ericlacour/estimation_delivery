---
title: 'Corrections du suivi (rétrospectives E07 et E09), aide « Pendant le suivi » en bas'
type: bugfix
ticket: ''
created: '2026-12-17'
status: built
baseline_revision: '199f40753d6ffdf3dc1904348bfc389f17bdc79d'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/epic-affiner-en-cours-de-projet-retrospective.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-run-et-feedback-observes/epic-run-et-feedback-observes-retrospective.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** actions 1 à 3 de la rétrospective E07, 1 et 2 de la rétrospective E09 · E07-REQ-06, 12, 20, 25, 36 · E09-REQ-06, 09, 19, 22 · INV-11

**Problem:** Le suivi perd des données (marques du backlog, noms et parts de run des sprints) et affiche des informations fausses, surtout en page 2 du PDF. L'aide « Pendant le suivi » passe avant l'explication des méthodes.

**Approach:** Corriger chaque défaut des deux rétrospectives, sans changer le format v9, et descendre la section de l'aide tout en bas. Approuvé par le PO le 2026-12-17 (« Oui corrige les », après la liste des défauts et la proposition sur le remplacement du backlog).

## Boundaries & Constraints

**Always:** format Prévision v9 inchangé ; règles de calcul des prévisions inchangées (INV-2, INV-3, INV-7) ; aucune saisie perdue ou ignorée sans le dire (INV-11).

**Never:** découpage de `velocity-card` ou de `forecast-calculation` ; cas reportés (titres en double hors cible, US de feedback des fichiers v6 à v8) ; sprint de livraison enregistré dans le format.

## I/O & Edge-Case Matrix

| ID | Scénario | Entrée / état | Résultat attendu |
|----|----------|---------------|------------------|
| E09-1 | Historique qui glisse | `20;22;24;26` → `22;24;26;28` | Les trois sprints gardés gardent nom et part de run |
| E09-2 | Part de run vidée après une réannonce | Sprint fini depuis la première annonce | Le champ reste |
| E09-3 | PDF sans US de feedback cochée | Part de run saisie, aucune coche | « observé : aucune US valide cochée » |
| E09-4 | Part de run refusée | Run 6, vélocité 5 | Listée dans « Saisies ignorées » du PDF |
| E09-5 | Écart d'un demi-pas | 12,5 % observé, 10 % estimé | +5 %, comme 2,5 % et 0 % |
| E09-6 | US de feedback | Sprint sans livraison retiré | Rang borné ; libellé « depuis la première annonce » |
| E09-7 | US cochée mais invalide | Points « 8? » | L'écran dit qu'elle est ignorée |
| E07-1 | Page 2 du PDF pendant le suivi | Échéance passée | Points restants, « sprint N », « échéance passée depuis… », US réalisées marquées |
| E07-2 | Sprint ajouté après la livraison | Cible livrée | « Cible livrée », sans numéro de sprint |
| E07-5 | « Remplacer le backlog » | US suivies | Marques reprises par le titre ; confirmation si certaines seraient perdues |
| E07-6 | Sprint d'avant l'annonce retiré et sprint ajouté | Même longueur | Message sous l'historique ; pas pour une valeur corrigée |
| E07-7 | Nom de sprint changé après l'export | `exportedAt` présent | La date d'export reste |
| E07-8 | Vélocité de l'annonce corrigée | « 2O » → « 20 » | Pas de « dont 1 depuis l'annonce » |
| E07-10 | Échéance déplacée | Toutes les simulations avant l'échéance | « 100 % » |
| E07-11 | Aide, cible livrée | Aucun chiffre | « la cible est livrée » |
| E07-12 | Comparaison, cible livrée | Lecteur d'écran | « cible livrée » |
| AIDE | Aide ouverte | Les deux onglets | « Pendant le suivi » est le dernier bloc |

</frozen-after-approval>

## Implementation Notes

- Point d'arrêt du plan non marqué : le PO avait déjà validé le périmètre et les propositions.
- Codé directement, sans sous-agent de réalisation : le contexte de la rétrospective était chargé.

## Plan Change Log

## Review Triage Log

| Remarque (lentille quick) | Verdict | Suite |
|---|---|---|
| Historique qui glisse avec des vélocités égales : nom et run au mauvais sprint | high | corrigé : valeurs communes lues depuis la fin |
| Fausse alerte « sprints d'avant l'annonce » après une correction | medium | corrigé : seuls les premiers sprints sont comparés |
| Confirmation du remplacement périmée si le backlog change entre deux clics | medium | corrigé : relue à chaque clic |
| US vidée et cochée « vient du feedback » dite « à corriger » | low | corrigé : US vide écartée |
| Règle de la date d'export non reportée dans les documents | medium | corrigé : schéma (description), architecture, epic, PRD |
| Tests demandés par les rétrospectives absents | medium | ajoutés |

## Design Notes

- **Alignement des historiques :** une seule fonction `alignVelocityEntries` (plus longue sous-suite commune, rang gardé à égalité) sert aux noms des sprints et au message « l'historique d'avant l'annonce a changé ».
- **Marques d'une US qui n'est pas dans le collage :** confirmation dans la zone de collage, au second clic. Pas de nouvelle fenêtre.
- **« Cible livrée » sans numéro :** le sprint de livraison n'est pas enregistré, et l'ordre « cocher » / « ajouter le sprint » ne le donne pas sûrement. Le nombre de sprints passés reste affiché à côté.

## Verification

**Commands:**
- `cd frontend; npm run lint; npm run format:check; npm test` -- expected: succès. Le 2026-12-17, seuls un ou deux tests de durée (1 500 ms) dépassent par moments sur ce poste ; ils dépassent aussi sur le code d'avant.
- `cd frontend; npm run build; npx playwright test` -- expected: tout vert.
