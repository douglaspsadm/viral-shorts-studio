---
name: shot-plan
description: Planeja um YouTube Short ou Vídeo Longo nos 2 canais (Canal 1 Roblox 3D Blocky com apelo duplo Mães 25–44 + Crianças; Canal 2 Curiosidades Cinematográfico Sombrio) e entrega o roteiro narrado como projects/<slug>/project.json pronto para o render local de alta retenção. Use quando nenhuma skill mais específica servir.
---

# Shot Plan para Shorts e Longos (`shot-plan` — Retenção v2)

O vídeo se decide no plano. O render só consegue mostrar o que o plano entrega: gancho imediato em `0–2.5s`, ritmo visual sem telas paradas, frases que soam faladas e um final em loop ou clímax seco. Esta skill transforma o pedido nesse plano e o grava como `projects/<slug>/project.json`.

Execução é sempre local/Actions: `scripts/render_short.py` (FFmpeg + `edge-tts` + legendas `.ass` `word_highlight` + `hook_sfx` + `snap_zoom` + `silenceremove`). Detalhes técnicos ficam em `local-shorts-render`.

## Antes de começar

- Leia [aprovação e modos](references/generation-approval.md) e decida se está em **modo autônomo** ou **modo interativo**. Em modo autônomo você nunca para para perguntar.
- Se o objetivo é vender ou promover um produto, não é esta skill. Em modo autônomo, descarte a pauta; em modo interativo, avise que o canal não faz anúncios.

## Entenda a encomenda

Defina quatro coisas: **canal** (`roblox` ou `curiosidades`), quem vai assistir, o que a pessoa deve sentir/lembrar no fim e o formato (`9:16` ou `16:9`). Registre suposições e a pesquisa de tendências em `projects/<slug>/decisions.md`.

## Limites do formato (Retenção v2)

| Item | Canal 1 (`roblox` · `9:16`) | Canal 2 (`curiosidades` · `9:16`) | Vídeo Longo (`16:9`, ambos os canais) |
| :--- | :--- | :--- | :--- |
| Campo `channel` / `aspect` | `"channel": "roblox"`, `"aspect": "9:16"` | `"channel": "curiosidades"`, `"aspect": "9:16"` | `"aspect": "16:9"` |
| Duração alvo | **28 a 36 s** (máx. 45 s; nunca > 58 s) | **32 a 42 s** (máx. 52 s; nunca > 58 s) | **8 a 12 min** |
| Texto falado | **85 a 115 palavras** (`voice_rate: "+12%"`, `voice_pitch: "+6Hz"`) | **95 a 125 palavras** (`voice_rate: "+12%"`, `voice_pitch: "-2Hz"`) | 1.300 a 1.800 palavras |
| Cenas e ritmo visual | **8 cenas rápidas** (`2.5–4.5 s` cada; Cena 1 `≤ 2.5 s`) | **10–12 cenas rápidas** (`2.8–3.5 s` cada; Cena 1 `≤ 2.5 s`) | Compilado reaproveitando Shorts + até 12 novas (ou 18–24 cenas em capítulos) |
| Gancho (Cena 1) | `≤ 9 palavras`, `"motion": "snap_zoom"`, `ganchos-shorts` + `viral-hooks-engine` | `≤ 9 palavras`, `"motion": "snap_zoom"`, `ganchos-shorts` + `viral-hooks-engine` | Conflito/promessa nos primeiros 15 s |
| Animação (`animate`) | `true` em **3 cenas intercaladas** (ex.: `1, 4, 7`); `auto_punch_in` nas estáticas longas | `true` em **3 cenas-chave** (ex.: `1, 5, 8`); `auto_punch_in` nas demais | `true` em no máx. 6 cenas |
| Final / Retenção | **Loop sem costura** ou corte seco no clímax (`ctas-shorts`) | **Loop sem costura** ou corte seco + dilema no comentário fixado | Comentário de escolha + próximo vídeo |

A duração real vem do áudio gerado após `trim_silence: true`. Em Shorts (`9:16`), se passar de `55s`, enxugue a narração antes de publicar.

## Escreva roteiro e plano juntos

- **Ideia de poucas frases:** desenvolva a história completa com conflito emocional/visual claro. No **Canal 1 (`roblox`)**, priorize temas com **apelo duplo** (família, injustiça, proteção, humor concreto, confissão em 1ª pessoa) que prendem **crianças e mães (`25–44 F`)** juntas.
- **No Canal 2 (`curiosidades`):** conte **1 única micro-história ou cenário *"E se..."*** com quebra de padrão obrigatória aos `12–15s` (*"Mas o detalhe mais assustador..."*) — nunca faça listas genéricas soltas.
- Para a escrita em si: [roteiro](references/script-craft.md), [direção criativa](references/creative-direction.md) e [plano de cenas](references/shot-plan.md).

## Regras de conteúdo e separação rígida de canais

- Roteiro 100% original. Não copie frases, personagens, nome de canal ou marca d'água de vídeo de referência.
- Curiosidade precisa ser verdadeira e verificável. Na dúvida sobre um fato, troque o fato.
- `youtube.made_for_kids: false` sempre declarado (público geral 9–18+).
- **Nunca falar a palavra `"Roblox"` na `narration`** — use *"nessa cidade"*, *"nesse mundo"* ou *"naquela escola"*.
- **Separação visual obrigatória:**
  - **Canal 1 (`roblox-*` / `especial-*`):** sempre `3D blocky Roblox game aesthetic` — **PROIBIDO** `papercraft`; `caption_preset: "roblox"`, `category_id: "20"`, `contains_synthetic_media: false`.
  - **Canal 2 (`curiosidade-*` / `longo-*`):** sempre **Cinematográfico Fotorrealista / Sombrio (Documentário)** — **PROIBIDO** `papercraft` e **PROIBIDO** `#roblox`/`roblox` em título, descrição, tags ou prompt; `caption_preset: "cinematic"`, `category_id: "27"`/`"24"`, `contains_synthetic_media: true`.

## Entrega

1. `projects/<slug>/project.json` no formato de [plano de cenas](references/shot-plan.md), com `"status": "draft"`.
2. Valide: `python3 scripts/render_short.py --project projects/<slug>/project.json --validate-only`.
3. Modo interativo: mostre a tabela do plano e siga [aprovação e modos](references/generation-approval.md). Modo autônomo: siga para geração de imagens via `generate-images.yml` e render `--strict` (agente `produtor-shorts-autonomo`).
4. Antes de marcar `"status": "ready"`, revise todas as células do `.contact_sheet.jpg` com [revisão e entrega](references/review-and-delivery.md).
