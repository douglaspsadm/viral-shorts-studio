---
name: ganchos-shorts
description: Cria e escolhe o gancho (primeira frase e primeira imagem) de um YouTube Short em até 8–9 palavras (0–2.5s) para maximizar Stayed to Watch (75%+). Gera 3 ganchos com ângulos realmente diferentes, pontua cada um por critérios objetivos e escolhe um sem precisar perguntar. Use ao escrever a cena 1 de qualquer project.json em conjunto com viral-hooks-engine.
---

# Ganchos para Shorts (`ganchos-shorts` — Retenção v2)

O gancho é a **Cena 1**: a primeira frase falada (`0–2.5s`), a primeira imagem e o movimento inicial (`motion: "snap_zoom"` + `hook_sfx` em `0.0s`). Ele decide se o espectador fica ou desliza antes do segundo `0:04`.

> **Combo obrigatório:** consulte também [`viral-hooks-engine`](../viral-hooks-engine/SKILL.md) para os gatilhos sonoros/visuais de `0–2s` e loop sem costura.

## 1. Gere 3 ganchos com ângulos realmente diferentes

Escolha 3 ângulos distintos desta lista (sinônimo da mesma frase não conta):

| Ângulo | Canal ideal | Exemplo de forma (`≤ 9 palavras`) |
| :--- | :--- | :--- |
| **Família / Injustiça / Emoção** *(segura Mães 25–44 + Crianças)* | Canal 1 (`roblox`) | *"A porta só abre pra quem é da família."* |
| **Confissão em 1ª Pessoa** *(quebra o clichê "Nessa cidade")* | Canal 1 (`roblox`) | *"Roubaram a terça-feira… e fui eu."* |
| **Regra + Absurdo Concreto** | Canal 1 (`roblox`) | *"Quem mente encolhe. Meu avô cabe num copo."* |
| **Relógio Correndo / Ameaça** | Canal 1 & 2 | *"Faltam dez segundos pra gravidade desligar."* |
| **Contradição Verificável** | Canal 2 (`curiosidades`) | *"Esse peixe sumiu com os dinossauros. Foi pescado."* |
| **Choque *"E se..."* Imediato** | Canal 2 (`curiosidades`) | *"Se o oxigênio dobrasse, a chuva pegaria fogo."* |
| **Segredo / Lugar Real Proibido** | Canal 2 (`curiosidades`) | *"Ninguém pode pisar nessa ilha no Brasil."* |

## 2. Regras inegociáveis da Cena 1 (anti-queda em `0:04`)

- **Máximo de 8 a 9 palavras** (`~2.0–2.5 segundos` falados em `voice_rate: "+10%"` a `"+14%"`) — nunca escreva aberturas longas de 15–18 palavras que deixam a imagem parada até o segundo 5.
- **Corte visual obrigatório até `2.5s`:** a Cena 1 entrega apenas o choque/premissa e já corta para a Cena 2.
- **Use `"motion": "snap_zoom"`** na Cena 1 para criar impacto visual imediato nos primeiros `0.35s`.
- **Proibido clichê frio:** evite abrir sempre com *"Nesse servidor, todo mundo..."*, *"Você não vai acreditar..."*, saudação ou nome do canal.
- **Verdadeiro e visual:** o `visual_prompt` da Cena 1 já conta o choque mesmo no mudo.

## 3. Pontue e escolha (0 a 2 pontos por critério)

| Critério | 0 | 1 | 2 |
| :--- | :--- | :--- | :--- |
| **Velocidade (`≤ 9 palavras`)** | > 12 palavras | 10–12 palavras | ≤ 9 palavras (`~2.2s`) |
| **Concretude / Emoção** | abstrato | algum detalhe | imagem mental forte / família / número claro |
| **Lacuna aberta** | nenhuma | fraca | pergunta implícita impossível de ignorar |
| **Apelo duplo (Mães + Crianças ou Geral)** | muito nichado/jargão | médio | prende público amplo imediatamente |
| **Ineditismo** | igual a gancho recente do canal | parecido | diferente |

Fique com a maior soma. Empate: o mais curto.

## 4. Registre

- Modo autônomo: grave os 3 ganchos, as notas e o escolhido em `projects/<slug>/decisions.md`.
- Modo interativo: mostre o escolhido e os outros dois em uma linha cada, seguindo com o escolhido salvo se o usuário preferir outro.
