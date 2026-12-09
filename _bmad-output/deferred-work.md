# Travail reporté

- source_plan: `_bmad-output/plan-e01-retro-corrections-a1-a3.md`
  summary: (fait le 2026-12-09, action A4) Noter dans le tableau des modules de l'architecture que `model` porte aussi les règles d'affichage partagées par `ui` et `charts` (`model/display-format.ts`).
  evidence: La ligne `model` du spine (« Types de la Prévision, valeurs par défaut, format JSON et conversions de versions ») ne le dit pas ; à faire avec l'action A4 de la rétrospective E01.
- source_plan: `_bmad-output/plan-e01-retro-corrections-a1-a3.md`
  summary: Dans l'histogramme, étiqueter la dernière barre « plus de 200 » au plafond et retirer la barre vide qui la suit.
  evidence: `charts/histogram-chart/histogram-chart.ts` (`toChartData`) étiquette les barres `String(n)` et ajoute `last + 1` ; antérieur à la correction, l'infobulle et le texte de remplacement disent déjà « plus de 200 sprints ».
