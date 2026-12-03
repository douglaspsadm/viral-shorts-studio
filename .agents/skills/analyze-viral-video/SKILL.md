---
name: analyze-viral-video
description: Analisa vídeos completos de referência (URLs do YouTube Shorts/Reels/TikTok ou arquivos .mp4 locais) — não apenas prints. Extrai estrutura narrativa, gancho dos primeiros 3 segundos, ritmo de cortes, batidas de história (incluindo micro-ficção estilo Roblox Storytime), virada final e gera um roteiro 100% original + project.json pronto para renderizar e subir sem créditos OpenArt.
---

# Analyze Viral Video (Engenharia Reversa de Vídeo → Short Original Narrado)

Use esta skill sempre que o usuário enviar um **link de vídeo** (ex.: `https://www.youtube.com/shorts/...`) ou um **arquivo `.mp4` local** para replicar a estrutura viral em um vídeo novo e original, sem gastar créditos da OpenArt.

## 1. Coleta de Evidências do Vídeo de Referência

1. **Se o usuário enviar uma URL do YouTube Shorts:**
   - Rode `python3 scripts/analyze_video.py --url "<URL>"` para extrair título, canal, duração e métricas.
   - Se a VM tiver restrição de rede para `youtube.com`, obtenha título, canal e transcrição/trecho via busca web sobre o `video_id`.
2. **Se o usuário enviar um arquivo `.mp4` local:**
   - Rode `python3 scripts/analyze_video.py --video "<caminho.mp4>" --extract-frames tmp/frames --every-sec 3` para extrair metadados (`ffprobe`) e keyframes a cada 3 segundos (`ffmpeg`) para análise visual frame a frame.
3. **Combine com o repertório criativo desacoplado:**
   - `.agents/skills/shot-plan/references/script-craft.md` (ritmo de fala e virada seca)
   - `.agents/skills/performance-ads/references/opening-hooks.md` (gancho 0–3s)
   - `.agents/skills/hook-variants/SKILL.md` (3 variações de abertura para teste A/B)

## 2. Anatomia Obrigatória da Análise (6 Blocos)

Para cada vídeo analisado, entregue ao usuário:
1. **Fórmula da Premissa:** qual é o "mundo de 1 regra" ou conflito imediato que prende em 0–3s?
2. **Mapa de Batidas (Beats):**
   - `0–3s` **Hook / Regra do Mundo** (curiosidade instantânea)
   - `3–12s` **Conflito / Vilão / Obstáculo** (quem barra o protagonista e por quê)
   - `12–25s` **A Jogada Inteligente** (a ação inesperada ou frase curta que muda o jogo)
   - `25–38s` **Clímax / Virada de Justiça Poética** (quando o vilão percebe que caiu na própria armadilha)
   - `38–50s` **Consequência + Punchline Final** (recompensa satisfatória + piada/golpe final seco)
3. **Ritmo de Narração:** frases curtas (5–12 palavras), 1ª pessoa ativa, cortes visuais a cada 2,5–4s.
4. **Identidade Visual:** estilo dos personagens (ex.: **avatares Roblox 3D blocky** expressivos, alto contraste, cenários limpos), posição e cor das legendas.
5. **Regra Anti-Plágio:** replique a **engenharia narrativa e o ritmo**, nunca copie personagens nomeados, diálogos ou a mesma piada exata do vídeo analisado.
6. **Entrega Acionável:** 3 ideias originais nesse formato + opção de gerar imediatamente o `projects/<slug>/project.json` pronto para o GitHub Actions renderizar e subir.
