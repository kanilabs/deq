---
title: Performance audit
---

# Performance audit

**Result:** every audited page scores at least 95 in all four Lighthouse categories. JavaScript on pages other than the Studio stays under the 50 KB gzipped budget. Inputs that could be slow are bounded in every port.

## Website

| Check                                                      | Budget                      | Where                                                    | Result                                                               |
| ---------------------------------------------------------- | --------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------- |
| Lighthouse performance, accessibility, best practices, SEO | ≥ 95 each                   | `apps/site/e2e/lighthouse.ts`, 15 pages in three locales | All pass. On a quiet machine every page scored 100 on the final run. |
| JavaScript on non-Studio pages                             | ≤ 50 KB gzipped             | `apps/site/e2e/site.spec.ts`, 45 page and locale runs    | All pass                                                             |
| Offline                                                    | Works after the first visit | `site.spec.ts` (Workbox)                                 | Pass                                                                 |

Notes:

- On a loaded machine (the full local suite running in parallel), one run measured 91 for `/icons/kurdish-sun/` because of total blocking time. A rerun on its own scored 100. CI runs Lighthouse in a separate job, which keeps the measurement stable.
- The Studio loads its Svelte bundle, paper.js and (on the first raster export) the resvg WASM only on the Studio, Leet and Generate pages. The exporters load on the first download, not with the page.
- UI fonts are subset (`uv run deq-fonts ui-subset`), and story images ship as AVIF and WebP variants at several widths with `sizes`.

Rerun with `just site`, or `just site-lighthouse` against an existing build.

## Bounded work

Each limit is the same in the TypeScript, Python and Rust ports unless noted.

| Input                                      | Limit                                                                                                                   |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Raster side                                | 8192 px                                                                                                                 |
| Export items per call                      | 512                                                                                                                     |
| CLI `--sizes`                              | 16 sizes (new)                                                                                                          |
| Shape spec file (`deq validate`, `--spec`) | 256 KB; enum parameters have at most 64 values (new)                                                                    |
| Leet text                                  | 1024 characters, 256 glyphs, 32 lines                                                                                   |
| Leet decode input                          | 4 MB. Decoding is now linear on malformed input: 4 MB of unclosed groups takes 10 ms in TypeScript and 42 ms in Python. |
| Primitive expansion                        | 2000 items, nesting depth 6                                                                                             |
| Studio SVG import                          | 256 KB, 5000 elements                                                                                                   |
