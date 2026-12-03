# Aprovação e modos de execução

A execução é local e gratuita. Não existe custo a cotar nem prévia de baixa qualidade a oferecer: o render
é sempre 1080x1920 e pode ser refeito quando quiser.

## Qual modo usar

| Situação | Modo |
| --- | --- |
| Rodando dentro do agente `produtor-shorts-autonomo`, de um workflow ou de qualquer fluxo sem humano respondendo | **Autônomo** |
| Uma pessoa está conversando e pediu o vídeo | **Interativo** |
| Dúvida | **Autônomo** |

## Modo autônomo

- Nunca pare para perguntar, nunca peça aprovação, nunca ofereça opções.
- Decida pelos critérios da skill (limites do formato, regras de conteúdo) e registre cada decisão
  relevante em `projects/<slug>/decisions.md`, uma linha por decisão: o que, e por quê.
- Se faltar algo que impede um vídeo correto (imagem, fato verificável, TTS), **pare com erro** e deixe
  `"status": "draft"`. Nunca publique vídeo incompleto para "não travar".
- Só o agente muda `"status"` para `"ready"`, e só depois do render aprovado nos critérios.

## Modo interativo

1. Mostre a tabela do plano ([plano de cenas](shot-plan.md)) e o caminho do `project.json` gravado.
2. Se você alterou texto, estrutura ou fatos que a pessoa forneceu, termine a resposta com uma ou duas
   frases dizendo o que manteve, o que mudou e por quê, e pergunte: "Seguimos com esta versão ou com o seu
   texto original exatamente como está?". Não renderize antes da resposta.
3. Pedido curto, sem texto próprio da pessoa, não tem versão para escolher: siga direto para o render se ela
   pediu o vídeo.
4. Aprovação já dada para a mesma versão continua valendo. Mudou narração ou imagem, é versão nova.
