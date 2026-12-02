---
name: local-shorts-render
description: Renderiza YouTube Shorts verticais (1080x1920, 9:16) 100% localmente e sem créditos OpenArt a partir de um project.json, usando narração neural gratuita (edge-tts ou piper), efeito Ken Burns em imagens/B-roll, legendas virais sincronizadas (.ass) e mixagem de áudio via FFmpeg.
---

# Local Shorts Render (Zero Créditos / 100% Local)

Use esta skill para transformar um `project.json` (gerado pela `shorts-from-screenshot` ou pelas skills criativas desacopladas) em um arquivo `.mp4` vertical `1080x1920` pronto para YouTube Shorts, **sem chamar nenhum servidor pago**.

## 1. Stack Gratuita Utilizada

- **Narração (TTS):** `edge-tts` (gratuito, vozes neurais PT-BR como `pt-BR-AntonioNeural` e `pt-BR-FranciscaNeural`) com fallback offline (`espeak-ng` ou `piper`).
- **Renderização de Vídeo:** `ffmpeg` (formato `1080x1920`, 30 fps, H.264 + AAC, compatível com YouTube Shorts).
- **Movimento Dinâmico:** efeito Ken Burns (`zoompan`) alternado por cena para manter retenção visual.
- **Legendas Virais:** arquivo `.ass` estilizado (fonte bold, borda escura grossa, posição segura acima da UI do YouTube Shorts) queimado no vídeo.
- **Imagens das Cenas:**
  - Use imagens geradas localmente (ComfyUI / Flux / SDXL), geradores gratuitos sem crédito OpenArt ou fotos/B-rolls em `projects/<slug>/assets/`.
  - Se uma cena não tiver imagem fornecida ainda, o renderizador gera automaticamente um card tipográfico estilizado (dark gradient + texto de impacto) para preview imediato!

## 2. Como Executar

1. Valide o manifesto antes de renderizar:
   ```bash
   python3 scripts/render_short.py --project projects/<slug>/project.json --validate-only
   ```
2. Renderize o vídeo completo:
   ```bash
   python3 scripts/render_short.py --project projects/<slug>/project.json --output output/<slug>.mp4
   ```
3. Para testar rapidamente sem internet (modo offline/preview):
   ```bash
   python3 scripts/render_short.py --project projects/<slug>/project.json --output output/<slug>.mp4 --tts-engine offline
   ```

## 3. Checklist de Qualidade Antes do Upload

- Duração total entre **15s e 58s** (nunca ultrapassar 60s para garantir classificação como Short clássico).
- Resolução exata **1080x1920** (proporção `9:16`).
- Hook visual e narração começam em `0.0s` (sem silêncio inicial).
- Legendas posicionadas na zona segura (não colidem com título/botões laterais do YouTube Shorts).
