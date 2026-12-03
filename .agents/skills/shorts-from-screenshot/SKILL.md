---
name: shorts-from-screenshot
description: Recebe um print (screenshot) de um YouTube Short, TikTok ou Reel de referência, faz engenharia reversa da mecânica viral (gancho, ritmo, estilo de legenda, estrutura de retenção) e gera um Short original narrado em PT-BR como projects/<slug>/project.json, usando shot-plan e ganchos-shorts.
---

# Shorts a partir de print

Use quando chegar um **print** de vídeo curto de referência. Para link ou `.mp4`, use `analyze-viral-video`.

## 1. Leia o print (até 8 linhas)

1. **Formato:** curiosidade, história narrada, ranking, "você sabia?", antes/depois, mistério, humor.
2. **Gancho visual (0-3 s):** o que prende o olho (contraste, rosto, cena bizarra, objeto em destaque).
3. **Estilo de legenda:** posição, cor de destaque, palavras por bloco.
4. **Retenção:** promessa inicial → revelações a cada 3-5 s → virada ou resposta no final.
5. **Anti-plágio:** replique só a mecânica, o ritmo e o estilo. Nunca o texto, os personagens, a piada exata ou
   imagens do print.

## 2. Produza com as skills do repositório

- Gancho: `.agents/skills/ganchos-shorts/SKILL.md` (3 ganchos, pontuação, escolha).
- Roteiro, cenas e `project.json`: `.agents/skills/shot-plan/SKILL.md`. Os limites de lá valem aqui:
  20-58 s, 100-140 palavras, 5-8 cenas, `"status": "draft"`, `youtube.made_for_kids` sempre declarado.
- Escrita e plano: `.agents/skills/shot-plan/references/script-craft.md`,
  `.agents/skills/shot-plan/references/creative-direction.md` e
  `.agents/skills/shot-plan/references/shot-plan.md`.

Guarde a análise do print em `reference_notes` do `project.json` (formato, tipo de gancho), sem copiar texto.

## 3. Próximo passo

- Modo interativo: mostre a tabela do plano e siga `shot-plan/references/generation-approval.md`.
- Modo autônomo: imagens, render e fila seguem o agente `produtor-shorts-autonomo`.

A publicação é sempre do workflow agendado; esta skill nunca sobe vídeo.
