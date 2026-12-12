# Decisões — `curiosidade-mar-sem-costa-sargacos`

## Pesquisa de tendências
Executado `python3 scripts/research_shorts.py --query "curiosidades do mundo" --days 14 --json` e `--query "voce sabia curiosidades" --days 30 --json` em 2026-12-12:
1. **"Esses 2 LUGARES são tão BIZARROS que parecem MENTIRA! 😱🌍"** — 99 mil visualizações (`há 15 horas`) — https://www.youtube.com/shorts/4J08xJvCGVo
2. **"O bicho que PROVOU que o Brasil já foi GRUDADO na África! #vocesabiaque #curiosidades #brasil"** — 62 mil visualizações (`há 7 dias`) — https://www.youtube.com/shorts/nGOI_Q-NA24
3. **"Top 5 curiosidades geográficas incríveis 🤯 #curiosidades #geografia #historia"** — 52 mil visualizações (`há 2 dias`) — https://www.youtube.com/shorts/l5LPttRJaAk

**Padrão viral escolhido:** Lugar real de geografia impossível ("parece mentira") com fato verificável (Mar de Sargaços — único mar da Terra sem fronteira terrestre, delimitado por 4 correntes do giro do Atlântico Norte, visibilidade de até ~60 m e berçário de enguias e tartarugas marinhas; fonte NOAA Ocean Service).

## Estética visual
- **Papercraft Pop-Up** (skill `papercraft`), conforme regra fixa do canal para vídeos de curiosidade (`curiosidade-*`): folhas foscas de papel cartão, bordas cortadas, lente macro *tilt-shift* a 45° e sombras coloridas pelo ambiente marinho.

## Ganchos avaliados (`ganchos-shorts`)
| # | Ângulo | Frase (<= 12 palavras) | Concretude | Lacuna | Entrega | Imagem | Ineditismo | Total |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | Contradição | "Existe um mar inteiro na Terra que não encosta em nenhuma praia." (12) | 2 | 2 | 2 | 2 | 2 | **10** |
| 2 | Pergunta concreta | "Como um mar pode existir no meio do oceano sem litoral?" (11) | 2 | 2 | 2 | 1 | 2 | 9 |
| 3 | Afirmação surpreendente | "O Mar de Sargaços é cercado por quatro rios invisíveis de água." (12) | 2 | 1 | 2 | 2 | 1 | 8 |

- **Escolhido:** #1 (10/10) — contradição imediata, concreta e fácil de visualizar.

## CTA (`ctas-shorts`)
- **CTA falado (Cena 6):** *"Você teria coragem de velejar por lá sem terra à vista?"* (escolha concreta, zero engagement bait).
- **Comentário fixado sugerido:** *"Já conhecia o Mar de Sargaços? Qual outro lugar real do oceano você acha mais bizarro?"*

## Suposições e ritmo (`one-take`)
- 6 cenas exatas (orçamento diário de 12 imagens com o 1º Short do dia).
- `animate: true` intercalado nas cenas 1, 3 e 5; `animate: false` nas cenas 2, 4 e 6 (`static` na punchline final).
- Metadados alinhados ao cluster do canal (`category_id: "20"`, `#roblox #shorts`), sem falar "Roblox" na narração.
