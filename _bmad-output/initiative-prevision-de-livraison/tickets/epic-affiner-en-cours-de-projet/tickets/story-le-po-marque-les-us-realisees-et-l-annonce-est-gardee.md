---
id: 1
type: story
title: "Le PO marque les US réalisées et l'annonce est gardée"
parent: epic-affiner-en-cours-de-projet
covers: [E07-REQ-01, E07-REQ-02, E07-REQ-03, E07-REQ-04, E07-REQ-05, E07-REQ-06, E07-REQ-10, E07-REQ-14, E07-REQ-15, E07-REQ-16, E07-REQ-17, E07-REQ-18, E07-REQ-22, E07-REQ-23, E07-REQ-24, E07-REQ-27, E07-REQ-31, E07-REQ-34, E07-REQ-38, E07-REQ-39]
okrs: [OKR-5]
invariants: [INV-1, INV-5, INV-7, INV-8, INV-9, INV-10]
context: [_bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/mockups/affinage-ecran-et-pdf.html, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md, _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/EXPERIENCE.md, _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md, contract/forecast.schema.json, contract/adr-format-v5-equipe.md]
after: [epic-export-reimport]
refined: true
hitl: false
risk: high
---

# Le PO marque les US réalisées et l'annonce est gardée

## Description

Depuis un JSON réimporté, le PO coche et décoche les US réalisées ; l'outil garde l'annonce entière et recalcule la prévision sur le reste à faire, run recalé. Le JSON v6 fait l'aller-retour avec l'annonce, et un JSON v5 s'ouvre converti. Cette story pose le format Prévision v6 dont les trois suivantes dépendent.

## Requirements

Garder l'annonce (AD-13, AD-14)
- **E07-REQ-01 — Copie au premier marquage :** WHEN le PO coche la première US d'une Prévision sans annonce, l'outil doit garder une copie entière de cette Prévision comme annonce, avant d'appliquer la marque.
- **E07-REQ-02 — Annonce rejouable :** L'outil doit calculer le Résultat de l'annonce à partir de ses seules saisies, de sa graine et de ses paramètres.
- **E07-REQ-03 — Annonce figée :** WHILE une Prévision a une annonce, l'outil doit laisser les saisies de l'annonce inchangées, quelle que soit la saisie du PO.
- **E07-REQ-31 — Annonce gardée au réimport :** WHEN le PO réimporte un JSON qui contient une annonce, l'outil doit garder cette annonce sans la remplacer au marquage suivant.
- **E07-REQ-24 — Date d'export effacée :** WHEN le PO change pour la première fois une Prévision réimportée, l'outil doit effacer la date d'export de la Prévision en cours.
- **E07-REQ-24 — Date de l'annonce gardée :** WHEN l'outil efface la date d'export de la Prévision en cours, il doit garder la date d'export de l'annonce.

Marquer le réalisé
- **E07-REQ-04 — Case « réalisée » :** L'outil doit afficher une case « réalisée » en première colonne de chaque ligne du backlog, libellée « US {n} réalisée ».
- **E07-REQ-04 — Ligne barrée :** WHEN le PO coche une US, l'outil doit afficher sa ligne barrée et estompée, à sa place dans le tableau.
- **E07-REQ-04 — Marque tenue à la ligne :** WHEN le PO change de technique de priorisation, l'outil doit garder cochées les lignes cochées.
- **E07-REQ-05 — Reste à faire :** WHEN le PO coche une US de la cible, l'outil doit retirer tous ses points du reste à faire de la cible.
- **E07-REQ-05 — US hors cible cochée :** WHEN le PO coche une US hors de la cible, l'outil doit garder la marque sans changer la cible ni son reste à faire.
- **E07-REQ-34 — Démarquer :** WHEN le PO décoche une US, l'outil doit rendre à la ligne son aspect d'avant et ses points au reste à faire.
- **E07-REQ-06 — Cible livrée :** IF toutes les US de la cible sont cochées, THEN l'outil doit afficher « Cible livrée » dans le résumé de la cible.
- **E07-REQ-06 — Pas de prévision :** IF toutes les US de la cible sont cochées, THEN l'outil doit afficher « cible livrée » à la place des cartes de méthode et du graphique.
- **E07-REQ-05 — Résumé de la cible :** WHILE une Prévision a une annonce, le résumé de la cible doit afficher les points restants, le total, les US réalisées et leurs points.
- **E07-REQ-05 — Liste repliée :** WHILE la liste des US est repliée pendant l'affinage, l'outil doit afficher à côté du bouton les US, les US réalisées avec leurs points, et les points restants de la cible.
- **E07-REQ-18 — Backlog modifiable :** WHILE une Prévision a une annonce, l'outil doit accepter l'ajout, le collage, la modification et la suppression d'US et le choix d'une autre cible.
- **E07-REQ-18 — US ajoutée non cochée :** WHEN le PO ajoute ou colle une US, l'outil doit la créer non cochée.

