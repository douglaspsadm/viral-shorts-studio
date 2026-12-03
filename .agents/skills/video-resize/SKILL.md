---
name: video-resize
description: Muda a proporção de um vídeo que já existe (ex.: 16:9 para 9:16 de Shorts, ou 9:16 para 16:9) usando FFmpeg local. Não precisa de roteiro nem de plano de cenas.
---

# Redimensionar vídeo (FFmpeg local)

Pergunte (ou, em modo autônomo, decida) só uma coisa: **cortar** ou **encaixar com fundo desfocado**.

| Método | Quando usar | Efeito |
| --- | --- | --- |
| `crop` | O assunto está no centro e pode perder as laterais | Tela cheia, perde parte da imagem |
| `blurpad` | Tem texto, rosto ou ação perto das bordas | Nada é cortado; sobra fundo desfocado |

Na dúvida, use `blurpad`.

## 16:9 → 9:16 (1080x1920)

Corte central:
```bash
ffmpeg -y -i entrada.mp4 -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1" -c:v libx264 -crf 20 -preset medium -c:a aac -b:a 192k -movflags +faststart saida_9x16.mp4
```

Fundo desfocado:
```bash
ffmpeg -y -i entrada.mp4 -filter_complex "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=20:2[bg];[0:v]scale=1080:1920:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1" -c:v libx264 -crf 20 -preset medium -c:a aac -b:a 192k -movflags +faststart saida_9x16.mp4
```

## 9:16 → 16:9 (1920x1080)

Troque `1080:1920` por `1920:1080` nos comandos acima.

## Depois

- Assista o resultado inteiro e confira se nada importante foi cortado (texto, rosto, legenda queimada).
- Mantenha o áudio original (`-c:a aac`); não reprocesse se ele já estiver bom.
- No Windows, use aspas duplas no `-vf`/`-filter_complex`, como acima.
