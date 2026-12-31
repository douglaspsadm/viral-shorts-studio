# AGENTS.md — `viral-shorts-studio`

Fábrica **100% local e gratuita** de Shorts (`9:16`) e Longos (`16:9`):
`references/` + `research_shorts.py` → `learned-fixes.md` → `project.json` (`status: "draft"`, BGM/SFX/Motion) → `asset_library.py` / `.github/workflows/generate-images.yml` (`generate_images.py` via Actions) → `render_short.py --strict` + `.contact_sheet.jpg` → `status: "ready"` → GitHub Actions (`render-and-upload.yml`).

## 1. Regras Fixas
- **Zero OpenArt pago:** NUNCA conecte `https://mcp.openart.ai/mcp` nem chame `openart_*`. Ignore `_arquivo/`.
- **Segredos:** NUNCA leia, imprima ou commite `credentials/`, `.env` ou valores de TOKEN/SECRET.
- **Pesquisa & Referência obrigatória:** antes de criar `project.json`, consulte `references/catalog.json` + `references/<trilha>/spec.md` e rode `python3 scripts/research_shorts.py --query "<NICHO>" --days 14 --json` (fallback web se bloqueado). Registre `## Pesquisa de tendências` em `projects/<slug>/decisions.md`.
- **2 Canais Independentes & Separação Visual Rígida (NUNCA misturar públicos):**
  - **Canal 1 (`channel: "roblox"`):** exclusivamente `roblox-*` (`9:16`) e `especial-*` / `longo-roblox-*` (`16:9`). Estética **sempre** `3D blocky Roblox game aesthetic` (**PROIBIDO** `papercraft`), `caption_preset: "roblox"`, `voice_pitch: "+6Hz"`, `category_id: "20"`, `contains_synthetic_media: false`, secrets `YOUTUBE_TOKEN` (+ `FB_PAGE_ID`/`FB_PAGE_ACCESS_TOKEN`).
  - **Canal 2 (`channel: "curiosidades"`):** exclusivamente `curiosidade-*` (`9:16`, `references/curiosidades-shorts/spec.md`) e `longo-*` não-Roblox (`16:9`, `references/curiosidades-longos/spec.md`). Estética **sempre Cinematográfico Fotorrealista / Sombrio (Documentário)** (**PROIBIDO** `papercraft` e **PROIBIDO** `#roblox`/`roblox` em título, descrição, tags ou prompt), `caption_preset: "cinematic"`, `voice_pitch: "-2Hz"` (ou `"+0Hz"` documental), `transition: "fadeblack"`, `bgm: "assets/bgm/curiosidade_cinematic_loop.mp3"` (`9:16`) ou `"assets/bgm/curiosidade_longo_doc_loop.mp3"` (`16:9`), `transition_sfx: "assets/sfx/swoosh_cinematico.mp3"` (ou `"assets/sfx/sub_drop_revelacao.mp3"`), `category_id: "27"` (Educação) ou `"24"` (Entretenimento), `contains_synthetic_media: true`, secret YouTube `YOUTUBE_TOKEN_CURIOSIDADES`; no Facebook usa `FB_PAGE_ID_CURIOSIDADES`/`FB_PAGE_ACCESS_TOKEN_CURIOSIDADES` se configurado ou **compartilha automaticamente a Página principal (`FB_PAGE_ID`/`FB_PAGE_ACCESS_TOKEN`)** para vídeos novos sem `facebook_upload.json`.
  - *Legado:* a skill `.agents/skills/papercraft/` e projetos já publicados permanecem preservados (nunca apagar Skills sem aprovação N3). Vídeos antigos de curiosidades já postados no Canal 1 (`upload.json` com `channel: "roblox"`) migram para o Canal 2 em ritmo de **no máximo 1 por dia** (`--max-per-day 1`, sem duplicar no Facebook).
