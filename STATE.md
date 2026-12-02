# STATE.md — Estado Atual (`viral-shorts-studio`)

- **Repositório:** `douglaspsadm/viral-shorts-studio`
- **Objetivo:** Fábrica local e gratuita (zero créditos OpenArt) para transformar prints de YouTube Shorts virais em vídeos semelhantes narrados em PT-BR e subir automaticamente no YouTube.
- **Data da última atualização:** 2026-12-02

## O Que Já Foi Implementado

1. **11 Skills da OpenArt Separadas e Desacopladas do Servidor MCP (`THIRD_PARTY_LICENSES/OPENART-SKILLS-MIT.txt`):**
   - `.agents/skills/shot-plan`
   - `.agents/skills/hook-variants`
   - `.agents/skills/talking-head`
   - `.agents/skills/ugc`
   - `.agents/skills/pgc`
   - `.agents/skills/tvc`
   - `.agents/skills/performance-ads`
   - `.agents/skills/ad-variation`
   - `.agents/skills/ad-remake`
   - `.agents/skills/product-listing-video`
   - `.agents/skills/video-resize`
   - Todas tiveram `.mcp.json` removido e `references/openart-execution.md` substituído por `references/local-execution.md` (zero chamadas `openart_*`, zero créditos).
2. **3 Novas Skills Dedicadas ao Fluxo Print → Short Narrado → Upload Automático:**
   - `.agents/skills/shorts-from-screenshot/SKILL.md`
   - `.agents/skills/local-shorts-render/SKILL.md`
   - `.agents/skills/youtube-shorts-uploader/SKILL.md`
3. **Performance Stack:**
   - `.agents/skills/perf-stack/SKILL.md` e `scripts/setup-perf-tools.sh`.
4. **Pipeline Local Funcional:**
   - `scripts/render_short.py`: valida `project.json`, sintetiza narração PT-BR gratuita (`edge-tts` + fallback offline), gera legendas dinâmicas `.ass`, aplica efeito Ken Burns em `1080x1920` via `ffmpeg` e exporta `.mp4`.
   - `scripts/upload_youtube.py`: uploader oficial via YouTube Data API v3 (OAuth 2.0) com `--dry-run`, `--privacy` e `--publish-at`.
   - `examples/exemplo-short-curiosidade/project.json`: projeto de exemplo pronto.
5. **Documentação & Testes:**
   - `README.md`, `docs/ARQUITETURA-SHORTS-VIRAIS.md`, `tests/validate.test.mjs`.

## Validações Executadas

- `node --test tests/validate.test.mjs` — valida ausência de chamadas OpenArt MCP, integridade das 15 skills, validação do `project.json` via `render_short.py --validate-only` e simulação do `upload_youtube.py --dry-run`.

## Próximos Passos Sugeridos

1. Enviar o primeiro print de um YouTube Short de referência para gerar o primeiro `projects/<slug>/project.json` com a skill `shorts-from-screenshot`.
2. Configurar `credentials/client_secret.json` no Google Cloud Console (YouTube Data API v3) para ativar o upload automático no canal.
3. Opcionalmente plugar um gerador de imagens gratuito/local (ex.: ComfyUI + Flux local ou API gratuita) no `scripts/render_short.py` para gerar automaticamente as imagens de `visual_prompt` antes do render.
