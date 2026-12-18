import { expect, test } from '@playwright/test';
import {
  backlogRows,
  loadExample,
  openSettings,
  openTracking,
  pasteBacklog,
  setDeadline,
  textOf,
  typeHistory,
} from './helpers';
import { importText, markDone, refinedFile } from './refined-helpers';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await openSettings(page);
});

test('E01-REQ-28 : l’aide explique Monte Carlo avec les chiffres en cours', async ({ page }) => {
  await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
  await expect(backlogRows(page)).toHaveCount(18);
  const helpButton = page.getByRole('button', { name: 'Comment ça marche ?' });
  await helpButton.click();
  const dialog = page.getByTestId('help-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('(10 sprints, 28,6 points en moyenne)');
  await expect(dialog.locator('.future')).toHaveCount(3);
  const steps = await textOf(dialog.getByTestId('help-steps'));
  expect(steps).toContain('livrer la cible (128 points)');
  expect(steps).toContain('10 000 fois');
  expect(steps).toContain('83 % des futurs livrent en 5 sprints');
  await expect(dialog).toContainText(
    'Une chance sur deux de livrer à ce sprint ou avant. Ici, en Monte Carlo : 5 sprints.',
  );
  await expect(dialog).toContainText('Ici, en Monte Carlo : 6 sprints.');
  expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(helpButton).toBeFocused();
});

test('E02-REQ-14 : la colonne Gauss explique la loi de Gauss avec les chiffres en cours', async ({
  page,
}) => {
  await loadExample(page);
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  const gauss = page.getByTestId('help-dialog').getByTestId('help-gauss');
  await expect(gauss).toContainText('Loi de Gauss');
  const steps = await textOf(gauss.getByTestId('help-gauss-steps'));
  expect(steps).toContain("la moyenne (28,6 points) et l'écart-type (7,6) des 10 sprints passés");
  expect(steps).toContain('points livrés en 5 sprints');
  expect(steps).toContain('donne la probabilité : 81 %');
  expect(await textOf(gauss.getByTestId('help-gauss-figures'))).toBe(
    'P50 : 5 sprints · P85 : 6 sprints',
  );
  const bell = gauss.getByTestId('help-bell');
  await expect(bell).toBeVisible();
  await expect(bell).toHaveAttribute('role', 'img');
  const alt = (await bell.getAttribute('aria-label'))!.replace(/\s+/g, ' ');
  expect(alt).toContain('points livrés en 5 sprints');
  expect(alt).toContain('cible (128 points) vaut 81 %');
  await expect(gauss).toContainText(
    "elle suppose des sprints réguliers autour de la moyenne, et ne verra jamais le run, le feedback ni les changements d'équipe",
  );
  // Filet Cavalier, aucun bleu.
  const filet = await gauss.evaluate((el) => getComputedStyle(el, '::before').backgroundColor);
  expect(filet).toBe('rgb(130, 7, 42)');
});

test('E02-REQ-15 : le bas de l’aide explique l’écart entre les deux méthodes', async ({ page }) => {
  await loadExample(page);
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  const why = page.getByTestId('help-dialog').getByTestId('help-why');
  const text = await textOf(why);
  expect(text).toContain('Les deux méthodes partent du même historique.');
  expect(text).toContain('Monte Carlo rejoue les vraies vélocités, avec leurs creux et leurs pics');
  expect(text).toContain('symétrique autour de la moyenne');
  expect(text).toContain("Avec un historique court ou irrégulier, elles peuvent s'écarter.");
  expect(text).toContain('Ici : 83 % en Monte Carlo, 81 % par Gauss, en 5 sprints.');
  // L'écart ne vient que de la forme de l'historique : run, feedback et équipe ne sont pas
  // modélisés avant E03 et E04, l'explication ne les cite pas.
  // `\b` ne connaît que l'ASCII : il ne verrait pas « équipe ». Bornes de lettres Unicode.
  expect(text).not.toMatch(/(?<!\p{L})(run|feedback|équipe)(?!\p{L})/iu);
  // En bas de l'aide, sous les deux colonnes.
  const below = await page.getByTestId('help-dialog').evaluate((dialog) => {
    const whyBox = dialog.querySelector('[data-testid="help-why"]')!.getBoundingClientRect();
    const gaussBox = dialog.querySelector('[data-testid="help-gauss"]')!.getBoundingClientRect();
    return whyBox.top >= gaussBox.bottom;
  });
  expect(below).toBe(true);
});

test('E01-REQ-28 : × et clic à côté ferment l’aide ; sans prévision, ce qui manque', async ({
  page,
}) => {
  const helpButton = page.getByRole('button', { name: 'Comment ça marche ?' });
  const dialog = page.getByTestId('help-dialog');
  await helpButton.click();
  await expect(dialog).toContainText(
    'Pour voir ces étapes avec vos chiffres : Collez votre backlog depuis Excel',
  );
  await expect(dialog.locator('.future')).toHaveCount(0);
  // La colonne Gauss dit aussi ce qui manque (E02-REQ-14).
  await expect(dialog.getByTestId('help-gauss')).toContainText(
    'Pour voir la courbe avec vos chiffres : Collez votre backlog depuis Excel',
  );
  await expect(dialog.getByTestId('help-bell')).toHaveCount(0);
  await expect(dialog.getByTestId('help-why')).not.toContainText('Ici');
  await dialog.getByRole('button', { name: 'Fermer' }).click();
  await expect(dialog).toBeHidden();
  await expect(helpButton).toBeFocused();

  await helpButton.click();
  await page.mouse.click(5, 450);
  await expect(dialog).toBeHidden();
  await expect(helpButton).toBeFocused();
});

test('E01-REQ-28 : l’aide tient dans une fenêtre de 1280 × 900', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  const box = page.getByTestId('help-dialog').locator('.modal-box');
  await expect(box).toBeVisible();
  // Les deux colonnes et l'explication de l'écart comprises (E02-REQ-14, 15).
  await expect(box.getByTestId('help-gauss')).toBeVisible();
  await expect(box.getByTestId('help-why')).toBeVisible();
  await expect(box.getByRole('button', { name: /^Pendant le suivi/ })).toBeInViewport();
  const fits = await box.evaluate((el) => el.scrollHeight <= el.clientHeight);
  expect(fits).toBe(true);
});

