# 26. Download packs, font formats and the release body

- Status: accepted
- Date: 2026-12-01

## Context

Releases attached three hand-made ZIPs: the fonts, the icon SVGs and the icon PNGs. Designers asked for the icons in the formats their tools open (Illustrator, Inkscape, Photoshop, CorelDRAW, Affinity, GIMP, Krita, Figma), one icon at a time and all at once, and for the fonts in more formats. The exporters already write every format, but nothing put them together for a release. The website showed no version, the GitHub Release body was only the changelog section, and the ZIPs had no root folder, so two unpacked versions mixed.

## Decision

- **One list of packs.** `scripts/packs.ts` lists every pack: the fonts (all and one per kind: static, variable, colour, web, Leet, TTX), the icons by format (SVG with a sprite, Inkscape SVG, PDF, AI, EPS, PSD, PNG, Figma SVG) and the icons by design tool. The release workflow (through `scripts/build-packs.ts`), the release notes and the website's `/download/` page all read it, so they always agree.
- **Versioned names and a root folder.** Each pack is `deq-<id>-<version>.zip` holding one folder `deq-<id>-<version>/` with `README.txt` (version, tag, date, contents, how to open, how to check), `VERSION`, the licence and the files. The version is checked against SemVer before any name is built.
- **One file per icon plus an all-icons file.** Every icon pack has one file per icon and, except Figma's paste format, `deq-icons-all.<ext>`: every icon on a 10-column grid. It is a generator scene, and each cell's layer is named after its icon id through the new `layerNames` of a `SceneItem`, so the layers panel in Illustrator, Inkscape or Photoshop lists `kurdish-sun`, not `c17`.
- **Tool packs use tool names, not logos.** Vendor logos are trademarks, so the download page and the READMEs use the tool's name and generic format labels. CorelDRAW gets EPS, PDF and SVG, which it imports; there is no open writer for its own CDR format, so we do not claim one.
- **Reproducible ZIPs.** `SOURCE_DATE_EPOCH` (the tagged commit's time) dates every entry, and the ZIP writer is deterministic, so a rebuild of a tag gives the same bytes and the same checksums.
- **More font formats.** Every TrueType and CFF font is also written as WOFF 1.0 next to WOFF2 (the CSS lists WOFF2 first, then WOFF), every font is dumped as TTX XML for reading and diffing, and the colour font gains COLRv0 layers built from the same paints, for renderers that know only COLRv0. fontbakery passes with the new records.
- **Per-icon downloads on the site.** Each icon page links the icon as Inkscape SVG, PDF, AI and EPS next to the plain SVG, from static endpoints `download/<format>/<id>.<ext>` built with the exporters. The service worker does not precache them.
- **Version in the footer, header and footer on the release.** The site footer reads "Made with ♥ by 0xdolan · Source · Docs · Downloads · Site · v<version>", the version linking to its GitHub Release. `scripts/release-notes.ts --release` wraps the changelog section in a header (links, install commands, the download table) and a footer (cosign, checksum and attestation commands, licence, the same "Made with" line with the compare link).

## Consequences

- A release has about 25 more files; all are covered by `SHA256SUMS`, its Sigstore signature and the provenance attestation.
- A new pack or format is one entry in `scripts/packs.ts` plus a `download.pack.<id>` string in each locale; the tests check the ids, names and coverage.
- The site build writes 465 more small files (93 icons in five formats).
