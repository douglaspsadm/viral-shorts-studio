# HANDOFF.md — Cross-Session State (viral-shorts-studio)

- **Current state / stage:** Resolved PR #15 merge conflicts with `main` (preserving PR #15's published `especial-domingo-regras-absurdas-03` and `longo-dossie-sombrio-01`, and renaming `main`'s unpublished 27/12 Roblox special draft to `especial-domingo-regras-absurdas-04`). Ready to merge PR #15, followed immediately by PR #16.
- **Completed (with evidence):**
  - **PR #15 Sunday `16:9` Specials (2026-12-20):** `especial-domingo-regras-absurdas-03` (44 scenes, YT `O0WveeQrXQw` / FB `2730117047419121`, `2026-12-20T13:17:00Z`) and `longo-dossie-sombrio-01` (40 scenes, YT `yEthdRi_7tc` / FB `1506607804855953`, `2026-12-20T13:37:00Z`).
  - **Orientation-agnostic check:** `scripts/render_short.py` + `.agents/rules/learned-fixes.md` updated (`min(w,h) >= 512`, `max(w,h) >= 768`).
  - **Conflict resolution:** Moved `main`'s unpublished 39-scene draft to `projects/especial-domingo-regras-absurdas-04/` (updated internal paths, validated `--strict`).
- **In progress:** Merging PR #15 -> `main` (Human Owner N3 approved), then merging PR #16.
- **Blockers & awaiting approval:** None.
- **Decisions taken (and rationale):** Kept published `-03` intact and renamed unpublished draft to `-04` to avoid colliding with YouTube upload `O0WveeQrXQw`.
- **Skills used (§2.2.1 I):** `github`.
- **Files touched:** `STATE.md`, `HANDOFF.md`, `assets/library/catalog.json`, `projects/especial-domingo-regras-absurdas-03/*`, `projects/especial-domingo-regras-absurdas-04/*`, `projects/longo-dossie-sombrio-01/*`, `scripts/render_short.py`, `.agents/rules/learned-fixes.md`.
- **Resume commands:**
  - `node --test tests/validate.test.mjs && node scripts/governance/check-all.mjs`
- **Open risks:** None.
- **Next step:** Merge PR #15, then rebase/merge PR #16 and verify `gh pr list --state open` is empty.
