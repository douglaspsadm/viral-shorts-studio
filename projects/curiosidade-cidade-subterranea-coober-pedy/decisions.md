# Decisões Criativas — `curiosidade-cidade-subterranea-coober-pedy`

## Pesquisa de tendências
- **Fontes consultadas:** `references/catalog.json` (`curiosidades-shorts` + `references/curiosidades-shorts/spec.md`) e pesquisa ao vivo em 2026-12-15 via `python3 scripts/research_shorts.py --query "curiosidades incriveis lugares reais shorts" --days 14 --json`.
- **Referências reais recentes usadas como base:**
  1. `qF9uY-6FGso` — *"🐭🌎 A CIDADE SECRETA QUE EXISTE DEBAIXO DA TERRA!"* (A Natureza e Seus Mistérios · 813 mil views · há 1 dia, `references/curiosidades-shorts/spec.md`) — tema subterrâneo real com altíssimo apelo visual imediato.
  2. `TLkop8bMnt0` — *"Os 10 lugares mais surreais da Natureza! 😳🌎"* (489 mil views · há 1 dia, `research_shorts.py`) — lugares reais extremos que parecem cenários de filme.
  3. `UzJaLvrl8fs` — *"Como São os Lugares Famosos Vistos de Trás 😳 #shorts"* (62 mil views · há 22h, `research_shorts.py`) — contraste entre aparência externa e realidade interna.
  4. `fBk43r00tMk` — *"ESSE LUGAR PARECE FALSO... É REAL? 😱☁️ #shorts #viral"* (27 mil views · há 2 dias, `research_shorts.py`) — contraste térmico/geográfico verificável.
- **Padrão viral escolhido:** *"Ângulo 1 (Lugar único em profundidade)"* da matriz de `spec.md` — corte transversal mostrando **Coober Pedy** (Austrália do Sul), do deserto a 45 °C na superfície até os *dugouts* a ~23 °C estáveis o ano inteiro, incluindo hotéis, livrarias, igrejas e garimpo de opalas.
- **Busca na biblioteca local (`asset_library.py`):** `python3 scripts/asset_library.py search-local --query "deserto subterraneo caverna rocha" --style papercraft` retornou apenas cenas de floresta tropical/caverna úmida do Vietnã (`curiosidade-caverna-floresta-vietna`); gerando 6 cenas inéditas em diorama papercraft de arenito vermelho australiano.

## Ganchos avaliados (`ganchos-shorts`)
1. **Escolhido (9.4/10):** *"Existe uma cidade inteira construída debaixo da terra onde quase ninguém vive na superfície."* — Contradição verificável direta em 1 frase curta, alinhada à abertura em corte transversal.
2. Alternativa (8.5/10): *"Por que os moradores dessa cidade no deserto vivem embaixo da pedra?"* — Pergunta clara, mas menos cinematográfica que afirmar a cidade subterrânea já no segundo 0.
3. Alternativa (8.0/10): *"Você só vê chaminés na areia, mas existe uma cidade inteira aqui embaixo."* — Boa imagem, porém atrasa o conceito central.

## CTA (`ctas-shorts`)
- **Falado e descrição:** *"Você moraria numa cidade debaixo da terra? Comenta aí!"*
- **Comentário fixado sugerido:** *"23 graus constantes sem pagar ar-condicionado — mas sem janela no quarto. Você encarava morar em Coober Pedy?"*

## Direção visual, áudio, alternância 1:1 e agenda (`learned-fixes.md`)
- **Separação visual rígida:** 100% estética **Papercraft Pop-Up** (papel cartão fosco em camadas, lente macro tilt-shift 45°, iluminação quente + sombras coloridas de arenito/índigo) nas 6 cenas `9:16`.
- **Narração limpa:** zero menções a `"Roblox"` em `narration`; metadados `youtube.*` com `made_for_kids: false`.
- **Áudio & Motion Graphics:** `caption_style: "word_highlight"`, `caption_preset: "papercraft"`, `transition: "fade"` (`0.22s`), `bgm: "assets/bgm/curiosidade_papercraft_loop.mp3"`, `transition_sfx: "assets/sfx/pop_virada.mp3"`, `animate: true` nas cenas `1, 3, 5`.
- **Alternância 1:1 & Slot:** após `roblox-passos-contados` (hoje 15/12 às 18h17 BRT), entra esta Curiosidade Papercraft às **`2026-12-16T15:17:00Z`** (amanhã 16/12 às 12h17 BRT).