- **Ritmo & Retenção v2 (os 2 canais):** todo Short `9:16` abre com gancho de **≤ 8–9 palavras (`0–2.5s`)**, `"motion": "snap_zoom"`, `"hook_sfx"` em `0.0s`, `"voice_rate": "+12%"`, `"trim_silence": true`, `"auto_punch_in": true` e fecha em **Loop Sem Costura** (ou corte seco + dilema no comentário fixado). No **Canal 1 (`roblox`)**, produza **8 cenas rápidas (`28–36s`)** com ganchos de apelo duplo (**Mães 25–44 + Crianças**: família, proteção, injustiça, confissão ou humor concreto). No **Canal 2 (`curiosidades`)**, produza **10–12 cenas ultra-curtas (`2.8–3.5s`, `32–42s` total)** contando **1 única micro-história ou cenário *"E se..."*** com quebra de padrão aos `12–15s` (proibido lista genérica solta); em Longos (`16:9`), siga `references/curiosidades-longos/spec.md` (documentário temático de 8–12 min em 4–6 capítulos).
- **Narração & Metadados:** NUNCA fale `"Roblox"` em `narration` (use *"nessa cidade"*, *"nesse mundo"*, *"naquela escola"*). Sempre declare `youtube.made_for_kids: false` (público 9–18+).
- **Áudio & Motion padrão:** use `caption_style: "word_highlight"`, `caption_preset` do canal (`roblox` | `cinematic` | `vox`), `voice_rate: "+12%"` em Shorts, `voice_pitch` do canal (`+6Hz` Roblox | `-2Hz` ou `+0Hz` Curiosidades), `hook_sfx` (`impacto_seco.mp3` Roblox | `sub_drop_revelacao.mp3` Curiosidades), `transition` (`smoothleft` | `fadeblack` | `fade`, `0.22s`), `bgm` de `assets/bgm/` e `transition_sfx` de `assets/sfx/`.
- **Assets & QA visual (geração via GitHub Actions obrigatória):** busque primeiro em `python3 scripts/asset_library.py search-local` (ou `search-archive` no Archive.org) antes de gerar imagens. As chaves `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` e `NVIDIA_API_KEY` ficam nos **GitHub Actions Secrets** (não na VM local); **PROIBIDO** rodar `scripts/generate_images.py` localmente sem `CLOUDFLARE_API_TOKEN`/`NVIDIA_API_KEY` no ambiente (isso cairia no AI Horde anônimo lento em `320×576`). Fluxo obrigatório: criar `project.json` com `"status": "draft"` → `git push` na branch de feature → disparar `gh workflow run generate-images.yml --ref <branch> -f project_path=projects/<slug>/project.json -f provider=auto -f mark_ready=false` (**1 projeto por vez**, `concurrency: group: image-gen`; use `-f force=true` para sobrescrever imagens existentes defeituosas) → `git pull --rebase` → renderizar localmente com `render_short.py --strict` e inspecionar `.contact_sheet.jpg` → **só então** marcar `"status": "ready"`. Erros recorrentes vão para `.agents/rules/learned-fixes.md`.
- **Agendamento obrigatório isolado por canal (somente via Actions):** nunca execute `upload_youtube.py`/`upload_facebook.py` com credenciais locais. Antes de agendar, rode `python3 scripts/next_slot.py --aspect <9:16|16:9> --channel <roblox|curiosidades> --count 2 --json` (que lê `main` e branches remotas abertas) e dispare `.github/workflows/render-and-upload.yml` (`upload=true`, `privacy=public`, `animate=true`, `channel=<roblox|curiosidades>`) **um vídeo por vez**:
  1. **Sempre agendado (`publish_now=false`, padrão):** deixe `publish_at` vazio (o workflow resolve o próximo slot livre do canal via `scripts/next_slot.py`, aplicando `--max-per-day 1` em migrações de legados) ou informe um slot livre válido do canal:
     - **Canal 1 (`roblox`):** Seg–Sáb `12:17`/`18:17 BRT` (`15:17Z`/`21:17Z`, `9:16`); Domingo `10:17 BRT` (`13:17Z`, `16:9`).
     - **Canal 2 (`curiosidades`):** Seg–Sáb `12:37`/`18:37 BRT` (`15:37Z`/`21:37Z`, `9:16` — legados apenas no slot `12:37` em 1/dia); Domingo `10:37 BRT` (`13:37Z`, `16:9`).
  2. **Lote diário obrigatório = sempre 5 vídeos/dia (no teto da cota GCP):** sempre que o usuário pedir o processo/lote de vídeos do dia, produza e agende **5 vídeos** (trabalhando no limite diário de 5 uploads da cota gratuita YouTube Data API v3, balanceando os 2 canais e especiais `16:9` de domingo quando abertos) para manter folga contínua na agenda e nunca faltar vídeo. **Nunca poste na hora nem 2 vídeos juntos**, salvo se o usuário pedir explicitamente publicação imediata (`publish_now=true`).
