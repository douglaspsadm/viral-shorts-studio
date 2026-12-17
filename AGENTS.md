# AGENTS.md — `viral-shorts-studio`

Fábrica **100% local e gratuita** de Shorts (`9:16`) e Longos (`16:9`):
`references/` + `research_shorts.py` → `learned-fixes.md` → `project.json` (BGM/SFX/Motion) → `asset_library.py` / `generate_images.py` → `render_short.py --strict` + `.contact_sheet.jpg` → GitHub Actions (`render-and-upload.yml`).

## 1. Regras Fixas
- **Zero OpenArt pago:** NUNCA conecte `https://mcp.openart.ai/mcp` nem chame `openart_*`. Ignore `_arquivo/`.
- **Segredos:** NUNCA leia, imprima ou commite `credentials/`, `.env` ou valores de TOKEN/SECRET.
- **Pesquisa & Referência obrigatória:** antes de criar `project.json`, consulte `references/catalog.json` + `references/<trilha>/spec.md` e rode `python3 scripts/research_shorts.py --query "<NICHO>" --days 14 --json` (fallback web se bloqueado). Registre `## Pesquisa de tendências` em `projects/<slug>/decisions.md`.
- **Separação visual rígida:**
  - `roblox-*` (Shorts `9:16` e Longos `16:9`): **sempre** `3D blocky Roblox game aesthetic` — **PROIBIDO** `papercraft`.
  - `curiosidade-*`: **sempre** estética **Papercraft** (diorama pop-up em papel cartão).
- **Ordem obrigatória (alternância 1:1):** nos Shorts (`9:16`), alterne sempre **1 Curiosidade (Papercraft) → 1 Roblox (3D Blocky)** (nunca dois seguidos do mesmo nicho; confira `STATE.md` e `projects/*/upload.json`).
- **Narração & Metadados:** NUNCA fale `"Roblox"` em `narration` (use *"nessa cidade"*, *"nesse servidor"*, *"nesse mundo"*). Sempre declare `youtube.made_for_kids: false` (público 9–18+).
- **Áudio & Motion padrão:** use `caption_style: "word_highlight"`, `caption_preset` do nicho (`roblox`/`papercraft`/`vox`), `transition` (`smoothleft`/`fade`, `0.22s`), `bgm` de `assets/bgm/` e `transition_sfx` de `assets/sfx/`.
- **Assets & QA visual:** busque primeiro em `python3 scripts/asset_library.py search-local` (ou `search-archive` no Archive.org) antes de gerar imagens; valide sempre com `--strict` e inspecione `.contact_sheet.jpg`. Erros recorrentes vão para `.agents/rules/learned-fixes.md`.
- **Agendamento obrigatório por padrão (somente via Actions):** nunca execute `upload_youtube.py`/`upload_facebook.py` com credenciais locais. Antes de agendar, rode `python3 scripts/next_slot.py --aspect <9:16|16:9> --count 2 --json` (que lê `main` e branches remotas abertas) e dispare `.github/workflows/render-and-upload.yml` (`upload=true`, `privacy=public`, `animate=true`) **um vídeo por vez**:
  1. **Sempre agendado:** deixe `publish_at` vazio (o workflow escolhe o próximo slot livre automaticamente via `scripts/next_slot.py`) ou informe um slot livre válido: Seg–Sáb `12:17`/`18:17 BRT` (`15:17Z`/`21:17Z`, `9:16`); Domingo `10:17 BRT` (`13:17Z`, `16:9`).
  2. **Nunca poste na hora nem 2 vídeos juntos**, salvo se o usuário pedir explicitamente publicação imediata (`publish_now=true`). Cron diário segue como fallback.
- **Anti-duplicação em PRs:** ao disparar `render-and-upload.yml` em branch de feature, só faça merge na `main` após o workflow gravar `upload.json` na branch.

## 2. Economia de Tokens (Antigravity)
- Siga `.agents/rules/token-efficiency.md` e respeite `.geminiignore` (não varra `_arquivo/`, `node_modules/`, `renders/`, nem binários em `projects/*/assets/`).
- Leia apenas `STATE.md`, `HANDOFF.md` e os arquivos citados via `@arquivo` ou saída `--json` dos scripts.
- Carregue Skills sob demanda via `.agents/skills-catalog.json` (tarefas simples = 0 Skills). Divida lotes em blocos curtos e reinicie o chat a partir de `STATE.md` + `HANDOFF.md` quando a sessão ficar longa.
- Desative servidores MCP e agentes em segundo plano ociosos.

## 3. Sessão & Validação
1. Início: leia `STATE.md`, `HANDOFF.md` e `.agents/rules/learned-fixes.md` (se for produzir vídeo).
2. Fim (código/skills): rode `node --test tests/validate.test.mjs` + `node scripts/governance/check-all.mjs` e atualize `STATE.md` + `HANDOFF.md` de forma enxuta.
3. Push em `projects/**/project.json` dispara apenas render de conferência (sem upload). `perf-stack` é opcional (só se já instalado).

## 4. Roteamento Rápido
| Tarefa | Agente / Skill | Script / Referência |
| --- | --- | --- |
| Produzir Shorts/Longos ponta a ponta (ou 1→3 ângulos) | `produtor-shorts-autonomo` | `references/catalog.json`, `scripts/generate_images.py` |
| Pesquisar tendências no YouTube | `youtube-trend-hunter` (`pesquisador-tendencias-shorts`) | `scripts/research_shorts.py` |
| Analisar vídeo viral (URL/`.mp4`) → `spec.md` | `analyze-viral-video` (`analisador-videos-virais`) | `scripts/analyze_video.py` |
| Criar Short de print / Roteiro / Gancho / CTA | `shorts-from-screenshot`, `shot-plan`, `ganchos-shorts`, `ctas-shorts` | — |
| Estética visual & continuidade | `papercraft`, `vox-explainer`, `one-take` | `scripts/animate_scenes.py` |
| Áudio, biblioteca & Archive.org | — | `scripts/generate_audio_assets.py`, `scripts/asset_library.py` |
| Render, QA, recorte & upload | `local-shorts-render`, `ai-clipping`, `video-resize`, `youtube-shorts-uploader` | `scripts/render_short.py`, `scripts/next_slot.py`, `.github/workflows/render-and-upload.yml` |

<!-- orbita-governance:start -->
## ORBITA Governance Addendum (STANDARD Level)
> **Authority:** Human Owner > `AGENTS.md` > `.agents/rules/*` > `.agents/skills/*`.
> **Language:** Internal governance (`HANDOFF.md`, `.agents/rules/*`, `scripts/governance/*`, commits, PRs) in **English**; user replies MAY be in **PT-BR**.

- **Handoff & checks:** maintain `HANDOFF.md` (`node scripts/governance/check-handoff.mjs`) and run `node scripts/governance/check-all.mjs` before commit.
- **Skills (§2.2.1):** use `.agents/skills-catalog.json` + `.agents/rules/skills-governance.md` before reading any `SKILL.md`; never delete Skills without Human Owner approval (N3).
- **Risk & Git:** `.agents/rules/risk-and-gates.md` (N1/N2/N3, stop after 2 identical failures / 2 stalled rounds / 5 iterations) and `.agents/rules/git-and-security.md` (dedicated branch, no secrets, N3 approval for merging to `main`/force-push/history rewrite).
<!-- orbita-governance:end -->
