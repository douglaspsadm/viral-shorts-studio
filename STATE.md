# STATE.md — Session State (`viral-shorts-studio`)

- **Repo:** `douglaspsadm/viral-shorts-studio` · **Atualizado:** 2026-12-17
- **Estúdio Web local:** Express + Vite + React na porta `3000` (`server.ts`, `server-lib.ts`, `src/*`) com abas **Projetos**, **Assets** (227 itens + Archive.org, incluindo filtro `Cinematográfico`), **Referências** (9 vídeos + **1→3 Ângulos**), **Agenda**, **Validador** e **Skills e Agentes**.

## Arquitetura de 2 Canais Independentes
- **Canal 1 (`channel: "roblox"`):** exclusivamente `roblox-*` (`9:16`) e `especial-*` / `longo-roblox-*` (`16:9`). Estética **3D Blocky Roblox**, `caption_preset: "roblox"`, `category_id: "20"`, `YOUTUBE_TOKEN` (+ `FB_PAGE_ID`/`FB_PAGE_ACCESS_TOKEN`). Crons: Seg–Sáb `12h17`/`18h17 BRT`, Dom `10h17 BRT`.
- **Canal 2 (`channel: "curiosidades"`):** exclusivamente `curiosidade-*` (`9:16`, e `longo-*` não-Roblox). Estética **Cinematográfico Fotorrealista / Sombrio** (substituindo Papercraft; `papercraft` preservado apenas como legado), **10–12 cenas curtas (`3.5–4.5 s`, `45–55 s` total)** em micro-história / *"E se..."*, `caption_preset: "cinematic"`, `transition: "fadeblack"`, `bgm: "assets/bgm/especial_longo_ambiente.mp3"`, `transition_sfx: "assets/sfx/impacto_seco.mp3"`, `category_id: "27"`/`"24"`, `contains_synthetic_media: true`, **zero `#roblox`**, `YOUTUBE_TOKEN_CURIOSIDADES` (+ opcional `FB_PAGE_ID_CURIOSIDADES`/`FB_PAGE_ACCESS_TOKEN_CURIOSIDADES`). Crons: Seg–Sáb `12h37`/`18h37 BRT`.

## Infraestrutura Atual
- **Skills ativas (14):** catalogadas em `.agents/skills-catalog.json` (carregar sob demanda; `_arquivo/` ignorado via `.geminiignore`; `papercraft` mantida como legado).
- **Agentes (3):** `produtor-shorts-autonomo`, `pesquisador-tendencias-shorts`, `analisador-videos-virais`.
- **Referências (`references/`):** `README.md`, `catalog.json` e 3 `spec.md` com 9 vídeos reais PT-BR + thumbnails locais (`roblox-shorts`, `roblox-longos`, `curiosidades-shorts` atualizado para Cinematográfico Sombrio).
- **Áudio compartilhado gratuito (`scripts/generate_audio_assets.py`):**
  - `assets/sfx/`: `whoosh_suave.mp3`, `impacto_seco.mp3`, `pop_virada.mp3`, `riser_tensao.mp3`.
  - `assets/bgm/`: `roblox_tensao_loop.mp3`, `curiosidade_papercraft_loop.mp3`, `especial_longo_ambiente.mp3`.
- **Scripts principais:** `research_shorts.py`, `analyze_video.py` (`--write-spec` + frames/paleta), `asset_library.py` (`style=roblox|cinematic|papercraft|...`), `generate_images.py` (retry 3030 separado por canal), `animate_scenes.py` (HF ZeroGPU + `REPO_ROOT`), `render_short.py` (preset `cinematic` + validação editorial de 2 canais), `next_slot.py` (agenda automática multi-branch ±2h por canal `:17` vs `:37`), `upload_youtube.py` (`--channel` + `returned_publish_at`), `upload_facebook.py` (`--channel`).
- **Passo a passo do 2º canal:** documentado em `docs/GUIA-PASSO-A-PASSO.md` (Passo 6 — Brand Account vinculada, mesmo `client_secret.json` + novo `YOUTUBE_TOKEN_CURIOSIDADES`).
- **Regras vivas:** `.agents/rules/learned-fixes.md` (isolamento 2 canais, 10–12 cenas, QA visual, CTA e anti-double-posting) e `.agents/rules/token-efficiency.md` (Antigravity).

