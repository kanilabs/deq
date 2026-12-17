// Keeps the READMEs and docs in step with the code, run by `pnpm test` (rules: CONTRIBUTING.md,
// "Keeping the docs current"). Internal links of the built site are checked by `e2e/links.ts`.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, posix } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const SITE = "https://kanilabs.github.io/deq/";

const read = (file: string) => readFileSync(join(ROOT, file), "utf8").replaceAll("\r\n", "\n");
const tracked = (...globs: string[]) =>
  execFileSync("git", ["ls-files", "-z", "--", ...globs], { cwd: ROOT, encoding: "utf8" })
    .split("\0")
    .filter((file) => file !== "" && existsSync(join(ROOT, file)));

const MARKDOWN = tracked("*.md");
/** Dated records: they describe the past, so they may name old phases and versions. */
const HISTORY = /^(?:CHANGELOG\.md|CLAUDE\.md|\.claude\/|docs\/(?:decisions|research|security)\/)/;
/** READMEs shown on npm, PyPI and crates.io, where links into the repository do not resolve. */
const REGISTRY = tracked("packages/*/README.md", "python/*/README.md", "rust/*/README.md").filter(
  (file) =>
    ["package.json", "pyproject.toml", "Cargo.toml"].some((manifest) =>
      existsSync(join(ROOT, posix.dirname(file), manifest)),
    ),
);

