# Decisões Criativas — `roblox-sol-apaga-as-seis`

## Pesquisa de tendências
- **Fontes consultadas:** `references/catalog.json` (`roblox-shorts` + `references/roblox-shorts/spec.md`) e pesquisa ao vivo em 2026-12-17 via `python3 scripts/research_shorts.py --query "nessa cidade roblox shorts" --days 14 --json`.
- **Referências reais recentes usadas como base:**
  1. `t8OHZGHo8fQ` — *"nessa cidade o sol QUEIMA - animação roblox"* (669 mil views · há 13 dias, `research_shorts.py`) — regra ambiental extrema ligada ao ciclo solar com impacto imediato.
  2. `GvtocmQFNqA` — *"NESSA CIDADE, EU SOU O ÚNICO IMORTAL!!! ♾️"* (220 mil views · há 3 semanas, `research_shorts.py`) — protagonista único em vantagem contraintuitiva diante de regra mortal.
  3. `t8MEXN4sq8Q` — *"NESSA CIDADE, QUEM FICA ESCONDIDO... #roblox"* (29 mil views · há 1 dia, `research_shorts.py`) — consequência pública imediata para quem desrespeita a regra urbana.
  4. `xxqW5D3RSG8` — *"NESSA CIDADE ESQUECEU O SAL JA ERA💀 #roblox"* (11 mil views · há 6 horas, `research_shorts.py`) — item cotidiano virando chave de sobrevivência.
- **Padrão viral escolhido:** Regra ambiental com contagem de horário (*às 6h o sol apaga e quem fica sem luz congela igual estátua*), opondo o holofote de pilha do valentão à preparação criativa com tinta neon carregada no sol.
- **Busca na biblioteca local (`asset_library.py`):** `python3 scripts/asset_library.py search-local --query "lanterna escuro noite cidade" --style roblox` retornou apenas cenas árticas de `curiosidade-cidade-proibido-morrer`; gerando 6 cenas inéditas consistentes com o protagonista de casaco listrado ciano-lima e o rival de jaqueta crimson/dourada.

## Ganchos avaliados (`ganchos-shorts`)
1. **Escolhido (9.5/10):** *"Às seis em ponto o sol apaga, e ele roubou minha lanterna."* — Horário exato + conflito físico já nos primeiros 3 segundos (11 palavras).
2. Alternativa (8.6/10): *"Nessa cidade, quem fica sem luz às seis vira estátua de gelo."* — Explica bem a regra, mas adia o conflito pessoal com o antagonista.
3. Alternativa (8.0/10): *"Ele quebrou minha lanterna antes da noite congelante na cidade."* — Menos urgente do que o marco exato das seis horas.

## CTA de alta conversão (`ctas-shorts` + `learned-fixes.md`)
- **Falado e descrição:** *"Você dividia a luz ou deixava ele congelado?"* (dilema moral 50/50 direto na cena 6, sem `"Comenta aí!"` nem pergunta sim/não fria).
- **Comentário fixado sugerido (copiar após publicar):** *"Se você disse 'dividia', tem coração gigante — se disse 'deixava congelado', fez justiça no servidor 😂 Qual lado você escolhe? Dividia ou deixava?"*

## Direção visual, áudio, alternância 1:1 e agenda (`learned-fixes.md`)
- **Separação visual rígida:** 100% `3D blocky Roblox game aesthetic` com protagonista consistente (cabelo preto espetado, casaco com capuz listrado ciano-lima) e rival alto (jaqueta varsity crimson e dourada, óculos escuros, holofote dourado) nas 6 cenas `9:16`. Zero `papercraft`.
- **Narração limpa:** zero menções à palavra `"Roblox"` em `narration`; `#roblox #shorts` restrito a `youtube.*` com `made_for_kids: false`.
- **Áudio & Motion Graphics:** `caption_style: "word_highlight"`, `caption_preset: "roblox"`, `transition: "smoothleft"` (`0.22s`), `bgm: "assets/bgm/roblox_tensao_loop.mp3"`, `transition_sfx: "assets/sfx/whoosh_suave.mp3"`, `animate: true` nas cenas `1, 3, 5`.
- **Alternância 1:1 & Slot:** após `curiosidade-ilha-troca-pais` (`2026-12-17T15:17:00Z` / 17/12 12h17 BRT), entra este Short Roblox às **`2026-12-17T21:17:00Z`** (17/12 18h17 BRT).