Calculer sur le reste à faire
- **E07-REQ-10 — Nouvelle prévision :** WHEN le PO coche ou décoche une US, l'outil doit recalculer la prévision Monte Carlo et Gauss sur le reste à faire de la cible.
- **E07-REQ-27 — Run recalé :** WHILE des US de la cible sont cochées, l'outil doit faire partir le run de l'avancement atteint par les points réalisés (AD-16).
- **E07-REQ-27 — Rappel du run recalé :** WHILE le run est recalé, le rappel replié de « Run et feedback » doit afficher l'avancement de départ en pourcentage.
- **E07-REQ-38 — Feedback sur le reste à faire :** L'outil doit exclure les US cochées du compte des US valides qui règle la part de feedback de la cible.

Exporter, réimporter, convertir
- **E07-REQ-15 — Annonce dans le JSON :** L'export JSON doit contenir l'annonce entière, saisies, graine et paramètres, dans un fichier `schemaVersion` 6.
- **E07-REQ-15 — Marques dans le JSON :** L'export JSON doit contenir la marque « réalisée » de chaque US.
- **E07-REQ-14 — Réimport à l'identique :** WHEN le PO réimporte un JSON v6 affiné, l'outil doit redonner les saisies, les marques et les P50, P85 et chances des deux prévisions.
- **E07-REQ-16 — Ancien fichier :** WHEN le PO importe un JSON v1 à v5, l'outil doit l'ouvrir sans annonce, sans US cochée et sans message de plus.
- **E07-REQ-16 — Chiffres inchangés :** WHEN l'outil convertit un JSON v5 en v6, il doit redonner les mêmes P50, P85 et chances qu'avant la conversion.
- **E07-REQ-17 — Annonce abîmée :** IF l'annonce d'un JSON est invalide, THEN l'outil doit refuser tout le fichier et afficher la raison.
- **E07-REQ-17 — Annonce imbriquée :** IF l'annonce d'un JSON contient elle-même une annonce, THEN l'outil doit refuser tout le fichier et afficher la raison.
- **E07-REQ-23 — Brouillon :** WHEN le PO recharge la page en cours d'affinage, l'outil doit restituer l'annonce et les marques avec le brouillon local.
- **E07-REQ-22 — Paramètres de l'annonce signalés :** IF un paramètre du modèle de l'annonce diffère de sa valeur par défaut, THEN la pastille d'état des paramètres doit le signaler.
- **E07-REQ-22 — Paramètres de l'annonce dans le JSON :** L'export JSON doit contenir les paramètres de l'annonce, même égaux aux valeurs par défaut.

Performance
- **E07-REQ-39 (OKR-5) — Temps de réponse :** La CI doit échouer si le meilleur de cinq calculs d'une Prévision affinée, annonce et prévision en cours comprises, dépasse 500 ms.

## Invariants & Boundaries

