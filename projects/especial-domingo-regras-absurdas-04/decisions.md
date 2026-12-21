# Decisões Criativas — `especial-domingo-regras-absurdas-04`

## Pesquisa de tendências (2026-12-20 via `scripts/research_shorts.py` + `references/roblox-longos/spec.md`)
Consulta: `python3 scripts/research_shorts.py --query "historia roblox regras absurdas shorts" --days 14 --json`

1. `https://www.youtube.com/shorts/53paM32n350` — *"Nessa cidade, não pode ABRIR presente sem nome 😨 #roblox #shorts"* (30 mil views, há 1 dia)
2. `https://www.youtube.com/shorts/igF5KQdxILo` — *"Nessa cidade, quem RI dos outros ENCOLHE 😂 #roblox #shorts"* (23 mil views, há 13 horas)
3. `https://www.youtube.com/shorts/sE8cCx5Keek` — *"Aos 12 anos você pode criar UMA regra pro mundo 📖😱 - animação roblox"* (22 mil views, há 2 dias)
4. Referência longa `references/roblox-longos/spec.md`: compilados temáticos de histórias sequenciais com pontes narrativas sem pausa morta e capítulos na descrição.

**Padrão viral escolhido:** Especial de Domingo `16:9` reunindo os 6 Shorts Roblox publicados mais recentes ainda inéditos em compilado (`passos-contados`, `agua-sobe-todo-minuto`, `sol-apaga-as-seis`, `tudo-que-rouba-cresce`, `toda-promessa-vira-corrente`, `nao-pode-olhar-pra-tras`), reaproveitando 36 imagens `768×1344` verificadas + apenas 3 cenas inéditas `16:9` (abertura + fechamento).

## Gancho escolhido (0–15 s)
- Opção A (nota 9/10 — **escolhida**): *"Seis cidades com regras impossíveis — e na última, basta uma olhada pra trás pra virar estátua de pedra pra sempre."*
- Opção B (nota 7/10): *"Veja as seis melhores histórias dessa semana em sequência."*
- Opção C (nota 6/10): *"Hoje temos uma maratona com seis cidades diferentes."*

## CTA & Comentário Fixado
- **CTA falado:** *"Dessas seis cidades impossíveis, qual regra você sobreviveria mais fácil e qual te derrotaria no primeiro minuto? Escolhe a número 1 até a 6 nos comentários!"*
- **Comentário fixado sugerido:** *"De 1 a 6, qual cidade você encarava primeiro e qual você perdia em 10 segundos? 👇"*

## Checklist de Produção
- Canal: `roblox` (Canal 1), formato `16:9` (Domingo `27/12 10h17 BRT`), apenas **3 imagens novas** (`assets/cena_01..03.jpg`) via `.github/workflows/generate-images.yml` (`mark_ready=false`) → QA visual em `.contact_sheet.jpg` → `status: "ready"` → agendar via `render-and-upload.yml`.
