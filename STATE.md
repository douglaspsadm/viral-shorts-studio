# STATE.md — Session State (`viral-shorts-studio`)

- **Repo:** `douglaspsadm/viral-shorts-studio` · **Atualizado:** 2026-12-17
- **Estúdio Web local:** Express + Vite + React na porta `3000` (`server.ts`, `server-lib.ts`, `src/*`) com abas **Projetos** (editor + Motion/BGM/SFX + **QA Visual**), **Assets** (215 itens + Archive.org), **Referências** (9 vídeos + **1→3 Ângulos**), **Agenda**, **Validador** e **Skills e Agentes**.

## Infraestrutura Atual
- **Skills ativas (14):** catalogadas em `.agents/skills-catalog.json` (carregar sob demanda; `_arquivo/` ignorado via `.geminiignore`).
- **Agentes (3):** `produtor-shorts-autonomo`, `pesquisador-tendencias-shorts`, `analisador-videos-virais`.
- **Referências (`references/`):** `README.md`, `catalog.json` e 3 `spec.md` com 9 vídeos reais PT-BR + thumbnails locais (`roblox-shorts`, `roblox-longos`, `curiosidades-shorts`).
- **Áudio compartilhado gratuito (`scripts/generate_audio_assets.py`):**
  - `assets/sfx/`: `whoosh_suave.mp3`, `impacto_seco.mp3`, `pop_virada.mp3`, `riser_tensao.mp3`.
  - `assets/bgm/`: `roblox_tensao_loop.mp3`, `curiosidade_papercraft_loop.mp3`, `especial_longo_ambiente.mp3`.
- **Scripts principais:** `research_shorts.py`, `analyze_video.py` (`--write-spec` + frames/paleta), `asset_library.py` (`index`, `search-local`, `search-archive`), `generate_images.py` (Cloudflare `flux-2-klein-4b` → NVIDIA → AI Horde), `animate_scenes.py` (HF ZeroGPU + `REPO_ROOT`), `render_short.py` (`word_highlight`, presets, `xfade`, `transition_sfx`, `.contact_sheet.jpg`, `--strict`), `upload_youtube.py`, `upload_facebook.py`.
- **Regras vivas:** `.agents/rules/learned-fixes.md` (QA visual) e `.agents/rules/token-efficiency.md` (Antigravity).

## Fila & Publicação
- **Fila pendente (`status: "ready"`, sem `upload.json`):** 0 Shorts (`9:16`), 0 Longos (`16:9`).
- **Últimos produzidos/agendados:** `curiosidade-ilhas-ontem-e-amanha` (18/12 12h17 BRT), `roblox-sol-apaga-as-seis` (17/12 18h17 BRT), `curiosidade-ilha-troca-pais` (17/12 12h17 BRT), `roblox-agua-sobe-todo-minuto` (16/12 18h17 BRT), `curiosidade-cidade-subterranea-coober-pedy` (16/12 12h17 BRT), `roblox-passos-contados` (15/12 18h17 BRT), `curiosidade-floresta-torta-polonia` (15/12 12h17 BRT).
- **Testes:** `node --test tests/validate.test.mjs` (20 testes) + `node scripts/governance/check-handoff.mjs` + `node scripts/governance/check-skills-governance.mjs`.

