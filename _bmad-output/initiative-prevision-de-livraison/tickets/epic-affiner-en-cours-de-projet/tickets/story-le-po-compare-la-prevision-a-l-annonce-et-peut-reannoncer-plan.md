---
title: "Le PO compare la prévision à l'annonce et peut réannoncer"
type: feature
ticket: '3'
created: '2026-12-16'
status: built
baseline_revision: '6ecd8b3a9933a9b50961549e004eb4d4c7a39e60'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/mockups/affinage-ecran-et-pdf.html
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E07-REQ-06, E07-REQ-11, E07-REQ-20, E07-REQ-25, E07-REQ-29, E07-REQ-30, E07-REQ-32, E07-REQ-33, E07-REQ-36, E07-REQ-37 · INV-1, INV-2, INV-5 · OKR-2

**Problem:** Pendant l'affinage, l'annonce est gardée et rejouée, mais rien ne la montre : le PO ne voit ni l'écart à l'annonce, ni ce qui l'explique, et ne peut pas repartir d'une nouvelle annonce.

**Approach:** Une fonction pure compare l'annonce à aujourd'hui ; un bandeau « Écart à l'annonce » l'affiche en tête de la colonne de prévision, qui ne défile plus. « Réannoncer… » confirme, demande l'échéance et remplace l'annonce (AD-18). « Run et feedback » et la pastille des paramètres disent ce qui a changé depuis l'annonce.

## Boundaries & Constraints

**Always:** INV-1, INV-2, INV-5. Écriture par `ForecastStore` seul (AD-11) ; seuls `reannounce` et `load` remplacent l'annonce (AD-14). Chiffres des stories 7.1 et 7.2, moteur et format v7 inchangés. Hors affinage, écran identique, pastilles d'hypothèses comprises. La comparaison est une fonction pure de `forecast-calculation`, reprise par la story 7.4.

**Never:** PDF (story 7.4) ; run et feedback observés (E09) ; Gauss ou graphique dans le bandeau (E07-OQ-3) ; bouton d'export dans la fenêtre de réannonce.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E07-REQ-29 | Tenue | P85 égal | « Annonce tenue », « sprint 8 au P85, comme annoncé » | — |
| E07-REQ-29 | Retard, avance | P85 9 ou 6, annonce 8 | « 1 sprint de retard sur l'annonce », « sprint 9 au P85 au lieu du sprint 8 » / « 2 sprints d'avance sur l'annonce » | — |
| E07-REQ-11, 20 | Deux lignes | `valide-v6-affinee.json` | Annonce du 14/11/2026 : 12, 9, 31 % ; Aujourd'hui · 0 sprint passé : 10, 8, 64 % | — |
| E07-REQ-20 | Jamais exportée | `exportedAt` nul | « non exportée · gardée le {date} » | — |
| E07-REQ-30 | Cible changée | Must de 8 points ajouté | « Cible : 120 → 128 points, +1 US depuis l'annonce » | — |
| E07-REQ-37 | Hors cible | Should 5 et feedback 3 cochées | « 8 points faits hors cible depuis l'annonce · … » ; rien après réannonce | — |
| E07-REQ-36 | Échéance passée | 11 passés, échéance 9 | « échéance passée depuis 2 sprints » à la place des chances d'aujourd'hui | — |
| E07-REQ-06 | Livrée | Toutes les US de la cible cochées | « Cible livrée au sprint {n} », « annoncée au sprint {P85} au P85, sprint {P50} au P50 » | — |
| E07-REQ-25 | Historique raccourci | 5 valeurs au lieu de 6 | Alerte à la place du bandeau | Aucun chiffre |
| INV-1 | Plafond | Un P85 à « plus de 200 » | « Retard » ou « Avance sur l'annonce » sans nombre de sprints | — |
| E07-REQ-11 | Annonce sans prévision | Saisie manquante le jour de l'annonce | « Annonce sans prévision », tirets sur sa ligne, « Réannoncer… » proposé | — |
| E07-REQ-33 | Fenêtre | Échéance 9, 3 passés | Champ à 6, focalisé, « soit le sprint 9 de l'annonce du {date} » ; + → « sprint 10 » ; Échap ou Annuler : rien ne change, focus sur « Réannoncer… » | Hors de 2 à 20 : raison, confirmation refusée |
| E07-REQ-32 | Réannoncer | Confirmer 7 | Échéance 7, 0 sprint passé, « Annonce tenue », date du jour | — |
| E07-REQ-32 | Équipe passée | Changement au sprint 2, 3 passés | `changeSprint` −1, « déjà passé depuis 2 sprints », champ désactivé | — |
| INV-5 | Réglage modifié | Run 10 → 40 % au lieu de 30 %, ou feedback 2 au lieu de 1 | Rappel « modifié depuis l'annonce (était …) » ; pastille « Paramètres modifiés : run » | — |
| UX | Sans défilement | 1920 × 1080 à 1160 × 630, quatre états | Colonne de prévision entière, graphique ≥ 120 px, colonne de gauche qui défile seule | — |

</frozen-after-approval>

## Code Map

