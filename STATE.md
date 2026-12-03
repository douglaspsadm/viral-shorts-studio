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
- Scripts: `render_short.py` (`--strict`, `--aspect 9:16|16:9`, fallback de `bgm` compartilhada em `assets/bgm/`, `.render.json` com `aspect`), `upload_youtube.py` (env vars, `upload.json`
  anti-duplicidade, `made_for_kids` obrigatório), `animate_scenes.py` (opcional, HF ZeroGPU),
  `research_shorts.py`, `analyze_video.py` (legendas via yt-dlp).
- Regras e assets: regra `made_for_kids: false` para Roblox Storytime (9–18+) em `produtor-shorts-autonomo.md` e `shot-plan/SKILL.md`; pasta compartilhada documentada em `assets/bgm/README.md`; `projects/roblox-3-palavras/project.json` limpo de `#Viral`/`"viral"`.
- Secrets do GitHub: `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_TOKEN`, `HF_TOKEN` (opcional).

## Validação
- `node --test tests/validate.test.mjs` — 9 testes (skills, links, sobras OpenArt, `--validate-only`,
  `--strict`, `--dry-run` e validação `--strict` + `--dry-run` de todo projeto `"status": "ready"`). Compatível com Windows.

## Pendências
- Revogar e gerar de novo as credenciais Google (`YOUTUBE_CLIENT_SECRET`, `YOUTUBE_TOKEN`) e Hugging Face (`HF_TOKEN`).
- Primeiro upload real de `roblox-3-palavras` (`status: "ready"`) como `private` para conferir no YouTube Studio.