const withoutCode = (text: string) =>
  text.replace(/^```[\s\S]*?^```/gm, "").replace(/`[^`\n]*`/g, "");

/** Relative link targets of a Markdown file (links, images, `href`, `src` and `srcset`). */
const links = (file: string) =>
  [...withoutCode(read(file)).matchAll(/\]\(([^)\s]+)[^)]*\)|\s(?:href|src|srcset)="([^"]+)"/g)]
    .map((m) => m[1] ?? m[2] ?? "")
    .filter((url) => !/^(?:[a-z]+:|\/)/i.test(url));

/** Heading anchors as GitHub writes them. */
function anchors(file: string): Set<string> {
  const found = new Set<string>();
  for (const [, heading = ""] of read(file)
    .replace(/^```[\s\S]*?^```/gm, "")
    .matchAll(/^#{1,6} +(.+)$/gm)) {
    const slug = heading
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "")
      .replaceAll(" ", "-");
    let id = slug;
    for (let n = 1; found.has(id); n++) id = `${slug}-${String(n)}`;
    found.add(id);
  }
  return found;
}

describe("docs", () => {
  it("has no broken relative links or anchors", () => {
    const broken = MARKDOWN.flatMap((file) =>
      links(file).flatMap((url) => {
        const [path = "", anchor] = url.split("#");
        const target =
          path === "" ? file : posix.join(posix.dirname(file), decodeURIComponent(path));
        if (!existsSync(join(ROOT, target))) return [`${file}: ${url}`];
        if (anchor === undefined || !target.endsWith(".md")) return [];
        return anchors(target).has(decodeURIComponent(anchor)) ? [] : [`${file}: ${url}`];
      }),
    );
    expect(broken).toEqual([]);
  });

  // GitHub caps an image's width at the page but keeps a fixed height, which squashes it.
  it("sets only the width of images", () => {
    const fixed = MARKDOWN.flatMap((file) =>
      [...withoutCode(read(file)).matchAll(/<img\b[^>]*>/g)]
        .filter(([tag]) => /\sheight=/.test(tag))
        .map(([tag]) => `${file}: ${tag}`),
    );
    expect(fixed).toEqual([]);
  });

  it("does not describe Deq as unreleased", () => {
    const stale =
      /pre-alpha|\bpre-release\. Until|not (?:yet )?published yet|\bPlaceholder\b|planned for Phase|Phase \d+ of \d+|\| Unreleased/i;
    const found = MARKDOWN.filter((file) => !HISTORY.test(file)).flatMap((file) =>
      read(file)
        .split("\n")
        .flatMap((line, i) => (stale.test(line) ? [`${file}:${String(i + 1)}: ${line}`] : [])),
    );
    expect(found).toEqual([]);
  });

  it("links every guide from the README and the docs index", () => {
    const guides = tracked("docs/*/*.md")
      .filter((file) => /^docs\/(?:guide|designer|tools|dev|api)\//.test(file))
      .map((file) => file.slice("docs/".length));
    expect(guides.length).toBeGreaterThan(30);
    const readme = read("README.md");
    const index = read("docs/index.md");
    expect(guides.filter((file) => !readme.includes(`(docs/${file})`))).toEqual([]);
    expect(guides.filter((file) => !index.includes(`(${file})`))).toEqual([]);
  });

  it.each(["ckb", "kmr"])("links every %s guide from its index", (locale) => {
    const index = read(`docs/${locale}/index.md`);
    const missing = tracked(`docs/${locale}/*/*.md`)
      .map((file) => file.slice(`docs/${locale}/`.length))
      .filter((file) => !index.includes(`(${file})`));
    expect(missing).toEqual([]);
  });

  it("links every page of the website from the README", () => {
    const pages = readdirSync(join(ROOT, "apps/site/src/pages/[...locale]"))
      .map((name) => name.replace(/\.astro$/, ""))
      .filter((name) => name !== "index");
    const readme = read("README.md");
    expect(pages.filter((page) => !readme.includes(`(${SITE}${page}/)`))).toEqual([]);
  });

  it("lists every published package in the README and the packages guide", () => {
    const dirs = REGISTRY.map((file) => posix.dirname(file));
    expect(dirs.length).toBeGreaterThanOrEqual(12);
    const readme = read("README.md");
    const guide = read("docs/dev/packages.md");
    expect(dirs.filter((dir) => !readme.includes(`(${dir}/)`))).toEqual([]);
    const names = dirs.map((dir) =>
      dir.startsWith("packages/") ? `@0xdolan/deq-${posix.basename(dir)}` : posix.basename(dir),
    );
    expect(names.filter((name) => !guide.includes(`\`${name}\``))).toEqual([]);
  });

  it.each(REGISTRY)("%s uses absolute links and points to the project", (file) => {
    expect(links(file)).toEqual([]);
    expect(read(file)).toContain("https://github.com/kanilabs/deq");
  });

  it("states the current number of shapes and formats", () => {
    const shapes = readdirSync(join(ROOT, "spec/shapes")).filter((f) => f.endsWith(".json")).length;
    const list = /export const FORMATS = \[([\s\S]*?)\]/.exec(
      read("packages/exporters/src/index.ts"),
    )?.[1];
    const formats = [...(list ?? "").matchAll(/"[^"]+"/g)].length;
    expect(formats).toBeGreaterThan(0);
    const wrong = MARKDOWN.filter((file) => !HISTORY.test(file)).flatMap((file) =>
      [
        ...read(file).matchAll(
          /(?<!up to )\b(\d{2,3}) (?:Deq |catalog )?(shapes|formats|export formats)\b/gi,
        ),
      ]
        .filter(
          ([, n, what]) => Number(n) !== (what?.toLowerCase() === "shapes" ? shapes : formats),
        )
        .map(([text]) => `${file}: ${text}`),
    );
    expect(wrong).toEqual([]);
  });

  it("names only `just` recipes that exist", () => {
    const recipes = new Set(
      [...read("justfile").matchAll(/^([a-z][\w-]*)[^\n:]*:/gm)].map((m) => m[1]),
    );
    const missing = MARKDOWN.filter((file) => !HISTORY.test(file)).flatMap((file) =>
      [...read(file).matchAll(/(?:`|^)just ([a-z][\w-]*)/gm)]
        .filter((m) => !recipes.has(m[1]))
        .map((m) => `${file}: just ${m[1] ?? ""}`),
    );
    expect(missing).toEqual([]);
  });
});
