---
title: 'La colonne de la prévision tient entière, sans défiler'
type: bugfix
ticket: ''
created: '2026-12-09'
status: built
baseline_revision: 'fc435e77810ae41af0b39c64762c3311c682703e'
route: oneshot
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md
  - _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Après le déploiement de l'épic Gauss, le PO doit faire défiler la colonne 2 (la prévision) pour tout voir. Or seule la colonne 1 (les saisies) doit défiler : EXPERIENCE.md demande que la colonne de droite « tienne entière dans la fenêtre », et DESIGN.md qu'elle reste « sans débordement à partir de 1160 × 630 ». Mesuré sur le build de production : avec l'exemple MoSCoW, débordement de 131 px en 1160 × 630 ; en Note avec cinq lignes de comparaison, 217 px en 1160 × 630, 32 px en 1366 × 657 et 18 px en 1280 × 720. Cause : la comparaison des cibles et les cartes Monte Carlo / Gauss passent sur plusieurs lignes quand la colonne est étroite, et le graphique est déjà à sa hauteur minimale.

**Approach:** Compacter la colonne de la prévision en CSS (et au besoin le gabarit de la comparaison) pour qu'elle tienne entière de 1160 × 630 à 1920 × 1080, quelle que soit la technique, sans descendre le graphique sous sa hauteur minimale (150 px, 120 px sous 700 px de haut) ni retirer d'information. Un test Playwright garde la règle.

**Succès :** en 1160 × 630, 1280 × 630, 1366 × 657, 1280 × 720 et 1440 × 789, avec l'exemple MoSCoW et avec un backlog Note à cinq lignes de comparaison, la carte de la prévision n'a aucun débordement vertical (scrollHeight ≤ clientHeight) et le graphique garde sa hauteur minimale.

**Hors périmètre :** les fenêtres de moins de 1160 px de large ou de 630 px de haut (non prises en charge par l'UX) ; le bandeau d'erreur des lignes ignorées, état transitoire, qui peut encore faire défiler la colonne.

</frozen-after-approval>

## Implementation Notes

Voie oneshot : correction CSS de mise en page, environ 60 à 100 lignes (styles.css, éventuellement le gabarit de la comparaison) et un test Playwright.

- Cause mesurée : la comparaison (libellés « Les notes de 1 à N » et « Must + Should + Could » sur plusieurs lignes, mini-barres) et les marges de la carte ; le graphique était déjà à 120 px. 1280 × 577 (écran 1920 × 1080 affiché à 150 %) ajouté aux tailles testées, car c'est une fenêtre courante sous 630 px de haut.
- `frontend/src/styles.css` : `.comparison` devient un conteneur (`container-type: inline-size`) ; sous 440 px de large, la mini-barre disparaît et le préfixe « Les notes de » est masqué à l'écran (gardé pour les lecteurs d'écran). Cellules 4 px 5 px. Sous 700 px de haut, marges resserrées (carte, titre, indicateurs, comparaison, graphique, hypothèses) ; sous 1240 px de large, légende en 11 px. Ces deux blocs sont en fin de feuille pour primer sur les règles de base.
- `target-comparison.{ts,html}` : le libellé est séparé en `labelPrefix` (« Les notes de ») et `labelCore`.
- `frontend/e2e/mise-en-page.spec.ts` : 14 cas (7 tailles × MoSCoW et Note à cinq lignes) : aucun débordement vertical de la carte ni horizontal de la comparaison, graphique ≥ 150 px (≥ 120 px sous 700 px de haut).
- Vérification après relecture : lint, format, 152 tests Vitest, build, 72 tests Playwright sous Chromium (21 de mise en page).

## Review Triage Log

Relecture quick : 4 low corrigés, 1 low rejeté.

- low, patch — légende passée à 11 px sous 1240 px de large, hors de l'échelle de DESIGN.md (12 px pour les libellés) : remise à 12 px, seul l'écart est resserré ; la colonne tient toujours.
- low, patch — en-têtes de la comparaison à 6 px de côté contre 5 px pour les cellules : chiffres décalés de 1 px ; en-têtes passés à 4 px 5 px.
- low, patch — test sans la technique MVP alors que l'approche dit « quelle que soit la technique » : scénario MVP ajouté (7 tailles).
- low, patch — deux blocs `@media (max-height: 700px)` : la hauteur minimale de 120 px du graphique rejoint le bloc de fin de feuille.
- low, rejeté — règles de masquage du préfixe recopiées de `.visually-hidden` : une requête de conteneur ne peut pas appliquer une classe ; les factoriser demanderait plus qu'une simple correction, pour un risque de dérive faible.
- 2026-12-09 — CI de la PR 14 : sous Firefox, 1 px de débordement en 1160 × 630 avec l'exemple MoSCoW (la marge n'était que de 2 px sous Chromium). Sous 700 px de haut, marges resserrées : carte 10 px en haut et en bas, graphique 6 px, hypothèses 4 px. Pire cas sous Chromium : graphique à 128 px, soit 8 px de marge.
