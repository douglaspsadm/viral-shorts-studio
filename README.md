# Viral Shorts Studio

Fábrica **local e gratuita** de YouTube Shorts narrados em PT-BR: pesquisa de tendência ou referência →
roteiro original → `project.json` → imagens → render `1080x1920` com TTS neural + FFmpeg → publicação
automática diária via GitHub Actions + YouTube Data API v3.

Parte do conhecimento criativo foi adaptada de [`OpenArt-AI/skills`](https://github.com/OpenArt-AI/skills)
(licença MIT), reescrita para execução 100% local, sem servidor MCP nem créditos.

## Fluxo

```mermaid
flowchart LR
    A["Pauta / print / URL"] --> B["produtor-shorts-autonomo\n(shot-plan + ganchos-shorts)"]
    B --> C["projects/slug/project.json\n+ imagens"]
    C --> D["render_short.py --strict\n(edge-tts + FFmpeg + .ass)"]
    D --> E["status: ready + push"]
    E --> F["GitHub Actions (cron diário)\nrender + upload_youtube.py"]
    F --> G["upload.json\n(link do vídeo)"]
```

Detalhes: [`docs/ARQUITETURA-SHORTS-VIRAIS.md`](docs/ARQUITETURA-SHORTS-VIRAIS.md) e
[`docs/GUIA-PASSO-A-PASSO.md`](docs/GUIA-PASSO-A-PASSO.md). Roteamento de agentes e skills: [`AGENTS.md`](AGENTS.md).

## Instalação

- Python 3.10+, FFmpeg (`winget install --id Gyan.FFmpeg -e` no Windows / `sudo apt-get install -y ffmpeg`
  no Linux) e Node.js 20+ (testes).
- `pip install -r requirements.txt`

## Teste rápido

```bash
python scripts/render_short.py --project examples/exemplo-short-curiosidade/project.json --validate-only
python scripts/render_short.py --project examples/exemplo-short-curiosidade/project.json --output renders/exemplo.mp4
python scripts/upload_youtube.py --project examples/exemplo-short-curiosidade/project.json --dry-run
node --test tests/validate.test.mjs
```

O exemplo não tem imagens, então renderiza com fundo liso (só preview) e falha com `--strict`, de propósito.

## Licença

- Código e skills deste repositório: MIT.
- Trechos adaptados de `OpenArt-AI/skills`: MIT — Copyright (c) 2026 OpenArt Inc
  ([`THIRD_PARTY_LICENSES/OPENART-SKILLS-MIT.txt`](THIRD_PARTY_LICENSES/OPENART-SKILLS-MIT.txt)).
