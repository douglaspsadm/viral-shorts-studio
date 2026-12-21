# Decisões Criativas — `roblox-nao-pode-apontar-o-dedo`

## Pesquisa de tendências (2026-12-20 via `scripts/research_shorts.py`)
Consulta: `python3 scripts/research_shorts.py --query "historia roblox regras absurdas shorts" --days 14 --json`

1. `https://www.youtube.com/shorts/53paM32n350` — *"Nessa cidade, não pode ABRIR presente sem nome 😨 #roblox #shorts"* (30 mil views, há 1 dia)
2. `https://www.youtube.com/shorts/igF5KQdxILo` — *"Nessa cidade, quem RI dos outros ENCOLHE 😂 #roblox #shorts"* (23 mil views, há 13 horas)
3. `https://www.youtube.com/shorts/sE8cCx5Keek` — *"Aos 12 anos você pode criar UMA regra pro mundo 📖😱 - animação roblox"* (22 mil views, há 2 dias)
4. `https://www.youtube.com/shorts/ppJVahu71p4` — *"Nessa Cidade, Se Você DER UM ABRAÇO Vocês GRUDAM Pra Sempre! 🤗😱 #shorts #roblox"* (14 mil views, há 2 dias)

**Padrão viral escolhido:** Regra absurda com consequência física instantânea ("Nessa cidade, quem X sofre Y") + reviravolta de karma contra o valentão usando a própria regra + fechamento com dilema moral 50/50.

## Gancho escolhido (0–3 s)
- Opção A (nota 9/10 — **escolhida**): *"Nessa cidade, se você apontar o dedo pra culpar alguém, vocês trocam de lugar na hora."*
- Opção B (nota 7/10): *"O valentão me acusou na escola e se arrependeu no mesmo segundo."*
- Opção C (nota 6/10): *"Aqui ninguém pode apontar o dedo pra ninguém."*

## CTA & Comentário Fixado
- **CTA falado (dilema 50/50):** *"Você desfazia a troca ou deixava ele limpar a escola inteira?"*
- **Comentário fixado sugerido:** *"Deixava ele limpar tudo até brilhar ou tinha pena e desfazia a troca? 👇"*

## Checklist de Produção
- Canal: `roblox` (Canal 1), estética `3D blocky Roblox game aesthetic`, `voice_pitch: "+6Hz"`, `category_id: "20"`.
- Próximo passo: gerar imagens `768×1344` via `.github/workflows/generate-images.yml` (`mark_ready=false`) → QA visual em `.contact_sheet.jpg` → marcar `status: "ready"` → agendar via `render-and-upload.yml`.
