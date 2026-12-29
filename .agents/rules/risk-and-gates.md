# Risk Classification, Gates, and Loop Rules (`risk-and-gates`)

## 1. Reversion Risk Classification (Mandatory for Every Task)

| Level | Definition | Examples | Minimum Gate |
|---|---|---|---|
| **N1** | Simple local reversion (`git revert`) | Docs, isolated tests, single new local function | Passing deterministic proofs within approved scope |
| **N2** | Coordinated reversion or structural impact | Shared helpers, CI, hooks, harness rules, `.agents/`, ownership, multi-module changes | Passing deterministic proofs + independent verification (`verifier` -> `ACCEPT`) + documented reversion method |
| **N3** | No simple undo or external impact | Permanent deletions, deleting Skills, force push, rewriting shared history, direct push to `main`, credentials/permissions, branch protection, deploy *(note: validated PR merges to `main` have standing Human Owner authorization per `git-and-security.md`)* | **Explicit prior Human Owner approval per action**, specifying: repo, target, exact action, expected effect, risks, alternatives, and recovery |

- When in doubt, escalate one level.
- Modifying barriers (rules, hooks, prohibitions, ownership) is at least **N2** and requires Human Owner approval.

## 2. Freezing & Invalidation of Previous Verifications (B.6)
- A stage accepted by `verifier` remains **frozen** (read-only for the rest of the task) while its dependencies remain unchanged.
- If a later change affects a dependency of an accepted stage: record the dependency, invalidate **only** the impacted verifications, and re-run the corresponding proofs.

## 3. Loop Stop Conditions (§6.4)
Stop immediately, preserve state (never undo or "force"), write a failure report (`governance/templates/failure-report.md`), and escalate when:
1. The same failure (same `OBSERVED`) occurs **2 times** in a row;
2. **2 correction rounds** pass without verifiable progress;
3. The **5-iteration** cap (or brief-specific limit) is reached;
4. An **N3** operation or Human Owner decision is required.
