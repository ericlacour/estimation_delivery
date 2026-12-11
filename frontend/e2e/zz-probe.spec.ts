import { test } from '@playwright/test';
for (const size of [
  { width: 1160, height: 630 },
  { width: 1280, height: 577 },
  { width: 1280, height: 720 },
  { width: 1440, height: 789 },
]) {
  test(`probe ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await page.getByRole('button', { name: "Charger l'exemple" }).first().click();
    const measure = () =>
      page.evaluate(() => {
        const h = (s: string) => document.querySelector(s)?.getBoundingClientRect().height ?? -1;
        const w = (s: string) => document.querySelector(s)?.getBoundingClientRect().width ?? -1;
        const card = document.querySelector('.forecast-card') as HTMLElement;
        return {
          overflow: card.scrollHeight - card.clientHeight,
          note: h('.hazard-note'),
          noteW: w('.hazard-note'),
          indicators: h('.indicators'),
          comparison: h('.comparison'),
          top: h('.forecast-top'),
          plot: h('.chart-plot'),
          hyp: h('.hypotheses'),
        };
      });
    const before = await measure();
    for (const [id, presses] of [['run-start', 2], ['run-end', 6], ['feedback', 2]] as const) {
      const slider = page.locator(`#${id}`);
      await slider.focus();
      for (let i = 0; i < presses; i++) await slider.press('ArrowRight');
    }
    await page.getByTestId('feedback-averages').waitFor();
    console.log(JSON.stringify({ size, before, after: await measure() }));
  });
}
