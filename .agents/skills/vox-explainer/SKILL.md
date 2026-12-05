---
name: vox-explainer
description: Cria vídeos explicativos e de curiosidades no estilo Vox (colagem editorial em papel rasgado, recortes gráficos e ritmo jornalístico) já como projects/<slug>/project.json pronto para o pipeline local gratuito (render_short.py + animate_scenes.py). Adaptada sob licença MIT de Anil-matcha/vox-ai-motion-graphics-generator para execução 100% local sem APIs pagas.
---

# Vox Explainer (Colagem Editorial em Papel Rasgado)

Transforma qualquer tema real (história, geografia, ciência, economia, curiosidades) em um vídeo narrado no estilo **Vox paper-collage**: recortes de papel rasgado em camadas, paleta editorial forte, ritmo ágil e visual consistente do início ao fim, 100% compatível com o pipeline local (`scripts/render_short.py` + `scripts/animate_scenes.py`).

> **Adaptação local:** inspirada em `Anil-matcha/vox-ai-motion-graphics-generator` (licença MIT em `THIRD_PARTY_LICENSES/VOX-EXPLAINER-MIT.txt`), reescrita para rodar sem APIs pagas (sem MuAPI/Veo/MiniMax), usando geração de imagem local + `edge-tts` + FFmpeg + HF ZeroGPU opcional.

## Quando usar

- Shorts (`9:16`, 6 cenas) ou Vídeos Longos (`16:9`, 8–10 min) de **curiosidades reais, ciência, história ou explicações visuais**.
- Quando quiser variar da estética 3D blocky mantendo alta retenção e cara de documentário editorial moderno.

## 1. Estrutura de batidas (Beat Map)

Para Shorts (`9:16`, 6 cenas, 100–140 palavras):
1. **Cena 1 — Gancho factual (até 12 palavras):** número, ano, lugar ou paradoxo concreto (use `ganchos-shorts`).
2. **Cena 2 — Contexto visual:** onde/quando acontece, recortando o elemento principal em destaque.
3. **Cena 3 — Mecanismo / Causa:** o "porquê" invisível explicado com metáfora visual (setas, camadas, mapas recortados).
4. **Cena 4 — Evidência ou consequência surpreendente:** detalhe concreto que eleva a tensão.
5. **Cena 5 — Virada / Solução oficial:** o que mudou na história ou o fato mais inesperado.
6. **Cena 6 — Fechamento + pergunta aberta:** conecta com a cena 1 e convida comentário.

## 2. Direção visual obrigatória (`visual_prompt`)

Para manter a unidade visual entre todas as 6 cenas (evitando deriva de estilo):
- **Base fixa em todos os prompts:** `editorial Vox-style torn-paper collage illustration, tactile textured paper cutouts, layered halftone print, subtle paper grain and drop shadows, bold graphic composition, centered main subject, no text, no watermark`
- **Paleta travada (3–4 cores por vídeo):** defina no início e repita em todas as cenas (ex.: *cream paper background, deep charcoal ink, warm mustard yellow and vermilion red accents*).
- **Elementos visuais concretos:** mapas recortados, silhuetas fotográficas em preto e branco com destaque em cor viva, setas de papel, gráficos simples sem texto escrito.
- **Proporção:** comece sempre com `Vertical 9:16,` (Shorts) ou `Horizontal 16:9,` (Longos).

## 3. Movimento e cota ZeroGPU

- Marque `"animate": true` em **3 cenas intercaladas** (ex.: cenas 1, 3 e 5) com `motion_prompt` sutil de colagem viva:
  `"Subtle stop-motion paper collage animation, gentle parallax drift of layered paper cutouts, crisp paper texture, smooth camera push"`
- Nas demais cenas, marque `"animate": false` e alterne `motion` (`zoom_in`, `pan_right`, `zoom_out`, `pan_left`, `static`) sem repetir seguido.

## 4. Regras do canal

- Todo fato precisa ser real e verificável.
- Nunca falar a palavra "Roblox" na narração (`narration`).
- Sempre declarar `"aspect"` (`"9:16"` ou `"16:9"`), `"made_for_kids": false` e `"contains_synthetic_media": false` (ilustração estilizada de colagem).
- Preencher `"bgm"` quando houver trilha disponível em `assets/bgm/`.
- Validar com `python scripts/render_short.py --project projects/<slug>/project.json --aspect <9:16|16:9> --validate-only --strict`.
