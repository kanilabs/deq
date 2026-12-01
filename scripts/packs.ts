/**
 * The download packs attached to every GitHub Release: fonts by kind, icons by file format
 * and icons by design tool. The list is shared by `scripts/build-packs.ts` (which writes the
 * ZIPs) and the website's download page (which links to them), so both always agree.
 *
 * Every file name carries the version, and every ZIP holds one folder of the same name with
 * a README.txt, a VERSION file and the licence, so unpacked folders of two versions never mix.
 */

/** The repository, for release links. */
export const REPO = "https://github.com/kanilabs/deq";

/** Icon file formats a pack can hold, each written by `@0xdolan/deq-exporters`. */
export const ICON_FORMATS = [
  "svg",
  "svg-inkscape",
  "pdf",
  "ai",
  "eps",
  "psd",
  "png",
  "figma",
] as const;
export type IconFormat = (typeof ICON_FORMATS)[number];

/** Font groups, each a set of files from `fonts/dist`. */
export const FONT_KINDS = ["static", "variable", "color", "web", "leet", "ttx"] as const;
export type FontKind = (typeof FONT_KINDS)[number];

export interface Pack {
  /** Stable id: the file name without the `deq-` prefix and the version. */
  readonly id: string;
  readonly group: "fonts" | "icons" | "tools";
  /** Icon formats (icons and tools) or font kinds (fonts) in the pack, in folder order. */
  readonly contents: readonly (IconFormat | FontKind)[];
}

/** Every pack, in the order the download page and the release list them. */
export const PACKS: readonly Pack[] = [
  { id: "fonts", group: "fonts", contents: FONT_KINDS },
  { id: "fonts-static", group: "fonts", contents: ["static"] },
  { id: "fonts-variable", group: "fonts", contents: ["variable"] },
  { id: "fonts-color", group: "fonts", contents: ["color"] },
  { id: "fonts-web", group: "fonts", contents: ["web"] },
  { id: "fonts-leet", group: "fonts", contents: ["leet"] },
  { id: "fonts-ttx", group: "fonts", contents: ["ttx"] },
  ...ICON_FORMATS.map((f): Pack => ({ id: `icons-${f}`, group: "icons", contents: [f] })),
  { id: "for-illustrator", group: "tools", contents: ["ai", "pdf"] },
  { id: "for-inkscape", group: "tools", contents: ["svg-inkscape"] },
  { id: "for-photoshop", group: "tools", contents: ["psd", "png"] },
  { id: "for-coreldraw", group: "tools", contents: ["eps", "pdf", "svg"] },
  { id: "for-affinity", group: "tools", contents: ["svg", "pdf", "psd"] },
  { id: "for-gimp", group: "tools", contents: ["png", "svg"] },
  { id: "for-krita", group: "tools", contents: ["psd", "svg", "png"] },
  { id: "for-figma", group: "tools", contents: ["figma", "svg"] },
];

/** The design tool each `for-<tool>` pack is made for (names only: no vendor logos). */
export const TOOL_NAMES: Readonly<Record<string, string>> = {
  "for-illustrator": "Adobe Illustrator",
  "for-inkscape": "Inkscape",
  "for-photoshop": "Adobe Photoshop",
  "for-coreldraw": "CorelDRAW",
  "for-affinity": "Affinity",
  "for-gimp": "GIMP",
  "for-krita": "Krita",
  "for-figma": "Figma",
};

/** File extension of each icon format. */
export const EXTENSIONS: Readonly<Record<IconFormat, string>> = {
  svg: "svg",
  "svg-inkscape": "svg",
  pdf: "pdf",
  ai: "ai",
  eps: "eps",
  psd: "psd",
  png: "png",
  figma: "svg",
};

/** Short label of each icon format, for buttons and tables (file-type names, not translated). */
export const FORMAT_LABELS: Readonly<Record<IconFormat, string>> = {
  svg: "SVG",
  "svg-inkscape": "Inkscape SVG",
  pdf: "PDF",
  ai: "AI",
  eps: "EPS",
  psd: "PSD",
  png: "PNG",
  figma: "Figma SVG",
};

/** Icon formats offered one icon at a time on each icon page (vector formats only). */
export const SINGLE_FORMATS = ["svg", "svg-inkscape", "pdf", "ai", "eps"] as const;
export type SingleFormat = (typeof SINGLE_FORMATS)[number];

const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/u;

function checkVersion(version: string): string {
  if (!SEMVER.test(version)) throw new Error(`packs: not a version: ${JSON.stringify(version)}`);
  return version;
}

/** The folder inside a pack's ZIP, and the ZIP's name without `.zip`: `deq-icons-ai-1.1.0`. */
export function packName(pack: Pack, version: string): string {
  return `deq-${pack.id}-${checkVersion(version)}`;
}

/** The release asset name. GitHub turns `~` into `.`; versions here never contain `~`. */
export function packFile(pack: Pack, version: string): string {
  return `${packName(pack, version)}.zip`;
}

/** The tag of a version: `v1.1.0`. */
export function tagOf(version: string): string {
  return `v${checkVersion(version)}`;
}

/** The GitHub Release page of a version. */
export function releaseUrl(version: string): string {
  return `${REPO}/releases/tag/${tagOf(version)}`;
}

/** The download URL of a pack in the release of `version`. */
export function packUrl(pack: Pack, version: string): string {
  return `${REPO}/releases/download/${tagOf(version)}/${packFile(pack, version)}`;
}
