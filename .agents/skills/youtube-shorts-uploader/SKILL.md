---
name: youtube-shorts-uploader
description: Prepara os metadados de publicação (título com #Shorts, descrição, tags, made_for_kids, conteúdo sintético) no bloco youtube do project.json e explica como o upload acontece - pelo workflow agendado do GitHub Actions ou, manualmente, com scripts/upload_youtube.py.
---

# Publicação no YouTube (2 Canais Independentes)

## Quem publica e isolamento de canais

Quem executa o upload é sempre o workflow `render-and-upload.yml` (onde ficam os secrets de YouTube e Facebook).
Agentes **nunca** rodam `upload_youtube.py` / `upload_facebook.py` com credenciais locais, mas **disparam o
workflow via `gh workflow run`** sequencialmente (1 vídeo por vez) sempre que houver vídeos prontos:

| Canal (`project.json` -> `channel`) | Prefixos de pasta | Secrets YouTube | Secrets Facebook (opcional) | Horários Cron BRT |
| --- | --- | --- | --- | --- |
| `roblox` (Canal 1) | `roblox-*`, `especial-*`, `longo-roblox-*` | `YOUTUBE_CLIENT_SECRET` + `YOUTUBE_TOKEN` | `FB_PAGE_ID` + `FB_PAGE_ACCESS_TOKEN` | Seg–Sáb `12h17` / `18h17` (`9:16`), Dom `10h17` (`16:9`) |
| `curiosidades` (Canal 2) | `curiosidade-*`, `longo-*` (não-Roblox) | `YOUTUBE_CLIENT_SECRET` + `YOUTUBE_TOKEN_CURIOSIDADES` | `FB_PAGE_ID_CURIOSIDADES` + `FB_PAGE_ACCESS_TOKEN_CURIOSIDADES` | Seg–Sáb `12h37` / `18h37` (`9:16`) |

Nunca há fallback cruzado de tokens: se faltar `YOUTUBE_TOKEN_CURIOSIDADES`, o workflow aborta sem publicar no canal Roblox.

1. **Sempre agendado por padrão (`publish_now=false`):** com `upload=true`, `privacy=public`, `animate=true`,
   `channel=roblox|curiosidades` e `publish_at` vazio (o workflow consulta `scripts/next_slot.py --channel "$CHANNEL"`
   considerando `main` e branches remotas abertas e agenda automaticamente no próximo slot livre do canal). Se você
   passar `publish_at=<ISO-8601 UTC>` ocupado/passado, o workflow reagenda para o próximo slot livre automaticamente.
2. **Publicação imediata (`publish_now=true`):** só deve ser usada se o usuário pedir explicitamente para postar na hora.
3. Os crons diários seguem como fallback separado por canal para projetos `"status": "ready"` sem `upload.json`.

Depois do upload o workflow grava `projects/<slug>/upload.json` (incluindo `channel` e `returned_publish_at`) e `facebook_upload.json` com `video_id` e `publish_at`, impedindo duplicidade.

## Bloco `youtube` do project.json

| Campo | Regra |
| --- | --- |
| `title` | Até ~70 caracteres, com o gancho ou um número. `#Shorts` é adicionado se faltar (sem `#roblox` em Curiosidades) |
| `description` | 1-2 frases + 3 a 5 hashtags do nicho do canal |
| `tags` | 5-10 termos do canal; o script corta se passar do limite da API |
| `category_id` | Canal 1 (`roblox`): `20` (Jogos). Canal 2 (`curiosidades`): `27` (Educação) ou `24` (Entretenimento) |
| `made_for_kids` | **Obrigatório** (`true`/`false`). Público do canal = `false` (9–18+). Sem o campo, o upload falha |
| `contains_synthetic_media` | `true` no Canal 2 (`curiosidades` cinematográfico fotorrealista); `false` no Canal 1 (`roblox` 3D blocky) |
| `language` | `pt-BR` |

## Uso manual (fora do workflow)

```bash
# conferir o payload sem enviar (já exibe channel e token_env)
python scripts/upload_youtube.py --project projects/<slug>/project.json --dry-run

# gerar o token OAuth por canal (uma vez, na sua máquina; abre o navegador)
python scripts/upload_youtube.py --auth-only --channel roblox
python scripts/upload_youtube.py --auth-only --channel curiosidades

# subir como privado / agendar (UTC)
python scripts/upload_youtube.py --channel curiosidades --video renders/<slug>.mp4 --project projects/<slug>/project.json --privacy private
python scripts/upload_youtube.py --channel curiosidades --video renders/<slug>.mp4 --project projects/<slug>/project.json --publish-at 2026-12-05T21:37:00Z
```

O script recusa vídeo cujo `.render.json` tenha `missing_assets` ou duração fora do limite.

## Limites e cuidados

- Cota: `videos.insert` tem limite diário próprio no projeto do Google Cloud (~10.000 unidades/dia ≈ 6 uploads/dia somando os dois canais).
- Comece com `private` e confira no YouTube Studio do canal escolhido os primeiros uploads. Projeto de API não auditado pode deixar vídeos travados como privados; o script avisa quando isso acontece.
- App OAuth em modo "Testando" faz o token expirar em 7 dias. Mude para "Em produção" no Google Cloud.
