---
name: ganchos-shorts
description: Cria e escolhe o gancho (primeira frase e primeira imagem) de um YouTube Short. Gera 3 ganchos com ângulos realmente diferentes, pontua cada um por critérios objetivos e escolhe um sem precisar perguntar. Use ao escrever a cena 1 de qualquer project.json.
---

# Ganchos para Shorts

O gancho é a cena 1: a primeira frase narrada e a primeira imagem. Ele decide se a pessoa fica.
Ele não precisa resumir o vídeo. Precisa abrir uma pergunta que só o resto do vídeo fecha.

## 1. Gere 3 ganchos com ângulos diferentes

Escolha 3 ângulos distintos desta lista. Sinônimo da mesma frase não conta como gancho novo.

| Ângulo | Exemplo de forma |
| --- | --- |
| Afirmação surpreendente | "Existe uma cidade onde é proibido morrer." |
| Pergunta concreta | "Por que o avião nunca é pintado de preto?" |
| Situação em andamento | "Ele tinha só três palavras para salvar o amigo." |
| Contradição | "O lugar mais seco do mundo fica ao lado do mar." |
| Número específico | "Em 1904, uma maratona foi vencida de carro." |
| Consequência primeiro | "Esse erro custou 125 milhões de dólares." |

## 2. Regras de cada gancho

- Até **12 palavras**, falável em uma respiração.
- Concreto: tem um sujeito, um número, um lugar ou uma ação. Nada de "Você não vai acreditar...".
- Sem saudação, sem nome de canal, sem "neste vídeo".
- Verdadeiro. O gancho não promete o que o vídeo não entrega.
- Tem `visual_prompt` próprio que mostra a mesma ideia sem precisar do áudio.

## 3. Pontue e escolha

Dê 0 a 2 pontos em cada critério:

| Critério | 0 | 1 | 2 |
| --- | --- | --- | --- |
| Concretude | abstrato | algum detalhe | número/nome/ação clara |
| Lacuna aberta | nenhuma | fraca | pergunta clara que o vídeo responde |
| Entrega | o vídeo não responde | responde em parte | responde por completo |
| Imagem | não se desenha | genérica | imagem forte e única |
| Ineditismo | igual a gancho já usado no canal | parecido | diferente |

Fique com a maior soma. Empate: o mais curto. Para "Ineditismo", compare com a cena 1 de
`projects/*/project.json`.

## 4. Registre

- Modo autônomo: grave os 3 ganchos, as notas e o escolhido em `projects/<slug>/decisions.md`.
- Modo interativo: mostre o escolhido e os outros dois em uma linha cada, e siga com o escolhido salvo se a
  pessoa preferir outro.
