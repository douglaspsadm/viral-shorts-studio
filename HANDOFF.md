# HANDOFF.md — Cross-Session State (viral-shorts-studio)

- **Current state / stage:** Upgraded CTA rules in `.agents/rules/learned-fixes.md` and produced, visually verified via `.contact_sheet.jpg`, rendered with animation, and scheduled both 2026-12-16 daily 9:16 Shorts on branch `feat/daily-shorts-2026-12-16` (PR `#7`), awaiting Human Owner N3 merge into `main`. (`Fila pendente: 0 Shorts, 0 Longos`).
- **Completed (with evidence):**
  - Updated `.agents/rules/learned-fixes.md` with the high-conversion CTA rule (polarizing 50/50 moral dilemmas and fast A-vs-B trade-offs instead of generic `"Comenta aí!"` or cold yes/no questions).
  - Researched live YouTube trends via `scripts/research_shorts.py` (`historia roblox shorts` + `curiosidades lugares reais shorts`) and checked local library (`scripts/asset_library.py search-local`).
  - Generated 12 `9:16` images via Cloudflare Workers AI (`generate-images.yml` `49803348929` and prior run), validated `--strict`, and visually inspected both `.contact_sheet.jpg` previews (`47.3s` and `49.6s`).
  - Scheduled sequentially via `render-and-upload.yml` in strict 1:1 alternation after `curiosidade-cidade-subterranea-coober-pedy` (`2026-12-16T15:17:00Z`):
    - `projects/roblox-agua-sobe-todo-minuto/` -> `2026-12-16T21:17:00Z` (18h17 BRT today) | YT `NxtIWl1umE8` | FB `1518304223573747` (`49804741500`).
    - `projects/curiosidade-ilha-troca-pais/` -> `2026-12-17T15:17:00Z` (12h17 BRT tomorrow) | YT `PYL2Z7vC0vc` | FB `1039676051805391` (`49805607955`).
  - Reindexed `assets/library/catalog.json` (203 items) and verified `node --test tests/validate.test.mjs` (20/20 PASS) + `node scripts/governance/check-all.mjs` (PASS).
- **In progress:** None on `feat/daily-shorts-2026-12-16` (PR `#7` ready for Human Owner N3 merge).
- **Blockers & awaiting approval:** Merging PR `#7` (`feat/daily-shorts-2026-12-16`) into `main` requires Human Owner N3 approval.
- **Decisions taken (and rationale):** Replaced generic `"Comenta aí!"` endings with polarizing 50/50 dilemma (`"Você puxava ele pra balsa ou deixava lá?"`) and A-vs-B trade-off (`"Espanha ou França?"`) to drive comments; ran `render-and-upload.yml` sequentially so `shorts-pipeline` concurrency never cancels pending runs.
- **Skills used in this session:** `ctas-shorts`, `youtube-trend-hunter`, `ganchos-shorts`, `papercraft`, `one-take`, `shot-plan`, `local-shorts-render` (guided by `AGENTS.md` and `.agents/rules/learned-fixes.md`).
- **Files touched:** `.agents/rules/learned-fixes.md`, `projects/roblox-agua-sobe-todo-minuto/*`, `projects/curiosidade-ilha-troca-pais/*`, `assets/library/catalog.json`, `STATE.md`, `HANDOFF.md`.
- **Resume commands:**
  - `node --test tests/validate.test.mjs && node scripts/governance/check-all.mjs`
- **Open risks:** None (`upload.json` and `facebook_upload.json` are committed on `feat/daily-shorts-2026-12-16`, preventing duplicate uploads on merge).
- **Next step:** Human Owner reviews and merges PR `#7` (`feat/daily-shorts-2026-12-16`) into `main`, and pins the suggested first comments from each project's `decisions.md` after publication.
