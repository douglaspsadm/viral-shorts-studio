# Decisões Criativas — `roblox-agua-sobe-todo-minuto`

## Pesquisa de tendências
- **Fontes consultadas:** `references/catalog.json` (`roblox-shorts` + `references/roblox-shorts/spec.md`) e pesquisa ao vivo em 2026-12-16 via `python3 scripts/research_shorts.py --query "historia roblox shorts" --days 14 --json`.
- **Referências reais recentes usadas como base:**
  1. `HRjc1-zN3xc` — *"no meu mundo vai haver um grande dilúvio! #roblox #historias #historiaderoblox #animation"* (342 mil views · há 2 dias, `research_shorts.py`) — tema de enchente/dilúvio em alta explosiva nos últimos 2 dias.
  2. `_ioo70gMTRE` — *"ESSES ZUMBIS ESCUTAM TUDO! 🧟 #ROBLOX #HISTORIAS"* (70 mil views · há 2 dias, `research_shorts.py`) — ameaça contínua com regra simples de sobrevivência.
  3. `QCXrOMBOXz4` — *"nessa cidade existem 10 milhões de melancias! #roblox #historiaderoblox"* (27 mil views · há 21 horas, `research_shorts.py`) — humor + contraste visual urbano imediato.
  4. `yIbU3zR033s` — *"A Garota com Apenas 1% Era Especial! 😱❤️ #Shorts #Roblox #História"* (24 mil views · há 3 dias, `research_shorts.py`) — desprezo inicial revertido por preparação inteligente.
- **Padrão viral escolhido:** Sobrevivência a dilúvio progressivo (*1 metro por minuto*) contrastando arrogância da torre pesada contra inteligência prática da balsa leve com tambores flutuantes.
- **Busca na biblioteca local (`asset_library.py`):** `python3 scripts/asset_library.py search-local --query "enchente chuva balsa torre" --style roblox` retornou apenas uma cena de torre seca (`roblox-passos-contados`); gerando 6 cenas inéditas consistentes com o protagonista de colete laranja.

## Ganchos avaliados (`ganchos-shorts`)
1. **Escolhido (9.5/10):** *"Faltam cinco minutos para a água engolir essa cidade inteira, e todo mundo riu da minha balsa de madeira."* — Contagem regressiva + conflito social já na primeira frase.
2. Alternativa (8.6/10): *"Nessa cidade, a água sobe um metro por minuto e ele trancou a torre na minha cara."* — Boa tensão, mas atrasa a balsa do protagonista.
3. Alternativa (8.1/10): *"Todo mundo riu da minha jangada até a onda gigante cobrir o prédio inteiro."* — Entrega a virada já na cena 1.

## CTA de alta conversão (`ctas-shorts` + `learned-fixes.md`)
- **Falado e descrição:** *"Você puxava ele pra balsa ou deixava lá?"* (dilema moral 50/50 direto na cena 6, sem `"Comenta aí!"` nem pergunta sim/não fria).
- **Comentário fixado sugerido (copiar após publicar):** *"Se você disse 'puxava', é coração bom — se disse 'deixava lá no poste', entendeu a lei do servidor 😂 Qual lado você escolhe? Puxava ou deixava?"*

## Direção visual, áudio, alternância 1:1 e agenda (`learned-fixes.md`)
- **Separação visual rígida:** 100% `3D blocky Roblox game aesthetic` com protagonista consistente (cabelo castanho bagunçado, colete salva-vidas laranja sobre jaqueta azul-marinho e botas amarelas) e rival rico de terno branco/dourado + cartola dourada nas 6 cenas `9:16`. Zero `papercraft`.
- **Narração limpa:** zero menções à palavra `"Roblox"` em `narration`; `#roblox #shorts` restrito a `youtube.*` com `made_for_kids: false`.
- **Áudio & Motion Graphics:** `caption_style: "word_highlight"`, `caption_preset: "roblox"`, `transition: "smoothleft"` (`0.22s`), `bgm: "assets/bgm/roblox_tensao_loop.mp3"`, `transition_sfx: "assets/sfx/whoosh_suave.mp3"`, `animate: true` nas cenas `1, 3, 5`.
- **Alternância 1:1 & Slot:** após `curiosidade-cidade-subterranea-coober-pedy` (`2026-12-16T15:17:00Z` / 12h17 BRT), entra este Short Roblox às **`2026-12-16T21:17:00Z`** (18h17 BRT de hoje).
