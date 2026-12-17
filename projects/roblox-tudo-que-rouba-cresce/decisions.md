# Decisões Criativas — `roblox-tudo-que-rouba-cresce`

## Pesquisa de tendências
- **Fontes consultadas:** `references/catalog.json` (`roblox-shorts` + `references/roblox-shorts/spec.md`) e pesquisa ao vivo em 2026-12-17 via `python3 scripts/research_shorts.py --query "historia roblox shorts" --days 14 --json`.
- **Referências reais recentes usadas como base:**
  1. `CLMestN3Afc` — *"Histórinha ROBLOX 💖🔥"* (216 mil views · há 2 dias, `research_shorts.py`) — formato rápido com conflito visual urbano imediato.
  2. `3ezRRLMkH0A` — *"Contando Histórinhas no ROBLOX 💖😍"* (196 mil views · há 1 dia, `research_shorts.py`) — micro-drama cotidiano com punição cômica.
  3. `PNU1tPq4R00` — *"Transformei meu próprio inimigo em meu escravo! 😈 #roblox #historias"* (41 mil views · há 11 horas, `research_shorts.py`) — virada justa contra provocador arrogante.
  4. `jAqYJMZPvyw` — *"ele gastou a última palavra dele com o amigo 🗣️ - animação roblox #shorts"* (6,3 mil views · há 18 horas, `research_shorts.py`) — regra física rígida e consequência visual clara.
- **Padrão viral escolhido:** Regra física cômica e imediata (*"tudo o que você rouba cresce 10x em segundos"*), escalando de um biscoito até uma mochila virando um ônibus escolar na esquina.
- **Busca na biblioteca local (`asset_library.py`):** `python3 scripts/asset_library.py search-local --query "mochila onibus rua" --style roblox` retornou apenas cenas de esbarrão/área ártica incompatíveis; 6 cenas inéditas criadas com identidade visual própria.

## Ganchos avaliados (`ganchos-shorts`)
1. **Escolhido (9.5/10):** *"Ele roubou o meu único biscoito nessa cidade e não fazia ideia de que tudo que você pega sem pedir cresce dez vezes."* — Ação + regra absurda + recompensa visual já nos 3 primeiros segundos.
2. Alternativa (8.6/10): *"Nessa cidade, qualquer coisa roubada vira gigante na mão do ladrão."* — Explica a regra, mas tem menos ritmo narrativo inicial.
3. Alternativa (8.2/10): *"O valentão arrancou minha mochila e ficou esmagado embaixo dela na esquina."* — Entrega o clímax da cena 4 cedo demais.

## CTA de alta conversão (`ctas-shorts` + `learned-fixes.md`)
- **Falado e descrição:** *"Você aceitava as desculpas dele ou deixava ele carregando a mochila gigante?"* — Dilema moral 50/50 sem `"Comenta aí!"`.
- **Comentário fixado sugerido (copiar após publicar):** *"Quem responder 'aceitava' tem paciência de santo — quem escolher 'deixava carregando' votou na justiça do servidor 😂 Qual lado você fica?"*

## Direção visual, áudio, alternância 1:1 e agendamento (`next_slot.py`)
- **Separação visual rígida:** 100% `3D blocky Roblox game aesthetic` com protagonista consistente (cabelo preto bagunçado, camiseta listrada vermelha e branca, mochila amarela brilhante, tênis azul) e rival (jaqueta roxa de couro, óculos escuros, gorro preto). Zero `papercraft`.
- **Narração limpa:** zero menções à palavra `"Roblox"` em `narration`; `#roblox #shorts` restrito a `youtube.*` com `made_for_kids: false`.
- **Áudio & Motion Graphics:** `caption_style: "word_highlight"`, `caption_preset: "roblox"`, `transition: "smoothleft"` (`0.22s`), `bgm: "assets/bgm/roblox_tensao_loop.mp3"`, `transition_sfx: "assets/sfx/whoosh_suave.mp3"`, `animate: true` nas cenas `1, 3, 5`.
- **Alternância 1:1 & Slot automático:** `scripts/next_slot.py` detectou `curiosidade-ilhas-ontem-e-amanha` como último Short agendado (no PR #8 em `2026-12-18T15:17:00Z`) e recomendou `roblox` no próximo slot livre **`2026-12-18T21:17:00Z`** (sexta 18/12 às 18h17 BRT).
