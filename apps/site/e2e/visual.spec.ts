import { expect, test } from "@playwright/test";

/**
 * Screenshot regression: the shape catalog, an icon page, the Studio and the home page in
 * light and dark, left to right and right to left. Baselines live next to this file in
 * `visual.spec.ts-snapshots/`; after an intended change, review the diff and update them
 * with `pnpm --filter @0xdolan/deq-site e2e visual.spec.ts --update-snapshots`.
 */
const PAGES = [
  { name: "home", path: "" },
  { name: "home-ckb", path: "ckb/" },
  { name: "icons", path: "icons/" },
  { name: "icon", path: "icons/kurdish-sun/" },
  { name: "icon-kmr", path: "kmr/icons/kurdish-sun/" },
  { name: "studio", path: "studio/" },
  { name: "studio-ckb", path: "ckb/studio/" },
] as const;

for (const scheme of ["light", "dark"] as const) {
  for (const { name, path } of PAGES) {
    test(`${name} looks the same (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      if (name.startsWith("studio")) await page.locator(".studio.ready").waitFor();
      await expect(page).toHaveScreenshot(`${name}-${scheme}.png`, {
        maxDiffPixelRatio: 0.01,
      });
    });
  }
}
