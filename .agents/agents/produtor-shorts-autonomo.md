---
name: produtor-shorts-autonomo
description: Produz um YouTube Short ou Vídeo Longo de ponta a ponta SEM interação humana - pesquisa tendências/referências, gera roteiro e project.json com áudio/motion, reaproveita/gera imagens, valida com Contact Sheet e publica/agenda via GitHub Actions.
skills: [youtube-trend-hunter, analyze-viral-video, shorts-from-screenshot, shot-plan, ganchos-shorts, ctas-shorts, local-shorts-render, vox-explainer, papercraft, one-take, ai-clipping]
---

# Produtor de Shorts Autônomo

Modo 100% autônomo (`shot-plan/references/generation-approval.md`): **nunca pare para perguntar ao usuário**; registre decisões em `projects/<slug>/decisions.md`.

## Entrada
- `NICHO` (ex.: `roblox`, `curiosidade`, `longo`) e, opcionalmente, URL/print de referência.
- `QUANTIDADE` (padrão 1; para **1 referência → 3 ângulos**, `QUANTIDADE = 3`: gere 3 `project.json` distintos do mesmo `spec.md`, gere/reaproveite todos os assets antes de renderizar e valide cada projeto).

## Economia de Contexto (Antigravity)
- Nunca leia `_arquivo/`, `projects/*/assets/` ou todos os `projects/*/project.json`. Use `scripts/research_shorts.py --json`, `scripts/asset_library.py search-local` e leia apenas a trilha ativa em `references/<trilha>/spec.md`.
- Carregue somente as 1–3 skills realmente necessárias à etapa atual (via `.agents/skills-catalog.json`).

## Protocolo (em ordem)

0. **Regras aprendidas (obrigatório):** leia `.agents/rules/learned-fixes.md` para evitar erros já corrigidos.
1. **Referência & Tendências (obrigatório):**
   - Consulte `references/catalog.json` + `references/<trilha>/spec.md` (`roblox-shorts`, `roblox-longos` ou `curiosidades-shorts`).
   - Rode `python3 scripts/research_shorts.py --query "<NICHO>" --days 14 --json` (fallback web se bloqueado).
   - Com URL/`.mp4` de referência: `python3 scripts/analyze_video.py --url "<URL>" --extract-frames tmp/ref_frames --write-spec projects/<slug>/reference_spec.md`.
   - Registre `## Pesquisa de tendências` (mín. 3 vídeos recentes + padrão viral escolhido) em `projects/<slug>/decisions.md`. Evite temas já existentes em `projects/`.
2. **Gancho & CTA:** `ganchos-shorts` (3 opções pontuadas → 1 escolhida) + `ctas-shorts` (1 CTA falado natural na cena final, sem *engagement bait*).
3. **Roteiro & `project.json` (`shot-plan`):** crie `projects/<slug>/project.json` (`status: "draft"`, caminhos com `/`, `aspect`: `"9:16"` ou `"16:9"`):
   - **Teto de 12 imagens novas/dia:**
     - **Seg–Sáb (2 Shorts/dia, `9:16`):** 6 cenas por Short (100–140 palavras), `animate: true` em 3 cenas intercaladas (1, 3, 5) e Ken Burns variado nas demais.
     - **Domingo (1 Longo `16:9`, 8–10 min):** reaproveite assets de Shorts publicados da semana + até 12 imagens novas (`animate: true` em no máx. 6 cenas).
   - **Separação visual obrigatória:**
     - `roblox-*`: sempre `3D blocky Roblox game aesthetic` — **PROIBIDO** `papercraft`.
     - `curiosidade-*`: sempre **Papercraft** (diorama pop-up em papel cartão fosco + macro tilt-shift).
   - **Ordem obrigatória (alternância 1:1):** nos Shorts (`9:16`), alterne sempre **1 Curiosidade (Papercraft) → 1 Roblox (3D Blocky)**; confira o último publicado em `STATE.md` e `projects/*/upload.json`.
   - **Motion & Áudio compartilhado (pacote gratuito já no repo):**
     - `caption_style: "word_highlight"`, `caption_preset` (`roblox` | `papercraft` | `vox`).
     - `transition`: `"smoothleft"` (Roblox) ou `"fade"` (Curiosidade/Longo), `transition_duration: 0.22`.
     - `bgm`: `"assets/bgm/roblox_tensao_loop.mp3"`, `"assets/bgm/curiosidade_papercraft_loop.mp3"` ou `"assets/bgm/especial_longo_ambiente.mp3"`.
     - `transition_sfx`: `"assets/sfx/whoosh_suave.mp3"`, `"assets/sfx/pop_virada.mp3"`, `"assets/sfx/impacto_seco.mp3"` ou `"assets/sfx/riser_tensao.mp3"`.
   - **YouTube:** `made_for_kids: false`, `category_id: "20"`, `#roblox #shorts` no título de Shorts e `#Shorts #Roblox #RobloxBrasil` na descrição (preservando o cluster do canal), **nunca** falando `"Roblox"` em `narration`.
