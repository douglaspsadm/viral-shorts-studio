---
name: youtube-trend-hunter
description: Pesquisa no YouTube os Shorts mais virais do momento por nicho ou tema (ex. virais do Roblox, curiosidades, histórias, finanças), analisa padrões de título, gancho e formato, e recomenda os melhores nichos e referências para o usuário decidir qual canal criar.
---

# YouTube Trend Hunter (Pesquisador de Shorts Virais)

Use esta skill quando o usuário quiser descobrir **quais YouTube Shorts estão viralizando agora** para escolher um nicho de canal ou buscar referências antes de produzir.

## 1. Como Pesquisar

Execute o script local gratuito `scripts/research_shorts.py` para os termos desejados (sem gastar créditos OpenArt):

```bash
python3 scripts/research_shorts.py --query "virais do Roblox" --max-results 10
```

- Se `YOUTUBE_API_KEY` estiver configurada no ambiente, o script consulta a **YouTube Data API v3** com janela de dias (`--days 14`) e métricas exatas (views, likes, comentários).
- Sem API key, ele usa a **busca pública do YouTube** automaticamente para listar os Shorts mais vistos do nicho.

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