- **Anti-duplicação em PRs:** ao disparar `render-and-upload.yml` em branch de feature, só faça merge na `main` após o workflow gravar `upload.json` na branch.
- **Backup no Google Drive & limpeza do Actions (os 2 canais):** o GitHub Free limita armazenamento de artifacts em `0.5 GB/mês` (`retention-days: 1` em `render-and-upload.yml`). Após execuções de upload (ou ao limpar backlog), rode `python3 scripts/archive_actions_artifacts.py --delete` para salvar cada artifact em `YouTube /github-actions-backup/{roblox|curiosidades}` no Drive, confirmar tamanho exato em bytes e deletar do Actions.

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
| Produzir Shorts/Longos ponta a ponta (ou 1→3 ângulos) | `produtor-shorts-autonomo` | `references/catalog.json`, `.github/workflows/generate-images.yml`, `scripts/generate_images.py` |
| Pesquisar tendências no YouTube | `youtube-trend-hunter` (`pesquisador-tendencias-shorts`) | `scripts/research_shorts.py` |
| Analisar vídeo viral (URL/`.mp4`) → `spec.md` | `analyze-viral-video` (`analisador-videos-virais`) | `scripts/analyze_video.py` |
| Criar Short de print / Roteiro / Gancho / Loop & CTA | `shorts-from-screenshot`, `shot-plan`, `viral-hooks-engine`, `ganchos-shorts`, `ctas-shorts` | `docs/PROMPTS-E-AGENTES.md` |
| Estética visual & continuidade | `one-take`, `vox-explainer`, `papercraft` (legado) | `scripts/animate_scenes.py` |
| Áudio, biblioteca & Archive.org | — | `scripts/generate_audio_assets.py`, `scripts/asset_library.py` |
| Render, QA, recorte & upload (2 canais) | `local-shorts-render`, `ai-clipping`, `video-resize`, `youtube-shorts-uploader` | `scripts/render_short.py`, `scripts/next_slot.py`, `.github/workflows/render-and-upload.yml` |

<!-- orbita-governance:start -->
## ORBITA Governance Addendum (STANDARD Level)
> **Authority:** Human Owner > `AGENTS.md` > `.agents/rules/*` > `.agents/skills/*`.
> **Language:** Internal governance (`HANDOFF.md`, `.agents/rules/*`, `scripts/governance/*`, commits, PRs) in **English**; user replies MAY be in **PT-BR**.

- **Handoff & checks:** maintain `HANDOFF.md` (`node scripts/governance/check-handoff.mjs`) and run `node scripts/governance/check-all.mjs` before commit.
- **Skills (§2.2.1):** use `.agents/skills-catalog.json` + `.agents/rules/skills-governance.md` before reading any `SKILL.md`; never delete Skills without Human Owner approval (N3).
- **Risk & Git:** `.agents/rules/risk-and-gates.md` (N1/N2/N3, stop after 2 identical failures / 2 stalled rounds / 5 iterations) and `.agents/rules/git-and-security.md` (dedicated branch, no secrets; **standing Human Owner authorization** to open and auto-merge PRs into `main` once all deterministic checks pass and `upload.json` is committed on the branch; N3 approval still required for force-push, history rewrite, and permanent deletions).
<!-- orbita-governance:end -->
