---
name: produtor-shorts-autonomo
description: Produz um YouTube Short ou Vídeo Longo de ponta a ponta SEM interação humana - pesquisa tendências/referências, gera roteiro e project.json com áudio/motion, reaproveita/gera imagens, valida com Contact Sheet e publica/agenda via GitHub Actions.
skills: [youtube-trend-hunter, analyze-viral-video, shorts-from-screenshot, shot-plan, ganchos-shorts, viral-hooks-engine, ctas-shorts, local-shorts-render, vox-explainer, papercraft, one-take, ai-clipping]
---

# Produtor de Shorts Autônomo

Modo 100% autônomo (`shot-plan/references/generation-approval.md`): **nunca pare para perguntar ao usuário**; registre decisões em `projects/<slug>/decisions.md`.

## Entrada
- `NICHO` (ex.: `roblox`, `curiosidade`, `longo`) e, opcionalmente, URL/print de referência.
- `QUANTIDADE` (**padrão de lote diário = sempre 5 vídeos/dia** no limite da cota GCP gratuita, balanceando os 2 canais para nunca faltar vídeo na fila; `1` apenas quando pedido um único tema; `3` para **1 referência → 3 ângulos**).

## Economia de Contexto (Antigravity)
- Nunca leia `_arquivo/`, `projects/*/assets/` ou todos os `projects/*/project.json`. Use `scripts/research_shorts.py --json`, `scripts/asset_library.py search-local` e leia apenas a trilha ativa em `references/<trilha>/spec.md`.
- Carregue somente as 1–3 skills realmente necessárias à etapa atual (via `.agents/skills-catalog.json`).

## Protocolo (em ordem)

0. **Regras aprendidas (obrigatório):** leia `.agents/rules/learned-fixes.md` para evitar erros já corrigidos.
1. **Referência & Tendências (obrigatório):**
   - Consulte `references/catalog.json` + `references/<trilha>/spec.md` (`roblox-shorts`, `roblox-longos`, `curiosidades-shorts` ou `curiosidades-longos`).
   - Rode `python3 scripts/research_shorts.py --query "<NICHO>" --days 14 --json` (fallback web se bloqueado).
   - Com URL/`.mp4` de referência: `python3 scripts/analyze_video.py --url "<URL>" --extract-frames tmp/ref_frames --write-spec projects/<slug>/reference_spec.md`.
   - Registre `## Pesquisa de tendências` (mín. 3 vídeos recentes + padrão viral escolhido) em `projects/<slug>/decisions.md`. Evite temas já existentes em `projects/`.
