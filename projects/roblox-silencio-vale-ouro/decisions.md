# Decisões Criativas — `roblox-silencio-vale-ouro`

## Pesquisa de tendências
- **Fontes consultadas:** `references/catalog.json` (`roblox-shorts` + `references/roblox-shorts/spec.md`) e pesquisa ao vivo em 2026-12-14 via `python3 scripts/research_shorts.py --query "historia roblox shorts" --days 14 --json`.
- **Referências reais recentes usadas como base:**
  1. `7EuxvefoxKI` — *"SE MENTIR SUA IDADE, FICA COM ELA"* (Nesse Mundo | Histórias no Roblox · 177 mil views · há 2 semanas) — padrão de regra irreversível em 1 frase curta (`condição → consequência`).
  2. `BTb74cv2xw4` — *"NÃO TENHA ROTINA NESTA CIDADE 👁️ | HISTÓRIA ANIMADA ROBLOX"* (Mashinho · 24 mil views · há 2 semanas) — proibição comportamental simples com escalada de tensão urbana.
  3. `p1b4CpsJKA4` — *"In This Town... Roblox story"* (208 mil views · há 3 semanas, capturado via `research_shorts.py`) — estrutura "Nesta cidade..." com contador/recompensa visível.
  4. `K4vc_994udI` — *"NESTA CIDADE, TODO GATO TEM 9 VIDAS 🐱"* (2,8 mil views em 22h, capturado via `research_shorts.py`) — formato brasileiro de micro-ficção 3D blocky de alta retenção.
- **Padrão viral escolhido:** Micro-ficção de regra urbana binária (*"cada minuto em silêncio = 1 moeda; quem falar perde tudo"*), abrindo direto pela consequência física no primeiro segundo e resolvendo em virada justa contra o provocador.

## Ganchos avaliados (`ganchos-shorts`)
1. **Escolhido (9.4/10):** *"Eu fiquei calado por um dia inteiro nessa cidade e quase virei gelo na praça."* — Consequência primeiro + imagem concreta imediata nos 3 primeiros segundos.
2. Alternativa (8.5/10): *"Nessa cidade, quem abrir a boca primeiro perde todas as moedas na hora."* — Clara, porém entrega a regra antes da tensão visual.
3. Alternativa (8.1/10): *"Eu estava a um segundo de abrir o cofre dourado quando ele me empurrou."* — Boa ação, mas menos intrigante sobre a mecânica única do mundo.

## CTA (`ctas-shorts`)
- **Falado e descrição:** *"Quanto tempo você aguentaria em silêncio nessa cidade? Comenta aí!"*
- Pergunta de projeção pessoal de resposta instantânea (ex.: "5 minutos", "1 dia fácil"), sem engagement bait nem pedido de like/inscrição.

## Direção visual, áudio e QA (`learned-fixes.md`)
- **Separação visual rígida:** 100% `3D blocky Roblox game aesthetic` com protagonista consistente (menino blocky de moletom ciano, cabelo castanho bagunçado e tênis branco) gerado em 6 cenas `9:16`. Zero uso de `papercraft`.
- **Narração limpa:** zero menções à palavra `"Roblox"` em `narration` (usando *"nessa cidade"* e *"na praça"*); `#roblox #shorts` mantido apenas nos metadados YouTube.
- **Áudio & Motion Graphics:** `caption_style: "word_highlight"`, `caption_preset: "roblox"`, `transition: "smoothleft"` (`0.22s`), `bgm: "assets/bgm/roblox_tensao_loop.mp3"`, `transition_sfx: "assets/sfx/whoosh_suave.mp3"`, `animate: true` nas cenas ímpares (1, 3, 5) para alternância fluida com Ken Burns.
- **QA visual inicial das 6 imagens:** todas as 6 cenas revisadas — enquadramento vertical centralizado, paleta vibrante consistente, protagonista coerente da cena 1 à 6, sem texto sobreposto ou marca d'água.
