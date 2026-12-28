# Arquitetura — Viral Shorts Studio

## 1. Visão Geral

O **Viral Shorts Studio** é uma linha de produção **100% local, open-source (MIT) e gratuita** que transforma tendências reais do YouTube em vídeos prontos (`9:16` Shorts/Reels e `16:9` Vídeos Longos) para **2 canais independentes**, sem depender de APIs pagas nem créditos proprietários.

```mermaid
flowchart TB
    subgraph Pesquisa["1. Pesquisa & Referência"]
        R1["scripts/research_shorts.py"]
        R2["scripts/analyze_video.py"]
        R3["references/catalog.json + */spec.md"]
    end

    subgraph Criacao["2. Orquestração & Prompts"]
        C1["AGENTS.md + .agents/rules/learned-fixes.md"]
        C2["3 Agentes (.agents/agents/) + 14 Skills (.agents/skills/)"]
        C3["Estúdio Web (server.ts + React src/*)"]
        C4["projects/<slug>/project.json (draft) + decisions.md"]
    end

    subgraph Assets["3. Assets & Geração Gratuita"]
        A1["scripts/asset_library.py (Local + Archive.org)"]
        A2[".github/workflows/generate-images.yml\nCloudflare -> NVIDIA NIM -> HF -> AI Horde"]
        A3["assets/bgm/ (5) + assets/sfx/ (6)"]
    end

    subgraph RenderQA["4. Render & QA Visual"]
        Q1["scripts/animate_scenes.py (HF ZeroGPU + fallback Ken Burns)"]
        Q2["scripts/render_short.py --strict\n(edge-tts + FFmpeg + .ass word_highlight)"]
        Q3[".contact_sheet.jpg -> revisão visual -> status: ready"]
    end

    subgraph Publicacao["5. Agendamento, Upload & Backup"]
        P1["scripts/next_slot.py (multi-branch ±2h por canal)"]
        P2[".github/workflows/render-and-upload.yml"]
        P3["upload_youtube.py + upload_facebook.py"]
        P4["scripts/archive_actions_artifacts.py -> Google Drive"]
    end

    Pesquisa --> Criacao --> Assets --> RenderQA --> Publicacao
```

---

## 2. Arquitetura de 2 Canais Independentes

Para evitar mistura de públicos, algoritmos e identidades visuais, o pipeline impõe separação rígida validada em código (`scripts/render_short.py` e `tests/validate.test.mjs`):

| Dimensão | Canal 1 (`channel: "roblox"`) | Canal 2 (`channel: "curiosidades"`) |
| :--- | :--- | :--- |
| **Prefixos de projeto** | `roblox-*` (`9:16`), `especial-*` / `longo-roblox-*` (`16:9`) | `curiosidade-*` (`9:16`), `longo-*` não-Roblox (`16:9`) |
| **Estética obrigatória** | `3D blocky Roblox game aesthetic` *(proibido papercraft)* | **Cinematográfico Fotorrealista / Sombrio** *(proibido papercraft e `#roblox`)* |
| **Estrutura (`9:16`)** | 6 cenas (`38–52 s`), conflito + justiça poética | 10–12 cenas curtas (`3.5–4.5 s`, `45–55 s`), 1 micro-história ou *"E se..."* |
| **Voz & Legenda** | `pt-BR-AntonioNeural`, `+6Hz`, preset `roblox` | `pt-BR-AntonioNeural`, `-2Hz` (ou `+0Hz`), preset `cinematic` |
| **Transição & Áudio** | `smoothleft` / `fade`, `roblox_tensao_loop.mp3`, `whoosh_suave.mp3` | `fadeblack`, `curiosidade_cinematic_loop.mp3`, `swoosh_cinematico.mp3` |
| **Metadados YouTube** | `category_id: "20"`, `contains_synthetic_media: false` | `category_id: "27"`/`"24"`, `contains_synthetic_media: true` |
| **Secrets YouTube** | `YOUTUBE_TOKEN` | `YOUTUBE_TOKEN_CURIOSIDADES` |
| **Secrets Facebook** | `FB_PAGE_ID` / `FB_PAGE_ACCESS_TOKEN` | `FB_PAGE_*_CURIOSIDADES` ou fallback automático para a Página principal |
| **Slots padrão (BRT)** | Seg–Sáb `12h17` / `18h17`; Dom `10h17` (`16:9`) | Seg–Sáb `12h37` / `18h37`; Dom `10h37` (`16:9`) |

---

## 3. Estúdio Web Local (`server.ts`, `server-lib.ts`, `src/*`)

O repositório inclui uma interface web completa em **Express + Vite + React + Tailwind** (`npm run dev`, porta `3000`) com 6 abas:
1. **Projetos:** criação guiada em modal 2×2 (os 4 formatos dos 2 canais), edição de `project.json` e status da fila.
2. **Assets:** navegador da biblioteca local (`assets/library/catalog.json`) + busca no **Archive.org**, com filtro por estilo (`roblox`, `cinematic`, `papercraft`).
3. **Referências:** visualização das 4 trilhas × 3 vídeos reais PT-BR (`references/catalog.json`) e fluxo **1 → 3 Ângulos**.
4. **Agenda:** consulta aos próximos slots livres de cada canal via `next_slot.py`.
5. **Validador:** execução de checagens `--strict` e auditoria editorial dos projetos.
6. **Skills e Agentes:** inspeção do catálogo `.agents/skills-catalog.json` e dos 3 agentes.

