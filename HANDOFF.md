# HANDOFF.md — Cross-Session State (viral-shorts-studio)

- **Current state / stage:** PR #19 merged into `main`. On `feat/batch-2026-12-25-shorts`, all 4 new `9:16` Shorts were created, generated (`32/32` images via Actions), rendered locally `--strict`, visually QA'd & approved, marked `status: "ready"`, and reindexed (`472` assets). Combined with ready `longo-e-se-eletricidade-acabasse` (`16:9`), **5/5 videos are ready to schedule**, but **upload is BLOCKED** because both YouTube OAuth secrets expired (`invalid_grant: Token has been expired or revoked.`, 7-day OAuth Testing cap).
- **Completed (with evidence):**
  - **PR #19 merged into `main`:** all 5 scheduled videos from `2026-12-24` landed on `main` (plus cron migration of `curiosidade-estrada-some-no-mar`, YT `qIdVQDIIx2Y`).
  - **Images generated sequentially (`generate-images.yml`, `mark_ready=false`):**
    - `roblox-nota-de-prova-e-dinheiro`: run `51799835343` (6 imgs, 38s).
    - `roblox-quem-manda-sao-as-criancas`: run `51799965264` hit Cloudflare `3030` filter on `small blocky girl`/`adult`; sanitized prompts (`805b839`) and succeeded in run `51800675887` (6 imgs, 45s).
    - `curiosidade-espaco-sem-traje`: run `51800834574` (10 imgs, 59s).
    - `curiosidade-porta-do-inferno-kola`: run `51801023181` (10 imgs, 51s).
  - **Local `--strict` renders & Visual QA (`32/32` approved):** `nota-de-prova` (`39.3s`), `criancas` (`38.9s`), `espaco-sem-traje` (`50.8s`), `kola` (`54.0s`) — all contact sheets inspected with zero defects.
  - **Asset library:** `assets/library/catalog.json` reindexed to `472` items (+32).
  - **Drive backup (partial):** `1/4` archived & deleted (`curiosidade-estrada-some-no-mar.zip`, `8.50 MB`); `3/4` (`47.55 MB`) hit transient `gdrive` 403 `RATE_LIMIT_EXCEEDED` on shared GCP project.
- **In progress:** Running tests/governance checks and opening PR #20 (`feat/batch-2026-12-25-shorts` -> `main`).
- **Blockers & awaiting approval:**
  1. **`YOUTUBE_TOKEN` (Channel 1 — `roblox`) expired** (`run 51801720105`: `invalid_grant: Token has been expired or revoked.`).
  2. **`YOUTUBE_TOKEN_CURIOSIDADES` (Channel 2 — `curiosidades`) expired** (`run 51802267985`: `invalid_grant: Token has been expired or revoked.`).
  - Human Owner must re-run `--auth-only` for both channels locally, update both GitHub Secrets, and switch OAuth Consent Screen from **Testing** to **In production** to stop 7-day expiry.
- **Decisions taken (and rationale):** Stopped dispatching remaining 3 uploads immediately after both channel tokens returned `invalid_grant` to avoid wasting Actions minutes. Left all 4 Shorts in `status: "ready"` without `upload.json` so they schedule cleanly once tokens are updated.
- **Skills used (§2.2.1 I):** `github`, `gdrive`.
- **Files touched:** `projects/{roblox-nota-de-prova-e-dinheiro,roblox-quem-manda-sao-as-criancas,curiosidade-espaco-sem-traje,curiosidade-porta-do-inferno-kola}/{project.json,decisions.md,assets/*}`, `assets/library/catalog.json`, `STATE.md`, `HANDOFF.md`.
- **Resume commands:**
  - `python3 scripts/upload_youtube.py --auth-only` (update secret `YOUTUBE_TOKEN`)
  - `python3 scripts/upload_youtube.py --auth-only --channel curiosidades` (update secret `YOUTUBE_TOKEN_CURIOSIDADES`)
  - `python3 scripts/archive_actions_artifacts.py --delete`
  - `node --test tests/validate.test.mjs && node scripts/governance/check-all.mjs`
- **Open risks:** Both daily cron pipelines will fail uploads until both YouTube OAuth secrets are refreshed.
- **Next step:** Refresh both YouTube OAuth tokens (+ switch OAuth app to `In production`), merge PR #20, then dispatch sequential uploads for the 5 ready videos (`nota-de-prova`, `criancas`, `espaco-sem-traje`, `kola`, `longo-e-se-eletricidade-acabasse`).
