# Viral Shorts Studio

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](requirements.txt)
[![Node.js 20+](https://img.shields.io/badge/Node.js-20%2B-339933.svg)](package.json)
[![FFmpeg](https://img.shields.io/badge/FFmpeg-Local%20Render-orange.svg)](scripts/render_short.py)
[![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-Auto%20Publish-2088FF.svg)](.github/workflows/render-and-upload.yml)

Fábrica **100% local, open-source e gratuita** de **YouTube Shorts (`9:16`)**, **Facebook Reels** e **Vídeos Longos (`16:9`)** narrados em PT-BR — com **Estúdio Web local**, **3 agentes autônomos**, **15 skills modulares**, geração de imagens em cascata gratuita, narração neural (`edge-tts`), legendas dinâmicas palavra-a-palavra, QA visual por Contact Sheet e agendamento automático via GitHub Actions.

---

## Como funciona (Fluxo Completo)

```mermaid
flowchart LR
    A["1. Tendências & Referências\nresearch_shorts.py + references/*/spec.md"] --> B["2. Roteiro & Prompts\nAgentes + Skills -> project.json (draft)"]
    B --> C["3. Imagens Gratuitas\nasset_library.py / generate-images.yml\n(Cloudflare -> NVIDIA -> HF -> AI Horde)"]
    C --> D["4. Render Local & QA Visual\nrender_short.py --strict\n(.mp4 + .contact_sheet.jpg)"]
    D --> E["5. Agendamento Isolado\nstatus: ready + next_slot.py\nrender-and-upload.yml"]
    E --> F["6. Publicação & Backup\nYouTube + Facebook Reels\n+ Google Drive Backup"]
```

---

## Principais Recursos

- **2 Canais Independentes (zero mistura de público ou estética):**
  - **Canal 1 (`channel: "roblox"`):** histórias narradas em `3D Blocky Roblox` (`9:16` Shorts + `16:9` Especiais de Domingo), `caption_preset: "roblox"`, voz `+6Hz`, `category_id: "20"`.
  - **Canal 2 (`channel: "curiosidades"`):** micro-documentários e simulações *"E se..."* em estilo **Cinematográfico Fotorrealista / Sombrio** (`9:16` em 10–12 cenas curtas + `16:9` documentários em capítulos), `caption_preset: "cinematic"`, voz `-2Hz`, `category_id: "27"`/`"24"`.
- **Estúdio Web Local (`http://localhost:3000`):** interface React + Vite + Express (`server.ts`, `src/*`) com 6 abas: **Projetos**, **Assets**, **Referências** (`1 → 3 Ângulos`), **Agenda**, **Validador** e **Skills e Agentes**.
- **Geração de Imagens 100% Gratuita:** busca primeiro na biblioteca local (`scripts/asset_library.py`) e no Archive.org; para cenas novas, roda `.github/workflows/generate-images.yml` com fallback automático **Cloudflare Workers AI (`flux-2-klein-4b`) → NVIDIA NIM → HF Spaces → AI Horde**.
- **Render Profissional com FFmpeg + `edge-tts`:**
  - Narração neural PT-BR (`pt-BR-AntonioNeural`, `FranciscaNeural` etc.), normalização de volume, trilhas BGM e efeitos SFX royalty-free já incluídos em `assets/`.
  - Animação opcional de cenas-chave via Hugging Face ZeroGPU (`scripts/animate_scenes.py`) com fallback automático para **Ken Burns** suave + transições (`smoothleft`, `fadeblack`, `fade`).
  - Legendas `.ass` queimadas no vídeo no modo `word_highlight` (destaque palavra por palavra).
  - Geração automática de `.contact_sheet.jpg` para revisão visual obrigatória antes de publicar.
- **Agendamento Inteligente & Multi-Plataforma:** `scripts/next_slot.py` evita colisões entre branches/PRs e agenda automaticamente no **YouTube** (`scripts/upload_youtube.py`) e no **Facebook Reels / Vídeo** (`scripts/upload_facebook.py`).
- **Backup Automático no Google Drive:** `scripts/archive_actions_artifacts.py --delete` salva os `.mp4` renderizados no Drive, valida tamanho exato em bytes e limpa os artifacts do GitHub Actions.

---

## Instalação Rápida (Quickstart)

### 1. Pré-requisitos
- **Python 3.10+**
- **FFmpeg** no `PATH`:
  - Linux / Ubuntu: `sudo apt-get install -y ffmpeg`
  - Windows: `winget install --id Gyan.FFmpeg -e`
  - macOS: `brew install ffmpeg`
- **Node.js 20+** (para o Estúdio Web e suíte de testes)

### 2. Clonar e instalar dependências
```bash
git clone https://github.com/douglaspsadm/viral-shorts-studio.git
cd viral-shorts-studio

pip install -r requirements.txt
npm install
```

### 3. Testar o render local (sem precisar de chaves de API)
```bash
# Validar manifesto de exemplo
python3 scripts/render_short.py --project examples/exemplo-short-curiosidade/project.json --validate-only

# Renderizar preview local (gera .mp4 e .contact_sheet.jpg)
python3 scripts/render_short.py --project examples/exemplo-short-curiosidade/project.json --output renders/exemplo.mp4

# Simular metadados de upload (--dry-run, não envia nada)
python3 scripts/upload_youtube.py --project examples/exemplo-short-curiosidade/project.json --dry-run

# Rodar todos os testes e checagens de governança
npm run test:repo
node scripts/governance/check-all.mjs
```
> *Nota:* `examples/exemplo-short-curiosidade` não inclui imagens, portanto renderiza com fundo liso para teste rápido e falha com `--strict` de propósito.

### 4. Abrir o Estúdio Web local
```bash
npm run dev
# Acesse http://localhost:3000
```

---

## Como Produzir e Publicar um Vídeo

1. **Pesquisar tendências reais:**
   ```bash
   python3 scripts/research_shorts.py --query "curiosidades ciencia shorts" --days 14 --json
   ```
2. **Criar `projects/<slug>/project.json`** (com `"status": "draft"`, seguindo [`docs/PROMPTS-E-AGENTES.md`](docs/PROMPTS-E-AGENTES.md) ou pedindo ao agente `produtor-shorts-autonomo`).
3. **Reaproveitar ou gerar imagens:**
   ```bash
   # 1. Buscar ativos já validados na biblioteca local
   python3 scripts/asset_library.py search-local --query "espaco planeta" --style cinematic

   # 2. Gerar cenas ausentes via GitHub Actions (recomendado, usa Secrets gratuitos)
   gh workflow run generate-images.yml --ref <sua-branch> \
     -f project_path=projects/<slug>/project.json -f provider=auto -f mark_ready=false
   ```
4. **Renderizar localmente com `--strict` e fazer QA visual:**
   ```bash
   python3 scripts/render_short.py --project projects/<slug>/project.json --output renders/<slug>.mp4 --strict
   ```
   Abra `renders/<slug>.contact_sheet.jpg` e confira todas as cenas. Só depois mude `"status"` para `"ready"`.
5. **Agendar publicação automática via GitHub Actions:**
   ```bash
   # Ver próximos horários livres do canal
   python3 scripts/next_slot.py --aspect 9:16 --channel curiosidades --count 3 --json

   # Disparar render + animação + agendamento (YouTube + Facebook)
   gh workflow run render-and-upload.yml --ref <sua-branch> \
     -f project_path=projects/<slug>/project.json -f upload=true -f privacy=public -f animate=true -f channel=curiosidades
   ```

Para configurar suas contas do **YouTube**, **Facebook**, **Cloudflare**, **NVIDIA** e **GitHub Secrets** do zero, siga o [`docs/GUIA-PASSO-A-PASSO.md`](docs/GUIA-PASSO-A-PASSO.md).

---

## Mapa do Repositório

| Caminho | O que contém |
| :--- | :--- |
| [`docs/GUIA-PASSO-A-PASSO.md`](docs/GUIA-PASSO-A-PASSO.md) | Setup completo: Google Cloud OAuth, 2º canal, GitHub Secrets, Cloudflare, NVIDIA NIM e limites gratuitos |
| [`docs/ARQUITETURA-SHORTS-VIRAIS.md`](docs/ARQUITETURA-SHORTS-VIRAIS.md) | Arquitetura técnica completa (2 canais, Estúdio Web, scripts, áudio, motion e publicação) |
| [`docs/PROMPTS-E-AGENTES.md`](docs/PROMPTS-E-AGENTES.md) | **Mapa completo de Prompts, Agentes, Skills, Specs, `visual_prompt` e schema do `project.json`** |
| [`AGENTS.md`](AGENTS.md) | Regras operacionais fixas e roteamento rápido para agentes de IA |
| [`.agents/`](.agents/) | `agents/` (3 agentes), `skills/` (15 skills), `rules/` (regras vivas e `learned-fixes.md`) e `skills-catalog.json` |
| [`references/`](references/) | Processo oficial de referência (`4` trilhas × `3` vídeos reais PT-BR + `spec.md` + `catalog.json`) |
| [`scripts/`](scripts/) | Pipeline CLI em Python (`render_short.py`, `generate_images.py`, `animate_scenes.py`, `next_slot.py`, `upload_*.py`, `asset_library.py`, `research_shorts.py`, `analyze_video.py`, `archive_actions_artifacts.py`) e checagens de governança |
| [`assets/`](assets/) | Pacote gratuito de áudio compartilhado (`bgm/` e `sfx/`) e catálogo da biblioteca (`library/catalog.json`) |
| [`projects/`](projects/) | Projetos reais produzidos (`project.json`, `decisions.md`, `assets/`, `upload.json`, `facebook_upload.json`) |
| [`examples/`](examples/) | Projeto mínimo de exemplo para testar o render local sem chaves |
| [`server.ts`](server.ts) · [`src/`](src/) | Backend Express + Frontend React/Vite do Estúdio Web local |
| [`.github/workflows/`](.github/workflows/) | `generate-images.yml`, `render-and-upload.yml` e `governance-checks.yml` |
| [`tests/validate.test.mjs`](tests/validate.test.mjs) | Suíte com 26 testes automatizados de integridade editorial, render e workflows |

---

## Documentação e Governança

- **Começando do zero:** [`docs/GUIA-PASSO-A-PASSO.md`](docs/GUIA-PASSO-A-PASSO.md)
- **Entendendo os prompts, agentes e skills:** [`docs/PROMPTS-E-AGENTES.md`](docs/PROMPTS-E-AGENTES.md)
- **Arquitetura técnica:** [`docs/ARQUITETURA-SHORTS-VIRAIS.md`](docs/ARQUITETURA-SHORTS-VIRAIS.md)
- **Processo de referência e multiplicação `1 → 3`:** [`references/README.md`](references/README.md)
- **Como contribuir:** [`CONTRIBUTING.md`](CONTRIBUTING.md)
- **Segurança e higiene de segredos:** [`SECURITY.md`](SECURITY.md)

---

## Licença e Créditos de Terceiros

- **Código, scripts, interface web, documentação e prompts deste repositório:** [**MIT License**](LICENSE) — Copyright (c) 2026 Douglas Pereira da Silva (`douglaspsadm`).
- **Skills adaptadas sob licença MIT** (avisos originais preservados em [`THIRD_PARTY_LICENSES/`](THIRD_PARTY_LICENSES/)):
  - [`OPENART-SKILLS-MIT.txt`](THIRD_PARTY_LICENSES/OPENART-SKILLS-MIT.txt) — `OpenArt-AI/skills` (`shot-plan`, `ganchos-shorts`, `video-resize`)
  - [`AI-CLIPPING-MIT.txt`](THIRD_PARTY_LICENSES/AI-CLIPPING-MIT.txt) — `social-media-skills/ai-clipping-skill` (`ai-clipping`)
  - [`CTAS-SHORTS-MIT.txt`](THIRD_PARTY_LICENSES/CTAS-SHORTS-MIT.txt) — `vyralcontent/content-skills` (`ctas-shorts`)
  - [`PAPERCRAFT-MIT.txt`](THIRD_PARTY_LICENSES/PAPERCRAFT-MIT.txt) — `xikhar/papercraft` (`papercraft`, legado)
  - [`VOX-EXPLAINER-MIT.txt`](THIRD_PARTY_LICENSES/VOX-EXPLAINER-MIT.txt) — `Anil-matcha/vox-ai-motion-graphics-generator` (`vox-explainer`)
  - [`VIRAL-HOOKS-ENGINE-MIT.txt`](THIRD_PARTY_LICENSES/VIRAL-HOOKS-ENGINE-MIT.txt) — `rediumvex/ai-video-generator-claude` (`01-viral-hook`) + `kumard3/viral-hooks-skill` (`viral-hooks-engine`)