2. **Gancho Retenção v2 & Loop/CTA:** `viral-hooks-engine` + `ganchos-shorts` (Cena 1 em **≤ 8–9 palavras / `0–2.5s`**, `"motion": "snap_zoom"`, `"hook_sfx"` em `0.0s`; no Canal 1 priorizar apelo duplo **Mães 25–44 + Crianças**: família, proteção, injustiça, confissão em 1ª pessoa ou humor concreto) + `ctas-shorts` (**Loop Sem Costura** ou corte seco + comentário fixado).
3. **Roteiro & `project.json` (`shot-plan`):** crie `projects/<slug>/project.json` (`status: "draft"`, `channel`: `"roblox"` ou `"curiosidades"`, caminhos com `/`, `aspect`: `"9:16"` ou `"16:9"`):
   - **Ritmo Retenção v2 & Teto de imagens:**
     - **Canal 1 (`channel: "roblox"` — Shorts `9:16`):** **8 cenas rápidas (`28–36 s` total, `voice_rate: "+12%"`, `trim_silence: true`, `auto_punch_in: true`)**, `"motion": "snap_zoom"` na Cena 1, `animate: true` em 3 cenas intercaladas (`1, 4, 7`).
     - **Canal 1 (`channel: "roblox"` — Domingo Longo `16:9`, 8–10 min):** reaproveite assets de Shorts Roblox publicados + até 12 imagens novas (`animate: true` em no máx. 6 cenas).
     - **Canal 2 (`channel: "curiosidades"` — Shorts `9:16`):** **10–12 cenas ultra-curtas (`2.8–3.5 s` cada, `32–42 s` total, `voice_rate: "+12%"`, `trim_silence: true`, `auto_punch_in: true`)** em 1 única micro-história ou cenário *"E se..."* (nunca lista genérica), `"motion": "snap_zoom"` na Cena 1, quebra de padrão aos `12–15s`, `animate: true` em até 3 cenas-chave (`1, 5, 8`) e loop sem costura no final.
     - **Canal 2 (`channel: "curiosidades"` — Domingo Doc Longo `16:9`, 8–12 min):** siga `references/curiosidades-longos/spec.md` (18–24 cenas em 4–6 capítulos com progressão de escala, reaproveitando assets cinematográficos compatíveis + até 12 imagens novas).
   - **Separação visual e editorial obrigatória dos 2 canais:**
     - **Canal 1 (`roblox-*` / `especial-*` / `longo-roblox-*`):** sempre `3D blocky Roblox game aesthetic` — **PROIBIDO** `papercraft`; `voice_pitch: "+6Hz"`, `category_id: "20"`, `#roblox #shorts` nos metadados, `contains_synthetic_media: false`, `YOUTUBE_TOKEN`.
     - **Canal 2 (`curiosidade-*` / `longo-*` não-Roblox):** sempre **Cinematográfico Fotorrealista / Sombrio (Documentário)** — **PROIBIDO** `papercraft` e **PROIBIDO** `#roblox`/`roblox` no título, descrição, tags ou prompt; `voice_pitch: "-2Hz"` (ou `"+0Hz"` documental), `category_id: "27"` (Educação) ou `"24"` (Entretenimento), `contains_synthetic_media: true`, `YOUTUBE_TOKEN_CURIOSIDADES` (no Facebook, vídeos novos compartilham automaticamente a Página principal `FB_PAGE_ID`/`FB_PAGE_ACCESS_TOKEN` quando `FB_PAGE_ID_CURIOSIDADES` não estiver definido).
   - **Motion & Áudio compartilhado (pacote gratuito já no repo):**
     - `caption_style: "word_highlight"`, `caption_preset` (`roblox` | `cinematic` | `vox`).
     - `transition`: `"smoothleft"` (Roblox) ou `"fadeblack"` (Curiosidade `9:16`/`16:9`) ou `"fade"` (Longo Roblox), `transition_duration: 0.22`.
     - `hook_sfx`: `"assets/sfx/impacto_seco.mp3"` (Canal 1 Roblox `9:16`) ou `"assets/sfx/sub_drop_revelacao.mp3"` (Canal 2 Curiosidades `9:16`).
     - `bgm`: `"assets/bgm/roblox_tensao_loop.mp3"` (Roblox Short), `"assets/bgm/especial_longo_ambiente.mp3"` (Roblox Longo), `"assets/bgm/curiosidade_cinematic_loop.mp3"` (Curiosidade Short) ou `"assets/bgm/curiosidade_longo_doc_loop.mp3"` (Curiosidade Longo `16:9`).
     - `transition_sfx`: `"assets/sfx/whoosh_suave.mp3"` (Roblox Short), `"assets/sfx/impacto_seco.mp3"` (Roblox Longo) ou `"assets/sfx/swoosh_cinematico.mp3"` / `"assets/sfx/sub_drop_revelacao.mp3"` (Curiosidades).
   - **Regra fixa de narração e COPPA:** `made_for_kids: false`, **nunca** falando `"Roblox"` em `narration`. Comece **sempre** com `"status": "draft"`.
4. **Biblioteca & Geração de Imagens via GitHub Actions (antes de renderizar):**
   - Consulte `python3 scripts/asset_library.py search-local --query "<tema>" --style <roblox|cinematic>` (ou `search-archive` no Archive.org) para reaproveitar assets compatíveis.
   - Commite `projects/<slug>/project.json` em `"status": "draft"`, faça `git push` na branch de feature e dispare `.github/workflows/generate-images.yml` (**sequencialmente, 1 projeto por vez** devido a `concurrency: group: image-gen`):
     ```bash
     gh workflow run generate-images.yml --ref <branch> \
       -f project_path=projects/<slug>/project.json \
       -f provider=auto \
       -f mark_ready=false
     ```
     (Use `-f force=true` para sobrescrever imagens já existentes defeituosas; depois faça `git pull --rebase`.) Assunto centralizado, sem texto/marca d'água, mesma identidade visual em todas as cenas. Só rode `scripts/generate_images.py` localmente se `CLOUDFLARE_API_TOKEN` ou `NVIDIA_API_KEY` estiver explicitamente presente no ambiente.
