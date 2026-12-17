# Decisões Criativas — `curiosidade-casa-em-dois-paises`

## Pesquisa de tendências
- **Fontes consultadas:** `references/catalog.json` (`curiosidades-shorts` + `references/curiosidades-shorts/spec.md`) e pesquisa ao vivo em 2026-12-17 via `python3 scripts/research_shorts.py --query "curiosidades lugares reais shorts" --days 14 --json`.
- **Referências reais recentes usadas como base:**
  1. `rJL-e9ZW6A8` — *"Você Não Vai Acreditar que Esses Lugares Existem! 😱"* (185 mil views · há 2 dias, `research_shorts.py`) — curiosidades geográficas reais que parecem ficção.
  2. `UzJaLvrl8fs` — *"Como São os Lugares Famosos Vistos de Trás 😳 #shorts"* (74 mil views · há 3 dias, `research_shorts.py`) — detalhe arquitetônico/espacial surpreendente.
  3. `NOJEopnUrL8` — *"Esses lugares parecem mentira mas EXISTEM!"* (60 mil views · há 20 horas, `research_shorts.py`) — ritmo visual direto sem introdução longa.
  4. `references/curiosidades-shorts/spec.md` — Ângulo 2 (*Regra geográfica bizarra: cidade cortada por fronteira no meio da casa*).
- **Padrão viral escolhido:** Enclaves reais de **Baarle-Hertog / Baarle-Nassau** (22 enclaves belgas dentro da Holanda, cruzes brancas cortando ruas e casas, regra da porta da frente).
- **Busca na biblioteca local (`asset_library.py`):** `python3 scripts/asset_library.py search-local --query "casa cidade fronteira rua" --style papercraft` retornou apenas cenas australianas de arenito subterrâneo; gerando 6 cenas inéditas em diorama papercraft europeu.

## Ganchos avaliados (`ganchos-shorts`)
1. **Escolhido (9.5/10):** *"Existe uma cidade real na Europa onde você pode dormir na Bélgica e tomar café na Holanda sem sair de casa."* — Contraste espacial imediato e visualizável nos 3 primeiros segundos.
2. Alternativa (8.6/10): *"Nessa cidade europeia, uma linha branca atravessa casas, bares e salas de estar."* — Clara, porém menos pessoal do que dormir num país e tomar café no outro.
3. Alternativa (8.1/10): *"Você já ouviu falar na regra da porta da frente que decide em qual país você mora?"* — Atrasa a imagem mental da fronteira dentro da casa.

## CTA de alta conversão (`ctas-shorts` + `learned-fixes.md`)
- **Falado e descrição:** *"Se a sua casa fosse cortada no meio assim, você colocava a porta do lado da Bélgica ou da Holanda?"* — Escolha rápida A vs B de 1 palavra, sem `"Comenta aí!"`.
- **Comentário fixado sugerido (copiar após publicar):** *"🇧🇪 Bélgica ou 🇳🇱 Holanda? Lembrando que quem escolhe o lado certo no mapa paga até imposto diferente só por mudar a porta dois metros!"*

## Direção visual, áudio, alternância 1:1 e agendamento (`next_slot.py`)
- **Separação visual rígida:** 100% estética **Papercraft Pop-Up** (papel cartão fosco em camadas, lente macro tilt-shift 45°, linha de cruzes brancas em papel atravessando casa, praça e café).
- **Narração limpa:** zero menções a `"Roblox"` em `narration`; metadados `youtube.*` com `made_for_kids: false`.
- **Áudio & Motion Graphics:** `caption_style: "word_highlight"`, `caption_preset: "papercraft"`, `transition: "fade"` (`0.22s`), `bgm: "assets/bgm/curiosidade_papercraft_loop.mp3"`, `transition_sfx: "assets/sfx/pop_virada.mp3"`, `animate: true` nas cenas `1, 3, 5`.
- **Alternância 1:1 & Slot automático:** após `roblox-tudo-que-rouba-cresce` (`2026-12-18T21:17:00Z`), entra esta Curiosidade Papercraft automaticamente no slot **`2026-12-19T15:17:00Z`** (sábado 19/12 às 12h17 BRT).
