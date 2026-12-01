# 25. Final audit and hardening

- Status: accepted
- Date: 2026-11-28

## Context

Deq 1.0.0 is published. Before the project is called done, every part needs one more pass: security, dependencies, accessibility, performance, documentation and test coverage. The results have to be written down so the next audit can repeat the checks and compare. Some gaps were already known: the Rust port had no coverage gate, there were no screenshot regressions, and the CLIs and decoders had a few inputs without limits.

## Decision

- **Reports in the repository.** The security review goes to `docs/security/` (one dated file per review, plus an index). The other audits go to `docs/audits/`: dependencies, accessibility, performance, tests, docs, and known limits. Each report says what was checked, how to run the check again, and what came out. Accepted risks and deliberate gaps are listed in `known-limits.md` instead of being left implicit.
- **Two more scanners, run daily.** `audit.yml` runs Semgrep (`p/default`, `p/github-actions`, `p/dockerfile`) and Trivy (`fs` with vulnerability, misconfiguration and secret scanners, failing on high or critical). Both run from images pinned by digest, alongside OSV-Scanner. They run daily rather than on every pull request, because CodeQL, zizmor, gitleaks and the lockfile audits already gate pull requests. A false positive is suppressed on the flagged line with a comment giving the reason. A rule that never applies to the project, such as Python 3.7 compatibility, is excluded in the workflow.
- **pnpm supply-chain settings.** `blockExoticSubdeps: true` lets transitive dependencies come only from the registry. `trustPolicy: no-downgrade` refuses a version published with weaker evidence (provenance, trusted publishing) than an earlier one.
- **Rust coverage gate.** `cargo llvm-cov` 0.9.1 runs in a `rust-coverage` CI job and as `just rust-coverage`, and fails below 90% line coverage. Measured coverage is 96%, after new error-path tests in `rust/deq-shapes/tests/errors.rs`. The gate is lower than the 95% used for TypeScript and Python because LLVM counts every line of the exhaustive error mappings, which the Rust lints require.
- **Property tests in the ports.** Core already used fast-check. Hypothesis (Python) and proptest (Rust) now check the same kind of invariants over random shapes and options. Valid input renders safe, well-formed SVG. Rendering is deterministic. Width and height equal the size. Titles never break out of the markup. Unknown ids and invalid options fail with a typed error. These tests run alongside the byte-for-byte golden fixtures, which remain the cross-port contract.
- **Screenshot regressions.** `apps/site/e2e/visual.spec.ts` compares seven pages (home, icon catalog, icon page, Studio, in left-to-right and right-to-left locales), each in light and dark, against baselines committed next to the spec. The baselines are Chromium on Linux, which is what CI runs. Small anti-aliasing differences are tolerated up to 1% of pixels.
- **Limits on every outside input.** The CLI interface can cap list flags (`maxItems` in `spec/cli.json`, 16 for `--sizes`), and every parser enforces it. Enum parameters in spec files have at most 64 values. Leet decoding no longer backtracks quadratically on unclosed groups. The paste field on the Leet page has the decoder's length cap.
- **No following links when writing.** The CLIs create new files exclusively (`wx`, `O_EXCL`, `create_new`). With `--force`, they write a temporary file in the same directory and rename it over the target. A link created between the check and the write is therefore never followed.
- **Allowlist for renderer SVG in the DOM.** `parseSvg` in the Studio accepts only the elements the renderers write, and refuses event handlers, `href`, `style`, `url(` and `javascript:`. This replaces the earlier denylist, so it matches the import sanitizer's approach.

## Consequences

- Each scanner, gate and report can be rerun with the commands named in the reports. The next audit can update the same files and add a new dated security review.
- After an intended visual change, someone has to review the diff and run `--update-snapshots`. Baselines made on another OS may not match the CI runner.
- Owner tasks stay outside the code: secret scanning and push protection, trusted publishers on npm and crates.io (then deleting the bootstrap tokens), and the OpenSSF Best Practices badge.
- The CSP has no Trusted Types and cannot set `frame-ancestors` on GitHub Pages. Both are recorded as known limits.
