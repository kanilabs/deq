---
title: Accessibility audit
---

# Accessibility audit

**Result:** 0 serious or critical axe violations on every checked page, in light and dark themes, left to right and right to left. Lighthouse accessibility is 100 on all 15 audited pages.

## What runs

| Check                                      | Where                            | Scope                                                                                                                                                                            |
| ------------------------------------------ | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| axe-core (`wcag2a`, `wcag2aa`, `wcag21aa`) | `apps/site/e2e/site.spec.ts`     | 15 page types (home, icons, an icon page, flag, fonts, brand, about, docs, a guide, story index and two chapters, sources, showcase, and more) in en, ckb (RTL) and kmr: 45 runs |
| axe in the dark theme                      | `site.spec.ts`                   | Theme switch, persistence across reloads, `wcag2aa`                                                                                                                              |
| axe on Studio, Leet and Generate           | `studio.spec.ts`, `leet.spec.ts` | Desktop and a Pixel 7 viewport, dialogs open                                                                                                                                     |
| `lang` and `dir` on every page             | `site.spec.ts`                   | Every locale                                                                                                                                                                     |
| Lighthouse accessibility ≥ 95              | `apps/site/e2e/lighthouse.ts`    | 15 pages                                                                                                                                                                         |
| Screenshot regression                      | `apps/site/e2e/visual.spec.ts`   | Light and dark, LTR and RTL                                                                                                                                                      |

Rerun with `just site`. Playwright reported 124 passed and 5 skipped; the skipped tests are the pointer-drag cases on the phone viewport (mobile uses taps, fields and arrow keys instead) and the narrow-screen tab bar on desktop.

## Manual checks

- **Keyboard:** every Studio command has a shortcut (listed in the shortcuts dialog). The canvas, library, inspector and layers panel are reachable with Tab. The arrow keys move the selection, and Escape closes dialogs and clears the selection.
- **Focus:** focus stays visible in both themes. Studio dialogs are native modal `<dialog>` elements, which keep focus inside and return it to the opener when they close.
- **Motion:** the animated logo and lightbox transitions respect `prefers-reduced-motion`.
- **Text alternatives:** icons render with `role="img"` and a `<title>` when titled, or `aria-hidden` when decorative. Story images carry alt text in three languages (`content/story/images.json`).
- **Right to left:** Sorani pages use `dir="rtl"`. Layout uses logical properties, and the Studio panels mirror.

## Known gaps

- The Studio canvas is a pointer-first editor. Every action has a keyboard path, but drawing a custom path point by point has no non-pointer alternative beyond typing path data in the shape editor.
- The ckb and kmr guides are drafts awaiting review by native speakers (each page says so).
