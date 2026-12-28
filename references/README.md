# Processo de Referência — Viral Shorts Studio

Este diretório centraliza o **Processo Oficial de Referência** dos 2 canais independentes (fluxo frame-a-frame → `Specs` → Benchmark → Multiplicação `1 → 3` → QA Visual):

1. **`references/roblox-shorts/`** — **Canal 1 (`roblox`):** Shorts `9:16` de Histórias Roblox (*3D Blocky*, 40–52 s, 6 cenas)
2. **`references/roblox-longos/`** — **Canal 1 (`roblox`):** Vídeos Longos `16:9` de Histórias Roblox (compilados e histórias estendidas de 8–20+ min)
3. **`references/curiosidades-shorts/`** — **Canal 2 (`curiosidades`):** Shorts `9:16` de Curiosidades Reais (*Cinematográfico Fotorrealista / Sombrio*, 45–55 s, 10–12 cenas)
4. **`references/curiosidades-longos/`** — **Canal 2 (`curiosidades`):** Vídeos Longos `16:9` de Curiosidades & Documentários (*Cinematográfico Sombrio*, 10–30+ min em capítulos ou ensaio *"E se..."*)

---

## Fluxo Operacional em 6 Etapas

### Etapa 1 — Coleta de Referências Reais (sem chute)
- **Shorts (`9:16`):**
  ```bash
  python3 scripts/research_shorts.py --query "nesse mundo historia roblox" --days 30 --json
  python3 scripts/research_shorts.py --query "curiosidades incriveis do mundo" --days 30 --json
  ```
- **Vídeos Longos (`16:9`):** coletar 3 vídeos recentes de canais líderes (com duração `>= 10 min` e alta retenção de título/capítulos) e registrar em `references/<trilha>/spec.md` + `references/catalog.json`.

### Etapa 2 — Extração de Metadados, Keyframes e `Spec`
Sempre que tiver a URL ou o `.mp4` local da referência, gere a especificação reutilizável:
```bash
python3 scripts/analyze_video.py \
  --url "<URL_DA_REFERENCIA>" \
  --extract-frames references/<trilha>/frames \
  --every-sec 3 \
  --write-spec references/<trilha>/spec.md
```
O que a `spec.md` obrigatoriamente registra:
- Fórmula da premissa e gancho dos primeiros `0–3s`;
- Mapa de batidas e cadência média de corte;
- Direção visual fechada por canal (**Canal 1 Roblox = 3D blocky**; **Canal 2 Curiosidade = Cinematográfico Sombrio**);
- Preset exato de legenda (`caption_style: "word_highlight"` + `caption_preset`: `roblox` | `cinematic`) e transição (`transition: "smoothleft" | "fadeblack" | "fade"`).

### Etapa 3 — Teste de Replicação (Benchmark antes da escala)
Antes de multiplicar um estilo novo em lote:
1. Produza **1 projeto piloto** seguindo fielmente a `spec.md` da trilha.
2. Renderize localmente com `--strict`:
   ```bash
   python3 scripts/render_short.py --project projects/<slug>/project.json --output renders/<slug>.mp4 --strict
   ```
3. Inspecione `renders/<slug>.contact_sheet.jpg` e o `.mp4` comparando ritmo, enquadramento e legenda contra a referência. Só libere escala quando o piloto atingir o padrão esperado.

### Etapa 4 — Multiplicação `1 Referência → 3 Ângulos Originais`
A partir da mecânica validada (nunca copiando texto ou personagens):
- **Ângulo 1 (Consequência primeiro / Micro-história):** abre direto na cena da punição ou tensão visual em `0–2s`.
- **Ângulo 2 (Regra impossível / Contradição):** apresenta a lei absurda do mundo ou o fato verificável que parece mentira.
- **Ângulo 3 (Cenário hipotético *"E se..."* / Ponto de vista invertido):** coloca o espectador na pele de quem entra no lugar ou enfrenta a regra.

### Etapa 5 — Pré-geração de Assets + Biblioteca Reutilizável
Antes de renderizar o lote:
1. Verifique o que já pode ser reaproveitado:
   ```bash
   python3 scripts/asset_library.py index
   python3 scripts/asset_library.py search-local --query "<tema>" --style <roblox|cinematic>
   ```
2. Para texturas/mapas históricos gratuitos sem gastar cota:
   ```bash
   python3 scripts/asset_library.py search-archive --query "<termo em ingles>" --media image --limit 8
   ```
3. Gere em lote apenas as cenas ausentes via GitHub Actions (`.github/workflows/generate-images.yml`, 1 projeto por vez, com cascata gratuita **Cloudflare Workers AI → NVIDIA NIM → HF Spaces → AI Horde**):
   ```bash
   gh workflow run generate-images.yml --ref <branch> \
     -f project_path=projects/<slug>/project.json -f provider=auto -f mark_ready=false
   ```
   *(Veja os templates de `visual_prompt` e guardrails anti-`3030` em [`docs/PROMPTS-E-AGENTES.md`](../docs/PROMPTS-E-AGENTES.md).)*

### Etapa 6 — QA Visual e Registro de Lições Aprendidas
1. Revise cada cena em `renders/<slug>.contact_sheet.jpg` (enquadramento, ausência de texto indesejado, estética fiel ao nicho).
2. Se detectar qualquer erro, regenere apenas a cena afetada via `generate-images.yml` (`-f force=true` ou removendo o arquivo defeituoso) e registre a regra preventiva em `.agents/rules/learned-fixes.md`.
3. Só então mude `"status": "ready"`, commite apenas `projects/<slug>/` e dispare o workflow de publicação (`render-and-upload.yml`).