## Marcos Recentes
- **2026-12-17 (Shorts Diários):** pesquisadas tendências ao vivo, produzidos, validados em QA visual e agendados em alternância 1:1 `roblox-sol-apaga-as-seis` (17/12 18h17 BRT, YT `241nZS8HheU`, FB `969607812756718`) e `curiosidade-ilhas-ontem-e-amanha` (18/12 12h17 BRT, YT `MPMaSeP5e0I`, FB `3925453764285190`); biblioteca reindexada (215 itens).
- **2026-12-16 (Shorts Diários & Upgrade de CTA):** adicionada regra de CTA de alta conversão (dilema 50/50 ou escolha rápida A vs B sem `"Comenta aí!"`) em `.agents/rules/learned-fixes.md`; produzidos, revisados em QA visual e agendados em alternância 1:1 `roblox-agua-sobe-todo-minuto` (16/12 18h17 BRT, YT `NxtIWl1umE8`, FB `1518304223573747`) e `curiosidade-ilha-troca-pais` (17/12 12h17 BRT, YT `PYL2Z7vC0vc`, FB `1039676051805391`); biblioteca reindexada (203 itens).
- **2026-12-15 (Shorts Diários & Merge PRs #3/#4):** PRs #3 e #4 integrados à `main`; produzidos, validados em QA visual e agendados em alternância 1:1 `roblox-passos-contados` (15/12 18h17 BRT, YT `rC9qaLPDflY`, FB `1142700861969017`) e `curiosidade-cidade-subterranea-coober-pedy` (16/12 12h17 BRT, YT `pUwAHGL3UHI`, FB `3321650434693528`); biblioteca reindexada (191 itens).
- **2026-12-14 (Fix CI, Áudio Compartilhado & `render_short.py`):** versionados os 7 MP3s gratuitos (`assets/bgm/*.mp3` e `assets/sfx/*.mp3`), corrigido fallback de `resolve_bgm()` + validação de `transition_sfx` + duração `xfade` da cena final em `scripts/render_short.py`, normalizado input de diretório nos workflows (`render-and-upload.yml`, `generate-images.yml`) e adicionado teste de regressão (#20).
- **2026-12-14 (Shorts Diários):** produzidos e publicados/agendados `roblox-moeda-que-rouba-sorte` (YT `CGjcxbDqoXE`, imediato) e `curiosidade-praia-areia-preta-islandia` (YT `2SNhBr6eZe8`, agendado 14/12 18h17 BRT / `2026-12-14T21:17:00Z`).
- **2026-12-14 (Shorts de Teste & Fix AI Horde):** criados `roblox-silencio-vale-ouro` (`ready`, 6 imagens 3D Blocky `9:16` + `contact_sheet.jpg`, BGM/SFX/`word_highlight`/`smoothleft`) e `curiosidade-floresta-torta-polonia` (`draft`, Papercraft Pop-Up completo aguardando geração Cloudflare no Actions); corrigido `AI_HORDE_ANON_DIMS` para `<= 576px` (`320x576` / `576x320`); biblioteca reindexada (145 itens).
- **2026-12-14 (Otimização Antigravity & AGENTS.md):** `AGENTS.md` enxugado e atualizado ao novo fluxo; criado `.geminiignore` + `.agents/rules/token-efficiency.md`; corrigido `.gitignore` para versionar `assets/bgm/*.mp3` e `assets/sfx/*.mp3`; compactado `STATE.md` como Session State leve.
- **2026-12-14 (Assets, QA Visual & 1→3 Ângulos):** pacote gratuito SFX/BGM (7 MP3s), aba **Assets** + busca/download seguro Archive.org, controles BGM/SFX/Motion + **QA Visual** com gravação em `learned-fixes.md`, e multiplicador **1→3 Ângulos** na aba **Referências**.
- **2026-12-14 (Referências & 3 Blocos):** `references/` (9 vídeos PT-BR + 3 specs), correções de retry 3030 / `REPO_ROOT` / validação editorial `--strict`, upgrade Motion Graphics no `render_short.py`, e estúdio web na porta 3000.
- **2026-12-13 (Vídeo Longo & Short Roblox):** publicados `especial-domingo-regras-absurdas-02` (`16:9`, YT `R1VawN1Qx2g`, FB `2160809518133711`) e `roblox-proibido-pedir-desculpa` (`9:16`, YT `nDc088d9gso`); adicionadas regras de alternância 1:1 e anti-duplicação em PRs em `AGENTS.md` e `produtor-shorts-autonomo.md`.
