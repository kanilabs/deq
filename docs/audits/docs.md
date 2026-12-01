---
title: Documentation audit
---

# Documentation audit

**Result:** every planned guide, reference and translation exists. Generated references are current (tests fail when they go stale). Internal links resolve. No TODO markers are left.

| Area                   | Location                                                   | Status                                                                                                        |
| ---------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| User guides (9)        | `docs/guide/`, drafts in `docs/{ckb,kmr}/guide/`           | Complete in en; ckb and kmr drafts for every page                                                             |
| Developer guides       | `docs/dev/`                                                | Complete (English only, by design)                                                                            |
| Designer docs          | `docs/designer/`, drafts in `docs/{ckb,kmr}/designer/`     | Complete                                                                                                      |
| Design tool guides (8) | `docs/tools/`, drafts in `docs/{ckb,kmr}/tools/`           | Complete. Inkscape was tested; the others say they are based on cited vendor docs.                            |
| API references         | `docs/api/` (9 npm packages, Python, Rust, `deq` commands) | Generated and checked fresh by `test/api-docs.test.ts` in each package, `deq-spec lint` and the CLI generator |
| Man page               | `packaging/man/deq.1`                                      | Generated from `spec/cli.json`                                                                                |
| Decisions              | `docs/decisions/` (ADRs 0001–0025)                         | Every phase has one                                                                                           |
| Story and sources      | `content/story/`, `content/sources.json`                   | Nine chapters in three locales, every claim cited                                                             |
| Security and audits    | `docs/security/`, `docs/audits/`                           | Added in this audit                                                                                           |

## Checks

- `pnpm --filter @0xdolan/deq-site links`: 487 built pages, 0 broken internal links. External URLs are listed with `--external` and checked by hand; their status is recorded in `docs/research/`.
- Comments and public docs no longer cite the private planning document. The ADRs now say "the original plan", and the code comments state the rule directly.
- READMEs of every published package link to the docs site and the API reference.
