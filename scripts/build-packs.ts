/**
 * Writes every download pack in `scripts/packs.ts` as a versioned ZIP, for the GitHub Release.
 * Needs the built packages (`pnpm build`) and fonts (`just fonts`).
 *
 *   node scripts/build-packs.ts [out-dir]        # default dist/release
 *
 * `SOURCE_DATE_EPOCH` (seconds) sets the date of every ZIP entry, so a rebuild of the same
 * commit gives the same bytes.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { zip } from "../apps/site/src/studio/zip.ts";
import type { ZipEntry } from "../apps/site/src/studio/zip.ts";
import {
  EXTENSIONS,
  ICON_FORMATS,
  PACKS,
  REPO,
  TOOL_NAMES,
  packFile,
  packName,
  releaseUrl,
} from "./packs.ts";
import type { FontKind, IconFormat, Pack } from "./packs.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

/** The part of `@0xdolan/deq-exporters` used here (imported from `dist` at run time). */
interface ExportFile {
  readonly name: string;
  readonly data: string | Uint8Array;
}
interface Exporters {
  exportShapes(format: string, items: readonly unknown[], options?: object): Promise<ExportFile[]>;
}
interface Core {
  listShapes(): readonly { readonly id: string }[];
}

/** Sizes of the PNG folders; the PSD and sheet sizes. */
export const PNG_SIZES = [24, 48, 96, 256] as const;
const PSD_SIZE = 256;
/** Sheet: icons per row, the grid pitch in units (24 + 8 gap) and pixels per icon. */
const SHEET_COLUMNS = 10;
const SHEET_PITCH = 32;
const SHEET_PX = 64;

/** Exporter format and options for each icon format. */
const EXPORT: Readonly<Record<IconFormat, { format: string; options: object }>> = {
  svg: { format: "svg", options: {} },
  "svg-inkscape": { format: "svg-layered", options: {} },
  pdf: { format: "pdf", options: {} },
  ai: { format: "ai", options: {} },
  eps: { format: "eps", options: {} },
  psd: { format: "psd", options: { render: { size: PSD_SIZE } } },
  png: { format: "png", options: {} },
  figma: { format: "figma", options: {} },
};

/** The all-icons sheet: every icon in a grid, one layer per icon named by its id. */
export function sheet(ids: readonly string[]): {
  scene: { width: number; height: number; cells: { x: number; y: number; glyph: object[] }[] };
  layerNames: string[];
  name: string;
  title: string;
} {
  const rows = Math.ceil(ids.length / SHEET_COLUMNS);
  return {
    scene: {
      width: Math.min(ids.length, SHEET_COLUMNS) * SHEET_PITCH - (SHEET_PITCH - 24),
      height: rows * SHEET_PITCH - (SHEET_PITCH - 24),
      cells: ids.map((id, i) => ({
        x: (i % SHEET_COLUMNS) * SHEET_PITCH,
        y: Math.floor(i / SHEET_COLUMNS) * SHEET_PITCH,
        glyph: [{ shape: id }],
      })),
    },
    layerNames: [...ids],
    name: "deq-icons-all",
    title: "Deq icons",
  };
}

/** Files of one icon format: `<format>/<id>.<ext>` plus the all-icons sheet where it fits. */
export async function iconFiles(
  ex: Exporters,
  ids: readonly string[],
  format: IconFormat,
): Promise<ZipEntry[]> {
  const { format: f, options } = EXPORT[format];
  const entries: ZipEntry[] = [];
  if (format === "png") {
    for (const size of PNG_SIZES) {
      for (const file of await ex.exportShapes(f, ids, { render: { size } })) {
        entries.push({ name: `png/${String(size)}/${file.name}`, data: file.data });
      }
    }
  } else {
    for (const file of await ex.exportShapes(f, ids, options)) {
      entries.push({ name: `${format}/${file.name}`, data: file.data });
    }
  }
  // Figma's paste format is per icon only; the sprite is the SVG pack's extra.
  if (format !== "figma") {
    const all = sheet(ids);
    const sheetOptions = format === "png" || format === "psd" ? { render: { size: SHEET_PX } } : {};
    const [file] = await ex.exportShapes(f, [all], sheetOptions);
    if (file)
      entries.push({ name: `${format}/${all.name}.${EXTENSIONS[format]}`, data: file.data });
  }
  if (format === "svg") {
    const [sprite] = await ex.exportShapes("svg-sprite", ids);
    if (sprite) entries.push({ name: "svg/deq-icons-sprite.svg", data: sprite.data });
  }
  return entries;
}

const ICON_FONT_FILES = ["codepoints.json"];
const WEB = /^(?:Deq[\w[\],-]*\.woff2?|deq-(?:icons|leet)\.css|(?:leet-)?codepoints\.json)$/u;

