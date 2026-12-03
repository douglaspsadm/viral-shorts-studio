# STATE.md — Estado Atual (`viral-shorts-studio`)

- **Repositório:** `douglaspsadm/viral-shorts-studio` (**PRIVADO**)
- **Objetivo:** Fábrica local e gratuita (zero créditos OpenArt) para pesquisar tendências, transformar prints de YouTube Shorts virais em vídeos semelhantes narrados em PT-BR e subir automaticamente no YouTube via GitHub Actions + Secrets.
- **Data da última atualização:** 2026-12-02

## O Que Já Foi Implementado

1. **11 Skills da OpenArt Separadas e Desacopladas do Servidor MCP (`THIRD_PARTY_LICENSES/OPENART-SKILLS-MIT.txt`):**
   - `.agents/skills/shot-plan`, `hook-variants`, `talking-head`, `ugc`, `pgc`, `tvc`, `performance-ads`, `ad-variation`, `ad-remake`, `product-listing-video`, `video-resize`.
   - Todas tiveram `.mcp.json` removido e `references/openart-execution.md` substituído por `references/local-execution.md`.
2. **5 Novas Skills + 2 Agentes Especializados:**
   - `.agents/skills/shorts-from-screenshot/SKILL.md`
   - `.agents/skills/analyze-viral-video/SKILL.md`
   - `.agents/skills/local-shorts-render/SKILL.md`
   - `.agents/skills/youtube-shorts-uploader/SKILL.md`
   - `.agents/skills/youtube-trend-hunter/SKILL.md`
   - `.agents/agents/pesquisador-tendencias-shorts.md`
   - `.agents/agents/analisador-videos-virais.md`
3. **Pipeline Local & Automação GitHub Actions:**
   - `scripts/render_short.py`: narração PT-BR (`edge-tts` + fallback offline), legendas `.ass` e FFmpeg `1080x1920`.
   - `scripts/upload_youtube.py`: upload oficial via YouTube Data API v3 (`--auth-only`, `--dry-run`, `--privacy`, `--publish-at`).
   - `scripts/research_shorts.py`: pesquisa YouTube Shorts virais por nicho.
   - `scripts/analyze_video.py`: analisa vídeos completos (URLs do YouTube Shorts, `.mp4` locais com extração de keyframes e ritmo de transcrição).
   - `.github/workflows/render-and-upload.yml`: renderiza na nuvem do GitHub e sobe automaticamente usando `YOUTUBE_CLIENT_SECRET` e `YOUTUBE_TOKEN` nos GitHub Secrets.
4. **Documentação & Testes:**
   - `README.md`, `docs/ARQUITETURA-SHORTS-VIRAIS.md`, `docs/GUIA-PASSO-A-PASSO.md`, `tests/validate.test.mjs`.

## Validações Executadas

- `node --test tests/validate.test.mjs` — valida ausência de chamadas OpenArt MCP, integridade das 15 skills, validação do `project.json` via `render_short.py --validate-only` e simulação do `upload_youtube.py --dry-run`.

## Próximos Passos Sugeridos

1. Enviar o primeiro print de um YouTube Short de referência para gerar o primeiro `projects/<slug>/project.json` com a skill `shorts-from-screenshot`.
2. Configurar `credentials/client_secret.json` no Google Cloud Console (YouTube Data API v3) para ativar o upload automático no canal.
3. Opcionalmente plugar um gerador de imagens gratuito/local (ex.: ComfyUI + Flux local ou API gratuita) no `scripts/render_short.py` para gerar automaticamente as imagens de `visual_prompt` antes do render.
