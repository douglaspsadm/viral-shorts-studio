# STATE.md — Estado Atual (`viral-shorts-studio`)

- **Repositório:** `douglaspsadm/viral-shorts-studio` (privado)
- **Última atualização:** 2026-12-05

## Fluxo atual
1. **Produção (máquina local, Antigravity):** agente `produtor-shorts-autonomo` faz pauta, gancho, roteiro,
   `projects/<slug>/project.json` (com `"aspect": "9:16"` ou `"16:9"` e `"animate"` intercalado), imagens
   (orçamento rígido de **máx. 12 imagens novas/dia**: 2 Shorts × 6 cenas de Seg a Sáb, ou 1 Vídeo Longo
   `16:9` aos Domingos), render `--strict` e marca `"status": "ready"`. Commit só de `projects/<slug>/`.
2. **Publicação (GitHub Actions):** publicação automática como **`public`** (`made_for_kids: false`):
   - **Seg–Sáb:** 2 Shorts `9:16` por dia às 12h17 BRT (`17 15 * * 1-6`) e 18h17 BRT (`17 21 * * 1-6`), com
     `--max-clips 3` no HF ZeroGPU.
   - **Domingo:** 1 Vídeo Longo `16:9` às 10h17 BRT (`17 13 * * 0`, fallback para `9:16` se não houver longo),
     com `--max-clips 6` no HF ZeroGPU.
   - Fallback automático para Ken Burns se acabar a cota do Hugging Face. Push em `project.json` só renderiza
     para conferência (sem gastar cota HF e sem subir).

## Componentes
- Skills ativas (14): `ai-clipping`, `analyze-viral-video`, `ctas-shorts`, `ganchos-shorts`,
  `local-shorts-render`, `one-take`, `papercraft`, `perf-stack`, `shorts-from-screenshot`, `shot-plan`,
  `video-resize`, `vox-explainer`, `youtube-shorts-uploader`, `youtube-trend-hunter`.
- Agentes: `produtor-shorts-autonomo`, `pesquisador-tendencias-shorts`, `analisador-videos-virais`.
- Arquivadas em `_arquivo/skills/`: `hook-variants` e as 8 skills de anúncio/produto.
- Scripts: `render_short.py` (`--strict`, `--aspect 9:16|16:9`, fallback de `bgm` compartilhada em `assets/bgm/`, pillarbox desfocado automático para mídia vertical `9:16` em saída `16:9`, fallback `REPO_ROOT` em `resolve_asset` para compilados, `.render.json` com `aspect`), `upload_youtube.py` (env vars, `upload.json`
  anti-duplicidade, `made_for_kids` obrigatório), `upload_facebook.py` (opcional, Meta Graph API v21.0 — Reels `9:16` e Vídeo `16:9`, `facebook_upload.json`), `animate_scenes.py` (HF ZeroGPU com campo `animate` por cena e `--max-clips`),
  `research_shorts.py`, `analyze_video.py` (legendas via yt-dlp).
- Regras e assets: regra `made_for_kids: false` para Roblox Storytime (9–18+) e proibição de falar a palavra "Roblox" na narração (`narration`) em `produtor-shorts-autonomo.md` e `shot-plan/SKILL.md`; pasta compartilhada documentada em `assets/bgm/README.md`; `projects/roblox-3-palavras/project.json` limpo de `#Viral`/`"viral"`.
- Secrets do GitHub: `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_TOKEN`, `HF_TOKEN` (opcional), `FB_PAGE_ID` e `FB_PAGE_ACCESS_TOKEN` (opcionais para Facebook).

## Validação
- `node --test tests/validate.test.mjs` — 10 testes (skills, links, sobras OpenArt, `--validate-only`,
  `--strict`, `--dry-run` YouTube + Facebook e validação `--strict` + `--dry-run` de todo projeto `"status": "ready"`). Compatível com Windows.

## Fila / Pendências
- **Fila Domingo (`16:9`):** `projects/especial-domingo-regras-absurdas-01/` (31 cenas, ~8.9 min, 4 histórias + capítulo final inédito em Papercraft, `animate` em 6 cenas, validado `--strict`).
- **Fila Shorts (`9:16`):**
  1. `projects/roblox-pensamentos-visiveis/` (43.3s, 6 cenas, `animate` em 1/3/5)
  2. `projects/roblox-tempo-na-cabeca/` (44.0s, 6 cenas, `animate` em 1/3/5)
- **Rascunho (`draft`, aguardando reset de cota de imagem):** `projects/curiosidade-vox-cofre-artico/` (`vox-explainer`, `cena_01.jpg` pronta; gerar `cena_02..06.jpg`).
- **Publicados:** `curiosidade-ilha-proibida-cobras`, `curiosidade-cidade-proibido-morrer`, `roblox-casa-encolhe`, `roblox-3-palavras`.