/** Files of one font kind from `fonts/dist`, as `<kind>/<name>`. */
export function fontFiles(dist: string, kind: FontKind): ZipEntry[] {
  const names = readdirSync(dist);
  const pick: Record<FontKind, (n: string) => boolean> = {
    static: (n) => /^DeqIcons-Regular\.(?:otf|ttf)$/u.test(n) || ICON_FONT_FILES.includes(n),
    variable: (n) => n === "DeqIcons[DOTS,wght].ttf" || ICON_FONT_FILES.includes(n),
    color: (n) => n === "DeqIconsColor-Regular.ttf" || ICON_FONT_FILES.includes(n),
    web: (n) => WEB.test(n),
    leet: (n) => /^DeqLeet-Regular\.(?:otf|ttf)$/u.test(n) || n === "leet-codepoints.json",
    ttx: () => false,
  };
  const files =
    kind === "ttx"
      ? readdirSync(join(dist, "ttx")).map((n) => ({
          name: `ttx/${n}`,
          path: join(dist, "ttx", n),
        }))
      : names.filter(pick[kind]).map((n) => ({ name: `${kind}/${n}`, path: join(dist, n) }));
  if (files.length === 0) throw new Error(`packs: no ${kind} fonts in ${dist}: run just fonts`);
  return files
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .map((f) => ({ name: f.name, data: readFileSync(f.path) }));
}

const TOOL_NOTES: Readonly<Record<string, string>> = {
  "for-illustrator":
    "Open ai/<icon>.ai in Adobe Illustrator, or ai/deq-icons-all.ai for every icon on its own named layer. The PDFs open the same way.",
  "for-inkscape":
    "Open svg-inkscape/<icon>.svg in Inkscape. Shape layers are Inkscape layers (Layers and Objects panel); deq-icons-all.svg has one layer per icon.",
  "for-photoshop":
    "Open psd/<icon>.psd (256 px) in Adobe Photoshop; each shape layer is a Photoshop layer. Use png/<size>/ for placing.",
  "for-coreldraw":
    "Import (File > Import) the EPS or PDF files in CorelDRAW; the SVG files import too. CorelDRAW's own .cdr format has no open specification, so it is not included.",
  "for-affinity":
    "Open the SVG or PDF files in Affinity Designer, and the PSD files in Affinity Photo.",
  "for-gimp":
    "Open png/<size>/<icon>.png in GIMP, or open an SVG and choose any size in the import dialog.",
  "for-krita":
    "Open psd/<icon>.psd in Krita to keep the layers, or import an SVG as a vector layer.",
  "for-figma":
    "Drag figma/<icon>.figma.svg into Figma, or paste its contents (layers keep their names and colours). The plain SVGs work too.",
};

const DESCRIPTIONS: Readonly<Record<IconFormat | FontKind, string>> = {
  svg: "svg/: optimised SVG, one per icon; deq-icons-all.svg (every icon) and deq-icons-sprite.svg (<symbol> sprite)",
  "svg-inkscape":
    "svg-inkscape/: SVG with named Inkscape layers, one per icon, and deq-icons-all.svg",
  pdf: "pdf/: vector PDF with one Optional Content Group (layer) per shape layer, and deq-icons-all.pdf",
  ai: "ai/: Adobe Illustrator (PDF-based .ai with layers), and deq-icons-all.ai",
  eps: "eps/: Encapsulated PostScript (EPS 3.0), and deq-icons-all.eps",
  psd: `psd/: Photoshop documents (${String(PSD_SIZE)} px, one layer per shape layer), and deq-icons-all.psd`,
  png: `png/<size>/: transparent PNG at ${PNG_SIZES.join(", ")} px, and png/deq-icons-all.png`,
  figma: "figma/: SVG for pasting into Figma with concrete colours and named layers",
  static: "static/: DeqIcons-Regular.otf and .ttf (stroke width 2) and codepoints.json",
  variable: "variable/: DeqIcons[DOTS,wght].ttf (weight 100-900 = stroke 0.5-3, DOTS 50-200 %)",
  color:
    "color/: DeqIconsColor-Regular.ttf (COLRv1, COLRv0 and OT-SVG, palettes light, dark and mono)",
  web: "web/: WOFF2 and WOFF of every font, deq-icons.css, deq-leet.css and the code point tables",
  leet: "leet/: the monospaced Deq Leet font, DeqLeet-Regular.otf and .ttf, and leet-codepoints.json",
  ttx: "ttx/: every font as TTX (fontTools XML), for reading and diffing the tables",
};

const GROUP_TITLES: Readonly<Record<Pack["group"], string>> = {
  fonts: "Deq fonts",
  icons: "Deq icons",
  tools: "Deq icons",
};

