# Travail reporté

- source_plan: `_bmad-output/plan-e01-retro-corrections-a1-a3.md`
  summary: (fait le 2026-12-09, action A4) Noter dans le tableau des modules de l'architecture que `model` porte aussi les règles d'affichage partagées par `ui` et `charts` (`model/display-format.ts`).
  evidence: La ligne `model` du spine (« Types de la Prévision, valeurs par défaut, format JSON et conversions de versions ») ne le dit pas ; à faire avec l'action A4 de la rétrospective E01.
- source_plan: `_bmad-output/plan-e01-retro-corrections-a1-a3.md`
  summary: (fait le 2026-12-10, action A4 de la rétrospective E02) Dans l'histogramme, étiqueter la dernière barre « plus de 200 » au plafond et retirer la barre vide qui la suit.
  evidence: `charts/histogram-chart/histogram-chart.ts` (`toChartData`) étiquette chaque barre par `formatSprintNumber(n, cappedTrials)` (« plus de 200 » au plafond quand des tirages s'y sont arrêtés) et borne l'axe par `Math.min(cap, …)`, sans barre après le plafond ; test « met toute la queue au plafond, étiqueté « plus de 200 », sans barre après » de `histogram-chart.spec.ts`.
- source_plan: none
  summary: Construire et démarrer l'image OpenShift (`deploy/Dockerfile`) dans la CI, sous un UID arbitraire, et vérifier qu'elle sert le site (reste de l'action A7 de la rétrospective E01).
  evidence: Reporté par l'utilisateur le 2026-12-09 jusqu'à ce que le passage à OpenShift soit planifié ; le `docker build` complet n'a jamais tourné (proxy du bac à sable, démon Docker absent).
- source_plan: `_bmad-output/plan-ad11-decoupage-forecast.md`
  summary: (fait le 2026-12-10, même PR que le découpage) AGENTS.md disait encore « Modifier la Prévision uniquement par le service `forecast` » alors qu'AD-11 réserve l'écriture à `ForecastStore`.
  evidence: AGENTS.md, section « Conventions that differ from defaults » ; spine 1.2.0, AD-11 ; `ForecastService` n'a plus aucune méthode depuis le découpage.
- source_plan: `_bmad-output/backlog/story-le-pdf-reste-lisible-dans-les-cas-limites-plan.md`
  summary: Quand E03 ou E04 rendront des paramètres modifiables, décider où va le surplus de l'encadré des hypothèses : aujourd'hui, des paramètres plus hauts que le cadre sont coupés par « ... » (INV-5), et les hypothèses disparaissent sans marque si la place restante fait moins d'une ligne (INV-6).
  evidence: `drawHypotheses` et `cutBlocks` dans `frontend/src/app/export/forecast-pdf.ts` ; inatteignable tant que `modifiedParameters` est vide (revue du 2026-12-11, constat n° 1).
- source_plan: `_bmad-output/initiative-prevision-de-livraison/tickets/epic-run-et-sprint-reviews/tickets/story-le-po-ajoute-le-run-et-le-feedback-a-sa-prevision-plan.md`
  summary: Mettre à jour E03-REQ-27 dans l'epic « Run et sprint reviews » et dans la story 3.1 avec les deux seuils décidés par le PO (500 ms avec run 20 → 40 % et feedback 2, 1 500 ms curseurs au maximum).
  evidence: L'epic (ligne 72) et la story disent encore 500 ms sans exception, alors que la CI applique les deux seuils depuis la décision du PO du 2026-12-11 ; le build ne modifie pas les tickets.
- source_plan: `_bmad-output/initiative-prevision-de-livraison/tickets/epic-run-et-sprint-reviews/tickets/story-le-po-voit-ce-que-le-run-et-le-feedback-ajoutent-plan.md`
  summary: Mettre à jour le tableau de vérification du ticket de la story 3.2 (E03-REQ-17) avec la phrase « ils se renforcent », choisie par le PO le 2026-12-12.
  evidence: Le ticket nomme encore « le run et le feedback se renforcent » ; rétablie, cette phrase fait défiler la prévision de 11 px à 1160 × 630 (e2e/mise-en-page.spec.ts). Le plan figé est déjà à jour.
- source_plan: `_bmad-output/initiative-prevision-de-livraison/tickets/epic-retours-du-po/tickets/story-les-chances-s-accordent-au-p85-et-une-us-peut-valoir-0-point-plan.md`
  summary: Le test Playwright E03-REQ-25 (`frontend/e2e/run-feedback.spec.ts:306`, et ceux des lignes 122 et 196) échoue par intermittence sous charge.
  evidence: Il lit les chiffres avant que les curseurs du run et du feedback aient fini de recalculer ; échecs vus pendant les stories 8.1 et 8.2, y compris sur `baseline_revision` sans leurs changements, et passages sur relance ciblée. Correctif : attendre la fin du recalcul avant de lire.
- source_plan: `_bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/tickets/story-le-po-ajoute-les-sprints-finis-et-la-prevision-se-compte-depuis-l-annonce-plan.md`
  summary: Pendant l'affinage, le PDF écrit les P85 et l'échéance décalés comme des durées (« 85 % de chances en 14 sprints ») et n'affiche pas « échéance passée depuis {n} sprints » (`frontend/src/app/ui/export-pdf/forecast-report.ts`).
  evidence: Depuis la story 7.2, le Résultat est compté depuis l'annonce ; `forecast-report.ts` garde les libellés d'avant E07. Le ticket 7.2 exclut le PDF ; la story 7.4 le reprend.
- source_plan: `_bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/tickets/story-le-po-ajoute-les-sprints-finis-et-la-prevision-se-compte-depuis-l-annonce-plan.md`
  summary: La limite d'AD-19 (équipe déjà changée, sprints ajoutés non corrigés) manque aux hypothèses du PDF et à l'infobulle de la pastille d'équipe.
  evidence: La story 7.2 la dit sous le rappel de l'équipe et dans l'aide ; AD-19 la demande aussi dans les hypothèses de l'écran et du PDF (stories 7.3 et 7.4).
