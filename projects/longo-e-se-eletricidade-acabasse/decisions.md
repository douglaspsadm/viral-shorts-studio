# Decisões Criativas — `longo-e-se-eletricidade-acabasse`

## Pesquisa de tendências (2026-12-20 via `scripts/research_shorts.py` + `references/curiosidades-longos/spec.md`)
Consulta: `python3 scripts/research_shorts.py --query "curiosidades reais misterios e se shorts" --days 14 --json`

1. `https://www.youtube.com/watch?v=dKWpPPMiuYY` — *"O que acontece se você NUNCA dormir?"* (Ciência Todo Dia — 3,02 mi views, ref. `references/curiosidades-longos/spec.md`)
2. `https://www.youtube.com/shorts/3eKw3w2HK0Y` — *"E se todo mundo desaparecesse, menos você? 🌍"* (há 9 horas)
3. `https://www.youtube.com/watch?v=UL43Y41io4o` — *"Os 20 Lugares Proibidos do Mundo"* (Mundo Incógnito — 290 mil views em 1 mês)
4. `https://www.youtube.com/watch?v=gFpAH_WVZ7g` — *"Mistérios de civilizações antigas..."* (Zona Curiosa — 97,5 mil views em 12 dias)

**Padrão viral escolhido:** Ensaio Científico *"E se..."* (`references/curiosidades-longos/spec.md`, Motor 1 — formato *Ciência Todo Dia*) com escalada cronológica em 4 capítulos (*60 segundos → 24 horas → 1 semana → 1 ano depois*), estética **Cinematográfico Fotorrealista / Sombrio `16:9`** em 12 cenas widescreen inéditas (`1344×768`, respeitando o teto de 12 imagens novas), voz grave documental `-2Hz` e trilha `curiosidade_longo_doc_loop.mp3`.

## Gancho escolhido (0–20 s)
- Opção A (nota 9/10 — **escolhida**): *"Imagine olhar pela janela agora mesmo e ver o planeta inteiro mergulhar no escuro ao mesmo tempo... O que realmente aconteceria se toda a eletricidade artificial desaparecesse hoje?"*
- Opção B (nota 7/10): *"Já pensou como seria viver sem luz elétrica no mundo moderno?"*
- Opção C (nota 6/10): *"Hoje vamos falar sobre um apagão mundial."*

## CTA & Comentário Fixado
- **CTA falado (dilema 50/50):** *"Se o apagão global acontecesse hoje à noite: você ficava tentando resistir na sua cidade ou pegava o essencial e partia pro interior na primeira hora?"*
- **Comentário fixado sugerido:** *"Cidade tentando resistir ou interior na primeira hora? E qual seria o 1º item que você colocaria na mochila? 👇"*

## Checklist de Produção
- Canal: `curiosidades` (Canal 2), formato `16:9` (Domingo `27/12 10h37 BRT`), `voice_pitch: "-2Hz"`, `category_id: "27"`, `contains_synthetic_media: true`, zero `#roblox`.
- Próximo passo: gerar 12 imagens `1344×768` via `.github/workflows/generate-images.yml` (`mark_ready=false`) → QA visual em `.contact_sheet.jpg` → marcar `status: "ready"` → agendar via `render-and-upload.yml`.
