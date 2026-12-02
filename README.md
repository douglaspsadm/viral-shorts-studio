# Viral Shorts Studio (Zero Créditos OpenArt)

Fábrica **100% local e gratuita** de **YouTube Shorts virais narrados**, construída separando e desacoplando o núcleo criativo de [`OpenArt-AI/skills`](https://github.com/OpenArt-AI/skills) (licença MIT) do servidor MCP pago da OpenArt.

> **Ideia central:** Você envia um **print (screenshot)** de um Short viral de referência → o agente disseca a mecânica viral (gancho dos primeiros 3 segundos, ritmo, retenção e estilo de legenda) → cria um roteiro narrado original em PT-BR + plano de cenas `9:16` → renderiza o vídeo **localmente com TTS neural gratuito + FFmpeg** → e sobe/agenda automaticamente no YouTube via **YouTube Data API v3**.

---

## Como Funciona o Fluxo (4 Etapas)

```mermaid
flowchart LR
    A["1. Print do Short Viral"] --> B["2. shorts-from-screenshot\n+ Skills Criativas (OpenArt desacopladas)"]
    B --> C["project.json\n(Roteiro + Hooks + Cenas 9:16)"]
    C --> D["3. scripts/render_short.py\n(edge-tts + FFmpeg + Legendas .ass)"]
    D --> E["output/short.mp4\n(1080x1920, 9:16)"]
    E --> F["4. scripts/upload_youtube.py\n(YouTube Data API v3 - OAuth 2.0)"]
```

---

## O Que Foi Separado da OpenArt (Zero Servidor Pago)

No repositório original `OpenArt-AI/skills`, todo o conhecimento criativo (ganchos, roteiro, direção de cena, variações de abertura, ritmo) estava preso ao servidor MCP `https://mcp.openart.ai/mcp` (que consome créditos pagos no Seedance 2.5).

Neste repositório:
- **Removemos `.mcp.json`** e toda chamada a ferramentas `openart_*`.
- **Preservamos 100% da inteligência criativa** das **11 skills** em `.agents/skills/` (respeitando a licença MIT em [`THIRD_PARTY_LICENSES/OPENART-SKILLS-MIT.txt`](THIRD_PARTY_LICENSES/OPENART-SKILLS-MIT.txt)).
- **Substituímos `openart-execution.md` por `local-execution.md`** apontando para nossa pipeline gratuita local.
- **Adicionamos 3 skills novas** criadas sob medida para o seu fluxo:
  1. `shorts-from-screenshot` — engenharia reversa de print → roteiro narrado + 3 hooks + `project.json`.
  2. `local-shorts-render` — renderização local `1080x1920` com `edge-tts` + `ffmpeg` + legendas `.ass`.
  3. `youtube-shorts-uploader` — metadados `#Shorts` + upload/agendamento automático via YouTube Data API v3.

Veja o catálogo completo e a arquitetura em [`docs/ARQUITETURA-SHORTS-VIRAIS.md`](docs/ARQUITETURA-SHORTS-VIRAIS.md).

---

## Instalação Rápida (Local e Gratuita)

### 1. Pré-requisitos
- **Python 3.10+**
- **FFmpeg** instalado no sistema (`sudo apt-get install -y ffmpeg` no Linux / `brew install ffmpeg` no macOS / `winget install Gyan.FFmpeg` no Windows)
- **Node.js 20+** (para rodar os testes de validação)

### 2. Instalar dependências Python gratuitas
```bash
pip install -r requirements.txt
```

### 3. Testar com o exemplo incluso
Validar o manifesto:
```bash
python3 scripts/render_short.py \
  --project examples/exemplo-short-curiosidade/project.json \
  --validate-only
```

Renderizar o Short narrado em PT-BR (`1080x1920`):
```bash
python3 scripts/render_short.py \
  --project examples/exemplo-short-curiosidade/project.json \
  --output output/exemplo-curiosidade.mp4
```

Simular o upload automático para o YouTube (`--dry-run` seguro):
```bash
python3 scripts/upload_youtube.py \
  --video output/exemplo-curiosidade.mp4 \
  --project examples/exemplo-short-curiosidade/project.json \
  --dry-run
```

### 4. Ativar o Upload Automático Real no YouTube
1. Acesse o [Google Cloud Console](https://console.cloud.google.com/), crie um projeto gratuito e ative a **YouTube Data API v3**.
2. Em **Credenciais**, crie um **ID do cliente OAuth 2.0 (App para computador / Desktop)** e baixe o arquivo JSON como `credentials/client_secret.json`.
3. Rode o upload (comece sempre com `--privacy private` para revisar antes de publicar, ou use `--publish-at` para agendar):
```bash
python3 scripts/upload_youtube.py \
  --video output/exemplo-curiosidade.mp4 \
  --project examples/exemplo-short-curiosidade/project.json \
  --privacy private
```

---

## Testes Automatizados

```bash
node --test tests/validate.test.mjs
```

## Licença

- Código e novas skills deste repositório: **MIT**.
- Skills criativas adaptadas de `OpenArt-AI/skills`: **MIT License — Copyright (c) 2026 OpenArt Inc** (ver [`THIRD_PARTY_LICENSES/OPENART-SKILLS-MIT.txt`](THIRD_PARTY_LICENSES/OPENART-SKILLS-MIT.txt)).
