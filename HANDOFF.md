# HANDOFF.md — Cross-Session State (viral-shorts-studio)

- **Current state / stage:** Two test Shorts created across both channel visual tracks using the upgraded BGM/SFX/Motion pipeline; 1 Short (`roblox-silencio-vale-ouro`) is `status: "ready"` with all 6 custom `9:16` 3D Blocky scenes and contact sheet verified, and 1 Short (`curiosidade-floresta-torta-polonia`) is `status: "draft"` with full Papercraft Pop-Up manifest and research ready for Cloudflare image generation in GitHub Actions.
- **Completed (with evidence):**
  - Ran live trend research (`scripts/research_shorts.py --query "historia roblox shorts" --days 14 --json`) and referenced `references/catalog.json` benchmarks in both projects' `decisions.md`.
  - Created `projects/roblox-silencio-vale-ouro/` (`status: "ready"`, 6 generated `9:16` 3D Blocky Roblox images, `word_highlight` + `roblox` preset, `smoothleft` `0.22s`, `assets/bgm/roblox_tensao_loop.mp3`, `assets/sfx/whoosh_suave.mp3`, `renders/roblox-silencio-vale-ouro.contact_sheet.jpg`). Passed `render_short.py --validate-only --strict`, `upload_youtube.py --dry-run`, and `upload_facebook.py --dry-run`.
  - Created `projects/curiosidade-floresta-torta-polonia/` (`status: "draft"`, 6-scene Papercraft Pop-Up manifest, `word_highlight` + `papercraft` preset, `fade` `0.22s`, `assets/bgm/curiosidade_papercraft_loop.mp3`, `assets/sfx/pop_virada.mp3`, `decisions.md`). Passed YouTube and Facebook `--dry-run` metadata validation; awaiting Cloudflare Workers AI image generation in Actions.
  - Fixed `AI_HORDE_ANON_DIMS` in `scripts/generate_images.py` from `(576, 1024)` to `(320, 576)` / `(576, 320)` so anonymous AI Horde calls no longer fail with HTTP `403 KudosUpfront`.
  - Reindexed `assets/library/catalog.json` (145 total items) and updated `STATE.md`.
- **In progress:** None (ready for commit/push and GitHub Actions dispatch).
- **Blockers & awaiting approval:** No local `CLOUDFLARE_API_TOKEN` or `edge-tts` in the sandbox container, so full `.mp4` render and `curiosidade-floresta-torta-polonia` image generation run in GitHub Actions (`render-and-upload.yml`). Merging to `main` or deleting Skills requires Human Owner approval (N3).
- **Decisions taken (and rationale):** Kept `curiosidade-floresta-torta-polonia` as `status: "draft"` instead of using mismatched images or blocking the `ready` validation gate; once Cloudflare generates its 6 `768x1344` Papercraft scenes, flip it to `ready`.
- **Skills used in this session:** `youtube-trend-hunter`, `ganchos-shorts`, `ctas-shorts`, `papercraft`, `one-take`, `shot-plan` (guided by `AGENTS.md` and `.agents/rules/learned-fixes.md`).
- **Files touched:** `projects/roblox-silencio-vale-ouro/project.json`, `projects/roblox-silencio-vale-ouro/decisions.md`, `projects/roblox-silencio-vale-ouro/assets/cena_01..06.jpg`, `projects/curiosidade-floresta-torta-polonia/project.json`, `projects/curiosidade-floresta-torta-polonia/decisions.md`, `scripts/generate_images.py`, `assets/library/catalog.json`, `STATE.md`, `HANDOFF.md`.
- **Resume commands:**
  - `node --test tests/validate.test.mjs`
  - `node scripts/governance/check-handoff.mjs && node scripts/governance/check-skills-governance.mjs`
  - `npm run lint && npm run build`
- **Open risks:** Anonymous AI Horde queue latency exceeded 90s; rely on Cloudflare Workers AI (`flux-2-klein-4b`) in GitHub Actions for fast high-res generation.
- **Next step:** Commit and push the two test Shorts, inspect `roblox-silencio-vale-ouro` in the web studio (`QA Visual` tab), and dispatch `render-and-upload.yml` in GitHub Actions to render/publish `roblox-silencio-vale-ouro` and generate images for `curiosidade-floresta-torta-polonia`.
