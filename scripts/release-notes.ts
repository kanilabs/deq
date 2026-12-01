/**
 * Prints the `CHANGELOG.md` section of one version (ADR 0024), or with `--release` the whole
 * GitHub Release body: a header (install, downloads), the section and a footer (checks,
 * licence, links). Fails when the section is missing or empty, so a release never goes out
 * without notes.
 *
 *   node scripts/release-notes.ts 1.0.0-rc.1
 *   node scripts/release-notes.ts --release 1.1.0
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { PACKS, REPO, packFile, packUrl, tagOf } from "./packs.ts";
import type { Pack } from "./packs.ts";
import { pep440 } from "./version.ts";

/** The website. */
export const SITE = "https://kanilabs.github.io/deq/";

/** The body of the `## [version]` section, without its heading. */
export function releaseNotes(changelog: string, version: string): string {
  const lines = changelog.split("\n");
  const start = lines.findIndex((line) => line.startsWith(`## [${version}]`));
  if (start < 0) throw new Error(`CHANGELOG.md has no "## [${version}]" section`);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## ["));
  const body = (end < 0 ? rest : rest.slice(0, end))
    .filter((line) => !/^\[[^\]]+\]: /.test(line))
    .join("\n")
    .trim();
  if (body === "") throw new Error(`CHANGELOG.md: the ${version} section is empty`);
  return `${body}\n`;
}

const GROUPS: readonly [Pack["group"], string][] = [
  ["fonts", "Fonts"],
  ["icons", "Icons by format"],
  ["tools", "Icons by design tool"],
];

/** The compare link of `version` from the changelog's link references, if there is one. */
function compareLink(changelog: string, version: string): string | undefined {
  const line = changelog.split("\n").find((l) => l.startsWith(`[${version}]: `));
  return line?.slice(version.length + 4).trim();
}

/** The GitHub Release body: header, the changelog section and footer. */
export function releaseBody(changelog: string, version: string): string {
  const notes = releaseNotes(changelog, version);
  const tag = tagOf(version);
  const downloads = GROUPS.map(([group, title]) => {
    const links = PACKS.filter((p) => p.group === group)
      .map((p) => `[${packFile(p, version)}](${packUrl(p, version)})`)
      .join(" · ");
    return `| ${title} | ${links} |`;
  });
  const compare = compareLink(changelog, version);
  return [
    `**Deq ${version}**: traditional Kurdish tattoo (deq) motifs as an open, parametric design system.`,
    `[Website](${SITE}) · [Docs](${SITE}docs/) · [Downloads](${SITE}download/) · [Changelog](${REPO}/blob/${tag}/CHANGELOG.md)`,
    "",
    "## Install",
    "",
    "```sh",
    `npm install @0xdolan/deq-icons@${version}   # or deq-core, deq-react, deq-vue, deq-svelte, deq-elements`,
    `pip install deq-shapes==${pep440(version)}`,
    `cargo install deq-cli --version ${version} --locked`,
    "```",
    "",
    "The CLI binaries (`deq-" +
      version +
      "-<target>`) and the Debian packages (`deq-cli`, `fonts-deq`) are attached below.",
    "",
    "## Downloads",
    "",
    "Every ZIP holds one folder named like the file, with a README.txt, a VERSION file and the licence.",
    "",
    "| Pack | Files |",
    "| --- | --- |",
    ...downloads,
    "",
    "## Changes",
    "",
    notes.trimEnd(),
    "",
    "---",
    "",
    "**Verify the downloads**",
    "",
    "```sh",
    "cosign verify-blob SHA256SUMS --bundle SHA256SUMS.sigstore.json \\",
    `  --certificate-identity "${REPO}/.github/workflows/release.yml@refs/tags/${tag}" \\`,
    "  --certificate-oidc-issuer https://token.actions.githubusercontent.com",
    "sha256sum --ignore-missing -c SHA256SUMS",
    "gh attestation verify <file> --repo kanilabs/deq",
    "```",
    "",
    "GPL-3.0-or-later; the fonts add the Font Exception. A CycloneDX SBOM (`deq-" +
      version +
      ".cdx.json`) lists every dependency.",
    "",
    `Made with ♥ by [0xdolan](https://github.com/0xdolan) · [Source](${REPO}) · [Docs](${SITE}docs/) · [Site](${SITE}) · ${compare ? `[${tag}](${compare})` : tag}`,
    "",
  ].join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const full = args[0] === "--release";
  const version = (full ? args[1] : args[0])?.replace(/^v/, "");
  try {
    if (!version) throw new Error("usage: node scripts/release-notes.ts [--release] <version>");
    const changelog = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
    process.stdout.write(full ? releaseBody(changelog, version) : releaseNotes(changelog, version));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