- Binding invariants: `INV-1` (jamais une date sans probabilité), `INV-5` (paramètre modifié signalé), `INV-7` (prévision rejouable), `INV-8` (aller-retour sans perte), `INV-9` (format versionné), `INV-10` (conversion des anciennes versions)
- Must not change: le moteur Monte Carlo et Gauss (AD-16 : run recalé par l'appelant) ; les chiffres d'une Prévision sans annonce ; les schémas figés v1 à v4.
- Format v6 tel que l'arch-epic le décrit : `done` sur chaque US, `sprintsWithoutDelivery` et `announcement` à la racine, la v5 figée dans un schéma à part, une date de copie dans `announcement`, écrite le jour où l'annonce est gardée (décision du PO du 2026-12-15), `team.changeSprint` élargi de −200 à 12 (AD-17, AD-18 : valeur ≤ 0 après une réannonce), les trois exemples nommés ajoutés à `contract/examples/`, l'ADR du format v6 écrit. `valide-v6-affinee.json` sert de fichier de test aux stories suivantes : ses P50, P85 et chances, à l'annonce et aujourd'hui, sont notés dans l'ADR. `sprintsWithoutDelivery` existe dès cette story, à 0 ; la story 7.2 s'en sert.
- La copie de l'annonce et chaque mutation passent par `ForecastStore` seul (AD-11, AD-14).
- Hors story : sprints finis, sprints passés, unité « sprints depuis l'annonce » et échéance de l'annonce (story 7.2) ; bandeau « Depuis l'annonce », écart de cible, travail hors cible, « Réannoncer », mention « modifié depuis l'annonce » (story 7.3) ; PDF (story 7.4). Tant que 7.2 n'est pas livrée, rien ne compte de sprint passé : une annonce n'a pas d'autre effet que le reste à faire.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-01 | Prévision sans annonce, cocher une US | Annonce = copie d'avant la marque, US non cochée dans l'annonce | Vitest (store) |
| E07-REQ-01 | Prévision avec annonce, cocher une autre US | Annonce inchangée | Vitest (store) |
| E07-REQ-31 | Réimporter `valide-v6-affinee.json`, cocher une US | Annonce identique à celle du fichier | Vitest (store) |
| Format v6 | Brouillon jamais exporté, cocher une US | Annonce avec une date d'export vide et la date de copie du jour | Vitest (store) |
| Format v6 | JSON v6 avec `team.changeSprint` à −1, puis à −201 | Le premier est accepté ; le second refusé avec la raison | Vitest |
| E07-REQ-02, 03 | Changer cible, run et backlog après l'annonce | Résultat de l'annonce inchangé au chiffre près | Vitest |
| E07-REQ-24 | JSON exporté réimporté, cocher une US | Date d'export de la Prévision en cours vide ; celle de l'annonce gardée | Vitest (store) |
| E07-REQ-04 | Cocher l'US 5 | Case « US 5 réalisée » cochée ; ligne barrée, estompée, à sa place | Playwright |
| E07-REQ-04 | Cocher une US, passer de MoSCoW à Prio Jira | La même ligne reste cochée | Playwright |
| E07-REQ-05, 34 | Cible Must de 120 points, cocher 34 points puis décocher une US de 8 | 86 puis 94 points restants | Vitest + Playwright |
| E07-REQ-05 | Cible Must, cocher une Should de 5 points | Ligne barrée ; cible, réalisé de la cible et reste à faire inchangés | Vitest + Playwright |
| E07-REQ-06 | Cocher toutes les US de la cible | « Cible livrée » au résumé ; ni cartes de méthode ni graphique | Playwright |
| E07-REQ-05 | Replier la liste des US pendant l'affinage | Rappel « {n} US · {k} réalisées ({p} points) · {r} points restants dans la cible » | Playwright |
| E07-REQ-18 | Ajouter puis coller une US pendant l'affinage | Lignes créées non cochées ; reste à faire augmenté si elles sont dans la cible | Playwright |
| E07-REQ-10 | Cocher une US de la cible | P50 et P85 Monte Carlo et Gauss recalculés sur le reste à faire | Vitest |
| E07-REQ-27 | Exemple du PRD : 34 points cochés sur 120, run 10 % → 30 % | Run de départ passé au moteur : 10 % + 20 % × 34/120 ; rappel « recalé à 28 % d'avancement » | Vitest + Playwright |
| E07-REQ-27 | Aucune US cochée | Run passé au moteur identique à celui d'E03 | Vitest |
| E07-REQ-38 | Feedback réglé ; cible de 6 US valides sur 10, dont 2 cochées | Part de feedback calculée sur 4 US de la cible et 8 US valides au total, US cochées exclues | Vitest |
| E07-REQ-15, 14 | Affiner, exporter le JSON, réimporter dans un autre onglet | JSON téléchargé en `schemaVersion` 6 avec l'annonce entière ; marques et prévision en cours identiques à l'écran | Playwright |
| E07-REQ-14 | Même aller-retour, Résultat de l'annonce | P50, P85 et chances de l'annonce identiques au chiffre près | Vitest |
| E07-REQ-16 | Importer `valide-v5-equipe.json` puis un JSON v2 | Ouverts sans annonce ni US cochée, sans message ; mêmes chiffres qu'avant E07 | Vitest + Playwright |
| E07-REQ-17 | Importer `invalide-v6-annonce-abimee.json`, puis `invalide-v6-annonce-imbriquee.json` | Fichier refusé, raison affichée ; Prévision en cours inchangée | Vitest + Playwright |
| E07-REQ-23 | Affiner, recharger la page | Marques et prévision en cours restituées | Playwright |
| E07-REQ-23 | Brouillon d'une Prévision affinée relu | Annonce identique à celle d'avant le rechargement | Vitest |
| E07-REQ-22 | Annonce dont un paramètre du modèle diffère de sa valeur par défaut | Pastille d'état des paramètres qui le signale ; paramètre présent dans le JSON | Vitest + Playwright |
| E07-REQ-39 | Meilleur de cinq calculs, technique Note, cinq cibles, run et feedback réglés, annonce présente | ≤ 500 ms | Vitest (perf) |

Verify: Avec `npm run preview`, importer `contract/examples/valide-v5-equipe.json`, cocher deux US de la cible : elles restent barrées, les points restants baissent, la prévision change ; exporter le JSON, recharger la page, le réimporter : marques, annonce et chiffres reviennent à l'identique.

## References

- parent — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/epic-affiner-en-cours-de-projet.md, section Requirements
- architecture — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet/arch-epic-affiner-en-cours-de-projet.md (AD-13, AD-14, AD-16 ; Data schema and migrations ; Story seam contracts)
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md#component-patterns (colonne « réalisée » du tableau du backlog, résumé de la cible)
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/EXPERIENCE.md#state-patterns
- design — _bmad-output/initiative-prevision-de-livraison/tickets/epic-affiner-en-cours-de-projet/ux-epic-affiner-en-cours-de-projet/mockups/affinage-ecran-et-pdf.html
- design — _bmad-output/initiative-prevision-de-livraison/ux-system-prevision-de-livraison/DESIGN.md
- architecture — _bmad-output/initiative-prevision-de-livraison/arch-spine-prevision-de-livraison/arch-spine-prevision-de-livraison.md (AD-1, AD-2, AD-4, AD-5, AD-6, AD-11)
- contract — contract/forecast.schema.json

## Notes

- Decision: 2026-12-15 — une US cochée hors de la cible ne change pas la cible ; ses points comptent dans la vélocité du sprint, et le bandeau de la story 7.3 les affiche (E07-REQ-37). Les US cochées sortent du compte qui règle la part de feedback (E07-REQ-38). Choix du PO, voir les Notes de l'epic.
- Assumption: après une modification de la cible pendant l'affinage, l'écart de cible n'est pas encore affiché (story 7.3) ; seul le reste à faire change.
- Risque élevé : le format v6 touche chaque JSON et chaque brouillon. Check au-delà des critères : ouvrir chaque exemple valide de `contract/examples/` (v1 à v5) avant et après la story, et comparer P50, P85 et chances au chiffre près.
