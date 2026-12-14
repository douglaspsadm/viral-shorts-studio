# Antigravity Token Efficiency & Context Hygiene (`token-efficiency.md`)

> Applied whenever operating this repository inside Google Antigravity or any CLI coding agent.

1. **Restrict read scope (`@file` + `.geminiignore`):** Never scan `_arquivo/`, `node_modules/`, `renders/`, or all `projects/*`. Target only the active project folder and consult `assets/library/catalog.json` via `python3 scripts/asset_library.py search-local` instead of reading the raw JSON.
2. **Keep session state compact & restart long chats:** Read only `STATE.md` + `HANDOFF.md` at session start. When switching tasks or after long debug loops (or >5 min idle cold-turns), start a fresh chat anchored on `STATE.md` + `HANDOFF.md` instead of dragging stale history.
3. **Progressive Skill loading (0–3 Skills max):** Consult `.agents/skills-catalog.json` first; load `SKILL.md` only for Skills strictly required for the current step. Simple edits use zero Skills.
4. **Modular execution blocks:** Break multi-video runs into focused stages (`Spec/Script` → `Assets` → `Render + Visual QA` → `Publish`) and prefer lighter models for routine edits, reserving heavy models for planning/debugging.
5. **Disable idle MCPs & background agents:** Keep unused MCP servers, browser tabs, and background swarm agents off. Never enable `openart` MCP.
