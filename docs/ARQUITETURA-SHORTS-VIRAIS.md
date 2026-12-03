# Arquitetura — Fábrica Local de YouTube Shorts Virais

## 1. Visão do Produto

Transformar **prints de YouTube Shorts virais** em uma linha de produção pessoal, **100% gratuita e sem créditos da OpenArt**, capaz de:
1. Analisar visualmente o que fez um Short viralizar (gancho nos primeiros 3s, estrutura narrativa, cor, ritmo de corte e legenda).
2. Produzir variações originais (sem plágio) narradas em PT-BR com voz natural.
3. Renderizar localmente vídeos verticais `1080x1920` (9:16) prontos para retenção máxima.
4. Subir e agendar automaticamente no YouTube via API oficial gratuita.

---

## 2. Catálogo Completo de Skills (`.agents/skills/`)

### A. Skills Novas (Foco em Print → Short Narrado → Upload)
| Skill | Função |
| --- | --- |
| `shorts-from-screenshot` | Recebe o print de referência, faz engenharia reversa do formato/hook e gera roteiro narrado PT-BR + 3 hooks + `project.json` |
| `local-shorts-render` | Renderiza o `project.json` em `.mp4` `1080x1920` com `edge-tts` + `ffmpeg` + legendas `.ass` |
| `youtube-shorts-uploader` | Otimiza título/tags/`#Shorts` e sobe/agenda automaticamente via YouTube Data API v3 |
| `analyze-viral-video` | Disseca vídeo de referência (URL ou `.mp4`) e gera história original no mesmo ritmo |
| `youtube-trend-hunter` | Pesquisa Shorts em alta por nicho (`scripts/research_shorts.py`) |
| `perf-stack` | Economia de tokens e manutenção limpa do repositório |

### B. Skills adaptadas de `OpenArt-AI/skills` (licença MIT, execução 100% local)
| Skill | Como Aproveitar nos YouTube Shorts |
| --- | --- |
| `shot-plan` | **Principal para Shorts não-comerciais:** storytelling, curiosidades, mistérios, comédia, dramas curtos e explicadores |
| `ganchos-shorts` | Gera 3 ganchos de 0–3s com ângulos diferentes, pontua e escolhe um |
| `video-resize` | Adaptação de enquadramento para 9:16 (Shorts/Reels/TikTok) |

---

## 3. Imagens das cenas

O render precisa de uma imagem (ou clipe) por cena; com `--strict`, cena sem asset é erro.
- **Padrão:** o agente `produtor-shorts-autonomo` gera as imagens com a ferramenta de imagem do Antigravity, a
  partir do `visual_prompt` de cada cena, e commita em `projects/<slug>/assets/`.
- **Alternativas:** ComfyUI local (Flux/SDXL, exige GPU), banco royalty-free (Pexels, Pixabay, Wikimedia
  Commons), animação opcional das imagens com `scripts/animate_scenes.py` (HF ZeroGPU).
- **Narração:** `edge-tts` (`pt-BR-AntonioNeural`, `pt-BR-FranciscaNeural`, `pt-BR-ThalitaMultilingualNeural`).
- **Música:** YouTube Audio Library (royalty-free), via campo `bgm`.

---

## 4. Publicação e cota

- O cron do GitHub Actions publica **1 vídeo por dia** a partir da fila (`"status": "ready"` sem `upload.json`).
- `videos.insert` tem cota diária própria no projeto do Google Cloud, folgada para esse ritmo.
- Comece com `private` e confira no YouTube Studio: projeto de API não auditado pode deixar vídeos travados
  como privados. Se isso acontecer, solicite a auditoria no formulário de auditoria e cota da YouTube API.
