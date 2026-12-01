import { gzipSync } from "node:zlib";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const LOCALES = [
  { prefix: "", lang: "en", dir: "ltr" },
  { prefix: "ckb/", lang: "ckb", dir: "rtl" },
  { prefix: "kmr/", lang: "kmr", dir: "ltr" },
] as const;
const PAGES = [
  "",
  "icons/",
  "icons/kurdish-sun/",
  "flag/",
  "fonts/",
  "download/",
  "brand/",
  "about/",
  "docs/",
  "docs/guide/studio/",
  "story/",
  "story/revival/",
  "story/screen/",
  "sources/",
  "showcase/",
];
/** Budget: JavaScript on non-Studio pages, gzipped. */
const JS_BUDGET = 50 * 1024;

/** Collect CSP violations reported by the page. */
async function watchCsp(page: Page): Promise<string[]> {
  const violations: string[] = [];
  page.on("console", (msg) => {
    if (/Content Security Policy/iu.test(msg.text())) violations.push(msg.text());
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => {
      console.error(`Content Security Policy: ${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  return violations;
}

for (const locale of LOCALES) {
  for (const path of PAGES) {
    test(`${locale.lang} /${path}: lang, dir, CSP, axe, JS budget`, async ({ page }) => {
      const violations = await watchCsp(page);
      const scripts: Promise<number>[] = [];
      page.on("response", (res) => {
        if (res.request().resourceType() === "script")
          scripts.push(res.body().then((b) => gzipSync(b).length));
      });
      const res = await page.goto(`${locale.prefix}${path}`);
      expect(res?.status()).toBe(200);
      await page.waitForLoadState("networkidle");
      const html = page.locator("html");
      await expect(html).toHaveAttribute("lang", locale.lang);
      await expect(html).toHaveAttribute("dir", locale.dir);
      await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
      if (locale.lang !== "en")
        await expect(page.getByRole("note").or(page.locator(".sl-banner"))).toBeVisible();

      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      const serious = axe.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );
      expect(
        serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
      ).toEqual([]);

      const inline = await page.$$eval("script:not([src])", (els) =>
        els.map((e) => e.textContent).join(""),
      );
      const total =
        (await Promise.all(scripts)).reduce((a, b) => a + b, 0) + gzipSync(inline).length;
      expect(total).toBeLessThanOrEqual(JS_BUDGET);
      expect(violations).toEqual([]);
    });
  }
}

test("dark theme passes axe and persists across reloads", async ({ page }) => {
  await page.goto("icons/");
  await page.locator("starlight-theme-select select").first().selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  for (const path of ["", "icons/", "flag/", "ckb/brand/"]) {
    await page.goto(path);
    const axe = await new AxeBuilder({ page }).withTags(["wcag2aa"]).analyze();
    expect(
      axe.violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => v.id),
    ).toEqual([]);
  }
});

test("icon filter narrows the grid and announces the count", async ({ page }) => {
  await page.goto("icons/");
  const visible = page.locator("[data-search]:visible");
  const all = await visible.count();
  await page.getByRole("searchbox").fill("sun");
  await expect.poll(() => visible.count()).toBeLessThan(all);
  await expect(page.locator(".count")).toContainText(String(await visible.count()));
  await page.getByRole("searchbox").fill("zzzz-no-match");
  await expect(page.locator("[data-icon-empty]")).toBeVisible();
});

test("story figures open in the lightbox and close again", async ({ page }) => {
  const violations = await watchCsp(page);
  await page.goto("story/making/");
  const link = page.locator("a.deq-zoom").first();
  const alt = await link.getAttribute("data-alt");
  await link.click();
  const dialog = page.locator("dialog.deq-lightbox");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("img")).toHaveAttribute("alt", alt ?? "");
  await expect
    .poll(() => dialog.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  expect(violations).toEqual([]);
});

test("Latin Extended-A text uses the small UI font subset", async ({ page }) => {
  const fonts: string[] = [];
  page.on("request", (req) => {
    if (req.resourceType() === "font") fonts.push(new URL(req.url()).pathname);
  });
  // "Diyarbakır" and Kurmanji text need U+0100–U+017F only.
  for (const path of ["story/revival/", "kmr/docs/"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  expect(fonts.some((f) => f.includes("noto-sans-latin-ext-a-wght-normal"))).toBe(true);
  expect(fonts.filter((f) => f.includes("noto-sans-latin-ext-wght-normal"))).toEqual([]);
});

test("videos load from youtube-nocookie only after pressing play", async ({ page }) => {
  const violations = await watchCsp(page);
  const youtube: string[] = [];
  await page.route(/youtube/u, (route) => {
    youtube.push(route.request().url());
    return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>stub</title>" });
  });
  await page.goto("ckb/story/revival/");
  await page.waitForLoadState("networkidle");
  expect(youtube).toEqual([]);
  const video = page.locator(".deq-video").first();
  await video.getByRole("button").click();
  const frame = video.locator("iframe");
  await expect(frame).toHaveAttribute(
    "src",
    /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}\?/u,
  );
  await expect(frame).toHaveAttribute(
    "sandbox",
    "allow-scripts allow-same-origin allow-presentation",
  );
  await expect.poll(() => youtube.length).toBeGreaterThan(0);
  expect(youtube.every((url) => url.startsWith("https://www.youtube-nocookie.com/"))).toBe(true);
  expect(violations).toEqual([]);
});

test("showcase previews load the project only after a click, sandboxed", async ({ page }) => {
  const violations = await watchCsp(page);
  const projects: string[] = [];
  await page.route(/^https:\/\/kanilabs\.github\.io\/(?!deq\/)/u, (route) => {
    projects.push(route.request().url());
    return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>stub</title>" });
  });
  await page.goto("kmr/showcase/");
  await page.waitForLoadState("networkidle");
  expect(projects).toEqual([]);
  const card = page.locator(".deq-preview").first();
  await card.getByRole("button").click();
  const frame = card.locator("iframe");
  await expect(frame).toHaveAttribute("src", /^https:\/\/kanilabs\.github\.io\//u);
  const sandbox = (await frame.getAttribute("sandbox")) ?? "";
  expect(sandbox).toContain("allow-scripts");
  expect(sandbox).not.toContain("allow-same-origin");
  await expect(card).toHaveAttribute("data-state", "live");
  expect(projects.length).toBeGreaterThan(0);
  expect(violations).toEqual([]);
});

test("showcase keeps the screenshot when a preview does not load", async ({ page }) => {
  await page.clock.install();
  // Never answer, so the frame never fires `load`.
  await page.route(/^https:\/\/kanilabs\.github\.io\/(?!deq\/)/u, () => undefined);
  await page.goto("showcase/");
  const card = page.locator(".deq-preview").nth(1);
  await card.getByRole("button").click();
  await page.clock.fastForward(16_000);
  await expect(card.locator(".deq-preview-fallback")).toBeVisible();
  await expect(card.locator("iframe")).toHaveCount(0);
  await expect(card.locator("img")).toBeVisible();
});

test("citations link to their entries on the sources page", async ({ page }) => {
  await page.goto("kmr/story/name/");
  const cite = page.locator(".deq-cite a").first();
  const href = (await cite.getAttribute("href")) ?? "";
  expect(href).toMatch(/\/kmr\/sources\/#src-/u);
  await cite.click();
  await expect(page.locator(`[id="${href.split("#")[1] ?? ""}"]`)).toBeInViewport();
});

test("unknown pages get the 404 page", async ({ page }) => {
  const res = await page.goto("no-such-page/");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1")).toBeVisible();
});

test("SEO files are served", async ({ request }) => {
  for (const [path, needle] of [
    ["robots.txt", "Sitemap:"],
    ["sitemap-index.xml", "<sitemapindex"],
    ["llms.txt", "# Deq"],
    ["llms-full.txt", "## Shapes"],
    ["manifest.webmanifest", '"start_url"'],
    ["svg/kurdish-sun.svg", "<svg"],
  ] as const) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect(await res.text(), path).toContain(needle);
  }
  const og = await request.get("og/icons/kurdish-sun.png");
  expect(og.headers()["content-type"]).toContain("image/png");
});

test("downloads: release packs of this version, per-icon formats and the footer", async ({
  page,
  request,
}) => {
  await page.goto("download/");
  const links = page.locator("a.pack-link");
  await expect(links).toHaveCount(23);
  const href = await links.first().getAttribute("href");
  expect(href).toMatch(
    /^https:\/\/github\.com\/kanilabs\/deq\/releases\/download\/v(\d+\.\d+\.\d+\S*)\/deq-fonts-\1\.zip$/u,
  );
  // The footer names the same release the packs come from.
  const footer = page.locator(".site-footer a[href*='/releases/tag/v']");
  expect(href).toContain(`/${(await footer.textContent()) ?? "?"}/`);

  await page.goto("icons/kurdish-sun/");
  await expect(page.locator(".formats a")).toHaveCount(4);
  for (const [path, needle] of [
    ["download/svg/kurdish-sun.svg", "<svg"],
    ["download/svg-inkscape/kurdish-sun.svg", "inkscape:groupmode"],
    ["download/pdf/kurdish-sun.pdf", "%PDF-"],
    ["download/ai/kurdish-sun.ai", "%PDF-"],
    ["download/eps/kurdish-sun.eps", "%!PS-Adobe"],
  ] as const) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect((await res.body()).toString("latin1"), path).toContain(needle);
  }
});

test("brand files are served: favicon.ico, kits, PNGs, video and store screenshots", async ({
  page,
  request,
}) => {
  const magic = async (path: string, bytes: readonly number[]) => {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect([...(await res.body()).subarray(0, bytes.length)], path).toEqual(bytes);
  };
  await magic("favicon.ico", [0, 0, 1, 0, 3, 0]);
  await magic("brand/deq-brand-kit.zip", [0x50, 0x4b, 3, 4]);
  await magic("brand/deq-press-kit.zip", [0x50, 0x4b, 3, 4]);
  await magic("brand/banner.png", [0x89, 0x50, 0x4e, 0x47]);
  await magic("brand/logo-animated.mp4", [0, 0, 0]);
  const manifest = (await (await request.get("manifest.webmanifest")).json()) as {
    screenshots: { src: string; form_factor: string }[];
  };
  expect(new Set(manifest.screenshots.map((s) => s.form_factor))).toEqual(
    new Set(["narrow", "wide"]),
  );
  for (const s of manifest.screenshots) {
    const res = await request.get(s.src);
    expect(res.status(), s.src).toBe(200);
    expect((await res.body()).subarray(8, 12).toString(), s.src).toBe("WEBP");
  }
  // Every image on the brand page loads.
  await page.goto("brand/");
  await page.evaluate(() => {
    for (const img of document.querySelectorAll("img")) img.loading = "eager";
  });
  await page.waitForLoadState("networkidle");
  const broken = await page.$$eval("main img", (imgs) =>
    imgs.filter((i) => !(i as HTMLImageElement).naturalWidth).map((i) => i.getAttribute("src")),
  );
  expect(broken).toEqual([]);
});

test("the site works offline after the service worker installs", async ({ page, context }) => {
  await page.goto("");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // The first visit is not controlled yet; a reload hands it to the worker.
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
  await context.setOffline(true);
  for (const path of ["icons/", "icons/kurdish-sun/", "ckb/flag/", "kmr/docs/"]) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
  }
  await context.setOffline(false);
});

test("search finds a shape without CSP violations", async ({ page }) => {
  const violations = await watchCsp(page);
  await page.goto("");
  await page.locator("site-search button[data-open-modal]").first().click();
  await page.locator("dialog[open] input").fill("sun");
  await expect(page.locator("dialog[open] .pagefind-ui__result").first()).toBeVisible();
  expect(violations).toEqual([]);
});