- `frontend/src/app/forecast/forecast-calculation.ts` -- `refinementOf`, `summarizeTarget`, `forecastResultOf`, `buildResult` ; y ajouter la comparaison.
- `frontend/src/app/forecast/forecast.service.ts` -- `announcementResult` (déjà calculé, pas affiché), `shortHistory`.
- `frontend/src/app/forecast/forecast-store.ts` -- `setTeam` (composition jamais dans le passé), `keptAnnouncement`, `update`.
- `frontend/src/app/ui/forecast-panel/` -- états `result`, `shortHistory`, `delivered` ; pastilles `hypotheses`.
- `frontend/src/app/ui/app-header/` -- pastille `parameters-state`, modèle de la fenêtre de confirmation.
- `frontend/src/app/ui/velocity-card/` -- `hazardsSummary`.
- `frontend/src/styles.css` -- `.layout`, `.forecast-column`, `@media (max-height: 700px)`.
- `frontend/e2e/mise-en-page.spec.ts`, `affinage*.spec.ts` -- contrôles à prolonger.

## Tasks & Acceptance

**Execution:**
- [x] `forecast-calculation.ts`, `forecast.service.ts` -- `compareToAnnouncement`, `changedHazardsOf` et leurs signaux.
- [x] `forecast-store.ts` -- `reannounce(deadline)` ; `setTeam` après un changement devenu nul ou négatif.
- [x] `ui/format.ts` -- textes de l'écart, partagés avec la story 7.4.
- [x] `ui/announcement-gap/` -- bandeau et fenêtre « Réannoncer la prévision ? ».
- [x] `ui/forecast-panel/`, `ui/app-header/`, `ui/velocity-card/`, `app.*`, `styles.css` -- pose du bandeau, pastilles masquées, mentions « modifié », colonne fixe.
- [x] Tests Vitest et `e2e/annonce.spec.ts` (mise en page pendant l'affinage comprise) -- lignes de la matrice.

**Acceptance Criteria:**
- E07-REQ-11: WHEN une saisie change l'écart, the system shall annoncer le nouvel écart une seule fois, poliment.
- UX: WHEN la première marque crée l'annonce, the system shall garder la ligne cochée à sa place à l'écran.

## Implementation Notes

- Pas d'arrêt pour relecture du plan : le PO l'a demandée pour les stories 1 et 2 seulement (mémoire de l'epic, 2026-12-15).
- Construit dans la session, sans sous-agent : le contexte y était déjà chargé. Relecture par un sous-agent neuf.

## Plan Change Log

## Review Triage Log

| Constat | Verdict | Suite et preuve |
|---|---|---|
| Livrée et sans prévision : détail masqué sous 700 px | medium | patch : `gap-detail-only` garde le détail quand la ligne compacte n'a pas de chiffres ; test e2e. |
| Rappel d'INV-2 masqué sous 700 px | medium | patch : la carte Gauss le garde à toute hauteur ; contrôlé aux cinq tailles. |
| Hors cible : total soustrait sans rapprochement | medium | patch : US rapprochées par leur titre ; test Vitest. |
| « non exportée » après un export dans la même session | medium | patch : `ForecastStore.markExported` note la date, que toute modification efface. Change un choix de la story 5.1 (brouillon sans date d'export), dont le test est adapté. |
| Échéance proposée depuis le curseur | medium | patch : échéance de l'annonce, comme le disent le ticket et l'UX. |
| Cible livrée annoncée deux fois | low | patch : `role="status"` retiré de l'encart pendant l'affinage. |
| Repli en une colonne sous 1100 px perdu | low | patch : colonnes de l'affinage limitées à plus de 1100 px. |
| Marges du bandeau sans effet sous 700 px | low | patch : sélecteur corrigé. |
| `mise-en-page.spec.ts` inchangé | low | patch : le plan dit où sont les contrôles (`annonce.spec.ts`). |
| Annonce sans prévision non testée à l'écran | low | patch : test e2e. |
| Commentaire de `runGauge` périmé | low | patch : commentaire corrigé. |
| `angular.json` modifié | false | Hors de la story et du commit. |

## Design Notes

- **Chances d'aujourd'hui dans le bandeau :** lues à l'échéance de l'annonce, même si le PO a déplacé le curseur d'échéance ; sinon les deux lignes ne se comparent pas. Les cartes gardent l'échéance en cours.
- **Échéance proposée :** celle de l'annonce moins les sprints passés (E07-REQ-33, UX), ramenée entre 2 et 20, même si le curseur a bougé.
- **Hors cible :** points des US cochées hors de la cible d'aujourd'hui et pas encore cochées dans l'annonce. Les US n'ont pas d'identifiant : le titre les rapproche. Une US déjà réalisée puis renommée compte donc comme faite depuis.
- **Équipe inchangée à la réannonce :** le sprint du changement, sans effet, reste à 1 au moins.
- **Cible livrée sans sprint ajouté :** « Cible livrée », sans « au sprint 0 ».
- **Prévision incomplète** (cible vide, saisie manquante) : pas de bandeau, l'encart dit ce qui manque.
- **Rappel d'INV-2 :** les pastilles masquées emportent « Gauss : sans run, feedback ni équipe » ; la carte Gauss le porte pendant l'affinage, comme la maquette.

## Verification

**Commands:**
- `cd frontend; npm run lint; npm run format:check; npm test` -- expected: succès.
- `cd frontend; npm run build; npx playwright test` -- expected: tout vert.
