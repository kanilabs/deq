// Tests for the download packs (scripts/packs.ts, scripts/build-packs.ts), run by `pnpm test`.
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { buildDate, buildPacks, fontFiles, iconFiles, readme, sheet } from "../build-packs.ts";
import {
  FONT_KINDS,
  ICON_FORMATS,
  PACKS,
  SINGLE_FORMATS,
  packFile,
  packName,
  packUrl,
  releaseUrl,
  tagOf,
} from "../packs.ts";

/** A stand-in for the exporters: one small file per item, named like the real ones. */
const calls: { format: string; items: readonly unknown[]; options: object | undefined }[] = [];
const fake = {
  exportShapes(format: string, items: readonly unknown[], options?: object) {
    calls.push({ format, items, options });
    const ext: Record<string, string> = {
      "svg-layered": "svg",
      "svg-sprite": "svg",
      figma: "figma.svg",
    };
    if (format === "svg-sprite")
      return Promise.resolve([{ name: "deq-sprite.svg", data: "<svg/>" }]);
    return Promise.resolve(
      items.map((item) => ({
        name: `${typeof item === "string" ? item : "deq-icons-all"}.${ext[format] ?? format}`,
        data: `${format}:${typeof item === "string" ? item : "sheet"}`,
      })),
    );
  },
};

/** Entry names of a ZIP (central directory, no compression needed to read them). */
function zipNames(data: Uint8Array): string[] {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const names: string[] = [];
  for (let i = 0; i + 46 <= data.length; i++) {
    if (view.getUint32(i, true) !== 0x02_01_4b_50) continue;
    const length = view.getUint16(i + 28, true);
    names.push(new TextDecoder().decode(data.subarray(i + 46, i + 46 + length)));
  }
  return names;
}

function fontsDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "deq-fonts-"));
  mkdirSync(join(dir, "ttx"));
  for (const n of [
    "DeqIcons-Regular.otf",
    "DeqIcons-Regular.ttf",
    "DeqIcons-Regular.woff",
    "DeqIcons-Regular.woff2",
    "DeqIcons[DOTS,wght].ttf",
    "DeqIcons[DOTS,wght].woff2",
    "DeqIconsColor-Regular.ttf",
    "DeqLeet-Regular.otf",
    "DeqLeet-Regular.ttf",
    "codepoints.json",
    "leet-codepoints.json",
    "deq-icons.css",
    "ttx/DeqIcons-Regular-ttf.ttx",
  ]) {
    writeFileSync(join(dir, n), n);
  }
  return dir;
}

describe("pack list", () => {
  it("names every file and folder with the version", () => {
    const icons = PACKS.find((p) => p.id === "icons-ai");
    expect(icons).toBeDefined();
    if (!icons) return;
    expect(packName(icons, "1.1.0")).toBe("deq-icons-ai-1.1.0");
    expect(packFile(icons, "1.1.0-rc.1")).toBe("deq-icons-ai-1.1.0-rc.1.zip");
    expect(tagOf("1.1.0")).toBe("v1.1.0");
    expect(releaseUrl("1.1.0")).toBe("https://github.com/kanilabs/deq/releases/tag/v1.1.0");
    expect(packUrl(icons, "1.1.0")).toBe(
      "https://github.com/kanilabs/deq/releases/download/v1.1.0/deq-icons-ai-1.1.0.zip",
    );
    for (const bad of ["1.1", "v1.1.0", "1.1.0~rc.1", "../1.0.0"]) {
      expect(() => packFile(icons, bad)).toThrow(/not a version/);
    }
  });

  it("has unique ids and covers every format and font kind", () => {
    expect(new Set(PACKS.map((p) => p.id)).size).toBe(PACKS.length);
    const contents = new Set(PACKS.flatMap((p) => p.contents));
    for (const c of [...ICON_FORMATS, ...FONT_KINDS]) expect(contents).toContain(c);
    for (const f of SINGLE_FORMATS) expect(ICON_FORMATS).toContain(f);
    for (const p of PACKS) expect(p.id).toMatch(/^[a-z]+(?:-[a-z]+)*$/);
  });
});

