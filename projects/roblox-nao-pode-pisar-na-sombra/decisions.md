# Decisões Criativas — `roblox-nao-pode-pisar-na-sombra`

## Pesquisa de tendências (2026-12-20 via `scripts/research_shorts.py`)
Consulta: `python3 scripts/research_shorts.py --query "historia roblox regras absurdas shorts" --days 14 --json`

1. `https://www.youtube.com/shorts/53paM32n350` — *"Nessa cidade, não pode ABRIR presente sem nome 😨 #roblox #shorts"* (30 mil views, há 1 dia)
2. `https://www.youtube.com/shorts/igF5KQdxILo` — *"Nessa cidade, quem RI dos outros ENCOLHE 😂 #roblox #shorts"* (23 mil views, há 13 horas)
3. `https://www.youtube.com/shorts/ppJVahu71p4` — *"Nessa Cidade, Se Você DER UM ABRAÇO Vocês GRUDAM Pra Sempre! 🤗😱 #shorts #roblox"* (14 mil views, há 2 dias)
4. `https://www.youtube.com/shorts/kmDKngJTd6E` — *"Hoje choveu... e isso é proibido 🌧️ #roblox #shorts"* (10 mil views, há 1 dia)

**Padrão viral escolhido:** Regra espacial/física imediata no pátio da escola ("pisou na sombra, obedece uma ordem") + vilão rico abusando da mecânica + virada inteligente do protagonista com uma lanterna + dilema 50/50.

## Gancho escolhido (0–3 s)
- Opção A (nota 9/10 — **escolhida**): *"Nessa cidade, se você pisar na sombra de alguém, tem que obedecer uma ordem dela até o sol se pôr."*
- Opção B (nota 7/10): *"O garoto mais rico da escola bloqueou o portão com a própria sombra."*
- Opção C (nota 6/10): *"Ninguém podia encostar no chão escuro dessa cidade."*

## CTA & Comentário Fixado
- **CTA falado (dilema 50/50):** *"Você mandava ele devolver tudo ou dava uma ordem ainda pior?"*
- **Comentário fixado sugerido:** *"Se você tivesse 1 ordem até o pôr do sol, qual ordem você dava pro valentão? 👇"*

## Checklist de Produção
- Canal: `roblox` (Canal 1), estética `3D blocky Roblox game aesthetic`, `voice_pitch: "+6Hz"`, `category_id: "20"`.
- Próximo passo: gerar imagens `768×1344` via `.github/workflows/generate-images.yml` (`mark_ready=false`) → QA visual em `.contact_sheet.jpg` → marcar `status: "ready"` → agendar via `render-and-upload.yml`.