---

## 4. Pipeline de Scripts (`scripts/`)

| Script | Responsabilidade |
| :--- | :--- |
| [`scripts/research_shorts.py`](../scripts/research_shorts.py) | Busca Shorts recentes em alta no YouTube por query/período e retorna JSON estruturado. |
| [`scripts/analyze_video.py`](../scripts/analyze_video.py) | Analisa vídeo de referência (URL/`.mp4`), extrai keyframes/paleta e gera `spec.md` (`--write-spec`). |
| [`scripts/asset_library.py`](../scripts/asset_library.py) | Indexa assets verificados em `assets/library/catalog.json` (`index`), busca local (`search-local`) e busca mídia pública no Archive.org (`search-archive`). |
| [`scripts/generate_images.py`](../scripts/generate_images.py) | Gera imagens faltantes em cascata gratuita (**Cloudflare Workers AI → NVIDIA NIM → HF Spaces → AI Horde**), com retry `3030` isolado por estética de canal e bloqueio contra fallback anônimo de baixa resolução. |
| [`scripts/generate_audio_assets.py`](../scripts/generate_audio_assets.py) | Gera/regenera o pacote royalty-free de áudio compartilhado (`assets/bgm/` com 5 loops e `assets/sfx/` com 6 efeitos). |
| [`scripts/animate_scenes.py`](../scripts/animate_scenes.py) | Anima cenas marcadas com `"animate": true` via HF ZeroGPU (Wan 2.2), resolvendo caminhos compartilhados a partir de `REPO_ROOT` e fazendo fallback seguro sem quebrar o pipeline. |
| [`scripts/render_short.py`](../scripts/render_short.py) | Motor principal de render: gera áudio `edge-tts`, aplica Ken Burns / clipes animados, transições `xfade`, BGM + SFX normalizados, legendas `.ass` `word_highlight`, validação editorial `--strict` e `.contact_sheet.jpg`. |
| [`scripts/next_slot.py`](../scripts/next_slot.py) | Calcula o próximo horário livre do canal (`:17` vs `:37`, `9:16` vs `16:9`), varrendo tanto `projects/` local quanto branches remotas (`refs/remotes/origin/*`) para evitar colisões `±2h`. |
| [`scripts/upload_youtube.py`](../scripts/upload_youtube.py) | Faz autenticação OAuth (`--auth-only --channel`), upload agendado/imediato via YouTube Data API v3 (`--dry-run` suportado) e grava `upload.json` com `returned_publish_at`. |
| [`scripts/upload_facebook.py`](../scripts/upload_facebook.py) | Publica ou agenda Reels (`9:16`) e Vídeos (`16:9`) via Facebook Graph API e grava `facebook_upload.json`. |
| [`scripts/archive_actions_artifacts.py`](../scripts/archive_actions_artifacts.py) | Arquiva artifacts do GitHub Actions no Google Drive (`YouTube /github-actions-backup/{roblox|curiosidades}`), confirma tamanho exato em bytes e remove do Actions (`--delete`). |
| [`scripts/governance/check-all.mjs`](../scripts/governance/check-all.mjs) | Executa checagens determinísticas de governança: arquivos obrigatórios, sincronia das 14 skills, integridade do `HANDOFF.md` e varredura de segredos. |
| [`rodar.py`](../rodar.py) | Utilitário opcional para consolidar o texto do repositório em um único arquivo **sem credenciais** (com mascaramento automático de segredos). |

---

## 5. Workflows do GitHub Actions (`.github/workflows/`)

| Workflow | Gatilho | O que faz |
| :--- | :--- | :--- |
| [`generate-images.yml`](../.github/workflows/generate-images.yml) | Manual (`workflow_dispatch`) | Gera imagens de 1 projeto por vez (`concurrency: image-gen`) usando Cloudflare/NVIDIA Secrets e commita em `projects/<slug>/assets/` mantendo `status: "draft"` (`mark_ready=false` por padrão) até o QA visual. |
| [`render-and-upload.yml`](../.github/workflows/render-and-upload.yml) | Crons diários isolados por canal, `workflow_dispatch` ou `push` em `project.json` | Anima cenas-chave (com fallback Ken Burns), renderiza com `--strict`, salva artifact (retenção 1 dia), resolve slot via `next_slot.py`, agenda no YouTube + Facebook e commita `upload.json`/`facebook_upload.json` na branch. |
| [`governance-checks.yml`](../.github/workflows/governance-checks.yml) | `push` / `pull_request` | Executa `node scripts/governance/check-all.mjs` e garante higiene de segredos e integridade de governança. |

---

## 6. Prompts, Agentes, Skills e QA

- **Catálogo detalhado de prompts, agentes, skills e templates:** consulte [`docs/PROMPTS-E-AGENTES.md`](PROMPTS-E-AGENTES.md).
- **Processo de referência e multiplicação `1 → 3`:** consulte [`references/README.md`](../references/README.md).
- **Testes automatizados:** `npm run test:repo` executa 26 testes em [`tests/validate.test.mjs`](../tests/validate.test.mjs) cobrindo skills, links, separação de canais, `render_short.py --strict`, `generate_images.py`, `next_slot.py` e `--dry-run` de YouTube/Facebook.
