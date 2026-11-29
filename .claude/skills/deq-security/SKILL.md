---
name: deq-security
description: Security checklist for any code, script, workflow, Dockerfile or dependency change in a Deq project. Use before writing or reviewing code.
---

# Deq security checklist

Apply to every change. Security is a requirement, not a phase.

## Code

- Strict types: TS `strict` with no `any`; Python `mypy --strict`; Rust `clippy -D warnings`, `unsafe` forbidden.
- Validate every external input (CLI arguments, files, URLs, shared designs, spec JSON) against a schema; return typed errors.
- Never use `eval`, `new Function`, or `innerHTML` with untrusted data.
- Imported SVG: rebuild it from an allowlist (the Studio's `sanitizeSvg` in `svgimport.ts`: geometry elements, checked geometry and paint attributes, no `url(…)`; allowlist parser in CLIs). Refuse DOCTYPE and entities, drop scripts, event handlers, `foreignObject`, links, text and images. Cap size and node count. Only the rebuilt tree reaches any parser that does more than read XML.
- Share links carry data only in the URL fragment, with a length cap, an inflation cap and schema validation (`share.ts`, `parseDoc`).
- File output: block path traversal and zip-slip; do not follow symlinks out of the output directory; never overwrite without `--force`. Create new files exclusively (`wx`, `O_EXCL`, `create_new`); `--force` writes a temporary file in the same directory and renames it over the target, so nothing created between check and write is followed.
- Every list or repeated input has a cap (CLI `maxItems` in `spec/cli.json`, enum `values` ≤ 64, decoder input ≤ 4 MiB). Regexes over outside input must stay linear: no nested or overlapping quantifiers; bound inner parts with a tempered token (`(?:(?!stop)[^])*?`).

## Web

- Strict CSP via `<meta>` (GitHub Pages cannot set headers), configured in `apps/site/astro.config.ts` (ADR 0012). `frame-src` only for `youtube-nocookie.com` and `kanilabs.github.io`. Scripts are allowed by hash only: Astro hashes bundled scripts and `integrations/csp.ts` hashes inline ones; never add `'unsafe-inline'` or `'unsafe-eval'` for scripts. `'wasm-unsafe-eval'` is added only to the Studio, Leet and patterns pages (`WASM_PAGES` in `integrations/csp.ts`) for the raster exporters. `'unsafe-inline'` is allowed in `style-src-attr` only (Starlight's CSS variables). Never put visitor input into inline scripts or markup. The e2e suite fails on any CSP violation. Studio (ADR 0014) never uses `innerHTML` or `{@html}`: renderer SVG goes through `src/studio/svg.ts` (DOMParser `image/svg+xml`, an element allowlist that refuses handlers, `href`, `style`, `url(` and `javascript:`, then importNode), and every design from storage, files or links goes through `parseDoc` (valibot + core `prepare`). Custom shapes (8c) from IndexedDB, files (≤ 256 KB) or designs go through `parseCustomDef` (valibot, limits, one core render) before use; booleans use paper.js `paper-core` pinned to 0.12.18 and loaded lazily (do not bump it without reviewing the late-2026 releases). Imported SVG goes through `sanitizeSvg` (`svgimport.ts`), an allowlist rebuild (ADR 0014).
- No analytics or third-party requests on the site.
- SRI for any CDN asset; self-host fonts. Iframes are `sandbox`ed with minimum permissions; never `allow-same-origin` for pages on `kanilabs.github.io` (they share the site's origin, ADR 0019).

## Supply chain

- Commit lockfiles; install with `--frozen-lockfile` / `--frozen` / `--locked`.
- Pin exact versions; pnpm `minimumReleaseAge` is 7 days, `blockExoticSubdeps` and `trustPolicy: no-downgrade` stay on (an exception needs a reason in `pnpm-workspace.yaml`). Python and Rust dependencies follow the same 7-day rule by hand. Add a package to `onlyBuiltDependencies` only if it truly needs install scripts.
- GitHub Actions: pin full commit SHAs with a `# vX.Y.Z` comment; `permissions: {}` at the top level, least privilege per job; `persist-credentials: false`; never `pull_request_target` with untrusted code. Run `actionlint` and `uv run zizmor --offline .github`.
- Scanners: CodeQL, zizmor, gitleaks and the lockfile audits gate PRs; `audit.yml` runs OSV-Scanner, Semgrep and Trivy daily (images by digest). Suppress a Semgrep false positive with `nosemgrep` on the flagged line itself and a comment giving the reason; exclude only rules that never apply, in `audit.yml`. Record accepted advisories in ADR 0004 and the current review in `docs/security/`.
- Docker: pin images by digest; verify downloads with SHA-256; run as non-root; drop capabilities.

## Before you finish

- `just ci` passes (includes gitleaks and audits). For Rust changes, `just rust-coverage` stays ≥ 90% lines.
- Anything deliberately not done goes into `docs/audits/known-limits.md`.
- No secrets, tokens or personal data in code, logs or fixtures.
