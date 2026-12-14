# Reference Spec — Shorts de Histórias Roblox (`9:16`)

## 1. Referências Validadas (Pesquisa de 2026-12-14)

| # | Vídeo | Canal | Views | Janela | Link |
| :-: | :--- | :--- | :---: | :---: | :--- |
| 1 | **SE MENTIR SUA IDADE, FICA COM ELA** | Nesse Mundo \| Histórias no Roblox | 177 mil | há 2 semanas | https://www.youtube.com/shorts/7EuxvefoxKI |
| 2 | **SÓ EU NÃO SOU NPC 😱 \| História de Roblox** | Cidade do Xexeu | 39 mil | há 11 dias | https://www.youtube.com/shorts/8jZoE9AvJDI |
| 3 | **NÃO TENHA ROTINA NESTA CIDADE 👁️ \| HISTÓRIA ANIMADA ROBLOX** | Mashinho | 24 mil | há 2 semanas | https://www.youtube.com/shorts/BTb74cv2xw4 |

## 2. Engenharia Narrativa & Mapa de Batidas (40–52 s · 6 cenas)
- **Cena 1 (`0–6s` — Consequência ou Regra-Choque):** abre direto com a regra absurda ou a consequência visual no primeiro segundo (<= 12 palavras). Ex.: *"Nesse servidor, quem mente a idade trava naquela idade para sempre."*
- **Cena 2 (`6–14s` — Regra do Mundo):** mostra como todos os outros moradores/jogadores lidam com a regra no cotidiano.
- **Cena 3 (`14–23s` — Vilão / Conflito):** entra o antagonista arrogante (ou ameaça da cidade) testando ou humilhando o protagonista.
- **Cena 4 (`23–33s` — Escalada / Armadilha):** o momento em que parece que o protagonista perdeu ou violou a regra.
- **Cena 5 (`33–43s` — Virada de Justiça Poética):** revelação inteligente que inverte o jogo contra o vilão.
- **Cena 6 (`43–50s` — Punchline + CTA concreto):** consequência seca + pergunta de escolha concreta (*"Qual regra você quebraria primeiro?"*), sem *engagement bait*.

## 3. Especificação Visual & Motion Graphics (Obrigatória)
- **Estética:** `3D blocky Roblox game aesthetic`, iluminação vibrante cinematográfica, avatares blocky consistentes em todas as 6 cenas. **PROIBIDO** usar `papercraft` ou papel cartão.
- **Narração:** `pt-BR-AntonioNeural`, `voice_pitch: "+6Hz"`. **PROIBIDO** pronunciar a palavra `"Roblox"` na narração (`narration`) — use `"nesse servidor"`, `"nessa cidade"` ou `"nesse mundo"`.
- **Legendas:** `"caption_style": "word_highlight"`, `"caption_preset": "roblox"` (palavra ativa em ciano/dourado com pop `\fscx108`).
- **Movimento e Cortes:** `"animate": true` intercalado nas cenas `1, 3, 5`; Ken Burns variado (`zoom_in`, `pan_right`, `zoom_out`, `pan_left`, `static`) nas demais; `"transition": "smoothleft"`, `"transition_duration": 0.22`.
- **Metadados YouTube:** `category_id: "20"`, `made_for_kids: false`, `#roblox #shorts` no título/descrição.

## 4. Matriz de Multiplicação (`1 Referência → 3 Ângulos Originais`)
Ao escolher 1 referência acima (ex.: *regra de idade / NPC / rotina*):
1. **Ângulo 1 (Consequência primeiro):** comece pela cena do vilão sofrendo o efeito da regra e volte 10 segundos para explicar.
2. **Ângulo 2 (Exceção secreta):** todos na cidade têm o mesmo limite, exceto o protagonista que descobriu uma brecha física/lógica.
3. **Ângulo 3 (Dilema de sobrevivência):** uma proibição cotidiana simples (*não repetir caminho, não olhar no relógio, não agradecer*) onde um detalhe pequeno decide quem vence.
