# STATE.md — Estado Atual (`viral-shorts-studio`)

- **Repositório:** `douglaspsadm/viral-shorts-studio` (privado)
- **Última atualização:** 2026-12-13

## Fluxo atual
1. **Produção (máquina local, Antigravity ou GitHub Actions):** agente `produtor-shorts-autonomo` faz pauta, gancho, roteiro,
   `projects/<slug>/project.json` (com `"aspect": "9:16"` ou `"16:9"` e `"animate"` intercalado), gera imagens ausentes via
   `scripts/generate_images.py` (Cloudflare Workers AI `@cf/black-forest-labs/flux-2-klein-4b` grátis 10k Neurons/dia,
   com fallback NVIDIA NIM e AI Horde — poupando o `HF_TOKEN` só para animação), render `--strict` e marca `"status": "ready"`.
   Commit só de `projects/<slug>/`.
2. **Publicação (GitHub Actions — imediata + agendamento nativo + cron fallback):** publicação como **`public`** (`made_for_kids: false`):
   - **Sempre que o usuário pedir para gerar vídeos:** o agente dispara `render-and-upload.yml` via `gh workflow run`:
     - **1 vídeo na hora** (`upload=true`, `privacy=public`, `animate=true`, sem `publish_at`).
     - **Demais vídeos prontos agendados nativamente** (`publish_at` UTC no YouTube `publishAt` + Facebook `scheduled_publish_time`) nos próximos horários livres da grade (Seg–Sáb `12h17`/`18h17` BRT = `15:17Z`/`21:17Z`; Domingo `10h17` BRT = `13:17Z`), respeitando até 4–5 uploads/dia na API do YouTube.
   - **Cron fallback:** Seg–Sáb às 12h17 BRT (`17 15 * * 1-6`) e 18h17 BRT (`17 21 * * 1-6`, `--max-clips 3`), Domingo às 10h17 BRT (`17 13 * * 0`, `16:9` com `--max-clips 6`, fallback `9:16`), pegando apenas projetos sem `upload.json`.
   - Fallback automático para Ken Burns se acabar a cota do Hugging Face. Push em `project.json` só renderiza para conferência (sem gastar cota HF e sem subir).

## Componentes
- Skills ativas (14): `ai-clipping`, `analyze-viral-video`, `ctas-shorts`, `ganchos-shorts`,
  `local-shorts-render`, `one-take`, `papercraft`, `perf-stack`, `shorts-from-screenshot`, `shot-plan`,
  `video-resize`, `vox-explainer`, `youtube-shorts-uploader`, `youtube-trend-hunter`.
- Agentes: `produtor-shorts-autonomo`, `pesquisador-tendencias-shorts`, `analisador-videos-virais`.
- Arquivadas em `_arquivo/skills/`: `hook-variants` e as 8 skills de anúncio/produto.
- Scripts: `generate_images.py` (multi-provedor gratuito: Cloudflare Workers AI `flux-2-klein-4b`, NVIDIA NIM opcional, AI Horde fallback sem conta, HF ZeroGPU só sob demanda), `render_short.py` (`--strict`, `--aspect 9:16|16:9`, fallback de `bgm` compartilhada em `assets/bgm/`, pillarbox desfocado automático para mídia vertical `9:16` em saída `16:9`, fallback `REPO_ROOT` em `resolve_asset` para compilados, `.render.json` com `aspect`), `upload_youtube.py` (env vars, `upload.json`
  anti-duplicidade, `--publish-at`, `made_for_kids` obrigatório), `upload_facebook.py` (opcional, Meta Graph API v21.0 — Reels `9:16` e Vídeo `16:9`, `--publish-at` com `video_state=SCHEDULED`/`published=false` + `scheduled_publish_time`, `facebook_upload.json`), `animate_scenes.py` (HF ZeroGPU com campo `animate` por cena e `--max-clips`),
  `research_shorts.py` (busca pública atualizada para `shortsLockupViewModel`, `reelItemRenderer` e `videoRenderer` com filtros oficiais de Shorts + `--days` sem API key), `analyze_video.py` (legendas via yt-dlp).
- Regras e assets: busca obrigatória de tendências (`research_shorts.py` + `## Pesquisa de tendências` em `decisions.md`) antes de gerar qualquer vídeo em `AGENTS.md`, `produtor-shorts-autonomo.md` e `youtube-trend-hunter/SKILL.md`; regra `made_for_kids: false` para Roblox Storytime (9–18+) e proibição de falar a palavra "Roblox" na narração (`narration`) em `produtor-shorts-autonomo.md` e `shot-plan/SKILL.md`; pasta compartilhada documentada em `assets/bgm/README.md`; `projects/roblox-3-palavras/project.json` limpo de `#Viral`/`"viral"`.
- Secrets do GitHub: `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` (imagens grátis), `NVIDIA_API_KEY` (opcional), `AI_HORDE_API_KEY` (opcional), `HF_TOKEN` (animação ZeroGPU), `FB_PAGE_ID` e `FB_PAGE_ACCESS_TOKEN` (opcionais para Facebook).

