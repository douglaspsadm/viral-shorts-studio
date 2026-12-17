# Decisões Criativas — `curiosidade-ilhas-ontem-e-amanha`

## Pesquisa de tendências
- **Fontes consultadas:** `references/catalog.json` (`curiosidades-shorts` + `references/curiosidades-shorts/spec.md`) e pesquisa ao vivo em 2026-12-17 via `python3 scripts/research_shorts.py --query "curiosidades lugares reais shorts" --days 14 --json`.
- **Referências reais recentes usadas como base:**
  1. `rJL-e9ZW6A8` — *"Você Não Vai Acreditar que Esses Lugares Existem! 😱 #curiosidades #explore"* (185 mil views · há 2 dias, `research_shorts.py`) — lugares reais extraordinários com apelo visual imediato.
  2. `NOJEopnUrL8` — *"Esses lugares parecem mentira mas EXISTEM!"* (59 mil views · há 20 horas, `research_shorts.py`) — paradoxos geográficos verificáveis.
  3. `KRPtBoVuepQ` — *"ESSE LUGAR PARECE FALSO... MAS É REAL? 😱🏰 #shorts #viral"* (26 mil views · há 2 dias, `research_shorts.py`) — contradição entre distância física e aparência surreal.
  4. `MxWDO4HQzqI` — *"ESSE LUGAR PARECE FALSO... É REAL? 😱🪞 #shorts #viral"* (23 mil views · há 3 dias, `research_shorts.py`) — paisagens extremas reais que parecem ficção.
  5. `references/curiosidades-shorts/spec.md` — Ângulo 2 (*fuso horário / fronteiras geográficas bizarras*).
- **Padrão viral escolhido:** Paradoxo geográfico real verificável (*Ilhas Diomede no Estreito de Bering*): separadas por apenas 4 km entre Rússia e Alasca, mas divididas pela Linha Internacional de Data com 21 horas de diferença e ponte natural de gelo proibida no inverno.
- **Busca na biblioteca local (`asset_library.py`):** `python3 scripts/asset_library.py search-local --query "ilha gelo neve mar artico" --style papercraft` retornou apenas cenas temperadas/litorâneas (`curiosidade-ilha-troca-pais`, `curiosidade-estrada-some-no-mar`, `curiosidade-mar-sem-costa-sargacos`); gerando 6 cenas inéditas em diorama papercraft ártico.

## Ganchos avaliados (`ganchos-shorts`)
1. **Escolhido (9.5/10):** *"Existem duas ilhas reais separadas por quatro quilômetros, mas em dias diferentes."* — Contraste numérico imediato (4 km vs dias diferentes) em 11 palavras.
2. Alternativa (8.6/10): *"Dá para olhar pela janela e ver o dia de amanhã acontecendo."* — Poético, mas menos concreto sem situar as duas ilhas logo no início.
3. Alternativa (8.1/10): *"Entre a Rússia e o Alasca existem duas ilhas com 21 horas de diferença."* — Entrega quase toda a explicação antes da pergunta aberta.

## CTA de alta conversão (`ctas-shorts` + `learned-fixes.md`)
- **Falado e descrição:** *"Se pudesse morar ali, escolheria a ilha de ontem ou de amanhã?"* (escolha rápida A vs B de 1 palavra, sem `"Comenta aí!"` nem pergunta sim/não fria).
- **Comentário fixado sugerido (copiar após publicar):** *"⏪ Ilha de Ontem (ganhar 21h extras pra descansar) ou ⏩ Ilha de Amanhã (viver o futuro antes do mundo inteiro)? Responde só: ONTEM ou AMANHÃ!"*

## Direção visual, áudio, alternância 1:1 e agenda (`learned-fixes.md`)
- **Separação visual rígida:** 100% estética **Papercraft Pop-Up** (papel cartão fosco cortado em camadas, lente macro tilt-shift 45°, contraste crepúsculo-amanhecer no Estreito de Bering) nas 6 cenas `9:16`.
- **Narração limpa:** zero menções a `"Roblox"` em `narration`; metadados `youtube.*` com `made_for_kids: false`.
- **Áudio & Motion Graphics:** `caption_style: "word_highlight"`, `caption_preset: "papercraft"`, `transition: "fade"` (`0.22s`), `bgm: "assets/bgm/curiosidade_papercraft_loop.mp3"`, `transition_sfx: "assets/sfx/pop_virada.mp3"`, `animate: true` nas cenas `1, 3, 5`.
- **Alternância 1:1 & Slot:** após `roblox-sol-apaga-as-seis` (`2026-12-17T21:17:00Z` / 17/12 18h17 BRT), entra esta Curiosidade Papercraft às **`2026-12-18T15:17:00Z`** (18/12 12h17 BRT).