describe("pack builder", () => {
  it("lays out the sheet in rows of ten with icon-named layers", () => {
    const s = sheet(["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k"]);
    expect(s.scene.width).toBe(10 * 32 - 8);
    expect(s.scene.height).toBe(2 * 32 - 8);
    expect(s.scene.cells[10]).toEqual({ x: 0, y: 32, glyph: [{ shape: "k" }] });
    expect(s.layerNames).toHaveLength(11);
    expect(sheet(["a"]).scene.width).toBe(24);
  });

  it("writes one file per icon, the sheet and the sprite", async () => {
    calls.length = 0;
    const svg = (await iconFiles(fake, ["dot", "ring"], "svg")).map((e) => e.name);
    expect(svg).toEqual([
      "svg/dot.svg",
      "svg/ring.svg",
      "svg/deq-icons-all.svg",
      "svg/deq-icons-sprite.svg",
    ]);
    const png = (await iconFiles(fake, ["dot"], "png")).map((e) => e.name);
    expect(png).toEqual([
      "png/24/dot.png",
      "png/48/dot.png",
      "png/96/dot.png",
      "png/256/dot.png",
      "png/deq-icons-all.png",
    ]);
    const figma = (await iconFiles(fake, ["dot"], "figma")).map((e) => e.name);
    expect(figma).toEqual(["figma/dot.figma.svg"]);
    const inkscape = (await iconFiles(fake, ["dot"], "svg-inkscape")).map((e) => e.name);
    expect(inkscape).toEqual(["svg-inkscape/dot.svg", "svg-inkscape/deq-icons-all.svg"]);
    expect(calls.find((c) => c.format === "psd")).toBeUndefined();
    await iconFiles(fake, ["dot"], "psd");
    expect(calls.filter((c) => c.format === "psd").map((c) => c.options)).toEqual([
      { render: { size: 256 } },
      { render: { size: 64 } },
    ]);
  });

  it("picks font files by kind and fails when they are missing", () => {
    const dir = fontsDir();
    const names = (kind: (typeof FONT_KINDS)[number]): string[] =>
      fontFiles(dir, kind).map((e) => e.name);
    expect(names("static")).toEqual([
      "static/DeqIcons-Regular.otf",
      "static/DeqIcons-Regular.ttf",
      "static/codepoints.json",
    ]);
    expect(names("web")).toEqual([
      "web/DeqIcons-Regular.woff",
      "web/DeqIcons-Regular.woff2",
      "web/DeqIcons[DOTS,wght].woff2",
      "web/codepoints.json",
      "web/deq-icons.css",
      "web/leet-codepoints.json",
    ]);
    expect(names("ttx")).toEqual(["ttx/DeqIcons-Regular-ttf.ttx"]);
    expect(names("leet")).toContain("leet/DeqLeet-Regular.otf");
    const empty = mkdtempSync(join(tmpdir(), "deq-fonts-"));
    mkdirSync(join(empty, "ttx"));
    expect(() => fontFiles(empty, "color")).toThrow(/no color fonts/);
  });

  it("writes a README with the version, contents, tool notes, checks and licence", () => {
    const pack = PACKS.find((p) => p.id === "for-coreldraw");
    const fonts = PACKS.find((p) => p.id === "fonts-color");
    if (!pack || !fonts) throw new Error("missing pack");
    const date = new Date("2026-12-01T00:00:00Z");
    const text = readme(pack, "1.1.0", 93, date);
    expect(text).toMatch(/^Deq icons 1\.1\.0 for CorelDRAW\n=+\n/);
    expect(text).toContain("Version:  1.1.0 (tag v1.1.0)");
    expect(text).toContain("Date:     2026-12-01");
    expect(text).toContain("Icons:    93");
    expect(text).toContain("- eps/:");
    expect(text).toContain(".cdr format has no open specification");
    expect(text).toContain("gh attestation verify deq-for-coreldraw-1.1.0.zip");
    const fontText = readme(fonts, "1.1.0", 93, date);
    expect(fontText).not.toContain("Icons:");
    expect(fontText).toContain("Font Exception");
    expect(fontText).not.toContain("How to open");
  });

  it("builds versioned ZIPs with one root folder each", async () => {
    const out = mkdtempSync(join(tmpdir(), "deq-packs-"));
    const date = new Date("2026-12-01T00:00:00Z");
    const files = await buildPacks({
      version: "1.1.0",
      out,
      date,
      fonts: fontsDir(),
      exporters: fake,
      ids: ["dot"],
      only: ["fonts-static", "for-illustrator"],
    });
    expect(readdirSync(out).sort()).toEqual([
      "deq-fonts-static-1.1.0.zip",
      "deq-for-illustrator-1.1.0.zip",
    ]);
    const names = zipNames(readFileSync(files[1] ?? ""));
    expect(names.slice(0, 3)).toEqual([
      "deq-for-illustrator-1.1.0/README.txt",
      "deq-for-illustrator-1.1.0/VERSION",
      "deq-for-illustrator-1.1.0/LICENSE.txt",
    ]);
    expect(names).toContain("deq-for-illustrator-1.1.0/ai/deq-icons-all.ai");
    expect(names).toContain("deq-for-illustrator-1.1.0/pdf/dot.pdf");
    expect(names.every((n) => n.startsWith("deq-for-illustrator-1.1.0/"))).toBe(true);
    expect(zipNames(readFileSync(files[0] ?? ""))).toContain("deq-fonts-static-1.1.0/LICENSE.md");
    // Same input and date, same bytes.
    const again = mkdtempSync(join(tmpdir(), "deq-packs-"));
    await buildPacks({
      version: "1.1.0",
      out: again,
      date,
      fonts: fontsDir(),
      exporters: fake,
      ids: ["dot"],
      only: ["for-illustrator"],
    });
    expect(readFileSync(join(again, "deq-for-illustrator-1.1.0.zip"))).toEqual(
      readFileSync(files[1] ?? ""),
    );
  });

  it("dates entries from SOURCE_DATE_EPOCH", () => {
    expect(buildDate({ SOURCE_DATE_EPOCH: "1764547200" }).toISOString()).toBe(
      "2025-12-01T00:00:00.000Z",
    );
    expect(buildDate({}).getTime()).toBeGreaterThan(0);
    expect(() => buildDate({ SOURCE_DATE_EPOCH: "soon" })).toThrow(/whole seconds/);
  });
});
