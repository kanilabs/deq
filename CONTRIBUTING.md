# Contributing to Deq

Thank you for helping. This guide covers the workflow; the [development setup](docs/dev/setup.md) covers the tools.

## Ground rules

- Follow the [Code of Conduct](CODE_OF_CONDUCT.md).
- Report security issues privately ([SECURITY.md](SECURITY.md)), never in public issues.
- Every fact, image or video added to the story needs a source.
- Only add images you have the right to share, with full credit.

## Branches (gitflow)

| Branch                                      | Purpose                        | Branches from | Merges into          |
| ------------------------------------------- | ------------------------------ | ------------- | -------------------- |
| `main`                                      | Released code only. Protected. | —             | —                    |
| `develop`                                   | Integration branch. Protected. | `main`        | —                    |
| `feature/<slug>`                            | New work                       | `develop`     | `develop` (PR)       |
| `fix/<slug>`, `docs/<slug>`, `chore/<slug>` | Fixes, docs, maintenance       | `develop`     | `develop` (PR)       |
| `release/x.y.z`                             | Release preparation            | `develop`     | `main` and `develop` |
| `hotfix/x.y.z`                              | Urgent fix to a release        | `main`        | `main` and `develop` |

Pull requests need passing CI. Feature PRs are squash-merged; release and hotfix PRs use merge commits so the history shows each release.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): summary`, for example `feat(core): add dot primitive`. Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. A `commit-msg` hook checks this.

## Before you open a PR

```sh
just ci
```

This runs linting, type checks, tests with coverage gates, builds, dependency audits and a secret scan, the same as GitHub CI.

## Keeping the docs current

A change is finished when the pages that describe it are updated **in the same pull request**. Find your change here:

| You changed                                        | Update                                                                                                                                         |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Anything a user can notice                         | `CHANGELOG.md` under `[Unreleased]`, and the guide for it in `docs/guide/`, with its drafts in `docs/ckb/guide/` and `docs/kmr/guide/`         |
| A page on the website                              | The Website table in `README.md`, the strings in all three `apps/site/src/i18n/messages/` files, and the layout notes in `apps/site/README.md` |
| A package, or its exports or options               | Its `README.md`, the Packages table in `README.md`, `docs/dev/packages.md`, then `just api-docs`                                               |
| A CLI command or flag                              | `spec/cli.json` (then regenerate), the three CLI READMEs and `docs/dev/cli.md`                                                                 |
| An export format or a shape                        | The counts in the READMEs and docs, `packages/exporters/README.md`, `docs/guide/exporting.md` and the guides in `docs/tools/` that use it      |
| A download pack                                    | `scripts/packs.ts`, the `download.pack.*` strings, `docs/dev/releasing.md` and the tool's guide in `docs/tools/`                               |
| A font                                             | `docs/fonts/README.md`, `docs/guide/fonts.md` and `docs/dev/fonts.md`                                                                          |
| How the site looks                                 | `just screenshots`, and commit the new images                                                                                                  |
| A new docs page                                    | A link in `README.md`, in `docs/index.md` and, if it is translated, in `docs/{ckb,kmr}/index.md`                                               |
| A workflow, a `just` recipe or the release process | `docs/dev/setup.md`, `docs/dev/testing.md` or `docs/dev/releasing.md`                                                                          |

READMEs of published packages are shown on npm, PyPI and crates.io, so they use full `https://` links. Don't write a version or a release status by hand in a README: use the registry badges or link to the changelog.

In Markdown, give an `<img>` a `width` but no `height`: GitHub shrinks the width to fit the page and keeps the height, which squashes the image.

`scripts/test/docs.test.ts` runs with `pnpm test` and in CI. It fails on broken links, guides, website pages or packages missing from the READMEs and indexes, wrong shape and format counts, unknown `just` recipes, images with a fixed height and out-of-date status wording. It cannot tell whether the text is right, so read the pages you touched.

## Code standards

- **TypeScript**: `strict` plus extra checks; no `any`; ESLint `strictTypeChecked`.
- **Python**: `mypy --strict`, Ruff.
- **Rust**: `clippy -D warnings`, `unsafe` forbidden, no `unwrap`/`expect`/`panic` in library code.
- Tests for every change. Coverage gates: TS and Python ≥ 95% lines, Rust ≥ 90%.
- Validate all external input. No `eval`, `new Function` or untrusted `innerHTML`.

## Licensing

By contributing, you agree that your contribution is licensed under [GPL-3.0-or-later](LICENSE).
