# Reference Spec — Shorts de Curiosidades Reais (`9:16` · Canal 2)

## 1. Referências Validadas (Estudo de Formatos — Atualizado 2026-12-18)

| # | Vídeo | Canal | Views | Formato | Link |
| :-: | :--- | :--- | :---: | :--- | :--- |
| 1 | **🐭🌎 A CIDADE SECRETA QUE EXISTE DEBAIXO DA TERRA!** | A Natureza e Seus Mistérios. | 813 mil | Micro-documentário de lugar real oculto | https://www.youtube.com/shorts/qF9uY-6FGso |
| 2 | **ABIGAIL: O Segredo Proibido Da Área 51!** | Fatos Desconhecidos | 344 mil | Dossiê / Mistério sombrio narrado | https://www.youtube.com/shorts/kg7kn5z407E |
| 3 | **Esses 2 LUGARES são tão BIZARROS que parecem MENTIRA! 😱🌍** | shortholmes | 106 mil | Contradição verificável ("parece mentira") | https://www.youtube.com/shorts/4J08xJvCGVo |

### Estudo de Formato: por que Micro-Documentário Cinematográfico Sombrio vence listas genéricas
- **Listas genéricas** (*"Os 10 lugares..."*) saturaram em 2026 e geram retenção rasa e pouca fidelização de inscritos.
- Os 3 formatos PT-BR com maior velocidade de views e retenção sustentada para produção **100% faceless** são:
  1. **Micro-documentário de lugar/fato real extremo** (1 único tema aprofundado com imagem mental imediata);
  2. **Dossiê sombrio / mistério documentado** (tensão crescente, fatos reais e quebra de padrão aos 15–20 s);
  3. **Simulação científica *"E se..."*** (coloca o espectador dentro do fenômeno segundo a segundo).
- **Decisão editorial:** manter e reforçar **Cinematográfico Fotorrealista / Sombrio (Documentário)** como estética oficial do Canal 2 (substituindo a referência antiga de lista *"Os 10 lugares..."* pelo dossiê sombrio `kg7kn5z407E`), apoiado por **trilha e SFX cinematográficos dedicados** (`curiosidade_cinematic_loop.mp3`, `swoosh_cinematico.mp3`, `sub_drop_revelacao.mp3`).

## 2. Engenharia Narrativa & Mapa de Batidas (45–55 s · 10–12 cenas de `3.5–4.5 s`)
- **Regra editorial:** conte **1 única curiosidade profunda** como micro-história ou cenário hipotético (*"E se..."*), nunca lista genérica solta.
- **Cenas 1–2 (`0–8s` — Contradição / Choque Visual):** fato real que parece ficção ou cena extrema sem introdução fria.
- **Cenas 3–5 (`8–20s` — Cenário & Mecanismo):** onde fica, por que acontece na prática e qual o risco/escala real.
- **Cenas 6–7 (`20–29s` — Quebra de Padrão):** virada contraintuitiva ou detalhe científico inesperado que renova a atenção no meio do vídeo.
- **Cenas 8–10 (`29–44s` — Prova & Consequência):** evidência histórica/atual e o impacto humano ou natural.
- **Cenas 11–12 (`44–53s` — Fechamento + Dilema A vs B):** pergunta polarizadora 50/50 respondível em 1–3 palavras (sem `"Comenta aí!"`).

## 3. Especificação Visual & Motion Graphics (Obrigatória — Canal 2)
- **Canal:** `"channel": "curiosidades"` (publica no Canal 2 com `YOUTUBE_TOKEN_CURIOSIDADES` e compartilha a Página principal do Facebook para vídeos novos).
- **Estética:** **Cinematográfico Fotorrealista / Sombrio (Documentário)** — *dark atmospheric cinematic documentary photography, photorealistic, dramatic chiaroscuro lighting, shallow depth of field, rich film grain, moody shadows, centered main subject, no text, no watermark*. **PROIBIDO** usar `papercraft`.
- **Biblioteca & Archive.org:** antes de gerar cenas novas, consultar `python3 scripts/asset_library.py search-local --style cinematic` e `search-archive` para fotos/mapas históricos reais.
- **Áudio, Legendas e Transições:** `"caption_style": "word_highlight"`, `"caption_preset": "cinematic"`, `"transition": "fadeblack"`, `"transition_duration": 0.22`, `"bgm": "assets/bgm/curiosidade_cinematic_loop.mp3"`, `"transition_sfx": "assets/sfx/swoosh_cinematico.mp3"` (ou `assets/sfx/sub_drop_revelacao.mp3` / `assets/sfx/impacto_seco.mp3` para viradas mais secas).
- **Voz:** `pt-BR-AntonioNeural`, `voice_rate: "+0%"`, `voice_pitch: "-2Hz"` (tom mais grave e documental).
- **Metadados YouTube:** `category_id: "27"` (Educação) ou `"24"` (Entretenimento), `made_for_kids: false`, `contains_synthetic_media: true`, hashtags `#Shorts #Curiosidades #FatosReais` (**PROIBIDO** `#roblox` ou `category_id: "20"`).

## 4. Matriz de Multiplicação (`1 Referência → 3 Ângulos Originais`)
Ao escolher 1 referência acima (ex.: *cidade subterrânea / dossiê sombrio / lugar extremo / ciência*):
1. **Ângulo 1 (Micro-história de mistério real):** foco total em 1 lugar/fato real impossível com tensão crescente em 10–12 batidas.
2. **Ângulo 2 (Contradição verificável):** derruba uma crença popular nos primeiros 2 segundos com prova científica/histórica concreta.
3. **Ângulo 3 (Cenário hipotético *"E se..."*):** simula minuto a minuto o que aconteceria se o espectador entrasse naquele ambiente ou situação extrema.
