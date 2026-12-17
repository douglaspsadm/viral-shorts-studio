# STATE.md — Session State (`viral-shorts-studio`)

- **Repo:** `douglaspsadm/viral-shorts-studio` · **Atualizado:** 2026-12-17
- **Estúdio Web local:** Express + Vite + React na porta `3000` (`server.ts`, `server-lib.ts`, `src/*`) com abas **Projetos**, **Assets** (203 itens + Archive.org, incluindo filtro `Cinematográfico`), **Referências** (9 vídeos + **1→3 Ângulos**), **Agenda**, **Validador** e **Skills e Agentes**.

## Arquitetura de 2 Canais Independentes
- **Canal 1 (`channel: "roblox"`):** exclusivamente `roblox-*` (`9:16`) e `especial-*` / `longo-roblox-*` (`16:9`). Estética **3D Blocky Roblox**, `caption_preset: "roblox"`, `category_id: "20"`, `YOUTUBE_TOKEN` (+ `FB_PAGE_ID`/`FB_PAGE_ACCESS_TOKEN`). Crons: Seg–Sáb `12h17`/`18h17 BRT`, Dom `10h17 BRT`.
- **Canal 2 (`channel: "curiosidades"`):** exclusivamente `curiosidade-*` (`9:16`, e `longo-*` não-Roblox). Estética **Cinematográfico Fotorrealista / Sombrio** (substituindo Papercraft; `papercraft` preservado apenas como legado), **10–12 cenas curtas (`3.5–4.5 s`, `45–55 s` total)** em micro-história / *"E se..."*, `caption_preset: "cinematic"`, `transition: "fadeblack"`, `bgm: "assets/bgm/especial_longo_ambiente.mp3"`, `transition_sfx: "assets/sfx/impacto_seco.mp3"`, `category_id: "27"`/`"24"`, `contains_synthetic_media: true`, **zero `#roblox`**, `YOUTUBE_TOKEN_CURIOSIDADES` (+ opcional `FB_PAGE_ID_CURIOSIDADES`/`FB_PAGE_ACCESS_TOKEN_CURIOSIDADES`). Crons: Seg–Sáb `12h37`/`18h37 BRT`.

## Infraestrutura Atual
- **Skills ativas (14):** catalogadas em `.agents/skills-catalog.json` (carregar sob demanda; `_arquivo/` ignorado via `.geminiignore`; `papercraft` mantida como legado).
- **Agentes (3):** `produtor-shorts-autonomo`, `pesquisador-tendencias-shorts`, `analisador-videos-virais`.
- **Referências (`references/`):** `README.md`, `catalog.json` e 3 `spec.md` com 9 vídeos reais PT-BR + thumbnails locais (`roblox-shorts`, `roblox-longos`, `curiosidades-shorts` atualizado para Cinematográfico Sombrio).
- **Scripts principais:** `research_shorts.py`, `analyze_video.py`, `asset_library.py` (`style=roblox|cinematic|papercraft|...`), `generate_images.py` (retry 3030 separado por canal), `animate_scenes.py` (HF ZeroGPU), `render_short.py` (preset `cinematic` + validação editorial de 2 canais), `upload_youtube.py` (`--channel`), `upload_facebook.py` (`--channel`).
- **Passo a passo do 2º canal:** documentado em `docs/GUIA-PASSO-A-PASSO.md` (Passo 6 — Brand Account vinculada, mesmo `client_secret.json` + novo `YOUTUBE_TOKEN_CURIOSIDADES`).

## Fila & Publicação
- **Fila pendente (`status: "ready"`, sem `upload.json`):** 0 Shorts (`9:16`), 0 Longos (`16:9`).
- **Últimos produzidos/agendados:** `curiosidade-ilha-troca-pais` (17/12 12h17 BRT), `roblox-agua-sobe-todo-minuto` (16/12 18h17 BRT), `curiosidade-cidade-subterranea-coober-pedy` (16/12 12h17 BRT), `roblox-passos-contados` (15/12 18h17 BRT), `curiosidade-floresta-torta-polonia` (15/12 12h17 BRT), `roblox-silencio-vale-ouro` (14/12).
- **Testes:** `node --test tests/validate.test.mjs` (23 testes) + `npm run lint` + `npm run build` + `node scripts/governance/check-all.mjs`.

## Marcos Recentes
- **2026-12-17 (Separação em 2 Canais & Novo Estilo Curiosidades):** isolados Canal 1 (`roblox`) e Canal 2 (`curiosidades`) em `upload_youtube.py`, `upload_facebook.py`, `render-and-upload.yml`, `render_short.py`, `generate_images.py`, `asset_library.py`, `server*.ts`, `src/*`, `AGENTS.md`, `references/` e `docs/GUIA-PASSO-A-PASSO.md`; padrão de Curiosidades migrado de Papercraft para **Cinematográfico Fotorrealista / Sombrio** com **10–12 cenas curtas (`3.5–4.5 s`)** e sem `#roblox`/`category_id: "20"`.
- **2026-12-16 (Shorts Diários & Upgrade de CTA):** adicionada regra de CTA 50/50 em `.agents/rules/learned-fixes.md`; publicados/agendados `roblox-agua-sobe-todo-minuto` (YT `NxtIWl1umE8`) e `curiosidade-ilha-troca-pais` (YT `PYL2Z7vC0vc`).
