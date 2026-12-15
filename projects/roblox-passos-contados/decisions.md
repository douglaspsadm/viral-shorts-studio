# Decisões Criativas — `roblox-passos-contados`

## Pesquisa de tendências
- **Fontes consultadas:** `references/catalog.json` (`roblox-shorts` + `references/roblox-shorts/spec.md`) e pesquisa ao vivo em 2026-12-15 via `python3 scripts/research_shorts.py --query "historia roblox shorts" --days 14 --json`.
- **Referências reais recentes usadas como base:**
  1. `WoFYBrbMe2k` — *"O Abraço Que Roubava o Sabor das Pessoas 😨💔 #shorts #roblox"* (98 mil views · há 2 dias, `research_shorts.py`) — regra física cotidiana com disparidade visual imediata.
  2. `_ioo70gMTRE` — *"ESSES ZUMBIS ESCUTAM TUDO! 🧟 #ROBLOX #HISTORIAS"* (66 mil views · há 1 dia, `research_shorts.py`) — restrição de movimento/som sob tensão contínua.
  3. `yIbU3zR033s` — *"A Garota com Apenas 1% Era Especial! 😱❤️ #Shorts #Roblox #História"* (24 mil views · há 2 dias, `research_shorts.py`) — protagonista com recurso mínimo superando todos pela estratégia.
  4. `VXzIrW59k6k` — *"Nessa cidade, QUEM MENTE ENCOLHE 😭 #roblox #historias"* (14 mil views · há 6 dias, `research_shorts.py`) — estrutura *"Nessa cidade..."* com punição visual clara.
  5. `7EuxvefoxKI` — *"SE MENTIR SUA IDADE, FICA COM ELA"* (Nesse Mundo | Histórias no Roblox · 177 mil views, `references/roblox-shorts/spec.md`) — batida em 6 cenas com justiça poética no clímax.
- **Padrão viral escolhido:** Assimetria extrema (10 passos contra 10.000) combinada com *"Ângulo 2 (Exceção/brecha física)"* — usar o carrinho de trilhos para vencer uma corrida sem gastar passos enquanto o rival arrogante gasta tudo subindo a pé.
- **Busca na biblioteca local (`asset_library.py`):** `python3 scripts/asset_library.py search-local --query "cidade torre corrida" --style roblox` retornou apenas cenas de `curiosidade-cidade-proibido-morrer` (cenário ártico incompatível); 6 cenas novas planejadas com identidade visual própria.

## Ganchos avaliados (`ganchos-shorts`)
1. **Escolhido (9.5/10):** *"Eu acordei com apenas dez passos nessa cidade, enquanto o líder da praça tinha dez mil."* — Contraste numérico imediato e tensão visual nos 3 primeiros segundos.
2. Alternativa (8.6/10): *"Nessa cidade, quem der o último passo vira estátua no meio da rua."* — Explica bem a regra, mas tem menos tensão pessoal na abertura.
3. Alternativa (8.2/10): *"Ele achou que ia me humilhar numa corrida, mas esqueceu desse detalhe no trilho."* — Entrega a virada cedo demais.

## CTA (`ctas-shorts`)
- **Falado e descrição:** *"Como você atravessaria essa cidade sem gastar os seus? Comenta aí!"*
- **Comentário fixado sugerido:** *"Eu ia esperar alguém empurrar um carrinho ou usar bicicleta 😂 E você, qual veículo escolheria nessa cidade?"* — gera respostas criativas nos comentários sem *engagement bait*.

## Direção visual, áudio, alternância 1:1 e agenda (`learned-fixes.md`)
- **Separação visual rígida:** 100% `3D blocky Roblox game aesthetic` com protagonista consistente (menino blocky de moletom verde-esmeralda, cabelo castanho bagunçado e tênis branco) e rival de capa vermelha dourada nas 6 cenas `9:16`. Zero uso de `papercraft`.
- **Narração limpa:** zero menções à palavra `"Roblox"` em `narration`; `#roblox #shorts` restrito aos metadados YouTube com `made_for_kids: false`.
- **Áudio & Motion Graphics:** `caption_style: "word_highlight"`, `caption_preset: "roblox"`, `transition: "smoothleft"` (`0.22s`), `bgm: "assets/bgm/roblox_tensao_loop.mp3"`, `transition_sfx: "assets/sfx/whoosh_suave.mp3"`, `animate: true` nas cenas `1, 3, 5`.
- **Alternância 1:1 & Slot:** após `curiosidade-floresta-torta-polonia` (agendado para `2026-12-15T15:17:00Z` / 12h17 BRT), entra este Short Roblox às **`2026-12-15T21:17:00Z`** (18h17 BRT de hoje).
