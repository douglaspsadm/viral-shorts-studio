---
name: shot-plan
description: Planeja um YouTube Short que não é anúncio (curiosidade, história, mini-drama, explicação, humor, animação) e entrega o roteiro narrado já como projects/<slug>/project.json pronto para o render local. Use quando nenhuma skill mais específica servir. Transforma uma ideia de uma linha, um print ou um rascunho em cenas com narração, visual_prompt e movimento de câmera.
---

# Shot Plan para Shorts

O vídeo se decide no plano. O render só consegue mostrar o que o plano entrega: um motivo para continuar
assistindo, coisas concretas acontecendo, frases que soam faladas e um final que fecha. Esta skill
transforma o pedido nesse plano e o grava como `project.json`.

Execução é sempre local: `scripts/render_short.py` (FFmpeg + edge-tts + legendas `.ass`).
Detalhes técnicos de render ficam na skill `local-shorts-render`.

## Antes de começar

- Leia [aprovação e modos](references/generation-approval.md) e decida se está em **modo autônomo** ou
  **modo interativo**. Em modo autônomo você nunca para para perguntar.
- Se o objetivo é vender ou promover um produto, não é esta skill. Em modo autônomo, descarte a pauta;
  em modo interativo, avise que o canal não faz anúncios e pergunte se quer seguir como vídeo comum.

## Entenda a encomenda

Defina quatro coisas: quem vai assistir; o que a pessoa deve sentir, lembrar ou fazer no fim; sobre o que
é o vídeo; e a forma (duração, idioma, tom). Use tudo o que veio junto: print, link, análise de referência.
Decida o resto você mesmo e registre as suposições em uma linha (`Suposições:` no plano ou em
`decisions.md` no modo autônomo).

## Limites do formato

| Item | Regra (Shorts `9:16`) | Regra (Vídeo Longo `16:9`) |
| --- | --- | --- |
| Campo `aspect` | `"aspect": "9:16"` (obrigatório) | `"aspect": "16:9"` (obrigatório) |
| Duração | 20 a 58 s (alvo 35–50 s) | 8 a 10 min |
| Texto falado | 100 a 140 palavras (~2,6 palavras/s) | 1.300 a 1.800 palavras |
| Cenas e imagens | **Exatamente 6 cenas** (2 Shorts/dia = 12 imagens/dia) | Máx. **12 imagens novas/dia** (preferencial: compilado reaproveitando 3–4 Shorts + até 12 novas; ou história original com até 12 imagens-chave) |
| Animação (`animate`) | `"animate": true` em **3 cenas intercaladas** (ex.: 1, 3, 5); `false` nas outras 3 com Ken Burns variado | `"animate": true` em no máx. **6 cenas intercaladas**; demais com Ken Burns variado (sem repetir movimento seguido) |
| Gancho | cena 1, até 12 palavras; use `ganchos-shorts` | conflito nos primeiros 15 s |
| Publicação da fila | Automática como **`public`**, `made_for_kids: false` (Seg–Sáb, 12h e 18h BRT) | Automática como **`public`**, `made_for_kids: false` (Domingo, 10h BRT) |

A duração real vem do áudio gerado, não do `duration_sec`. Em Shorts (`9:16`), se o render passar de 58 s, corte narração.

## Escreva roteiro e plano juntos

O roteiro decide o que acontece e o que é dito. O plano decide o que se vê em cada trecho. Escreva os dois
na mesma passada e só depois grave o `project.json`.

- **Ideia de poucas frases:** desenvolva a história você mesmo. É aqui que você mais contribui.
- **Rascunho detalhado (inclusive escrito por IA):** detalhe não é qualidade. Descubra o que ele tenta dizer
  e escreva a melhor versão disso. Fatos, nomes, números e frases marcadas como obrigatórias ficam como estão.
- **Pedido de execução literal ou versão já aprovada:** siga. Uma linha sobre a sua maior ressalva basta.

Para a escrita em si: [roteiro](references/script-craft.md), [direção criativa](references/creative-direction.md)
e [plano de cenas](references/shot-plan.md).

## Regras de conteúdo

- Roteiro original. Não copie frases, personagens, nome de canal ou marca d'água de vídeo de referência.
- Curiosidade precisa ser verdadeira e verificável. Na dúvida sobre um fato, troque o fato.
- Nada de pessoa real identificável em situação inventada.
- `youtube.made_for_kids` sempre declarado. Histórias ficcionais de Roblox com conflito, mistério, regras
  absurdas ou reviravoltas (Roblox Storytime) têm público-alvo infantojuvenil e público geral (9–18+) e
  devem usar `"made_for_kids": false` (mantendo anúncios personalizados e comentários ativos). Reserve
  `"made_for_kids": true` apenas para conteúdo estritamente pré-escolar ou com linguagem/estética infantilizada.
- `youtube.contains_synthetic_media: true` quando houver imagem gerada por IA com aparência realista.
- Cada vídeo precisa de roteiro novo. Trocar só o tema ou a voz de um vídeo anterior não é vídeo novo.
- Nunca falar a palavra "Roblox" na narração (`narration`) dos roteiros — use "nessa cidade", "nesse servidor", "nesse mundo" ou "nesse jogo".
- **Separação visual obrigatória:** vídeos de **Roblox** (`roblox-*`) DEVEM usar estética **3D blocky estilo jogo Roblox** (`3D blocky Roblox game aesthetic`) — **nunca** `papercraft`. Vídeos de **Curiosidade** (`curiosidade-*`) DEVEM usar estética **Papercraft** (skill `papercraft`).

## Entrega

1. `projects/<slug>/project.json` no formato de [plano de cenas](references/shot-plan.md), com `"status": "draft"`.
2. Valide: `python scripts/render_short.py --project projects/<slug>/project.json --validate-only`.
3. Modo interativo: mostre a tabela do plano e siga [aprovação e modos](references/generation-approval.md).
   Modo autônomo: siga para imagens e render (agente `produtor-shorts-autonomo`).
4. Antes de aceitar o vídeo renderizado, revise com [revisão e entrega](references/review-and-delivery.md).

Pedido só de roteiro ou só de plano termina no passo 1 e não renderiza nada.
Pedido só de mudar a proporção de um vídeo pronto vai para a skill `video-resize`.
