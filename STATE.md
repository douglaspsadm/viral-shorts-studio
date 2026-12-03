# STATE.md — Estado Atual (`viral-shorts-studio`)

- **Repositório:** `douglaspsadm/viral-shorts-studio` (privado)
- **Última atualização:** 2026-12-03

## Fluxo atual
1. **Produção (máquina local, Antigravity):** agente `produtor-shorts-autonomo` faz pauta, gancho, roteiro,
   `projects/<slug>/project.json`, imagens (ferramenta de imagem do ambiente), render `--strict` e marca
   `"status": "ready"`. Commit só de `projects/<slug>/`.
2. **Publicação (GitHub Actions):** cron diário 20:00 UTC (17h Brasília) pega o próximo projeto `ready` sem
   `upload.json`, renderiza com `--strict`, sobe via YouTube Data API e commita `upload.json`.
   Push em `project.json` só renderiza para conferência. Dispatch manual permite escolher projeto, privacidade,
   agendamento, animação (HF ZeroGPU) e upload.

## Componentes
- Skills ativas (9): `analyze-viral-video`, `ganchos-shorts`, `local-shorts-render`, `perf-stack`,
  `shorts-from-screenshot`, `shot-plan`, `video-resize`, `youtube-shorts-uploader`, `youtube-trend-hunter`.
- Agentes: `produtor-shorts-autonomo`, `pesquisador-tendencias-shorts`, `analisador-videos-virais`.
- Arquivadas em `_arquivo/skills/`: `hook-variants` e as 8 skills de anúncio/produto.
- Scripts: `render_short.py` (`--strict`, `.render.json`), `upload_youtube.py` (env vars, `upload.json`
  anti-duplicidade, `made_for_kids` obrigatório), `animate_scenes.py` (opcional, HF ZeroGPU),
  `research_shorts.py`, `analyze_video.py` (legendas via yt-dlp).
- Secrets do GitHub: `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_TOKEN`, `HF_TOKEN` (opcional).

## Validação
- `node --test tests/validate.test.mjs` — 8 testes (skills, links, sobras OpenArt, `--validate-only`,
  `--strict`, `--dry-run`). Compatível com Windows.

## Pendências
- Revogar e gerar de novo as credenciais Google e Hugging Face (vazaram em consolidado antigo).
- App OAuth em "Em produção" (em "Testando" o token expira em 7 dias).
- Definir `made_for_kids` e `status` do projeto `roblox-3-palavras`.
- Primeiro upload real como `private` para conferir no YouTube Studio.
