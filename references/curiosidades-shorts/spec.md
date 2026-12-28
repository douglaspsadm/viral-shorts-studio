# Reference Spec — Shorts de Curiosidades Reais (`9:16` · Canal 2 · Retenção v2)

## 1. Referências Validadas (Estudo de Formatos — Atualizado 2026-12-27)

| # | Vídeo | Canal | Views | Formato | Link |
| :-: | :--- | :--- | :---: | :--- | :--- |
| 1 | **🐭🌎 A CIDADE SECRETA QUE EXISTE DEBAIXO DA TERRA!** | A Natureza e Seus Mistérios. | 813 mil | Micro-documentário de lugar real oculto | https://www.youtube.com/shorts/qF9uY-6FGso |
| 2 | **ABIGAIL: O Segredo Proibido Da Área 51!** | Fatos Desconhecidos | 344 mil | Dossiê / Mistério sombrio narrado | https://www.youtube.com/shorts/kg7kn5z407E |
| 3 | **Esses 2 LUGARES são tão BIZARROS que parecem MENTIRA! 😱🌍** | shortholmes | 106 mil | Contradição verificável ("parece mentira") | https://www.youtube.com/shorts/4J08xJvCGVo |

### Estratégia de Coleta de Dados & Retenção Máxima (Canal 2 novo)
- Em um canal de Curiosidades ainda sem grande histórico de audiência, o objetivo #1 é fazer **quem chegou ficar até o último segundo (`APV 85–105%+`)** e manter **`Continuaram assistindo` ≥ 75%**, treinando rapidamente o algoritmo sobre o público ideal.
- Por isso, reduzimos o alvo de `45–55s` para **`32–42s`** (**10–12 cenas ultra-curtas de `2.8–3.5s`**) com **gancho de `≤ 8–9 palavras` (`0–2.5s`)**, impacto sonoro `sub_drop_revelacao.mp3` em `0.0s`, `"motion": "snap_zoom"` na Cena 1 e **loop sem costura** no final.
- **Formato vencedor 100% faceless:** 1 única curiosidade profunda como micro-história, dossiê sombrio ou simulação *"E se..."* (proibido lista genérica solta).

## 2. Engenharia Narrativa & Mapa de Batidas (**32–42 s** · **10–12 cenas de `2.8–3.5 s`**)
- **Cena 1 (`0–2.5s` — Choque Visual/Factual, `≤ 8–9 palavras`):** `"motion": "snap_zoom"`, `"hook_sfx": "assets/sfx/sub_drop_revelacao.mp3"`. Contradição seca sem introdução. Ex.: *"Esse peixe sumiu com os dinossauros. Foi pescado."* / *"Se o oxigênio dobrasse, a chuva pegaria fogo."*
- **Cenas 2–4 (`2.5–12s` — Cenário & Escala Real):** onde fica, prova visual imediata e por que parece impossível.
- **Cenas 5–6 (`12–19s` — Quebra de Padrão Obrigatória):** virada científica ou detalhe oculto (*"Mas o pior não é isso..."*) que zera a fadiga no meio do vídeo.
- **Cenas 7–9 (`19–31s` — Evidência & Consequência):** dado histórico/científico concreto e impacto humano ou natural.
- **Cenas 10–11 (`31–39s` — Clímax + Loop Sem Costura):** fechamento que emenda gramaticalmente na Cena 1 (empurrando APV > 100%) **ou** revelação seca + dilema 50/50 no **comentário fixado** (sem `"Comenta aí!"`).

## 3. Especificação Visual & Motor Retenção v2 (Obrigatória — Canal 2)
- **Canal:** `"channel": "curiosidades"` (`YOUTUBE_TOKEN_CURIOSIDADES`; compartilha automaticamente a Página principal do Facebook para vídeos novos).
- **Estética:** **Cinematográfico Fotorrealista / Sombrio (Documentário)** — *dark atmospheric cinematic documentary photography, photorealistic, dramatic chiaroscuro lighting, shallow depth of field, 35mm film grain, moody shadows, centered main subject, no text, no watermark*. **PROIBIDO** usar `papercraft`.
- **Áudio, Legendas e Transições:** `"caption_style": "word_highlight"`, `"caption_preset": "cinematic"`, `"transition": "fadeblack"`, `"transition_duration": 0.22`, `"bgm": "assets/bgm/curiosidade_cinematic_loop.mp3"`, `"hook_sfx": "assets/sfx/sub_drop_revelacao.mp3"`, `"transition_sfx": "assets/sfx/swoosh_cinematico.mp3"`.
- **Voz & Ritmo:** `pt-BR-AntonioNeural`, `voice_rate: "+12%"`, `voice_pitch: "-2Hz"`, `trim_silence: true`, `auto_punch_in: true`, `"motion": "snap_zoom"` na Cena 1.
- **Metadados YouTube:** `category_id: "27"` (Educação) ou `"24"` (Entretenimento), `made_for_kids: false`, `contains_synthetic_media: true`, hashtags `#Shorts #Curiosidades #FatosReais` (**PROIBIDO** `#roblox` ou `category_id: "20"`).
