---
title: Security
---

# Security

- [Security policy](../../SECURITY.md): supported versions and how to report a vulnerability.
- [Security review, December 2026](review-2026-12.md): the changes in 1.1.0.
- [Security review, November 2026](review-2026-11.md): the pre-1.0 audit. It covers every scanner's result, a manual review of the website, the Studio and the three CLIs, and what was fixed.

The scanners run on every pull request (`ci.yml`, `codeql.yml`), daily (`audit.yml`: OSV-Scanner, Semgrep, Trivy, full CI in Docker) and weekly (`scorecard.yml`). Locally, `just audit` and `just secrets` run the dependency audits and gitleaks.
