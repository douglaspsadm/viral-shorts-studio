# Execute Locally (Zero OpenArt Credits / No MCP Server)

> **Modo Local Ativado:** Esta skill foi desacoplada do servidor pago da OpenArt (`mcp.openart.ai`).
> **NUNCA** chame ferramentas `openart_*` nem cote créditos pagos da OpenArt.

Use esta camada de execução gratuita e local para transformar o plano de roteiro e cenas (`Script Plan` / `Shot Plan`) em um vídeo vertical pronto para **YouTube Shorts (9:16, 1080x1920, até 60s)**:

| Necessidade | Ferramenta Local / Gratuita |
| --- | --- |
| **Narração (Voz PT-BR / EN)** | `edge-tts` (vozes neurais gratuitas, ex.: `pt-BR-AntonioNeural`, `pt-BR-FranciscaNeural`) ou `piper-tts` (100% offline) |
| **Imagens / Frames de cena** | Imagens locais em `assets/`, ComfyUI local (Flux/SDXL), geradores gratuitos sem crédito OpenArt ou fundos tipográficos/gradientes gerados automaticamente |
| **Animação, cortes e 9:16** | `ffmpeg` via `scripts/render_short.py` (efeito Ken Burns zoom/pan, cortes a cada 2–4s, enquadramento `1080x1920`) |
| **Legendas virais sincronizadas** | Geradas automaticamente em `.ass` com destaque palavra/frase e queimadas no vídeo via `ffmpeg` |
| **Música de fundo / SFX** | Arquivos royalty-free locais em `assets/audio/` com ducking automático sob a voz |
| **Redimensionamento (9:16 / 16:9)** | `ffmpeg` crop inteligente ou blur-pad (`scale=1080:1920`) sem custos externos |
| **Upload automático no YouTube** | `python3 scripts/upload_youtube.py --video output/short.mp4 --meta project.json` (YouTube Data API v3, OAuth 2.0 gratuito) |

## Fluxo Padrão de Execução Local

1. **Planeje primeiro:** Gere o roteiro narrado + plano de cenas (`Shot Plan`) + prompts visuais seguindo as referências criativas desta skill.
2. **Exporte o manifesto:** Salve o plano em `projects/<slug>/project.json` seguindo o schema de `examples/exemplo-short-curiosidade/project.json`.
3. **Renderize localmente:**
   ```bash
   python3 scripts/render_short.py --project projects/<slug>/project.json --output output/<slug>.mp4
   ```
4. **Revise antes de publicar:** Confira ritmo dos primeiros 3 segundos (hook), sincronia de legendas e volume da narração.
5. **Publique automaticamente (opcional):**
   ```bash
   python3 scripts/upload_youtube.py --video output/<slug>.mp4 --project projects/<slug>/project.json --privacy private
   ```
   *(Use `--privacy public` ou `--publish-at "2026-12-05T18:00:00Z"` quando estiver pronto para publicar ou agendar.)*
