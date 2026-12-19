# HANDOFF.md — Cross-Session State (viral-shorts-studio)

- **Current state / stage:** Produced, visually verified, and scheduled both 2026-12-19 daily Shorts on branch `feat/daily-shorts-2026-12-19` using the full Actions-first workflow (`draft` -> sequential `generate-images.yml` -> local `--strict` render + `.contact_sheet.jpg` QA -> `ready` -> sequential `render-and-upload.yml`). Library reindexed to `279` items. PR ready for Human Owner N3 merge approval.
- **Completed (with evidence):**
  - **Channel 1 (`roblox`) — `projects/roblox-nao-pode-olhar-pra-tras/`:** *"Nessa Cidade Quem Olha pra Trás Vira Estátua"* (`42.0s`, 6 scenes `768×1344` via `generate-images.yml` run `50545809790`, 3/6 scenes animated via Wan 2.2 ZeroGPU in `render-and-upload.yml` run `50546811967`). Visual QA passed on `.contact_sheet.jpg`. Scheduled for `2026-12-21T15:17:00Z` (`12h17 BRT`): YT `87GMXpAlqwE`, FB `1525237242836848`.
  - **Channel 2 (`curiosidades`) — `projects/curiosidade-areia-movedica-te-engole/`:** *"Se Você Cair na Areia Movediça, Ela Te Engole?"* (`41.9s`, documentary `-2Hz`, `voice_rate: "+6%"`, 10 dark cinematic scenes `768×1344` via `generate-images.yml` run `50545939013`, 3/10 scenes animated via Wan 2.2 ZeroGPU in `render-and-upload.yml` run `50547292497`). Visual QA passed on `.contact_sheet.jpg` after trimming narration from initial `66.7s` draft to `41.9s`. Scheduled for `2026-12-21T21:37:00Z` (`18h37 BRT`): YT `c-XL64_5wC8`, FB `1526504492714857` (shared Page fallback).
  - **Asset library:** Reindexed `assets/library/catalog.json` to `279` items.
  - **Previous milestones (on `main` `b737035`):** PR #12 (image-gen Actions guardrails), PR #13 (`roblox-sombra-que-fugiu` & `curiosidade-e-se-insetos-sumissem`), and scheduled migration of `curiosidade-caverna-floresta-vietna`.
- **In progress:** Opening PR for `feat/daily-shorts-2026-12-19` -> `main` (awaiting Human Owner N3 approval to merge).
- **Blockers & awaiting approval:** Explicit Human Owner approval required to merge PR into `main` (N3).
- **Decisions taken (and rationale):** Trimmed narration and bumped `voice_rate` to `+6%` on `curiosidade-areia-movedica-te-engole` so the 10-beat documentary lands at `41.9s` (~4.2s/beat) instead of `66.7s`. Kept `publish_now=false` default so both Shorts auto-scheduled cleanly without colliding with existing `2026-12-19` and `2026-12-21T15:37Z` slots.
- **Skills used (§2.2.1 I):** `none`.
- **Files touched:** `projects/roblox-nao-pode-olhar-pra-tras/{project.json,decisions.md,assets/cena_01..06.jpg,upload.json,facebook_upload.json}`, `projects/curiosidade-areia-movedica-te-engole/{project.json,decisions.md,assets/cena_01..10.jpg,upload.json,facebook_upload.json}`, `assets/library/catalog.json`, `STATE.md`, `HANDOFF.md`.
- **Resume commands:**
  - `node --test tests/validate.test.mjs && npm run lint && npm run build && node scripts/governance/check-all.mjs`
- **Open risks:** Daily quota budget stays healthy (only 2 manual uploads triggered on `2026-12-19` UTC). Previous 2026-12-18 note still applies if not yet cleaned up: duplicate `lEqFbyL3RvE` / FB `1537035354980601` in YouTube Studio / Meta Business Suite.
- **Next step:** Human Owner reviews and merges the PR for `feat/daily-shorts-2026-12-19` into `main`.
