---
name: ai-clipping
description: Corta vídeos longos (entrevistas, podcasts, gameplays ou seus próprios vídeos 16:9) em clipes verticais 9:16 (Shorts/Reels/TikTok) com pontuação de gancho/payoff, área segura, legendas e checklist de conformidade anti-rejeição (inclusive para campanhas de Content Rewards / Whop). Adaptada sob licença MIT de social-media-skills/ai-clipping-skill para o pipeline local gratuito com FFmpeg.
---

# AI Clipping (Cortes Verticais 9:16 com Checklist Anti-Rejeição)

Transforma vídeos longos (`16:9`) ou gravações brutas em **clipes verticais `9:16`** (YouTube Shorts, Facebook Reels, TikTok) selecionando trechos com gancho + fechamento autônomo e aplicando um checklist rigoroso antes de publicar.

> **Adaptação local:** adaptada de `social-media-skills/ai-clipping-skill` (licença MIT em `THIRD_PARTY_LICENSES/AI-CLIPPING-MIT.txt`) para rodar 100% local com FFmpeg + Python e o pipeline do `viral-shorts-studio`, sem depender de plataformas pagas de agendamento.

## Quando usar

- **Reaproveitamento do próprio canal:** extrair 2 a 4 cortes verticais `9:16` dos melhores momentos de um Vídeo Longo `16:9` de domingo.
- **Campanhas de Clipping (Whop / Content Rewards / marcas):** cortar material oficial fornecido por uma campanha seguindo todas as regras do briefing sem risco de rejeição.

## 1. Seleção de momentos (Scoring de corte)

Cada corte escolhido precisa ter os 3 elementos (nunca cortar no meio de uma frase sem fechamento):
1. **Gancho (0–3 s):** frase de impacto, conflito, número ou reação imediata.
2. **Desenvolvimento enxuto:** contexto mínimo para o clipe fazer sentido **sozinho** (sem precisar ter visto o vídeo inteiro).
3. **Payoff / Fechamento:** resposta, virada ou punchline clara dentro de **20–58 s** (Shorts/Reels) ou **61–90 s** (TikTok Creator Rewards).

## 2. Montagem técnica local (FFmpeg `9:16`)

- **Saída padrão:** `1080x1920` (`9:16`), 30 fps, `yuv420p`, áudio normalizado em `-14 LUFS`.
- **Enquadramento:**
  - Vídeo `16:9` com sujeito central → `crop` inteligente no centro ou fundo desfocado (*letterbox blur*) se cortar informação importante.
  - Gameplay + facecam → layout dividido (facecam no topo, ação principal abaixo), mantendo o assunto livre da zona de botões/legendas da plataforma.
- **Legendas:** queimadas na zona segura central/inferior (nunca cobertas pelos botões laterais ou descrição do YouTube Shorts / Reels / TikTok).

## 3. Checklist obrigatório anti-rejeição (antes de publicar)

| Regra | Verificação |
| --- | --- |
| **Proporção e duração** | `9:16` (`1080x1920`), dentro do limite da plataforma (≤ 58 s no YouTube Shorts) |
| **Edição única por conta** | Nunca republicar o mesmo corte idêntico em duas contas; proibido usar truques de espelhar, acelerar ou filtrar para mascarar duplicidade |
| **Transparência comercial (campanhas)** | Se for campanha paga/patrocinada, exibir aviso claro na tela + `#ad` / `#publi` no início da legenda; **nunca** aceitar briefing que peça para esconder divulgação publicitária |
| **Hashtags, @menções e prazo** | Conferir itens obrigatórios do briefing e prazos de envio antes da publicação |
| **Anti-duplicidade** | Registrar cada clipe publicado (slug, plataforma, URL, data) para nunca enviar o mesmo corte duas vezes |
| **Classificação e regras do canal** | `made_for_kids: false` (público 9–18+ / geral) e respeito às políticas da plataforma (zero views comprados ou grupos de engajamento) |
