# Decisões Criativas — `curiosidade-cidade-submersa-china`

## Pesquisa de tendências (2026-12-20 via `scripts/research_shorts.py`)
Consulta: `python3 scripts/research_shorts.py --query "curiosidades reais misterios e se shorts" --days 14 --json`

1. `https://www.youtube.com/shorts/Nndlvl0qzmc` — *"Uma cidade inteira ficou mil anos escondida debaixo do mar? #shorts"* (há 1 dia)
2. `https://www.youtube.com/shorts/iFAHlSOJuII` — *"PEDRAS ASSOMBRADAS | Elas andam sozinhas no deserto"* (há 12 horas)
3. `https://www.youtube.com/shorts/3eKw3w2HK0Y` — *"E se todo mundo desaparecesse, menos você? 🌍"* (há 9 horas)
4. `https://www.youtube.com/shorts/6ukwSsivDSk` — *"O Cadaver que Virou Atracao de Parque #historia #curiosidades"* (há 1 dia)

**Padrão viral escolhido:** Dossiê histórico real em estética Cinematográfico Sombrio (`references/curiosidades-shorts/spec.md`), 10 cenas rápidas (`3.5–4.5 s` cada) sobre Shicheng (Cidade do Leão, Lago Qiandao, China, inundada em 1959 e redescoberta em 2001), quebra de padrão na cena 5 (não foi terremoto, foi inundada de propósito) e dilema 50/50.

## Gancho escolhido (0–3 s)
- Opção A (nota 9/10 — **escolhida**): *"A quarenta metros debaixo de um lago na China existe uma cidade inteira intacta."*
- Opção B (nota 7/10): *"Em 1959 a China afundou uma cidade de 600 anos de propósito."*
- Opção C (nota 6/10): *"Você conhecia a Atlântida do Oriente na China?"*

## CTA & Comentário Fixado
- **CTA falado (dilema 50/50):** *"Você mergulhava quarenta metros no escuro pra explorar essa cidade ou ficava no barco?"*
- **Comentário fixado sugerido:** *"Encarava o mergulho a 40 metros no escuro ou preferia ver só pelas fotos no barco? 👇"*

## Checklist de Produção
- Canal: `curiosidades` (Canal 2), estética **Cinematográfico Sombrio**, `voice_pitch: "-2Hz"`, `voice_rate: "+6%"`, `category_id: "27"`, `contains_synthetic_media: true`, zero `#roblox`.
- Próximo passo: gerar imagens `768×1344` via `.github/workflows/generate-images.yml` (`mark_ready=false`) → QA visual em `.contact_sheet.jpg` → marcar `status: "ready"` → agendar via `render-and-upload.yml`.
