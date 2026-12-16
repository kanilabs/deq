<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/banner-dark.svg" />
  <img src="assets/brand/banner.svg" width="1280" height="320" alt="Deq · دەق: the Dot rosette logo, a yellow ring with eight green dots, beside the words Traditional Kurdish tattoo shapes as an open, parametric design system." />
</picture>

# Deq · دەق

[![CI](https://github.com/kanilabs/deq/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/kanilabs/deq/actions/workflows/ci.yml)
[![CodeQL](https://github.com/kanilabs/deq/actions/workflows/codeql.yml/badge.svg?branch=develop)](https://github.com/kanilabs/deq/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/kanilabs/deq/badge)](https://scorecard.dev/viewer/?uri=github.com/kanilabs/deq)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

</div>

**Website:** [kanilabs.github.io/deq](https://kanilabs.github.io/deq/) · **Docs:** [docs/](docs/index.md) · **Downloads:** [fonts and icon packs](https://kanilabs.github.io/deq/download/) · **Changes:** [CHANGELOG.md](CHANGELOG.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/site/public/screens/studio-en-dark.webp" />
  <img src="apps/site/public/screens/studio-en-light.webp" alt="The Deq Studio with the shape library, four Deq motifs on the canvas and the inspector." width="1280" height="800" />
</picture>

## Table of contents

- [What is Deq?](#what-is-deq)
- [What Deq provides](#what-deq-provides)
- [Install](#install)
- [Website](#website)
- [Documentation](#documentation)
- [Packages](#packages)
- [Repository layout](#repository-layout)
- [Development](#development)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)

## What is Deq?

Deq (Kurdish: دەق, also called _xal_) is the traditional tattoo art of the Kurds. Its geometric symbols (sun, moon, stars, combs, chevrons, diamonds, dots, trees) have been worn on faces and hands across Kurdistan and Mesopotamia for centuries. This project documents that history, with sources, and turns the symbols into a precise, open design system.

## What Deq provides

- A canonical, documented **shape specification** with construction maths for every shape.
- **Studio**: a responsive canvas editor to customise and export shapes (SVG, layered SVG, PDF, AI, PSD, PNG, JPG, favicon, JSX and more).
- **Icon packages** for React, Vue, Svelte, web components and plain SVG.
- **Fonts**: static, variable and color icon fonts, plus a Deq Leet font.
- **Libraries and a `deq` CLI** in TypeScript, Python and Rust, with identical output.
- **Deq Leet**: write text in Deq shapes, leetspeak-style.
- **Pattern generator**: seeded bands, grids, rosettes and borders.
- **Download packs** with every release: the fonts, the icons in each file format, and packs for Illustrator, Inkscape, Photoshop, CorelDRAW, Affinity, GIMP, Krita and Figma.
- The **Kurdish flag** and **Kurdish Sun** with exact colors, geometry and generators.
- A **story** of Deq with every source cited, in English, Sorani and Kurmanji.

### In motion

| Studio                                                                                                                                                    | Deq Leet                                                                                                                                             | Patterns                                                                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="apps/site/public/clips/studio.gif" width="800" height="450" alt="The Studio: four shapes selected in turn, nudged left and the move undone." /> | <img src="apps/site/public/clips/leet.gif" width="800" height="450" alt="Deq Leet: typing Roj baş, Kurdistan turns each letter into a deq motif." /> | <img src="apps/site/public/clips/patterns.gif" width="800" height="450" alt="The pattern generator cycling through a band, a grid, a rosette and a border with new seeds." /> |

## Install

```sh
npm install @0xdolan/deq-react        # or -vue, -svelte, -elements, -icons, -core
npm install --global @0xdolan/deq-cli # the deq command, all 23 formats
pip install deq-shapes                # Python library and deq command
cargo add deq-shapes                  # Rust library
cargo install deq-cli                 # Rust deq command
```

```tsx
import { KurdishSun } from "@0xdolan/deq-react";

<KurdishSun size={48} color="#ED2024" strokeWidth={1.5} />;
```

Without a package manager, take the fonts and icon packs from the [Downloads page](https://kanilabs.github.io/deq/download/), or the `deq` binaries for Linux, macOS and Windows and the Debian packages from the [releases](https://github.com/kanilabs/deq/releases). For a plain web page, load `<deq-icon>` [from a CDN](docs/cdn.md).

## Website

| Page                                                  | What you can do there                                           |
| ----------------------------------------------------- | --------------------------------------------------------------- |
| [Icons](https://kanilabs.github.io/deq/icons/)        | Search the 93 shapes; each has its own page, downloads and code |
| [Studio](https://kanilabs.github.io/deq/studio/)      | Design with the shapes, draw your own, and export               |
| [Deq Leet](https://kanilabs.github.io/deq/leet/)      | Write text in deq motifs                                        |
| [Patterns](https://kanilabs.github.io/deq/generate/)  | Generate bands, grids, rosettes and borders from a seed         |
| [Flag](https://kanilabs.github.io/deq/flag/)          | The flag of Kurdistan, drawn to its specification               |
| [Fonts](https://kanilabs.github.io/deq/fonts/)        | Try the icon fonts                                              |
| [Downloads](https://kanilabs.github.io/deq/download/) | Font ZIPs, icon packs by format and by design tool              |
| [Story](https://kanilabs.github.io/deq/story/)        | Nine chapters on the history of deq                             |
| [Sources](https://kanilabs.github.io/deq/sources/)    | The bibliography behind the story                               |
| [Showcase](https://kanilabs.github.io/deq/showcase/)  | Projects that use Deq                                           |
| [Brand](https://kanilabs.github.io/deq/brand/)        | The logo, colours and brand kit                                 |
| [Docs](https://kanilabs.github.io/deq/docs/)          | The guides below, with search                                   |
| [About](https://kanilabs.github.io/deq/about/)        | The project and its licence                                     |

The site is in English, Sorani and Kurmanji, and works offline once it has loaded.

## Documentation

The guides live in [`docs/`](docs/index.md) and are published on the website in English, Sorani and Kurmanji (the translations are drafts awaiting native review).

- **Using Deq:** [getting started](docs/guide/getting-started.md), [the Studio](docs/guide/studio.md), [exporting](docs/guide/exporting.md), [custom shapes](docs/guide/custom-shapes.md), [Deq Leet](docs/guide/leet.md), [pattern generator](docs/guide/generate.md), [the flag](docs/guide/flag.md), [fonts](docs/guide/fonts.md), [install and offline use](docs/guide/pwa.md).
- **Designers:** [grid and keylines](docs/designer/grid.md), [strokes and dots](docs/designer/strokes-and-dots.md), [optical corrections](docs/designer/optical-corrections.md), [construction](docs/designer/construction.md), [composition](docs/designer/composition.md), [colour and accessibility](docs/designer/colour.md).
- **Design tools:** [Inkscape](docs/tools/inkscape.md), [Illustrator](docs/tools/illustrator.md), [Photoshop](docs/tools/photoshop.md), [Figma](docs/tools/figma.md), [Affinity](docs/tools/affinity.md), [Sketch](docs/tools/sketch.md), [Canva](docs/tools/canva.md), [Blender](docs/tools/blender.md).
- **Developers:** [packages](docs/dev/packages.md), [command line](docs/dev/cli.md), [development setup](docs/dev/setup.md), [architecture](docs/dev/architecture.md), [codegen](docs/dev/codegen.md), [shape spec](docs/dev/spec.md), [adding a shape](docs/dev/adding-a-shape.md), [writing an exporter](docs/dev/exporters.md), [font pipeline](docs/dev/fonts.md), [testing](docs/dev/testing.md), [releasing](docs/dev/releasing.md), [security](docs/dev/security.md), [architecture decisions](docs/decisions/).
- **API reference:** [core](docs/api/core.md), [exporters](docs/api/exporters.md), [generator](docs/api/generator.md), [icons](docs/api/icons.md), [React](docs/api/react.md), [Vue](docs/api/vue.md), [Svelte](docs/api/svelte.md), [elements](docs/api/elements.md), [CLI package](docs/api/cli.md), [`deq` commands](docs/api/commands.md), [Python](docs/api/python.md), [Rust](docs/api/rust.md).
- **Project:** [CDN use](docs/cdn.md), [audits](docs/audits/README.md), [security reviews](docs/security/README.md), [known limits](docs/audits/known-limits.md).
- **Design:** [brand guide](docs/design/brand.md), [brand colours](docs/design/brand-colors.md), [shape spec](docs/design/shape-spec.md), [Deq Leet tables](docs/design/leet.md), [fonts](docs/fonts/README.md).

## Packages

All packages share one version. The badges show the latest version on each registry.

| Package                                         | What it is                                      | Latest                                                                                                                            |
| ----------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| [`@0xdolan/deq-core`](packages/core/)           | The reference renderer and the shape data       | [![npm](https://img.shields.io/npm/v/%400xdolan%2Fdeq-core?label=npm)](https://www.npmjs.com/package/@0xdolan/deq-core)           |
| [`@0xdolan/deq-icons`](packages/icons/)         | Icon data, SVG strings and a sprite             | [![npm](https://img.shields.io/npm/v/%400xdolan%2Fdeq-icons?label=npm)](https://www.npmjs.com/package/@0xdolan/deq-icons)         |
| [`@0xdolan/deq-react`](packages/react/)         | React components                                | [![npm](https://img.shields.io/npm/v/%400xdolan%2Fdeq-react?label=npm)](https://www.npmjs.com/package/@0xdolan/deq-react)         |
| [`@0xdolan/deq-vue`](packages/vue/)             | Vue components                                  | [![npm](https://img.shields.io/npm/v/%400xdolan%2Fdeq-vue?label=npm)](https://www.npmjs.com/package/@0xdolan/deq-vue)             |
| [`@0xdolan/deq-svelte`](packages/svelte/)       | Svelte components                               | [![npm](https://img.shields.io/npm/v/%400xdolan%2Fdeq-svelte?label=npm)](https://www.npmjs.com/package/@0xdolan/deq-svelte)       |
| [`@0xdolan/deq-elements`](packages/elements/)   | The `<deq-icon>` web component, also from a CDN | [![npm](https://img.shields.io/npm/v/%400xdolan%2Fdeq-elements?label=npm)](https://www.npmjs.com/package/@0xdolan/deq-elements)   |
| [`@0xdolan/deq-exporters`](packages/exporters/) | 23 export formats                               | [![npm](https://img.shields.io/npm/v/%400xdolan%2Fdeq-exporters?label=npm)](https://www.npmjs.com/package/@0xdolan/deq-exporters) |
| [`@0xdolan/deq-generator`](packages/generator/) | Deq Leet and patterns                           | [![npm](https://img.shields.io/npm/v/%400xdolan%2Fdeq-generator?label=npm)](https://www.npmjs.com/package/@0xdolan/deq-generator) |
| [`@0xdolan/deq-cli`](packages/cli/)             | The `deq` command for Node.js                   | [![npm](https://img.shields.io/npm/v/%400xdolan%2Fdeq-cli?label=npm)](https://www.npmjs.com/package/@0xdolan/deq-cli)             |
| [`deq-shapes`](python/deq-shapes/) (Python)     | The Python library and `deq` command            | [![PyPI](https://img.shields.io/pypi/v/deq-shapes?label=PyPI)](https://pypi.org/project/deq-shapes/)                              |
| [`deq-shapes`](rust/deq-shapes/) (Rust)         | The Rust library                                | [![crates.io](https://img.shields.io/crates/v/deq-shapes?label=crates.io)](https://crates.io/crates/deq-shapes)                   |
| [`deq-cli`](rust/deq-cli/) (Rust)               | The `deq` command for Rust                      | [![crates.io](https://img.shields.io/crates/v/deq-cli?label=crates.io)](https://crates.io/crates/deq-cli)                         |

## Repository layout

| Path                                 | Contents                                                    |
| ------------------------------------ | ----------------------------------------------------------- |
| [`packages/`](packages/)             | TypeScript packages (npm)                                   |
| [`python/`](python/)                 | Python package (PyPI)                                       |
| [`rust/`](rust/)                     | Rust crates (crates.io)                                     |
| [`apps/site/`](apps/site/)           | Website and Studio (GitHub Pages)                           |
| [`spec/`](spec/)                     | The shape specification, Leet tables and golden fixtures    |
| [`fonts/`](fonts/)                   | Font code points and licence                                |
| [`content/`](content/)               | Story chapters, bibliography and showcase                   |
| [`assets/`](assets/)                 | Images, video and the brand files                           |
| [`examples/`](examples/)             | Example apps for React, Vue, Svelte and web components      |
| [`packaging/`](packaging/)           | Debian packages and the man page                            |
| [`docs/`](docs/)                     | Documentation and [architecture decisions](docs/decisions/) |
| [`.github/`](.github/)               | CI/CD workflows, templates                                  |
| [`.claude/skills/`](.claude/skills/) | Reusable AI skills for working with Deq                     |

## Development

Requirements: Node 24 with pnpm (via Corepack), Python ≥ 3.12 with [uv](https://docs.astral.sh/uv/), Rust (via rustup; the version is pinned in `rust-toolchain.toml`), [just](https://just.systems/), [gitleaks](https://github.com/gitleaks/gitleaks), [actionlint](https://github.com/rhysd/actionlint) and [cargo-deny](https://github.com/EmbarkStudios/cargo-deny). Docker is optional.

```sh
just setup      # install dependencies, enable git hooks
just ci         # run every CI check locally
just docker-ci  # run CI in a clean container
just --list     # all tasks
```

Full guide: [docs/dev/setup.md](docs/dev/setup.md).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). The project uses gitflow: work on `feature/*` branches off `develop`. A change is finished when its docs are too: see [keeping the docs current](CONTRIBUTING.md#keeping-the-docs-current).

## Security

Please report vulnerabilities privately. See [SECURITY.md](SECURITY.md).

## License

[GPL-3.0-or-later](LICENSE) © 0xdolan
