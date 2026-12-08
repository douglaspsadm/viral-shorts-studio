# AGENTS.md — Guia de Agentes (`viral-shorts-studio`)

Fábrica **local e gratuita** de YouTube Shorts narrados: pauta → roteiro → `project.json` → imagens → render
`9:16` (edge-tts + FFmpeg) → fila → publicação automática pelo GitHub Actions.

## 1. Regras fixas
- **NUNCA** conecte `https://mcp.openart.ai/mcp` nem chame ferramentas `openart_*`. As skills adaptadas de
  `OpenArt-AI/skills` (licença MIT em `THIRD_PARTY_LICENSES/OPENART-SKILLS-MIT.txt`) foram reescritas para o
  fluxo local; as que não servem ao canal estão em `_arquivo/` e não devem ser usadas.
- **SEMPRE pesquise o que está funcionando agora antes de gerar qualquer vídeo:** rode
  `python3 scripts/research_shorts.py --query "<NICHO>" --days 14 --json` (com fallback de busca web se a rede
  bloquear) e registre as referências encontradas e o padrão viral escolhido em `projects/<slug>/decisions.md`.
  Nunca crie `project.json` sem essa pesquisa registrada.
- Agente **não publica**: quem sobe vídeo é o workflow `.github/workflows/render-and-upload.yml` (cron diário).
- Nunca leia, imprima ou commite `credentials/`, `.env` ou valores de TOKEN/SECRET.

## 2. Início e fim de sessão
1. Leia `STATE.md` primeiro.
2. Ao terminar mudanças de código ou skills: `node --test tests/validate.test.mjs` e atualize `STATE.md`.
3. Commit + push só quando houver mudança pronta. Push em `projects/**/project.json` dispara um render de
   conferência no Actions (não sobe vídeo).
4. `perf-stack` é opcional: use as ferramentas dela só se já estiverem instaladas (o setup é para Linux).

## 3. Roteamento
| Pedido | Agente / Skill principal | Apoio |
| --- | --- | --- |
| Produzir Shorts sozinho, do zero até a fila | `produtor-shorts-autonomo` | todas abaixo |
| Pesquisar Shorts em alta para escolher nicho | `youtube-trend-hunter` (`pesquisador-tendencias-shorts`) | `scripts/research_shorts.py` |
| Analisar vídeo viral (URL ou `.mp4`) e criar história original | `analyze-viral-video` (`analisador-videos-virais`) | `scripts/analyze_video.py`, `shot-plan`, `ganchos-shorts` |
| Criar Short a partir de um print | `shorts-from-screenshot` | `shot-plan`, `ganchos-shorts` |
| Planejar roteiro, cenas e `project.json` | `shot-plan` | `ganchos-shorts` |
| Criar e escolher o gancho (0-3 s) | `ganchos-shorts` | `shot-plan` |
| Criar CTA falado, descrição e comentário fixado sem engagement bait | `ctas-shorts` | `shot-plan`, `ganchos-shorts` |
| Criar vídeo explicativo/curiosidade estilo colagem editorial Vox | `vox-explainer` | `ganchos-shorts`, `one-take` |
| Criar vídeo com estética artesanal de diorama pop-up em papel cartão | `papercraft` | `ganchos-shorts`, `one-take` |
| Refinar continuidade visual em plano-sequência e `motion_prompt` | `one-take` | `shot-plan`, `scripts/animate_scenes.py` |
| Cortar vídeos longos em clipes verticais `9:16` com checklist anti-rejeição | `ai-clipping` | `ganchos-shorts`, `video-resize`, FFmpeg |
| Renderizar ou conferir o `.mp4` | `local-shorts-render` | `scripts/render_short.py` |
| Metadados e publicação | `youtube-shorts-uploader` | workflow / `scripts/upload_youtube.py` |
| Mudar a proporção de um vídeo pronto | `video-resize` | FFmpeg |
