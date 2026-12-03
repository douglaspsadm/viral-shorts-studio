# AGENTS.md — Guia de Agentes (`viral-shorts-studio`)

Este repositório é uma fábrica **100% local e gratuita (zero créditos OpenArt)** para criar YouTube Shorts virais narrados a partir de prints de referência, renderizar em `9:16` com TTS neural + FFmpeg e publicar automaticamente via YouTube Data API v3.

## 1. Regra de Ouro: ZERO Servidor OpenArt / ZERO Créditos Pagos

- **NUNCA** conecte `https://mcp.openart.ai/mcp` nem chame ferramentas `openart_*`.
- Todas as 11 skills vindas de `OpenArt-AI/skills` (licença MIT em `THIRD_PARTY_LICENSES/OPENART-SKILLS-MIT.txt`) foram **desacopladas** e redirecionadas para `references/local-execution.md`.
- Toda geração de áudio, legendas, montagem vertical `1080x1920` e upload usa ferramentas locais/gratuitas (`scripts/render_short.py`, `edge-tts`/`piper`, `ffmpeg`, `scripts/upload_youtube.py`).

## 2. Performance Stack Obrigatória (`perf-stack`)

1. **Retomada rápida:** leia `STATE.md` primeiro ao iniciar qualquer sessão.
2. **Ferramentas:** garanta `rtk`, `graphify`, `context-mode` e `headroom` via `bash scripts/setup-perf-tools.sh` quando necessário.
3. **Ponytail:** mudanças mínimas, diretas e completas, sem over-engineering.
4. **RTK:** prefixe comandos ruidosos (`git status`, `git diff`, `git log`, `ls`) com `rtk` quando disponível.
5. **Validação e Git:** rode `node --test tests/validate.test.mjs`, atualize `STATE.md` e faça commit + push antes de encerrar.

## 3. Roteamento de Skills (`.agents/skills/`)

| Pedido do Usuário | Skill Principal | Apoio |
| --- | --- | --- |
| Analisar vídeo viral completo (URL do YouTube Shorts ou `.mp4`) e criar história original semelhante | `analyze-viral-video` (`analisador-videos-virais`) | `scripts/analyze_video.py`, `shot-plan`, `hook-variants` |
| Pesquisar Shorts mais virais do momento no YouTube para decidir nicho/canal | `youtube-trend-hunter` (`pesquisador-tendencias-shorts`) | `scripts/research_shorts.py` |
| Mandar print de um Short viral para criar versão semelhante narrada | `shorts-from-screenshot` | `shot-plan`, `hook-variants`, `performance-ads` |
| Renderizar o `.mp4` vertical `1080x1920` narrado e legendado sem créditos | `local-shorts-render` | `scripts/render_short.py` |
| Subir/agendar automaticamente no YouTube Shorts | `youtube-shorts-uploader` | `scripts/upload_youtube.py` |
| Criar variações de gancho (primeiros 3 segundos) | `hook-variants` | `shorts-from-screenshot` |
| Planejar storytelling, curiosidades, comédia ou drama curto | `shot-plan` | `talking-head`, `ugc` |
| Adaptar vídeo existente para 9:16 ou outro formato | `video-resize` | `local-shorts-render` |
