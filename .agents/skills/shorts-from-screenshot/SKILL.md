---
name: shorts-from-screenshot
description: Recebe um print (screenshot) de um YouTube Short viral de referência, faz engenharia reversa visual e narrativa (hook dos primeiros 3 segundos, ritmo, estilo de legenda, estrutura de retenção) e gera um roteiro original narrado em PT-BR + 3 variações de hook + plano de cenas 9:16 + manifesto project.json pronto para renderização local sem créditos.
---

# Shorts From Screenshot (Engenharia Reversa de Print → Short Viral Narrado)

Use esta skill sempre que o usuário enviar um **print (imagem/screenshot)** de um YouTube Short, TikTok ou Reel e pedir para criar vídeos semelhantes narrados, sem gastar créditos da OpenArt.

## 1. Leitura Combinada com as Skills Criativas Desacopladas

Antes de escrever o roteiro, combine os princípios das skills locais em `.agents/skills/`:
- **Ganchos nos primeiros 3s:** `.agents/skills/performance-ads/references/opening-hooks.md` e `.agents/skills/hook-variants/SKILL.md`
- **Análise de referência visual:** `.agents/skills/shot-plan/references/creative-direction.md` e `.agents/skills/ugc/references/reference-understanding.md`
- **Ritmo e cortes de vídeo curto:** `.agents/skills/shot-plan/references/shot-plan.md` e `.agents/skills/shot-plan/references/script-craft.md`

## 2. Protocolo de Análise do Print (Engenharia Reversa)

Ao receber o print do Short de referência, extraia e apresente em até 8 linhas:
1. **Formato do Short:** (ex.: curiosidade/fatos, história narrada, ranking/top 3, "você sabia?", antes/depois, faceless motivacional, mistério, humor rápido).
2. **Gancho visual (0–3s):** o que prende o olho no frame (contraste, rosto, texto grande no centro, seta/círculo, cena bizarra ou pergunta provocativa).
3. **Estilo de legenda:** posição (centro-inferior / centro), cor de destaque (amarelo/verde/branco com borda preta), tamanho (2–4 palavras por bloco).
4. **Estrutura de retenção:** promessa inicial → escalada em micro-revelações a cada 3–5s → virada/payoff no final (com loop para o início quando possível).
5. **Regra Anti-Plágio:** **NUNCA** copie o roteiro palavra por palavra nem reutilize imagem protegida do print. Replique apenas a **mecânica viral, o ritmo e o estilo visual**, trazendo tema/ângulo/roteiro 100% original.

## 3. Entregáveis Obrigatórios

Para cada print enviado, entregue:
1. **3 Opções de Hook (0–3s):**
   - *Hook de Curiosidade* ("Quase ninguém percebeu o detalhe escondido...")
   - *Hook de Quebra de Padrão / Choque* ("Se você faz isso todo dia, pare agora...")
   - *Hook de Promessa Direta / Lista* ("3 segredos que mudaram completamente...")
2. **Roteiro Narrado Completo (30 a 50 segundos — 75 a 125 palavras em PT-BR):**
   - Frases curtas, faladas, sem linguagem robótica.
   - Sem enrolação ("Olá pessoal, tudo bem?" é proibido — comece direto no conflito/gancho).
   - Final com **loop narrativo** ou pergunta que dispara comentários.
3. **Plano de Cenas (`Shot Plan` 9:16):**
   - Dividido em 6 a 10 cenas curtas (3 a 5 segundos cada).
   - Para cada cena: `narration` (texto falado), `caption` (destaque curto na tela), `visual_prompt` (prompt para gerar imagem gratuita/local em 9:16 ou buscar B-roll), `motion` (`zoom_in`, `zoom_out`, `pan_left`, `pan_right`).
4. **Manifesto Pronto para Render (`projects/<slug>/project.json`):**
   - Salve o arquivo JSON seguindo o formato de `examples/exemplo-short-curiosidade/project.json`.
   - Inclua `youtube` (`title`, `description`, `tags`, `category_id`, `privacy`) para o upload automático.

## 4. Próximo Passo Automático

Assim que o usuário aprovar o roteiro (ou pedir para gerar direto), acione a skill `local-shorts-render` para renderizar o `.mp4` localmente e, se o usuário autorizar, a skill `youtube-shorts-uploader` para subir no YouTube.
