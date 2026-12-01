---
title: Known limits
---

# Known limits

What Deq 1.0 deliberately does not do, or cannot do on its current platform. Each entry says why and what would change it.

## Security and platform

- **No `frame-ancestors` and no other header-only protections.** GitHub Pages cannot send response headers, and browsers ignore `frame-ancestors` in a `<meta>` CSP. The site has no logged-in state or actions worth clickjacking. Moving to a host with headers would allow `frame-ancestors 'none'`, `Cross-Origin-Opener-Policy` and HSTS preload.
- **No Trusted Types (`require-trusted-types-for 'script'`).** Svelte 5 and Astro islands build DOM from HTML templates without a Trusted Types policy. Renderer output enters the DOM only through `svg.ts` (XML parsing and an element allowlist) and imported SVG through the `sanitizeSvg` rebuild. Revisit when Svelte supports a policy.
- **Dependabot is not used**, by the owner's decision, so Scorecard keeps a Dependency-Update-Tool alert. Updates are made by hand. Exact pins, the 7-day release age, the daily OSV, Semgrep and Trivy scans and dependency review on every pull request keep this safe.
- **Single maintainer.** Scorecard's Code-Review alert stays open while most changes have no second reviewer.
- **GitHub secret scanning is off.** gitleaks scans history and the working tree in CI. Turning on secret scanning and push protection is recommended.
- **Long-lived registry tokens** (`NPM_TOKEN`, `CARGO_REGISTRY_TOKEN`) remain until trusted publishing is set up on npm and crates.io.
- **Accepted advisories:** GHSA-fc5q-39xc-vjpf in picomatch, used only by build tools, has no fix yet. GHSA-ghv9-86vm-4v8m in cross-spawn (ESLint only, Windows only) is accepted until its fix is 7 days old on 2026-12-05.

## Features

- **The Python and Rust ports export 8 of the 23 formats** (`svg`, `svg-layered`, `svg-sprite`, `pdf`, `png`, `jpg`, `webp`, `ico`) and exit with code 4 for the rest. AI, PSD, EPS, AVIF, Figma, JSX and the other formats need the Node exporters (ADR 0011).
- **Leet decoding reads only the `basic` level**, rendered with the same options used to write it. Advanced and full glyphs and restyled output read as U+FFFD (ADR 0015).
- **Design tool guides:** only the Inkscape guide was tested end to end. The other seven are based on cited vendor documentation and say so (ADR 0022).
- **Translations:** the Sorani and Kurmanji guides, designer docs and tool guides are drafts until native speakers review them. Each page shows a notice.
- **Studio on touch screens:** pointer drags (moving by drag, marquee selection, drag and drop from the library) are replaced by taps, fields and arrow keys on phones.
- **Screenshot baselines are Linux-only.** `visual.spec.ts` compares against baselines rendered by Chromium on Linux, which is what CI runs. Update them on Linux only (`--update-snapshots`), never from macOS or Windows.

## Testing

- **Exporter checks with Inkscape and Ghostscript** run only in the `exporter-tools` CI job and with `just test-tools`. Elsewhere they are skipped when the tools are missing.
- **Debian packages** are tested on Ubuntu 24.04 and 26.04 in Docker. Other distributions are not tested.
