---
title: Tests and coverage
---

# Tests and coverage

Measured on 2026-11-28 with `just ci`, which runs the same stages as the GitHub CI: lint, typecheck, test, build, audit and secrets. Every stage passed.

## Coverage gates

| Language   | Tool                       | Gate                                              | Where                                     |
| ---------- | -------------------------- | ------------------------------------------------- | ----------------------------------------- |
| TypeScript | Vitest with V8 coverage    | 95% lines, functions and statements; 90% branches | each package's `vitest.config.ts`         |
| Python     | pytest-cov                 | 95% (`--cov-fail-under=95`)                       | `pyproject.toml`                          |
| Rust       | cargo-llvm-cov 0.9.1 (new) | 90% lines (`--fail-under-lines 90`)               | `rust-coverage` job, `just rust-coverage` |

The Rust gate is lower because LLVM counts every line of the exhaustive error mappings that the Rust lints require ([ADR 0025](../decisions/0025-final-audit.md)).

## Results

| Suite                                       | Tests |  Lines |     Branches |
| ------------------------------------------- | ----: | -----: | -----------: |
| `@0xdolan/deq-core`                         |   421 |   100% |       97.73% |
| `@0xdolan/deq-icons`                        |   114 |   100% |       98.14% |
| `@0xdolan/deq-react`                        |    99 |   100% |         100% |
| `@0xdolan/deq-vue`                          |    99 |   100% |         100% |
| `@0xdolan/deq-svelte`                       |    99 |   100% |         100% |
| `@0xdolan/deq-elements`                     |   103 |   100% |        92.5% |
| `@0xdolan/deq-exporters`                    |   119 | 99.19% |       92.33% |
| `@0xdolan/deq-generator`                    |    32 | 99.63% |       97.43% |
| `@0xdolan/deq-cli`                          |   162 | 97.19% |       94.85% |
| `@0xdolan/deq-site` (unit)                  |   400 |  98.4% |       92.54% |
| Python (`deq_shapes` and the build scripts) |   765 |    99% | not measured |
| Rust (`deq-shapes`, `deq-cli`)              |    44 | 96.01% | not measured |

Rust line coverage was 85.55% before this audit. The new error-path tests in `rust/deq-shapes/tests/errors.rs` cover colours, option, registry, parameter, primitive, path, compose and flag errors, and every port export format. Some Rust tests each loop over a whole fixture set, so the Rust test count is low for what it checks.

Rerun with `just test` and `just rust-coverage`.

## Cross-language contracts

- **Golden fixtures:** 352 SVG and PDF files in `spec/fixtures/` (shapes, options, parameters, compositions, flag and Leet scenes). Core, the Python port and the Rust port must match them byte for byte.
- **CLI cases:** 129 shared cases in `spec/fixtures/cli-cases.json`, recorded from the Node CLI. The Python and Rust CLIs replay every case on Linux, macOS and Windows. The new case `usage-too-many-sizes` covers the `--sizes` cap.
- **Property tests:** fast-check (core), Hypothesis (`python/deq-shapes/tests/test_properties.py`, new) and proptest (`rust/deq-shapes/tests/properties.rs`, new). They check that valid input renders safe SVG, that rendering is deterministic, that width and height equal the size, that titles never break out of the markup, and that unknown ids fail.

## Website

- **End to end:** Playwright, with axe and offline checks. It runs on desktop Chromium plus a phone project for the Studio and Leet pages: 124 passed and 5 skipped (see [accessibility](accessibility.md) for the skipped tests).
- **Screenshot regressions (new):** `apps/site/e2e/visual.spec.ts` has 14 baselines: home, icon catalog, icon page and Studio in left-to-right and right-to-left locales, each in light and dark. All 14 matched on a second run. The baselines are Chromium on Linux.
- **Lighthouse:** every category is at least 95 on the sampled pages in all three locales (see [performance](performance.md)).
- **Links:** 487 built pages, 0 broken internal links.

## Tools that need extra software

`just test-tools` runs the exporter tests that need Inkscape 1.4+ and Ghostscript. CI runs them in the `exporter-tools` job with `DEQ_REQUIRE_TOOLS=1`. `just deb-test` installs the Debian packages on Ubuntu 24.04 and 26.04 in Docker.