/** README.txt of a pack: what it is, the version, the contents, how to open and verify it. */
export function readme(pack: Pack, version: string, count: number, date: Date): string {
  const tool = TOOL_NAMES[pack.id];
  const title = `${GROUP_TITLES[pack.group]} ${version}${tool === undefined ? "" : ` for ${tool}`}`;
  const lines = [
    title,
    "=".repeat(title.length),
    "",
    `Pack:     ${packName(pack, version)}`,
    `Version:  ${version} (tag v${version})`,
    `Date:     ${date.toISOString().slice(0, 10)}`,
    ...(pack.group === "fonts" ? [] : [`Icons:    ${String(count)}`]),
    `Release:  ${releaseUrl(version)}`,
    `Source:   ${REPO}`,
    `Website:  https://kanilabs.github.io/deq/`,
    "",
    "Contents",
    "--------",
    ...pack.contents.map((c) => `- ${DESCRIPTIONS[c]}`),
    "",
  ];
  const note = TOOL_NOTES[pack.id];
  if (note) lines.push("How to open", "-----------", note, "");
  lines.push(
    "Verify",
    "------",
    "SHA256SUMS in the release lists this ZIP; check it with:",
    `  sha256sum --ignore-missing -c SHA256SUMS`,
    "SHA256SUMS is signed with Sigstore (SHA256SUMS.sigstore.json), and every file has",
    `build provenance: gh attestation verify ${packFile(pack, version)} --repo kanilabs/deq`,
    "",
    "Licence",
    "-------",
    pack.group === "fonts"
      ? "GPL-3.0-or-later with the Font Exception (LICENSE.md): documents that embed the fonts are not covered by the GPL."
      : "GPL-3.0-or-later (LICENSE.txt).",
    "",
  );
  return lines.join("\n");
}

export interface BuildOptions {
  readonly version: string;
  readonly out: string;
  readonly date: Date;
  /** `fonts/dist`. */
  readonly fonts: string;
  readonly exporters: Exporters;
  readonly ids: readonly string[];
  /** Only these pack ids (default every pack). */
  readonly only?: readonly string[];
}

/** Build the packs; returns the written file paths. */
export async function buildPacks(o: BuildOptions): Promise<string[]> {
  mkdirSync(o.out, { recursive: true });
  const icons = new Map<IconFormat, ZipEntry[]>();
  const iconsOf = async (f: IconFormat): Promise<ZipEntry[]> => {
    let e = icons.get(f);
    if (!e) {
      e = await iconFiles(o.exporters, o.ids, f);
      icons.set(f, e);
    }
    return e;
  };
  const licence = readFileSync(join(ROOT, "LICENSE"));
  const fontLicence = readFileSync(join(ROOT, "fonts/LICENSE.md"));
  const written: string[] = [];
  for (const pack of PACKS) {
    if (o.only && !o.only.includes(pack.id)) continue;
    const root = packName(pack, o.version);
    const body: ZipEntry[] = [];
    for (const c of pack.contents) {
      if ((ICON_FORMATS as readonly string[]).includes(c))
        body.push(...(await iconsOf(c as IconFormat)));
      else body.push(...fontFiles(o.fonts, c as FontKind));
    }
    const entries: ZipEntry[] = [
      { name: `${root}/README.txt`, data: readme(pack, o.version, o.ids.length, o.date) },
      { name: `${root}/VERSION`, data: `${o.version}\n` },
      pack.group === "fonts"
        ? { name: `${root}/LICENSE.md`, data: fontLicence }
        : { name: `${root}/LICENSE.txt`, data: licence },
      ...body.map((e) => ({ name: `${root}/${e.name}`, data: e.data })),
    ];
    const path = join(o.out, packFile(pack, o.version));
    writeFileSync(path, await zip(entries, o.date, { folders: true }));
    written.push(path);
  }
  return written;
}

/** The ZIP date: `SOURCE_DATE_EPOCH` (seconds) when set, else now. */
export function buildDate(env: NodeJS.ProcessEnv = process.env): Date {
  const epoch = env["SOURCE_DATE_EPOCH"];
  if (epoch === undefined || epoch === "") return new Date();
  if (!/^\d{1,12}$/u.test(epoch)) throw new Error("packs: SOURCE_DATE_EPOCH must be whole seconds");
  return new Date(Number(epoch) * 1000);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const out = process.argv[2] ?? join(ROOT, "dist/release");
    const version = (
      JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { version: string }
    ).version;
    const dist = (pkg: string): string =>
      pathToFileURL(join(ROOT, "packages", pkg, "dist/index.js")).href;
    const fonts = join(ROOT, "fonts/dist");
    if (!existsSync(join(ROOT, "packages/exporters/dist/index.js"))) {
      throw new Error("packs: run pnpm build first");
    }
    if (!existsSync(fonts)) throw new Error("packs: fonts/dist is missing: run just fonts");
    const exporters = (await import(dist("exporters"))) as Exporters;
    const core = (await import(dist("core"))) as Core;
    const ids = core.listShapes().map((s) => s.id);
    const files = await buildPacks({ version, out, date: buildDate(), fonts, exporters, ids });
    for (const f of files) console.log(`wrote ${f}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