5. **Validação, Render & QA Visual (Contact Sheet — obrigatório antes de `ready`):**
   ```bash
   python3 scripts/render_short.py --project projects/<slug>/project.json --aspect <9:16|16:9> --validate-only --strict
   python3 scripts/render_short.py --project projects/<slug>/project.json --aspect <9:16|16:9> --output renders/<slug>.mp4 --strict
   ```
   Inspecione `renders/<slug>.contact_sheet.jpg` (`shot-plan/references/review-and-delivery.md`). Se alguma cena falhar (texto indesejado, enquadramento, estética errada ou baixa resolução), regenere só ela via `generate-images.yml`, re-renderize e salve a regra em `.agents/rules/learned-fixes.md`. Short > 58 s: corte narração e re-renderize (máx. 2 tentativas). Só marque `"status": "ready"` após aprovar o `.contact_sheet.jpg`.
6. **Fila & Agendamento Obrigatório Isolado por Canal (GitHub Actions):**
   - Mude `status` para `"ready"`, commite apenas `projects/<slug>/` e faça push.
   - Consulte `python3 scripts/next_slot.py --aspect <9:16|16:9> --channel <roblox|curiosidades> --count 2 --json` para confirmar slots livres (inclusive em PRs abertos).
   - Dispare `.github/workflows/render-and-upload.yml` via `gh workflow run` **sequencialmente (1 vídeo por vez; aguarde concluir antes do próximo)** com `upload=true`, `privacy=public`, `animate=true` e `channel=roblox|curiosidades`:
     - **Sempre agendado por padrão (`publish_now=false`):** omita `publish_at` (o workflow resolve o próximo slot livre do canal via `scripts/next_slot.py`) ou passe o slot retornado:
       - Canal 1 (`roblox`): Seg–Sáb `15:17:00Z`/`21:17:00Z`; Domingo `13:17:00Z`.
       - Canal 2 (`curiosidades`): Seg–Sáb `15:37:00Z`/`21:37:00Z` (migrações legadas em `--max-per-day 1`, 1/dia às `15:37:00Z`); Domingo `13:37:00Z` (`16:9`).
     - **Publicação imediata (`publish_now=true`)** SOMENTE se o usuário pedir explicitamente para postar na hora.
7. **Backup no Google Drive & Limpeza do GitHub Actions (obrigatório — os 2 canais):**
   - O GitHub Free inclui apenas `0.5 GB/mês` de armazenamento no Actions (o workflow `render-and-upload.yml` usa `retention-days: 1` como rede de segurança).
   - Após cada lote/execução de `render-and-upload.yml`, rode:
     ```bash
     python3 scripts/archive_actions_artifacts.py --delete
     ```
     O script baixa cada artifact ativo, envia para o Google Drive em `YouTube /github-actions-backup/{roblox|curiosidades}` (`backup`: `1VojPzuGtaRq6lhzWUoxFzAqYh6bf1mYq`, `roblox`: `1meJDAVYLmEmRCt-LBGLXvbP9dWWRIxCv`, `curiosidades`: `1LT2TohUxsde6oa3FFyrsQa5aBFiyiRcv`), valida a existência e o tamanho exato em bytes no Drive, **só então** deleta o artifact do GitHub Actions e sobe o `manifest-*.json`.
   - Confirme `total_count == 0` (ou apenas runs em andamento): `gh api repos/douglaspsadm/viral-shorts-studio/actions/artifacts --jq '.total_count'`.
8. **Relatório enxuto:** canal (`roblox` ou `curiosidades`), slug, título, duração, gancho, horários agendados (ou postado na hora se explícito) e resumo da limpeza do Actions / backup no Drive.

## Proibido
- Rodar `upload_youtube.py`/`upload_facebook.py` com credenciais locais ou ler `credentials/`/`.env`.
- Rodar `scripts/generate_images.py` localmente sem `CLOUDFLARE_API_TOKEN`/`NVIDIA_API_KEY` (não cair no AI Horde anônimo `320×576`).
- Marcar `"status": "ready"` (ou usar `mark_ready=true`) antes de renderizar com `--strict` e inspecionar `.contact_sheet.jpg`.
- Deletar artifacts do GitHub Actions sem antes confirmar upload e tamanho exato em bytes no Google Drive (`scripts/archive_actions_artifacts.py --delete`).
- Falar `"Roblox"` na `narration`; usar `papercraft` em projetos novos; colocar `#roblox` ou `category_id: "20"` em `curiosidade-*`; criar `project.json` sem `## Pesquisa de tendências`.
- Reproduzir vídeo de terceiros, afirmar fato sem fonte ou criar variações mínimas do mesmo roteiro.
