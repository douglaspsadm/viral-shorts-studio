# Decisões Criativas — `curiosidade-pedras-andam-deserto`

## Pesquisa de tendências (2026-12-20 via `scripts/research_shorts.py`)
Consulta: `python3 scripts/research_shorts.py --query "curiosidades reais misterios e se shorts" --days 14 --json`

1. `https://www.youtube.com/shorts/iFAHlSOJuII` — *"PEDRAS ASSOMBRADAS | Elas andam sozinhas no deserto"* (há 12 horas)
2. `https://www.youtube.com/shorts/3eKw3w2HK0Y` — *"E se todo mundo desaparecesse, menos você? 🌍"* (há 9 horas)
3. `https://www.youtube.com/shorts/Nndlvl0qzmc` — *"Uma cidade inteira ficou mil anos escondida debaixo do mar? #shorts"* (há 1 dia)
4. `https://www.youtube.com/shorts/6ukwSsivDSk` — *"O Cadaver que Virou Atracao de Parque #historia #curiosidades"* (há 1 dia)

**Padrão viral escolhido:** Dossiê científico real em estética Cinematográfico Sombrio (`references/curiosidades-shorts/spec.md`), 10 cenas rápidas (`3.5–4.5 s` cada) com fato verificável (estudo Scripps Institution of Oceanography, GPS + time-lapse 2013/2014 em Racetrack Playa), quebra de padrão na cena 5 e dilema 50/50.

## Gancho escolhido (0–3 s)
- Opção A (nota 9/10 — **escolhida**): *"No Vale da Morte, pedras de trezentos quilos se arrastam sozinhas pelo deserto."*
- Opção B (nota 7/10): *"Por 70 anos ninguém soube por que essas pedras deixam rastros."*
- Opção C (nota 6/10): *"Você já ouviu falar nas pedras deslizantes da Califórnia?"*

## CTA & Comentário Fixado
- **CTA falado (dilema 50/50):** *"Você acampava no frio do deserto pra ver andando ao vivo ou não chegava perto?"*
- **Comentário fixado sugerido:** *"Acampava no deserto congelando pra presenciar isso ou via só por vídeo mesmo? 👇"*

## Checklist de Produção
- Canal: `curiosidades` (Canal 2), estética **Cinematográfico Sombrio**, `voice_pitch: "-2Hz"`, `voice_rate: "+6%"`, `category_id: "27"`, `contains_synthetic_media: true`, zero `#roblox`.
- Próximo passo: gerar imagens `768×1344` via `.github/workflows/generate-images.yml` (`mark_ready=false`) → QA visual em `.contact_sheet.jpg` → marcar `status: "ready"` → agendar via `render-and-upload.yml`.