## Validação
- `node --test tests/validate.test.mjs` — 12 testes (skills, links, sobras OpenArt, `--validate-only`,
  `--strict`, `--dry-run` YouTube + Facebook, `generate_images.py --dry-run`, `research_shorts.py` parse de renderers/views PT-EN e validação `--strict` + `--dry-run` de todo projeto `"status": "ready"`). Compatível com Windows.

## Fila / Pendências
- **Fila Shorts (`9:16`, sem `upload.json`):** vazia (0 projetos pendentes; todos os projetos anteriores já têm `upload.json`).
- **Ordem de postagem obrigatória (alternância estrita 1:1):** **1 Curiosidade (Papercraft) → 1 Roblox (3D Blocky)**.
  - **Último Short publicado/disparado:** `roblox-proibido-pedir-desculpa` (**Roblox 3D Blocky**, 13/12/2026).
  - **Próximo Short obrigatório:** **Curiosidade (Papercraft)** → seguido por **Roblox (3D Blocky)**.
- **Pendências manuais no YouTube Studio (identificadas na auditoria de 13/12):**
  - `curiosidade-mar-sem-costa-sargacos` foi publicado 2× (`IhG3RUtuDv0` agendado + `HA1rGBag2O0` pelo cron porque PR #2 foi mergeado antes de o workflow gravar `upload.json`) — apagar a cópia duplicada (7 views).
  - `roblox-3-palavras` (`RBaVWX4faQg`, 03/12) foi subido como `private` sem `publish_at` e sem Facebook — decidir se torna público no YouTube Studio.
- **Fila Vídeo Longo (`16:9`, domingo):** vazia (`especial-domingo-regras-absurdas-02` publicado em 13/12/2026 — YT `R1VawN1Qx2g` + FB `2160809518133711`).
- **Publicados (YouTube + Facebook):** `roblox-proibido-pedir-desculpa` (13/12), `especial-domingo-regras-absurdas-02` (`16:9`, 13/12), `curiosidade-mar-sem-costa-sargacos` (12–13/12), `roblox-nivel-zero-espelho` (12/12, 3D Blocky, 1,4k views), `longo-9-lugares-reais-impossiveis` (`16:9`, 11/12), `curiosidade-polvo-tres-coracoes` (11/12), `curiosidade-lago-rosa-hillier` (10/12), `roblox-preso-dentro-livro` (10/12), `curiosidade-cratera-fogo-deserto` (10/12), `roblox-sombra-vendida` (09/12), `roblox-roubou-anel-grudou`, `roblox-gravidade-mentira`, `curiosidade-estrada-some-no-mar`, `curiosidade-caverna-floresta-vietna`, `roblox-furar-fila-envelhece`, `curiosidade-rio-fervente-amazonia`, `curiosidade-vox-cofre-artico`, `papercraft-cidade-de-papel`, `especial-domingo-regras-absurdas-01` (`16:9`), `roblox-tempo-na-cabeca`, `roblox-pensamentos-visiveis`, `curiosidade-ilha-proibida-cobras`, `curiosidade-cidade-proibido-morrer`, `roblox-casa-encolhe`; YouTube (private): `roblox-3-palavras`.
- **Correção CI:** detecção de domingo no `render-and-upload.yml` usa `TZ=America/Sao_Paulo date +%u` (evita que atraso do cron de sábado à noite dispare o vídeo de domingo).

- **2026-12-11:** criado vídeo longo `longo-9-lugares-reais-impossiveis` (16:9, compilado de 9 curiosidades, 55 cenas, ~7,5 min, 0 imagens novas); disparado no Actions para upload público.
- **2026-12-12:** corrigida separação visual obrigatória em `AGENTS.md`, `produtor-shorts-autonomo.md`, `shot-plan/SKILL.md` e `papercraft/SKILL.md` (**Roblox = 3D blocky estilo jogo Roblox, nunca papercraft**; **Curiosidade = Papercraft**). Produzidos e validados os 2 Shorts do dia: `roblox-nivel-zero-espelho` (46,97 s, 6 cenas 3D blocky Roblox — publicação imediata) e `curiosidade-mar-sem-costa-sargacos` (43,37 s, 6 cenas Papercraft — agendado para 12/12/2026 às 18h17 BRT / `2026-12-12T21:17:00Z`).
- **2026-12-13:** produzido e publicado o vídeo longo de domingo `especial-domingo-regras-absurdas-02` (`16:9`, YT `R1VawN1Qx2g`, FB `2160809518133711`). Registrada regra de alternância estrita 1:1 (**1 Curiosidade → 1 Roblox**) e regra anti-duplicação em PRs em `AGENTS.md` e `produtor-shorts-autonomo.md`. Produzido, renderizado (`48.2s`, `--strict`) e disparado para publicação imediata o Short 3D Blocky `roblox-proibido-pedir-desculpa`.
