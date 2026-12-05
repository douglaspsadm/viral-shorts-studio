---
name: ctas-shorts
description: Cria CTAs falados, de descrição e de comentário fixado de alta retenção para YouTube Shorts, Facebook Reels e Vídeos Longos sem cair em engagement bait (adaptada sob licença MIT de vyralcontent/content-skills/viral-captions-and-ctas). Use na cena final de todo project.json.
---

# CTAs de Alta Retenção para Shorts e Reels (`ctas-shorts`)

Projeta o fechamento falado (cena final), os primeiros 125 caracteres da descrição e o comentário fixado para gerar **compartilhamentos, comentários reais e migração para vídeos longos** sem derrubar a retenção nem sofrer penalidade de *engagement bait* no YouTube e no Facebook (Meta).

> **Adaptação local:** curadoria baseada em `vyralcontent/content-skills` (`viral-captions-and-ctas`, licença MIT em `THIRD_PARTY_LICENSES/CTAS-SHORTS-MIT.txt`), adaptada para PT-BR e para o pipeline do `viral-shorts-studio`.

## 1. Regras inegociáveis

1. **Um único CTA por vídeo:** nunca empilhe *"curte, comenta, compartilha e se inscreve"* — pedir 4 ações dilui todas e faz o espectador deslizar antes do fim.
2. **Zero *engagement bait*:** proibido usar *"comenta SIM"*, *"marca 3 amigos"*, *"curte pra parte 2"* ou *"segue pra mais"* (Meta/Facebook e TikTok derrubam o alcance desse padrão).
3. **Integrado à punchline (nunca "bloco separado"):** nos Shorts, o CTA entra nos últimos **2 a 4 segundos da Cena 6**, colado diretamente na virada/fechamento, antes que o espectador perceba que o vídeo acabou.
4. **Sem saudação nem pedido robótico:** soa como conversa natural, curta (5 a 12 palavras faladas).

## 2. Escolha o CTA pelo formato do vídeo

| Tipo de vídeo | Ação principal | Padrão de CTA falado (PT-BR) |
| --- | --- | --- |
| **Storytime / Justiça poética** | Comentário com posicionamento **ou** envio nomeado | *"O que você teria feito no lugar dele?"* / *"Manda pro amigo que nunca lê o contrato."* |
| **Curiosidade real bizarra** | Envio nomeado **ou** escolha concreta | *"Manda pra quem morre de medo disso."* / *"Você moraria lá por um milhão?"* |
| **Short que puxa Vídeo Longo `16:9` (Domingo)** | Clique no vídeo longo / retorno no domingo | *"A continuação completa sai no especial de domingo — já se inscreve pra não perder."* |
| **Vídeo Longo `16:9` (8–10 min)** | Comentário de escolha + próximo vídeo | *"Qual dessas histórias foi a mais absurda? Comenta o número e já vê o próximo vídeo na tela."* |

## 3. Teste anti-bait (passe antes de fechar a Cena 6)

Pergunte: *"Estou pedindo o **conteúdo** de uma opinião real ou só o **ato** de clicar?"*
- ✅ **Bom:** *"Você aceitaria vender dez anos de vida por um milhão?"* (pede opinião real).
- ✅ **Bom:** *"Manda pro amigo que cairia nessa armadilha na hora."* (destinatário nomeado).
- ❌ **Ruim:** *"Deixa o like, se inscreve no canal e comenta EU QUERO!"* (engagement bait — corta!).

## 4. Pacote completo em `project.json`

Ao finalizar qualquer `project.json`:
1. **Na `narration` da Cena 6:** feche a punchline e encaixe **1 CTA curto falado** (5–12 palavras).
2. **Na `youtube.description`:**
   - Primeiros 125 caracteres com a premissa + palavra-chave principal (SEO real).
   - Uma linha com a pergunta/CTA de engajamento.
   - 3 a 4 hashtags do nicho (`#Shorts` + nicho; nunca `#Viral` ou `#FYP`).
3. **Em `decisions.md`:** registre o CTA escolhido e 1 sugestão de **comentário fixado** para o criador fixar após publicar.
