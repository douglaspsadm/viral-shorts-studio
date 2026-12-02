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
| `perf-stack` | Economia de tokens e manutenção limpa do repositório |

### B. 11 Skills Separadas de `OpenArt-AI/skills` (Desacopladas do Servidor Pago)
| Skill | Como Aproveitar nos YouTube Shorts |
| --- | --- |
| `shot-plan` | **Principal para Shorts não-comerciais:** storytelling, curiosidades, mistérios, comédia, dramas curtos e explicadores |
| `hook-variants` | Gera múltiplos ganchos de 0–3s mantendo o mesmo corpo do vídeo (teste A/B de retenção) |
| `talking-head` | Roteiro e direção para apresentador/narrador falando direto para a câmera |
| `ugc` | Estilo nativo de celular ("gravado por pessoa real"), altíssima retenção em feed vertical |
| `performance-ads` | Ciência de gancho nos 3 primeiros segundos (`opening-hooks.md`) e ritmo rápido |
| `ad-variation` | Como adaptar uma referência mudando abertura, B-roll, legendas e som |
| `ad-remake` | Refazer a estrutura de um vídeo de referência com tema/roteiro totalmente novo |
| `pgc` | Direção de apresentador estilo estúdio/documentário |
| `tvc` | Narrativa cinematográfica e sensorial de alto impacto |
| `product-listing-video` | Demonstração rápida de produtos (ótimo para Shorts de afiliados/achadinhos) |
| `video-resize` | Adaptação de enquadramento para 9:16 (Shorts/Reels/TikTok) |

---

## 3. Alternativas 100% Gratuitas para Imagens e B-Roll (Sem Créditos OpenArt)

Como o `scripts/render_short.py` aceita qualquer imagem local (`scene.image`) ou gera cards tipográficos automáticos para preview, você pode plugar:
- **Geração local na sua GPU:** ComfyUI + Flux Schnell / SDXL Turbo (0 reais por imagem).
- **Banco de B-roll gratuito (royalty-free):** Pexels, Pixabay, Wikimedia Commons (domínio público).
- **Narração gratuita:** `edge-tts` (vozes neurais da Microsoft PT-BR: `pt-BR-AntonioNeural`, `pt-BR-FranciscaNeural`, `pt-BR-ThalitaMultilingualNeural`) ou `Piper TTS` (100% offline).
- **Música de fundo gratuita:** YouTube Audio Library (sem risco de copyright strike no YouTube!).

---

## 4. Cota Gratuita do Upload Automático (YouTube Data API v3)

- A Google libera **10.000 unidades/dia gratuitamente** na YouTube Data API v3.
- Cada chamada `videos.insert` custa **1.600 unidades**.
- Resultado: você consegue subir **até 6 YouTube Shorts por dia automaticamente a custo R\$ 0,00**.
- Dica importante: para que vídeos subidos via API fiquem públicos imediatamente (sem ficarem travados como privados por projeto não auditado do Google Cloud), use inicialmente `--privacy private` e libere no YouTube Studio, ou solicite a auditoria gratuita do app OAuth no Google Cloud Console quando quiser publicação `public` 100% autônoma.