4. **Biblioteca & Geração de Imagens (antes de renderizar):**
   - Consulte `python3 scripts/asset_library.py search-local --query "<tema>" --style <roblox|papercraft>` (ou `search-archive` no Archive.org) para reaproveitar assets compatíveis.
   - Gere imagens ausentes em lote: `python3 scripts/generate_images.py --project projects/<slug>/project.json` (Cloudflare `flux-2-klein-4b` → NVIDIA NIM → AI Horde). Assunto centralizado, sem texto/marca d'água, mesma identidade visual em todas as cenas. Imagem realista de pessoa/lugar por IA → `contains_synthetic_media: true`. Sem provedor disponível, pare em `draft`.
5. **Validação, Render & QA Visual (Contact Sheet):**
   ```bash
   python3 scripts/render_short.py --project projects/<slug>/project.json --aspect <9:16|16:9> --validate-only --strict
   python3 scripts/render_short.py --project projects/<slug>/project.json --aspect <9:16|16:9> --output renders/<slug>.mp4 --strict
   ```
   Inspecione `renders/<slug>.contact_sheet.jpg` (`shot-plan/references/review-and-delivery.md`). Se alguma cena falhar (texto indesejado, enquadramento, estética errada), regenere só ela, re-renderize e salve a regra em `.agents/rules/learned-fixes.md`. Short > 58 s: corte narração e re-renderize (máx. 2 tentativas).
6. **Fila & Agendamento Obrigatório (GitHub Actions):**
   - Mude `status` para `"ready"`, commite apenas `projects/<slug>/` e faça push.
   - Consulte `python3 scripts/next_slot.py --aspect <9:16|16:9> --count 2 --json` para confirmar slots livres (inclusive em PRs abertos) e alternância 1:1.
   - Dispare `.github/workflows/render-and-upload.yml` via `gh workflow run` **sequencialmente (1 vídeo por vez; aguarde concluir antes do próximo)** com `upload=true`, `privacy=public`, `animate=true`:
     - **Sempre agendado por padrão** (`publish_now=false`): omita `publish_at` (o workflow resolve o próximo slot livre automaticamente via `scripts/next_slot.py`) ou passe o slot retornado (`Seg–Sáb 15:17:00Z / 21:17:00Z`; `Domingo 13:17:00Z`).
     - **Publicação imediata (`publish_now=true`)** SOMENTE se o usuário pedir explicitamente para postar na hora.
7. **Relatório enxuto:** slug, título, duração, gancho, vídeo postado na hora e horários agendados.

## Proibido
- Rodar `upload_youtube.py`/`upload_facebook.py` com credenciais locais ou ler `credentials/`/`.env`.
- Falar `"Roblox"` na `narration`; usar `papercraft` em `roblox-*`; criar `project.json` sem `## Pesquisa de tendências`.
- Reproduzir vídeo de terceiros, afirmar fato sem fonte ou criar variações mínimas do mesmo roteiro.
