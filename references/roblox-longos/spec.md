# Reference Spec — Vídeos Longos de Histórias Roblox (`16:9`)

## 1. Referências Validadas (Pesquisa de 2026-12-14)

| # | Vídeo | Canal | Views | Duração | Link |
| :-: | :--- | :--- | :---: | :---: | :--- |
| 1 | **Nesta CIDADE… 😱 \| Compilação de Histórias Animadas de ROBLOX** | Custki | 2,62 mi | 2:07:00 | https://www.youtube.com/watch?v=pRBVVmpSi-o |
| 2 | **20 Minutos de História Baseada em Fatos Reais - animação roblox** | Peralta Spider | 461 mil | 20:04 | https://www.youtube.com/watch?v=_LNOm_BUDIg |
| 3 | **VOCÊ NÃO DURARIA 1 DIA NESSAS CIDADES! 💀 (1 HORA DE HISTÓRIAS)** | Dusk | 410 mil | 1:10:19 | https://www.youtube.com/watch?v=ppiPFS25jQs |

## 2. Padrão de Retenção em Vídeos Longos (`16:9`, Domingo 10h17 BRT)
- **Abertura em 15–25s (Promessa + Clímax Antecipado):** mostre 3 flashes das regras mais absurdas do vídeo e prometa que a última história tem a virada mais improvável (sem intro lenta nem "fala galera").
- **Estrutura Modular em Capítulos (8–20 min):**
  - **Modo Compilado Expandido (preferencial para o teto de 12 imagens/dia):** junte 4 a 8 histórias Roblox já validadas do canal (`projects/roblox-*/assets/...`, resolvidas automaticamente via `REPO_ROOT` em `render_short.py`, `generate_images.py` e `animate_scenes.py`) + gere de 6 a 12 imagens inéditas `16:9` para abertura, vinhetas de transição entre capítulos e um **capítulo final inédito exclusivo do vídeo longo**.
  - **Ponte entre capítulos (zero silêncio morto):** termine cada capítulo com um gancho curto ligando para o próximo (*"Se sobreviver sem rotina já parecia impossível, espera até ver a cidade onde cada mentira..."*).
- **Pacing:** mantenha troca de plano a cada `5–8s`, alternando `animate: true` (até `--max-clips 6` no ZeroGPU) com Ken Burns variado.

## 3. Especificação Visual & Renderização (`16:9`)
- **Estética:** exclusivamente **3D Blocky Roblox** (`3D blocky Roblox game aesthetic`), nunca papercraft.
- **Pillarbox automático:** quando reutilizar cenas verticais `9:16` de Shorts já publicados dentro do vídeo `16:9`, o `render_short.py --aspect 16:9` aplica automaticamente fundo desfocado + quadro central nítido com Ken Burns.
- **Legendas e Transições:** `"caption_style": "word_highlight"`, `"caption_preset": "roblox"`, `"transition": "fade"`, `"transition_duration": 0.25`.
- **Trilha Sonora (`bgm`):** obrigatório preencher `"bgm"` (ex.: `assets/bgm/...`) em volume baixo (`0.14` com `loudnorm -14 LUFS`) para sustentar 8–20 minutos de retenção sem voz seca.
- **Metadados YouTube:** `category_id: "20"`, `made_for_kids: false`, capítulos com timestamps na descrição, título com promessa clara de duração ou desafio (*"Você Não Duraria 1 Dia Nessas 7 Cidades..."*).

## 4. Matriz de Multiplicação (`1 Referência → 3 Especiais de Domingo`)
1. **Especial Sobrevivência (Desafio em 2ª pessoa):** *"Você Não Duraria 1 Dia Nessas Cidades Com Regras Impossíveis"* (compilado + capítulo inédito final).
2. **Especial Justiça Poética (Vilões punidos):** *"7 Vezes Em Que O Mais Forte Do Servidor Caiu Na Própria Armadilha"*.
3. **Especial História Contínua (Arco único de 10 min):** 1 única cidade com 3 regras que escalam ao longo da história (reaproveitando cenários da biblioteca + 12 cenas-chave novas em `16:9`).
