# Decisões Criativas — `curiosidade-ilha-troca-pais`

## Pesquisa de tendências
- **Fontes consultadas:** `references/catalog.json` (`curiosidades-shorts` + `references/curiosidades-shorts/spec.md`) e pesquisa ao vivo em 2026-12-16 via `python3 scripts/research_shorts.py --query "curiosidades lugares reais shorts" --days 14 --json`.
- **Referências reais recentes usadas como base:**
  1. `TLkop8bMnt0` — *"Os 10 lugares mais surreais da Natureza! 😳🌎"* (735 mil views · há 2 dias, `research_shorts.py`) — curiosidade geográfica de alto impacto visual.
  2. `rJL-e9ZW6A8` — *"Você Não Vai Acreditar que Esses Lugares Existem! 😱"* (166 mil views · há 23 horas, `research_shorts.py`) — lugares reais que parecem invenção.
  3. `pcAXzA80u4M` — *"Esses lugares parecem MENTIRA mas existem!"* (95 mil views · há 7 dias, `research_shorts.py`) — contradição verificável imediata.
  4. `references/curiosidades-shorts/spec.md` — Ângulo 1/2 (*Ilha dos Faisões que troca de país a cada 6 meses*).
- **Padrão viral escolhido:** Fato geopolítico real verificável (*Tratado dos Pireneus, 1659 — Ilha dos Faisões no Rio Bidasoa*) alternando soberania entre Espanha (fev–jul) e França (ago–jan), com escala concreta (200 m, desabitada, acesso proibido).
- **Busca na biblioteca local (`asset_library.py`):** `python3 scripts/asset_library.py search-local --query "ilha rio fronteira europa" --style papercraft` retornou apenas cenas de estrada litorânea/caverna asiática; gerando 6 cenas inéditas em diorama papercraft europeu.

## Ganchos avaliados (`ganchos-shorts`)
1. **Escolhido (9.5/10):** *"Existe uma ilha real na Europa que muda oficialmente de país a cada seis meses."* — Fato único direto nos primeiros 3 segundos sem enrolação.
2. Alternativa (8.6/10): *"Por que essa ilha pertence à Espanha no verão e à França no inverno?"* — Boa, porém explica menos o marco histórico de 1659.
3. Alternativa (8.1/10): *"Nenhum turista pode pisar nessa ilha que tem dois donos diferentes."* — Foca na proibição antes do gancho principal da troca de país.

## CTA de alta conversão (`ctas-shorts` + `learned-fixes.md`)
- **Falado e descrição:** *"Se pudesse morar lá, escolheria os meses da Espanha ou da França?"* (escolha rápida A vs B de 1 palavra, sem `"Comenta aí!"` nem pergunta sim/não fria).
- **Comentário fixado sugerido (copiar após publicar):** *"🇪🇸 Espanha (fevereiro a julho, com o pico do verão) ou 🇫🇷 França (agosto a janeiro, pegando o inverno europeu)? Responde só com a bandeira!"*

## Direção visual, áudio, alternância 1:1 e agenda (`learned-fixes.md`)
- **Separação visual rígida:** 100% estética **Papercraft Pop-Up** (papel cartão fosco cortado em camadas, lente macro tilt-shift 45°, contraste cromático entre margem espanhola e francesa) nas 6 cenas `9:16`.
- **Narração limpa:** zero menções a `"Roblox"` em `narration`; metadados `youtube.*` com `made_for_kids: false`.
- **Áudio & Motion Graphics:** `caption_style: "word_highlight"`, `caption_preset: "papercraft"`, `transition: "fade"` (`0.22s`), `bgm: "assets/bgm/curiosidade_papercraft_loop.mp3"`, `transition_sfx: "assets/sfx/pop_virada.mp3"`, `animate: true` nas cenas `1, 3, 5`.
- **Alternância 1:1 & Slot:** após `roblox-agua-sobe-todo-minuto` (hoje 16/12 às 18h17 BRT), entra esta Curiosidade Papercraft às **`2026-12-17T15:17:00Z`** (amanhã 17/12 às 12h17 BRT).
