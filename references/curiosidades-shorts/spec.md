# Reference Spec — Shorts de Curiosidades Reais (`9:16` · Canal 2)

## 1. Referências Validadas (Pesquisa de 2026-12-14)

| # | Vídeo | Canal | Views | Janela | Link |
| :-: | :--- | :--- | :---: | :---: | :--- |
| 1 | **🐭🌎 A CIDADE SECRETA QUE EXISTE DEBAIXO DA TERRA!** | A Natureza e Seus Mistérios. | 813 mil | há 1 dia | https://www.youtube.com/shorts/qF9uY-6FGso |
| 2 | **Os 10 lugares mais surreais da Natureza! 😳🌎** | Não faz sentido | 349 mil | há 1 dia | https://www.youtube.com/shorts/TLkop8bMnt0 |
| 3 | **Esses 2 LUGARES são tão BIZARROS que parecem MENTIRA! 😱🌍** | shortholmes | 106 mil | há 2 dias | https://www.youtube.com/shorts/4J08xJvCGVo |

## 2. Engenharia Narrativa & Mapa de Batidas (45–55 s · 10–12 cenas de `3.5–4.5 s`)
- **Regra editorial:** conte **1 única curiosidade profunda** como micro-história ou cenário hipotético (*"E se..."*), evitando listas genéricas soltas.
- **Cenas 1–2 (`0–8s` — Contradição / Choque Visual):** fato real que parece ficção ou cena extrema sem introdução fria.
- **Cenas 3–5 (`8–20s` — Cenário & Mecanismo):** onde fica, por que acontece na prática e qual o risco/escala real.
- **Cenas 6–7 (`20–29s` — Quebra de Padrão):** virada contraintuitiva ou detalhe científico inesperado que renova a atenção no meio do vídeo.
- **Cenas 8–10 (`29–44s` — Prova & Consequência):** evidência histórica/atual e o impacto humano ou natural.
- **Cenas 11–12 (`44–53s` — Fechamento + Dilema A vs B):** pergunta polarizadora 50/50 respondível em 1–3 palavras (sem `"Comenta aí!"`).

## 3. Especificação Visual & Motion Graphics (Obrigatória — Canal 2)
- **Canal:** `"channel": "curiosidades"` (publica apenas no Canal 2 com `YOUTUBE_TOKEN_CURIOSIDADES`).
- **Estética:** **Cinematográfico Fotorrealista / Sombrio (Documentário)** — *dark atmospheric cinematic documentary photography, photorealistic, dramatic chiaroscuro lighting, shallow depth of field, rich film grain, moody shadows, centered main subject, no text, no watermark*. **PROIBIDO** usar `papercraft`.
- **Biblioteca & Archive.org:** antes de gerar cenas novas, consultar `python3 scripts/asset_library.py search-local --style cinematic` e `search-archive` para fotos/mapas históricos reais.
- **Áudio, Legendas e Transições:** `"caption_style": "word_highlight"`, `"caption_preset": "cinematic"`, `"transition": "fadeblack"`, `"transition_duration": 0.22`, `"bgm": "assets/bgm/especial_longo_ambiente.mp3"`, `"transition_sfx": "assets/sfx/impacto_seco.mp3"`.
- **Metadados YouTube:** `category_id: "27"` (Educação) ou `"24"` (Entretenimento), `made_for_kids: false`, `contains_synthetic_media: true`, hashtags `#Shorts #Curiosidades #FatosReais` (**PROIBIDO** `#roblox` ou `category_id: "20"`).

## 4. Matriz de Multiplicação (`1 Referência → 3 Ângulos Originais`)
Ao escolher 1 referência acima (ex.: *cidade subterrânea / lugares surreais / psicologia / fenômeno extremo*):
1. **Ângulo 1 (Micro-história de mistério real):** foco total em 1 lugar/fato real impossível com tensão crescente em 10–12 batidas.
2. **Ângulo 2 (Contradição verificável):** derruba uma crença popular nos primeiros 2 segundos com prova científica/histórica concreta.
3. **Ângulo 3 (Cenário hipotético *"E se..."*):** simula minuto a minuto o que aconteceria se o espectador entrasse naquele ambiente ou situação extrema.