test('E01-REQ-28 : un futur arrêté au plafond est dit « plus de 200 sprints »', async ({
  page,
}) => {
  await pasteBacklog(page, 'Énorme;100000;M');
  await typeHistory(page, '1;1;1');
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  const ends = await page.getByTestId('help-dialog').locator('.future-end').allInnerTexts();
  expect(ends.map((t) => t.replace(/\s+/g, ' '))).toEqual([
    'plus de 200 sprints',
    'plus de 200 sprints',
    'plus de 200 sprints',
  ]);
  // P50 et P85 au plafond ne sont pas une livraison (INV-1).
  const text = await textOf(page.getByTestId('help-dialog'));
  // P50 et P85 : deux phrases « Ici, en Monte Carlo : … ».
  expect(text.match(/Ici, en Monte Carlo : plus de 200 sprints\./g)).toHaveLength(2);
  expect(text).not.toMatch(/(?<!plus de )200 sprints/);
});

test('E02-REQ-05 : des vélocités égales décimales donnent un trait, pas une cloche', async ({
  page,
}) => {
  await pasteBacklog(page, 'Cible;33;M');
  await typeHistory(page, '3,3 ; 3,3 ; 3,3');
  await setDeadline(page, 10);
  const gauss = page.getByTestId('help-dialog').getByTestId('help-gauss');
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  expect(await textOf(gauss.getByTestId('help-gauss-figures'))).toBe(
    'P50 : 10 sprints · P85 : 10 sprints',
  );
  await expect(gauss).toContainText('Toutes les vélocités sont égales');
  await expect(gauss.getByTestId('help-bell')).toHaveCount(0);
  const steps = await textOf(gauss.getByTestId('help-gauss-steps'));
  expect(steps).toContain("l'écart-type (0)");
  expect(steps).toContain('donne la probabilité : 100 %');
});