## Fila & Publicação
- **Fila pendente (`status: "ready"`, sem `upload.json`):** 0 Shorts (`9:16`), 0 Longos (`16:9`).
- **Últimos produzidos/agendados:** `curiosidade-casa-em-dois-paises` (19/12 12h17 BRT), `roblox-tudo-que-rouba-cresce` (18/12 18h17 BRT), `curiosidade-ilhas-ontem-e-amanha` (18/12 12h17 BRT), `roblox-sol-apaga-as-seis` (17/12 18h17 BRT), `curiosidade-ilha-troca-pais` (17/12 12h17 BRT), `roblox-agua-sobe-todo-minuto` (16/12 18h17 BRT), `curiosidade-cidade-subterranea-coober-pedy` (16/12 12h17 BRT).
- **Testes:** `node --test tests/validate.test.mjs` (24 testes) + `npm run lint` + `npm run build` + `node scripts/governance/check-all.mjs`.

## Marcos Recentes
- **2026-12-17 (Separação em 2 Canais, Cinematográfico & Agendamento Automático Integrado — PRs #8, #9, #10):** isolados Canal 1 (`roblox`) e Canal 2 (`curiosidades`) em uploaders, workflow (`17` vs `37` crons + `YOUTUBE_TOKEN_CURIOSIDADES`), `render_short.py`, `generate_images.py`, `asset_library.py`, `server*.ts`, `src/*`, `AGENTS.md`, `references/` e `docs/GUIA-PASSO-A-PASSO.md`; padrão de Curiosidades migrado para **Cinematográfico Fotorrealista / Sombrio** (`10–12 cenas` de `3.5–4.5 s`); `scripts/next_slot.py` integrado com `--channel roblox|curiosidades` e `publish_now=false` padrão.
- **2026-12-17 (Agendamento Automático & Shorts Diários — PRs #8 e #9):** agendados `roblox-sol-apaga-as-seis` (YT `241nZS8HheU`), `curiosidade-ilhas-ontem-e-amanha` (YT `MPMaSeP5e0I`), `roblox-tudo-que-rouba-cresce` (YT `5iadsEmPLX0`), `curiosidade-casa-em-dois-paises` (YT `963s-6k621I`); biblioteca reindexada (227 itens).
- **2026-12-16 (Shorts Diários & Upgrade de CTA):** adicionada regra de CTA 50/50 em `.agents/rules/learned-fixes.md`; produzidos, revisados em QA visual e agendados `roblox-agua-sobe-todo-minuto` (16/12 18h17 BRT, YT `NxtIWl1umE8`, FB `1518304223573747`) e `curiosidade-ilha-troca-pais` (17/12 12h17 BRT, YT `PYL2Z7vC0vc`, FB `1039676051805391`).
- **2026-12-15 (Shorts Diários & Merge PRs #3/#4):** PRs #3 e #4 integrados à `main`; agendados `roblox-passos-contados` (YT `rC9qaLPDflY`, FB `1142700861969017`) e `curiosidade-cidade-subterranea-coober-pedy` (YT `pUwAHGL3UHI`, FB `3321650434693528`).
- **2026-12-14 (Fix CI, Áudio Compartilhado & `render_short.py`):** versionados os 7 MP3s gratuitos (`assets/bgm/*.mp3` e `assets/sfx/*.mp3`), corrigido `resolve_bgm()` + `transition_sfx` + `xfade` da cena final em `scripts/render_short.py`, normalizado diretório nos workflows e publicados/agendados `roblox-moeda-que-rouba-sorte` (YT `CGjcxbDqoXE`) e `curiosidade-praia-areia-preta-islandia` (YT `2SNhBr6eZe8`).
- **2026-12-13 (Vídeo Longo & Short Roblox):** publicados `especial-domingo-regras-absurdas-02` (`16:9`, YT `R1VawN1Qx2g`, FB `2160809518133711`) e `roblox-proibido-pedir-desculpa` (`9:16`, YT `nDc088d9gso`).
