# HANDOFF.md — Cross-Session State (viral-shorts-studio)

- **Current state / stage:** Published Sunday `16:9` long video (`especial-domingo-regras-absurdas-02`, YT `R1VawN1Qx2g`), codified strict 1:1 Short alternation (`1 Curiosity (Papercraft) -> 1 Roblox (3D Blocky)`) and PR anti-duplication rule, and produced + rendered + dispatched `roblox-proibido-pedir-desculpa` (`9:16`, 48.2s, 3D blocky) for immediate `public` upload on branch `feat/sunday-long-video-2026-12-13`.
- **Completed (with evidence):**
  - Published `especial-domingo-regras-absurdas-02` (`16:9`) via `render-and-upload.yml` (run `49102936002`; `upload.json` + `facebook_upload.json` synced to branch).
  - Audited all 24 `projects/*` folders and recent Actions logs: 0 unuploaded projects; identified `curiosidade-mar-sem-costa-sargacos` duplication (PR #2 merged before `upload.json` landed) and old `roblox-3-palavras` stuck in `private`.
  - Updated `AGENTS.md`, `.agents/agents/produtor-shorts-autonomo.md`, and `STATE.md` with strict 1:1 Short posting order (`1 Curiosity -> 1 Roblox`) and PR anti-duplication rule.
  - Produced and rendered `projects/roblox-proibido-pedir-desculpa/` (`9:16`, 6 scenes, 3D blocky Roblox aesthetic, 48.2s, `--strict` exit 0).
  - Verified with `node scripts/governance/check-all.mjs` and `node --test tests/validate.test.mjs`.
- **In progress:** GitHub Actions `render-and-upload.yml` immediate `public` upload for `roblox-proibido-pedir-desculpa`, plus PR #3 awaiting Human Owner N3 merge to `main` (ONLY after `upload.json` lands on the branch).
- **Blockers & awaiting approval:** Merge of PR #3 (`feat/sunday-long-video-2026-12-13` -> `main`, N3 operation — Human Owner).
- **Decisions taken (and rationale):** Because the last Short on the channel was Curiosity (`curiosidade-mar-sem-costa-sargacos`), posted `roblox-proibido-pedir-desculpa` (3D Blocky Roblox) immediately to restore the 1:1 rhythm; next Short MUST be Curiosity (Papercraft).
- **Skills used in this session:** `youtube-trend-hunter`, `ganchos-shorts`, `ctas-shorts`, `one-take`, `shot-plan`.
- **Files touched:** `AGENTS.md`, `.agents/agents/produtor-shorts-autonomo.md`, `STATE.md`, `HANDOFF.md`, `projects/especial-domingo-regras-absurdas-02/*`, `projects/roblox-proibido-pedir-desculpa/*`.
- **Resume commands:**
  - `node scripts/governance/check-all.mjs`
  - `node --test tests/validate.test.mjs`
- **Open risks:** Do NOT merge PR #3 until `render-and-upload.yml` commits `projects/roblox-proibido-pedir-desculpa/upload.json` to `feat/sunday-long-video-2026-12-13`, otherwise `main`'s cron would duplicate the Short.
- **Next step:** Human Owner waits for `roblox-proibido-pedir-desculpa` Actions run to commit `upload.json`, merges PR #3 into `main`, and optionally deletes the duplicate 7-view `curiosidade-mar-sem-costa-sargacos` copy in YouTube Studio.
