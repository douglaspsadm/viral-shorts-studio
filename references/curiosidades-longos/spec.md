# Reference Spec — Vídeos Longos de Curiosidades & Documentários (`16:9` · Canal 2)

## 1. Referências Validadas (Pesquisa de 2026-12-18)

| # | Vídeo | Canal | Views | Duração | Link |
| :-: | :--- | :--- | :---: | :---: | :--- |
| 1 | **O que acontece se você NUNCA dormir?** | Ciência Todo Dia | 3,02 mi | 12:35 | https://www.youtube.com/watch?v=dKWpPPMiuYY |
| 2 | **Os 20 Lugares Proibidos do Mundo (e Por Que Ninguém Pode Entrar)** | Mundo Incógnito | 290 mil (1 mês) | 53:19 | https://www.youtube.com/watch?v=UL43Y41io4o |
| 3 | **Mistérios de civilizações antigas que a ciência ainda não consegue EXPLICAR** | Zona Curiosa | 97,5 mil (12 dias) | 1:09:54 | https://www.youtube.com/watch?v=gFpAH_WVZ7g |

### Estudo de Formato para Longos (`16:9`) no Canal 2
- **3 motores comprovados de Watch Time em PT-BR (100% faceless):**
  1. **Ensaio Científico *"E se..."* (`8–15 min`, ref. Ciência Todo Dia):** pergunta visceral em 2ª pessoa + escalada cronológica (*hora 1 → dia 3 → semana 2*), altíssimo RPM em Educação (`category_id: "27"`).
  2. **Documentário em Capítulos de Lugares Proibidos / Mistérios Reais (`12–30+ min`, ref. Mundo Incógnito):** compila micro-documentários temáticos com pontes narrativas sem pausa morta — reaproveita os melhores Shorts `curiosidade-*` + cenas inéditas `16:9` de abertura/transição/capítulo exclusivo.
  3. **Maratona Documental Sombria Noturna (`20–60 min`, ref. Zona Curiosa):** narração grave calma (`voice_pitch: "-2Hz"`), trilha documental contínua (`curiosidade_longo_doc_loop.mp3`) e cortes suaves `fadeblack` que maximizam tempo assistido em TVs e sessões noturnas.

## 2. Padrão de Retenção em Vídeos Longos (`16:9`, Domingo 10h37 BRT)
- **Abertura em 15–25 s (Gancho + Escala + Promessa do Capítulo Final):** abra com 3 cenas impactantes de lugares/fenômenos do vídeo e avise que o último capítulo guarda o caso mais extremo (sem intro lenta nem "olá pessoal").
- **Estrutura Modular em Capítulos (8–20 min):**
  - **Modo Compilado Documental (preferencial para o teto de 12 imagens/dia):** reúna 4 a 8 episódios `curiosidade-*` já validados (`projects/curiosidade-*/assets/...` resolvidos via `REPO_ROOT`) + gere de 6 a 12 cenas inéditas `16:9` para abertura, vinhetas entre capítulos e **1 capítulo final exclusivo**.
  - **Modo Dossiê Único *"E se..."* (8–12 min):** 1 única hipótese científica/histórica dividida em 4 atos progressivos + reaproveitamento de imagens `cinematic` da biblioteca e Archive.org.
  - **Ponte entre capítulos (zero silêncio morto):** feche cada capítulo com pergunta-gancho para o seguinte (*"Se sobreviver àquela câmara já parece extremo, existe uma ilha onde nenhum civil pode sequer encostar o barco..."*).
- **Pacing:** trocas visuais a cada `5–7 s`, alternando `animate: true` (`--max-clips 6` no ZeroGPU) com Ken Burns lento (`zoom_in`, `zoom_out`, `pan_left`, `pan_right`).

## 3. Especificação Visual, Áudio & Renderização (`16:9` · Canal 2)
- **Canal:** `"channel": "curiosidades"` (publica no Canal 2 via `YOUTUBE_TOKEN_CURIOSIDADES`, domingo `10h37 BRT` = `13:37Z`, e compartilha a Página principal do Facebook para vídeos novos).
- **Estética:** **Cinematográfico Fotorrealista / Sombrio (Documentário)** — *Horizontal 16:9, dark atmospheric cinematic documentary photography, photorealistic, dramatic chiaroscuro lighting, rich film grain, moody shadows, centered main subject, no text, no watermark*. **PROIBIDO** `papercraft` e **PROIBIDO** `#roblox`.
- **Pillarbox automático:** ao reaproveitar cenas `9:16` de Shorts já publicados dentro do especial `16:9`, `render_short.py --aspect 16:9` cria automaticamente fundo desfocado + quadro central nítido.
- **Legendas e Transições:** `"caption_style": "word_highlight"`, `"caption_preset": "cinematic"`, `"transition": "fadeblack"`, `"transition_duration": 0.25`.
- **Áudio Dedicado:** `"bgm": "assets/bgm/curiosidade_longo_doc_loop.mp3"`, `"transition_sfx": "assets/sfx/swoosh_cinematico.mp3"` (ou `assets/sfx/sub_drop_revelacao.mp3`), voz `pt-BR-AntonioNeural` com `voice_pitch: "-2Hz"`.
- **Metadados YouTube:** `category_id: "27"` (Educação), `made_for_kids: false`, `contains_synthetic_media: true`, capítulos com timestamps na descrição, zero `#roblox`.

## 4. Matriz de Multiplicação (`1 Referência → 3 Especiais de Domingo`)
1. **Especial Dossiê *"E se..."* (Arco Único 8–12 min):** simula passo a passo um cenário extremo real/científico com 4 fases crescentes de impacto.
2. **Especial Lugares Proibidos & Anomalias (Compilado + Capítulo Exclusivo):** junta os melhores episódios `curiosidade-*` em ordem crescente de perigo/mistério + capítulo inédito final em `16:9`.
3. **Especial Mistérios Que a Ciência Ainda Investiga (Maratona Noturna):** narrativa grave e envolvente conectando anomalias geográficas, acústicas e históricas com foco em watch time contínuo.
