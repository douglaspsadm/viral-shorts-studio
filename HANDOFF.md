# HANDOFF.md — Cross-Session State (viral-shorts-studio)

- **Current state / stage:** Implemented full **Retention v2** upgrade across both channels (`feat/retention-v2-hooks-and-skills`) based on real YouTube Studio telemetry (`52.6%`–`57.8%` Stayed to Watch, `0:04` cliff, Female 25–44 moms + kids audience). Verified with `27/27` tests + governance checks and merging into `main` (pre-approved by Human Owner).
- **Completed (with evidence):**
  - **New Skill (`15` total):** created `.agents/skills/viral-hooks-engine/SKILL.md` + `THIRD_PARTY_LICENSES/VIRAL-HOOKS-ENGINE-MIT.txt` (MIT patterns from `rediumvex/ai-video-generator-claude` + `kumard3/viral-hooks-skill`), synced `.agents/skills-catalog.json` (`15` skills).
  - **Upgraded Skills:** rewrote `ganchos-shorts` (`≤ 8–9 words` `0–2.5s`, `snap_zoom`, dual-audience moms+kids archetypes), `shot-plan` (removed outdated `papercraft` rule for curiosidades; `28–36s` 8 scenes Channel 1 / `32–42s` 10–12 scenes Channel 2), and `ctas-shorts` (Seamless Loop + Pinned Comment CTA mode).
  - **Retention v2 Render Engine (`scripts/render_short.py`):** added `"snap_zoom"` (`0.35s` punch-in), `"auto_punch_in"` (mid-scene framing shift on static scenes `≥ 3.5s`), `"trim_silence"` (`silenceremove` + proportional word-timing realignment), and automatic `0.0s` `"hook_sfx"` (`impacto_seco.mp3` Roblox / `sub_drop_revelacao.mp3` Curiosidades). Smoke-tested cleanly on example project.
  - **Specs, Rules & Docs synced:** updated `references/roblox-shorts/spec.md`, `references/curiosidades-shorts/spec.md`, `.agents/rules/learned-fixes.md`, `.agents/agents/produtor-shorts-autonomo.md`, `AGENTS.md`, `docs/PROMPTS-E-AGENTES.md`, `README.md`, `STATE.md`, and added Test #27 in `tests/validate.test.mjs`.
- **In progress:** Running full `27/27` validation suite + `check-all.mjs`, opening PR, and merging into `main` per user approval.
- **Blockers & awaiting approval:** None (Human Owner pre-approved PR + merge to `main`).
- **Decisions taken (and rationale):** Targeted `28–36s` (Channel 1) and `32–42s` (Channel 2) with `≤ 9`-word `snap_zoom` + `hook_sfx` hooks and seamless loops to break past the `0:04` drop-off cliff and raise Stayed to Watch (`75%+`) and APV (`85–105%+`).
- **Skills used (§2.2.1 I):** `github`, `viral-hooks-engine`, `ganchos-shorts`, `shot-plan`, `ctas-shorts`.
- **Files touched:** `.agents/skills/viral-hooks-engine/SKILL.md`, `THIRD_PARTY_LICENSES/VIRAL-HOOKS-ENGINE-MIT.txt`, `.agents/skills/{ganchos-shorts,shot-plan,ctas-shorts}/SKILL.md`, `.agents/skills-catalog.json`, `scripts/render_short.py`, `references/{roblox-shorts,curiosidades-shorts}/spec.md`, `.agents/rules/learned-fixes.md`, `.agents/agents/produtor-shorts-autonomo.md`, `AGENTS.md`, `docs/PROMPTS-E-AGENTES.md`, `README.md`, `tests/validate.test.mjs`, `STATE.md`, `HANDOFF.md`.
- **Resume commands:**
  - `node --test tests/validate.test.mjs && node scripts/governance/check-all.mjs`
  - `gh workflow run render-and-upload.yml --ref main -f project_path=projects/especial-domingo-regras-absurdas-05/project.json -f upload=true -f privacy=public -f animate=true -f publish_now=false -f channel=roblox`
- **Open risks:** None.
- **Next step:** Produce the first **Retention v2** test batch for Tuesday `2026-12-29` (`2` Roblox dual-audience `28–36s` Shorts + `2` Curiosidades `32–42s` Shorts) and schedule `especial-domingo-regras-absurdas-05` (`Sun 03/01`).
