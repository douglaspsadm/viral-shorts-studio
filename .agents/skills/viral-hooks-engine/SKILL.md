---
name: viral-hooks-engine
description: Motor avançado de retenção 0–3s e loops sem costura para YouTube Shorts e Facebook Reels nos 2 canais (Canal 1 Roblox com foco em público misto Mães 25–44 + Crianças; Canal 2 Curiosidades Cinematográfico Sombrio). Combina padrões visuais (snap_zoom, punch-in, impacto sonoro em 0.0s), 7 arquétipos virais medidos e fechamento em loop perfeito (adaptada sob licença MIT de rediumvex/ai-video-generator-claude e padrões de kumard3/viral-hooks-skill).
---

# Viral Hooks Engine — Retenção 0–3s e Loop (`viral-hooks-engine`)

Skill dedicada a quebrar a barreira de **1k views** no teste de audiência semente, elevando **`Continuaram assistindo` (Stayed to Watch) de ~52–58% para 75%+** e **Retenção Média (APV) de ~43% para 85–105%+**.

> **Adaptação local:** curadoria baseada em `rediumvex/ai-video-generator-claude` (`01-viral-hook`, licença MIT em `THIRD_PARTY_LICENSES/VIRAL-HOOKS-ENGINE-MIT.txt`) e padrões medidos de `kumard3/viral-hooks-skill`, adaptada 100% para o pipeline local gratuito (`scripts/render_short.py`).

## 1. Diagnóstico do Penhasco de `0:04` (por que vídeos travam em 1k)

Quando a Cena 1 dura `5–7s` em imagem quase parada começando com `"Nesse servidor, todo..."`, metade do público desliza entre `0:03` e `0:07`. Para travar o dedo nos primeiros **`0.0–2.5s`**, toda abertura deve empilhar **3 gatilhos simultâneos**:

1. **Gatilho Sonoro (`0.0s`):** `"hook_sfx"` automático no milissegundo zero (`assets/sfx/impacto_seco.mp3` no Canal 1; `assets/sfx/sub_drop_revelacao.mp3` no Canal 2) + remoção de silêncios (`trim_silence: true`).
2. **Gatilho Visual (`0.0–0.4s`):** `"motion": "snap_zoom"` na Cena 1 (zoom rápido de `1.00 → 1.14` nos primeiros `0.35s`) + **corte visual obrigatório até `2.5s`** (Cena 1 com **≤ 8 palavras faladas**).
3. **Gatilho Psicológico (0–2s):** abrir uma lacuna de curiosidade, injustiça emocional ou absurdo concreto sem nenhuma introdução fria.

## 2. Estratégia de Público Duplo — Canal 1 (`roblox`)

Em canais de histórias Roblox, **crianças (6–12 anos) assistem frequentemente no celular ou TV logados na conta da mãe (`Feminino 25–44 anos`)**. Quando a mãe está com o celular na mão, aberturas genéricas de jogo (*"Nesse servidor, todo mundo tem um nível..."*) causam *swipe* imediato.

**Solução — 4 arquétipos que prendem Criança + Mãe juntas:**
1. **Família / Proteção / Injustiça:** *"A porta só abre pra quem é da família."* / *"Ninguém quis ele no time… até ele salvar todos."*
2. **Confissão em 1ª Pessoa (quebra o clichê *"Nessa cidade"*):** *"Roubaram a terça-feira… e fui eu."* / *"Eu quebrei a única regra da escola."*
3. **Regra + Absurdo Concreto / Humor Visual:** *"Quem mente encolhe. Meu avô cabe num copo."*
4. **Relógio Correndo / Sobrevivência:** *"Faltam dez segundos pra gravidade desligar."*

**PROIBIDO na Cena 1 do Canal 1:**
- Começar com `"Nesse servidor, todo mundo..."` com mais de 9 palavras.
- Explicar a regra inteira em 1 frase longa de 5 segundos antes de mostrar o conflito.

## 3. Estratégia de Dados & Retenção — Canal 2 (`curiosidades`)

Em um canal novo de Curiosidades ainda coletando dados, o objetivo #1 é fazer **quem chegou ficar até o fim (`85–105%` APV)** para o algoritmo aprender o público certo rapidamente:

- **Duração enxuta de alta conclusão:** **`32–42 segundos`** (`10–12` cenas rápidas de `2.8–3.5s` cada, `voice_rate: "+12%"`).
- **3 arquétipos de abertura `≤ 8 palavras` (`0–2.5s`):**
  1. **Contradição Verificável:** *"Esse peixe sumiu com os dinossauros. Foi pescado vivo."*
  2. **Choque *"E se..."* Imediato:** *"Se o oxigênio dobrasse, a chuva pegaria fogo."*
  3. **Dossiê / Objeto Real Proibido:** *"Ninguém pode entrar nessa ilha no Brasil."*
- **Quebra de padrão obrigatória aos `12–15s`:** virada científica ou detalhe inesperado (`"Mas o pior não é isso..."`) para impedir queda no meio da curva.

## 4. Mecânica de Loop Sem Costura (empurra APV > 100%)

Nunca termine avisando que o vídeo acabou (*"E aí, gostou? Comenta aí!"* + pausa longa). Escolha 1 destes dois finais:

- **Modo A — Loop Gramatical Perfeito (recomendado para testes de viralização):** a última frase da cena final termina em gancho que conecta diretamente na primeira palavra da Cena 1:
  - *Última cena:* `"...e foi exatamente por isso que..."`
  - *Cena 1 (recomeço):* `"...meu avô hoje cabe num copo."`
- **Modo B — Corte Seco no Clímax + Comentário Fixado:** entrega a punchline/revelação seca sem desacelerar e joga o dilema 50/50 para o **comentário fixado** e descrição.

## 5. Checklist Rápido de Aprovação (antes do render)

- [ ] Cena 1 tem **≤ 8–9 palavras** (`~2.0–2.5s`) e `"motion": "snap_zoom"`?
- [ ] `"hook_sfx"` configurado (ou padrão automático ativo em `9:16`)?
- [ ] `"voice_rate"` em `"+10%"` a `"+14%"` e `"trim_silence": true`?
- [ ] Mudança visual a cada `2.5–3.5s` (cenas curtas ou `auto_punch_in` ativo)?
- [ ] Final sem despedida fria (loop sem costura ou corte seco + comentário fixado)?