test('E04-REQ-27, INV-4 : l’encadré « Et si l’équipe change ? » donne les règles du modèle et l’exemple chiffré', async ({
  page,
}) => {
  // Encadré présent avant toute prévision : il ne dépend que des paramètres du modèle.
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  const dialog = page.getByTestId('help-dialog');
  const team = dialog.getByTestId('help-team');
  await expect(team).toBeVisible();
  await expect(team.locator('h3')).toHaveText(/Et si l'équipe change \?\s*Monte Carlo seulement/);
  const rules = await team.getByTestId('help-team-rules').locator('li').allInnerTexts();
  expect(rules.map((rule) => rule.replace(/\s+/g, ' '))).toEqual([
    "Arrivée : le nouveau vaut 30 %, 60 % puis 90 % d'un collègue sur ses trois premiers sprints, et son accompagnement coûte 0,2 / 0,2 / 0,1 personne.",
    'Départ : effet dès le sprint du changement.',
    'Goulot : la capacité suit le rôle le plus limitant ; un rôle qui avait de la marge garde 25 % de réserve.',
    'Incertitude : ±20 % sur les trois sprints qui suivent, puis ±10 %.',
  ]);
  // Exemple chiffré : barres 100, 102, 110, 120, 125 %, avec un texte de remplacement.
  const capacity = team.getByTestId('help-capacity');
  await expect(capacity).toHaveAttribute('role', 'img');
  const alt = (await capacity.getAttribute('aria-label'))!.replace(/\s+/g, ' ');
  expect(alt).toContain('un développeur arrive dans une équipe de 4 développeurs');
  expect(alt).toContain(
    "capacité par rapport à l'historique avant 100 %, sprint 1 102 %, sprint 2 110 %, sprint 3 120 %, ensuite 125 %",
  );
  const bars = await capacity.locator('.help-capacity-bar').evaluateAll((elements) =>
    elements.map((bar) => ({
      text: (bar.querySelector('span') as HTMLElement).innerText.replace(/\s+/g, ' '),
      color: getComputedStyle(bar.querySelector('i')!).backgroundColor,
    })),
  );
  expect(bars).toEqual([
    { text: '100 %', color: 'rgb(255, 210, 207)' },
    { text: '102 %', color: 'rgb(255, 40, 34)' },
    { text: '110 %', color: 'rgb(255, 40, 34)' },
    { text: '120 %', color: 'rgb(255, 40, 34)' },
    { text: '125 %', color: 'rgb(255, 40, 34)' },
  ]);
  // Filet Point, sous les deux colonnes, au-dessus de P50 et P85.
  const filet = await team.evaluate((el) => getComputedStyle(el, '::before').backgroundColor);
  expect(filet).toBe('rgb(255, 40, 34)');
  const placed = await dialog.evaluate((d) => {
    const box = (selector: string) => d.querySelector(selector)!.getBoundingClientRect();
    return (
      box('[data-testid="help-team"]').top >= box('[data-testid="help-monte-carlo"]').bottom &&
      box('[data-testid="help-team"]').bottom <= box('.help-reading').top
    );
  });
  expect(placed).toBe(true);
});

test('E04-REQ-27 : avec un changement d’équipe, le bas de l’aide le cite parmi les causes de l’écart', async ({
  page,
}) => {
  await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
  await page.locator('#team-bottleneck').selectOption('developers');
  await page.locator('#team-developersAfter').fill('5');
  await page.locator('#team-developersAfter').press('Tab');
  await expect(page.getByTestId('p85')).toHaveText('5');
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  const why = await textOf(page.getByTestId('help-dialog').getByTestId('help-why'));
  expect(why).toContain(
    "Monte Carlo compte aussi le changement d'équipe, que la loi de Gauss ignore : il décale Monte Carlo, et l'écart en vient en partie.",
  );
  // L'exemple de l'encadré ne change pas avec l'équipe saisie.
  await expect(page.getByTestId('help-capacity')).toHaveAttribute(
    'aria-label',
    /ensuite 125\s%\.$/,
  );
});

test('E07-REQ-32, E09-REQ-05 à 09, 22 : l’aide explique la réannonce et les US de feedback, ouverte depuis « Suivi »', async ({
  page,
}) => {
  await loadExample(page);
  const helpButton = page.getByRole('button', { name: 'Comment ça marche ?' });
  const dialog = page.getByTestId('help-dialog');
  const toggle = dialog.getByRole('button', { name: /^Pendant le suivi/ });
  const reannounce = dialog.getByTestId('help-reannounce');

  // Hors de « Suivi » : repliée, dépliée à la demande.
  await helpButton.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(reannounce).toBeHidden();
  // Dernier bloc de l'aide (demande du PO du 2026-12-17), montré quand on le déplie.
  const last = dialog.locator('.modal-box > :last-child');
  await expect(last).toHaveAttribute('data-testid', 'help-tracking');
  await toggle.click();
  await expect(reannounce).toBeInViewport();
  await page.keyboard.press('Escape');

  await openTracking(page);
  await helpButton.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(await textOf(reannounce)).toContain("la prévision d'aujourd'hui remplace l'annonce");
  expect(await textOf(reannounce)).toContain('depuis la première annonce');
  const feedback = await textOf(dialog.getByTestId('help-feedback-stories'));
  expect(feedback).toContain('cochez « vient du feedback » sous son titre');
  expect(feedback).toContain('cocher ne change pas la prévision');
  await toggle.click();
  await expect(reannounce).toBeHidden();
});

test('INV-11 : cible livrée, l’aide dit pourquoi elle n’a pas de chiffres', async ({ page }) => {
  await importText(page, refinedFile());
  await markDone(page, 3, 4, 5, 7, 8, 9, 10, 11);
  await page.getByRole('button', { name: 'Comment ça marche ?' }).click();
  await expect(page.getByTestId('help-dialog').locator('.help-missing').first()).toContainText(
    'Choisissez une autre cible : celle-ci est livrée.',
  );
});
