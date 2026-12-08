---
name: youtube-trend-hunter
description: Pesquisa no YouTube os Shorts mais virais do momento por nicho ou tema (ex. virais do Roblox, curiosidades, histórias, finanças), analisa padrões de título, gancho e formato, e recomenda os melhores nichos e referências para o usuário decidir qual canal criar.
---

# YouTube Trend Hunter (Pesquisador de Shorts Virais)

Use esta skill quando o usuário quiser descobrir **quais YouTube Shorts estão viralizando agora** para escolher um nicho de canal ou buscar referências antes de produzir.

## 1. Como Pesquisar (Obrigatório antes de produzir)

Execute sempre o script local gratuito `scripts/research_shorts.py` antes de escolher a pauta de qualquer vídeo (sem gastar nada):

```bash
python3 scripts/research_shorts.py --query "roblox historia" --days 7 --max-results 10
```

- Se `YOUTUBE_API_KEY` estiver configurada no ambiente, o script consulta a **YouTube Data API v3** com janela de dias (`--days`) e métricas exatas (views, likes, comentários).
- Sem API key, ele usa a **busca pública do YouTube** com filtros oficiais de Shorts + período (`--days 1`, `7`, `14`, `30`) e lê os renderers atuais (`shortsLockupViewModel`, `reelItemRenderer` e `videoRenderer`), ordenando pelos mais vistos.
- Registre sempre as referências encontradas e o padrão viral escolhido em `projects/<slug>/decisions.md` (`## Pesquisa de tendências`).

## 2. Como Comparar Nichos para Decidir o Primeiro Canal

Quando o usuário pedir para escolher o melhor canal/nicho:
1. Rode `research_shorts.py` para 3 a 5 nichos candidatos (ex.: `"Roblox"`, `"curiosidades bizarras"`, `"histórias reais"`, `"fatos psicológicos"`, `"inteligência artificial"`).
2. Avalie cada nicho com 4 critérios objetivos:
   - **Teto de views recentes:** quantos vídeos recentes passam de 500k–1M+ views?
   - **Facilidade de produção sem aparecer (faceless):** dá para fazer 100% narrado com imagens/gameplay/B-roll?
   - **Velocidade de gancho:** o tema permite prender em 0–3 segundos?
   - **Monetização / RPM e frequência:** público amplo (BR ou global) e estoque infinito de pautas?
3. Entregue um **quadro comparativo enxuto** recomendando:
   - **Melhor nicho para começar hoje** (e por quê),
   - **Top 5 Shorts virais encontrados** (com link e views) para o usuário mandar um print ou escolher um modelo para replicar a mecânica.

## 3. Próximo Passo

Assim que o usuário escolher o nicho e o vídeo/print de referência, acione `shorts-from-screenshot` para gerar o roteiro narrado + `project.json` e disparar o pipeline de render e upload no GitHub Actions.
