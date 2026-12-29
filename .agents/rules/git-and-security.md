# Git, Security, and Operational Barrier Rules (`git-and-security`)

## 1. Preservation Before Branching (B.5)
Before creating any working branch:
1. Run `git --no-optional-locks status --short` and `git stash list`.
2. If local modifications, untracked files, or stashes exist that do not belong to the task, **DO NOT** run `checkout`, `stash`, `reset`, or `clean`. Preserve them intact and consult the Human Owner.

## 2. Git Conventions
- **Branches:** always work on a dedicated branch (`feat/<slug>`, `fix/<slug>`, `docs/<slug>`, `chore/<slug>`). Never commit directly to `main`.
- **Commits:** small, atomic Conventional Commits in English explaining *why*.
- **PRs:** written in English with objective, scope, N1/N2/N3 classification, proof commands and results, risk, reversion method, and `verifier` verdict (when N2+).
- **Merging to `main`:** **Standing Human Owner authorization (2026-12-29):** agents MAY open and merge PRs into `main` automatically (`gh pr merge --merge --delete-branch`) without per-PR confirmation once all deterministic proofs (`node --test tests/validate.test.mjs`, `node scripts/governance/check-all.mjs`) pass and anti-duplication (`upload.json` committed on branch) is verified. Force-push, history rewrite, and direct pushes to `main` remain strictly forbidden / N3.

## 3. Secrets & Sanitization (R11, B.9)
- Never print, copy into reports, or store in memory values of tokens, passwords, API keys, URLs with credentials, or sensitive environment variables.
- If a secret is found: record **only** type, file/line, and impact, recommend rotation to the Human Owner, and **DO NOT** rewrite shared history.
- Run `node scripts/governance/check-secrets.mjs` before committing.

## 4. Logical Ownership vs. Technical Barrier (B.2, B.7)
- Without worktree/filesystem isolation between agents, ownership is **operational exclusivity** verified by `node scripts/governance/check-ownership.mjs`, not an OS-level technical barrier.
- Concurrent writes to the same working tree MUST be **serialized**.
- Versioned Git hooks in `scripts/hooks/` (enabled via `git config core.hooksPath scripts/hooks`) mitigate secret commits, direct commits/pushes to `main`, and force-pushes, but can be bypassed locally with `--no-verify` — therefore they are a configurable local barrier, not a substitute for remote branch protection (unavailable on private GitHub Free repos).
- Barrier tests (§8.6) MUST run exclusively in a disposable sandbox (`/tmp/...`), never destructively on the real repository.
