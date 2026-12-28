# Reference Spec — Shorts de Histórias Roblox (`9:16` · Canal 1 · Retenção v2)

## 1. Referências Validadas (Atualizado 2026-12-27 com triagem de hooks virais)

| # | Vídeo | Padrão de Hook Vencedor | Views / Janela | Link |
| :-: | :--- | :--- | :---: | :--- |
| 1 | **SE MENTIR SUA IDADE, FICA COM ELA** | Regra de causa-efeito imediata em 1 frase curta | 177 mil (2 sem) | https://www.youtube.com/shorts/7EuxvefoxKI |
| 2 | **Nesse mundo, duas crianças têm que dançar até o sol nascer** | Ameaça imediata + relógio correndo (prende criança + mãe) | 33 mil (2 dias) | https://www.youtube.com/shorts/zmz9k0VPh0A |
| 3 | **Neste mundo, a porta só abre pra quem é da FAMÍLIA 🚪** | **Gatilho emocional/familiar** — ideal para o público duplo **Mães 25–44 + Crianças** | 31 mil (1 dia) | https://www.youtube.com/shorts/z5cNZhPao7Q |
| 4 | **NESTA CIDADE, QUEM MENTE ENCOLHE 😳** | Frase de **5 palavras (`~1,8s`)** + choque visual no frame 1 | 26 mil (1 dia) | https://www.youtube.com/shorts/cOkKWf2HWJ8 |
| 5 | **Roubaram a TERÇA-FEIRA... e fui EU 🕵️** | **Confissão em 1ª pessoa** (quebra o clichê *"Nesse servidor..."*) | 9,1 mil (22h) | https://www.youtube.com/shorts/z8wA4vRoFXM |

### Direcionamento de Público Duplo (`Mães 25–44 F + Crianças 6–12`)
- Dados reais do YouTube Studio mostram audiência majoritária **Feminino 25–44 anos** (crianças assistindo no celular/TV da mãe).
- Quando a mãe está com o celular na mão, aberturas genéricas de jogo (*"Nesse servidor, todo mundo tem um nível..."*) derrubam `Continuaram assistindo` para ~52%.
- **Solução obrigatória:** priorize premissas de **família, proteção, injustiça, humor visual concreto ou confissão em 1ª pessoa** que seguram **mãe e criança juntas** nos primeiros `2.5s`.

## 2. Engenharia Narrativa & Mapa de Batidas (**28–36 s** · **8 cenas rápidas**)
- **Cena 1 (`0–2.5s` — Choque Ultra-Curto, `≤ 8–9 palavras`):** `"motion": "snap_zoom"`, `"hook_sfx": "assets/sfx/impacto_seco.mp3"`. Ex.: *"A porta só abre pra quem é da família."* / *"Quem mente encolhe. Meu avô cabe num copo."* (corte visual obrigatório antes de `2.5s`!).
- **Cena 2 (`2.5–6.5s` — Prova Visual da Regra):** mostra a consequência absurda acontecendo na hora.
- **Cena 3 (`6.5–11s` — Conflito / Injustiça):** entra o antagonista arrogante humilhando ou ameaçando o protagonista.
- **Cena 4 (`11–16s` — Escalada):** parece que o protagonista perdeu ou caiu na armadilha.
- **Cena 5 (`16–21s` — Quebra de Padrão / Detalhe Secreto):** o protagonista revela a brecha lógica ou ato de coragem.
- **Cena 6 (`21–26s` — Virada de Justiça Poética):** o jogo vira contra o vilão em cena visualmente cômica/satisfatória.
- **Cena 7 (`26–31s` — Reação da Cidade / Consequência):** payoff emocional ou engraçado imediato.
- **Cena 8 (`31–35s` — Loop Sem Costura ou Corte Seco):** última frase emenda na Cena 1 (`"...e foi por isso que..."` → loop) **ou** dilema 50/50 seco em ≤ 7 palavras, jogando o debate completo para o **comentário fixado**.

## 3. Especificação Visual & Motor Retenção v2 (Obrigatória)
- **Estética:** `3D blocky Roblox game aesthetic`, iluminação vibrante cinematográfica, avatares blocky consistentes. **PROIBIDO** usar `papercraft`.
- **Narração:** `pt-BR-AntonioNeural`, `voice_rate: "+12%"`, `voice_pitch: "+6Hz"`, `trim_silence: true`. **PROIBIDO** pronunciar `"Roblox"` em `narration`.
- **Legendas & Áudio:** `"caption_style": "word_highlight"`, `"caption_preset": "roblox"`, `"hook_sfx": "assets/sfx/impacto_seco.mp3"`, `"transition": "smoothleft"`, `"transition_duration": 0.22`, `"bgm": "assets/bgm/roblox_tensao_loop.mp3"`, `"transition_sfx": "assets/sfx/whoosh_suave.mp3"`.
- **Movimento e Cortes:** `"motion": "snap_zoom"` na Cena 1; `"animate": true` em 3 cenas intercaladas (`1, 4, 7`); `"auto_punch_in": true` nas demais (garante mudança visual a cada `≤ 3.5s`).
- **Metadados YouTube:** `category_id: "20"`, `made_for_kids: false`, `contains_synthetic_media: false`, `#roblox #shorts`.
