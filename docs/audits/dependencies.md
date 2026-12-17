---
title: Dependency audit
---

# Dependency audit

**Result:** 0 known vulnerabilities in any lockfile, apart from one accepted build-time advisory. Every licence is compatible with GPL-3.0-or-later. Every version is pinned exactly and was at least 7 days old when added.

## Size

| Ecosystem | Lockfile         | Locked packages | Runtime dependencies of the published packages                                                                                                                     |
| --------- | ---------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| npm       | `pnpm-lock.yaml` | 1093            | `valibot` (core, generator, exporters); `@jsquash/{avif,jpeg,webp}`, `@resvg/resvg-wasm` and `ag-psd` (exporters). The other packages depend only on Deq packages. |
| Python    | `uv.lock`        | 85              | `pillow`, `resvg-py` (`deq-shapes`)                                                                                                                                |
| Rust      | `Cargo.lock`     | 73              | `regex`, `serde_json`, `resvg`, `image-webp`, `jpeg-encoder`, `unicode-normalization` (`deq-shapes`)                                                               |

Most of the npm tree is build and test tooling (Astro, Starlight, Playwright, Vitest, ESLint, TypeScript) that is never shipped.

## Policy, as checked

- **Exact pins:** `package.json` files use exact versions, and `pyproject.toml` dependency groups use `==`. In this audit the dev group (pytest, pytest-cov, Hypothesis, mypy, Ruff, pip-audit, zizmor) moved from ranges to exact pins. `Cargo.toml` uses `=x.y.z`.
- **Release age:** pnpm sets `minimumReleaseAge: 10080` (7 days). For uv and Cargo the age is checked by hand when adding or bumping a dependency. The new `proptest =1.12.0` and its lockfile additions (`rand 0.10.4`, `rand_core`, `rand_xorshift`, `getrandom 0.4.3`, `chacha20`, `unarray` and others) were all older than 7 days.
- **Registry only:** pnpm now sets `blockExoticSubdeps: true` (no git or tarball dependencies anywhere in the tree) and `trustPolicy: no-downgrade` (a version with weaker provenance than an earlier one is refused). cargo-deny denies unknown registries and git sources.
- **Exceptions:** `overrides` in `pnpm-workspace.yaml` forces a few transitive dependencies to patched versions, and one advisory is accepted (below). Both are documented in `pnpm-workspace.yaml` and [ADR 0004](../decisions/0004-security-baseline.md).

## Advisories

- `pnpm audit`, `pip-audit`, `cargo deny check advisories`, OSV-Scanner and Trivy: 0 findings.
- **Accepted:** GHSA-fc5q-39xc-vjpf, a ReDoS in picomatch ≤ 4.0.7. There is no patched release (checked 2026-11-28). It is reached only by build tools and never shipped.
- **Fixed in December 2026**, after the audit: cross-spawn 7.1.1, css-what 8.1.0, semver 7.8.6 and minimatch 11.0.10 by override (build and lint tools only), filelock 4.4.1 (pip-audit's cache) and `serde_json` 1.0.157 in the Rust crates (RUSTSEC-2026-0649, -0650 and -0659). The earlier exception for GHSA-ghv9-86vm-4v8m is removed.
- **Fixed by override (2026-12-16):** GHSA-p4f5-76q4-ffq7 in vite 8.3.5 (through `@astrojs/svelte`, development server only), overridden to 8.3.8.
- **Fixed by override:** GHSA-qxr8-q827-836c in glob 13.0.5 to 14.0.5 (through lighthouse), overridden to 14.0.6.

## Licences

- **npm** (production dependencies across the workspace, including the private site): MIT 275, Apache-2.0 10, BSD-2-Clause 9, ISC 8, BSD-3-Clause 4, MPL-2.0 3, BlueOak-1.0.0 3, OFL-1.1 2, CC0-1.0 1, MIT AND Zlib 1, LGPL-3.0-or-later 1.
  - LGPL-3.0-or-later is libvips through `sharp`, used only by the site build.
  - OFL-1.1 covers the Noto Sans and Vazirmatn UI fonts.
  - MPL-2.0 is resvg-wasm and lightningcss.
- **Rust:** cargo-deny allows only GPL-compatible licences, plus the IJG licence for `jpeg-encoder`.
- **Python:** Pillow (MIT-CMU) and resvg-py (MIT).

## Rerun

```sh
just audit                      # pnpm audit, pip-audit, cargo deny
pnpm licenses list --prod       # npm licences
cargo deny check licenses
```
