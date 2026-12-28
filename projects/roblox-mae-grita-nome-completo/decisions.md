# Decisões — `roblox-mae-grita-nome-completo`

## Pesquisa de tendências
- Consulta `python3 scripts/research_shorts.py --query "nesse mundo roblox familia segredo shorts" --days 14 --json` (2026-12-28):
  - `uypHYtWUdCs` — *"Nessa cidade, se a mãe grita seu nome completo você ENCOLHE 😱 #roblox #shorts"* (`5,5 mil` views em 2 dias)
  - `WuLUI0CqBDo` — *"NUNCA FALE 'TÔ CHEIO' NA CASA DA MINHA VÓ! 😱🍝 #roblox"* (`17 mil` views em 2 dias)
  - `v4XFP5Bp3_Q` — *"Meu Pai Me Montou Errado… Até Descobrir a Peça Que Faltava ❤️"* (`278 mil` views)
- Referência base: `references/roblox-shorts/spec.md` (Retenção v2 — público duplo Mães 25–44 + Crianças, 8 cenas rápidas em `28–36s`, `snap_zoom` + `hook_sfx` em `0.0s` + Loop Sem Costura).

## Escolha do Gancho (`viral-hooks-engine` + `ganchos-shorts`)
1. *"Se sua mãe gritar seu nome completo, você encolhe."* — **9 palavras (`~2.1s`)**, apelo duplo imediato Mães + Crianças (**ESCOLHIDO — 10/10**).
2. *"Meu primo quebrou o vaso e eu virei miniatura."* — 9 palavras, bom mas menos identificável (8/10).
3. *"Nessa casa ninguém pode ouvir o próprio sobrenome."* — 8 palavras, menos concreto (7/10).

## Fechamento & Comentário Fixado (`ctas-shorts`)
- **Modo A — Loop Sem Costura:** Cena 8 (*"...toda vez que alguém apronta em casa..."*) emenda na Cena 1 (*"...se sua mãe gritar seu nome completo, você encolhe."*).
- **Comentário fixado sugerido:** `"Quando sua mãe chama seu nome e sobrenome inteiro, você já sabe que deu ruim ou ainda tenta disfarçar? 😂🏠"`
