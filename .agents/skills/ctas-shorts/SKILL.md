---
name: ctas-shorts
description: Cria fechamentos em Loop Sem Costura e CTAs falados, de descrição e de comentário fixado de alta retenção para YouTube Shorts, Facebook Reels e Vídeos Longos sem cair em engagement bait (adaptada sob licença MIT de vyralcontent/content-skills/viral-captions-and-ctas). Use na cena final de todo project.json.
---

# CTAs e Loops de Alta Retenção para Shorts e Reels (`ctas-shorts` — Retenção v2)

Projeta o fechamento falado (cena final), os primeiros 125 caracteres da descrição e o **comentário fixado** para gerar **rewatches (`APV > 100%`), comentários reais e migração para vídeos longos** sem disparar o reflexo de *"acabou → deslizar"* nem sofrer penalidade de *engagement bait*.

> **Adaptação local:** curadoria baseada em `vyralcontent/content-skills` (`viral-captions-and-ctas`, licença MIT em `THIRD_PARTY_LICENSES/CTAS-SHORTS-MIT.txt`), adaptada para PT-BR e combinada com mecânica de loop sem costura de `viral-hooks-engine`.

## 1. Regras inegociáveis

1. **Nunca anuncie que o vídeo acabou:** despedidas, pausas longas (`static` com 2s de silêncio) ou pedidos robóticos (*"Deixa o like e se inscreve!"*) fazem o espectador deslizar **antes do último segundo**, derrubando a retenção média.
2. **Um único objetivo por vídeo:** escolha **Loop Sem Costura** (prioridade em canais abaixo de 10k views/Short para empurrar APV > 100%) **OU** **Dilema 50/50 seco** (5–8 palavras no máximo).
3. **Zero *engagement bait*:** proibido usar *"comenta SIM"*, *"marca 3 amigos"*, *"curte pra parte 2"* ou *"segue pra mais"*.
4. **Comentário fixado obrigatório:** mesmo quando o vídeo fecha em loop sem pergunta falada, o debate 50/50 vai para o **comentário fixado** (registrado em `decisions.md`) e para a `youtube.description`.

## 2. Escolha o fechamento pelo objetivo do vídeo

| Modo | Quando usar | Padrão falado na cena final (PT-BR) |
| :--- | :--- | :--- |
| **Modo A — Loop Sem Costura *(padrão Retenção v2)*** | Shorts `9:16` em fase de crescimento (quebrar barreira de 1k → 10k+) | Última frase emenda na primeira palavra da Cena 1: *"...e foi exatamente por isso que..."* → *(loop Cena 1)* *"...a porta só abre pra quem é da família."* |
| **Modo B — Corte Seco + Dilema 50/50** | Histórias com dilema moral óbvio ou escolha A vs B | Punchline seca + 5–7 palavras sem pausa: *"Você abria a porta ou deixava trancada?"* |
| **Modo C — Ponte para Vídeo Longo `16:9`** | Short ligado a um especial de domingo (`Related Video`) | *"O resto dessa história tá no vídeo relacionado aqui embaixo."* |
| **Vídeo Longo `16:9` (8–12 min)** | Especiais de domingo | *"Qual dessas histórias foi a mais absurda? Comenta o número e já vê o próximo vídeo na tela."* |

## 3. Teste anti-bait (passe antes de fechar a cena final)

Pergunte: *"Essa frase final faz a pessoa **rever/pensar** ou só avisa que já pode pular?"*
- ✅ **Bom (Loop):** *"...e até hoje ninguém descobriu por que..."* → *(emenda na Cena 1)*.
- ✅ **Bom (Dilema 50/50):** *"Você perdoava ou fechava a porta?"* (1–2 palavras para responder).
- ❌ **Ruim:** *"E aí, o que você achou? Deixa o like, comenta e se inscreve!"* (derruba retenção e alcance).

## 4. Pacote completo em `project.json`

Ao finalizar qualquer `project.json`:
1. **Na `narration` da cena final:** feche em **Loop Sem Costura** (sem `motion: "static"` lento; use `zoom_in` ou `zoom_out` contínuo) **ou** Dilema 50/50 ultra-curto.
2. **Na `youtube.description`:**
   - Primeiros 125 caracteres com a premissa + palavra-chave principal (SEO real para busca de Shorts).
   - Uma linha com a pergunta/dilema 50/50 de engajamento.
   - 3 a 5 hashtags relevantes do canal (`#Shorts` + nicho; nunca `#roblox` no Canal 2).
3. **Em `decisions.md`:** registre o modo de fechamento escolhido e **1 comentário fixado pronto** para o criador fixar logo após publicar.
