---
name: youtube-shorts-uploader
description: Prepara os metadados de publicação (título com #Shorts, descrição, tags, made_for_kids, conteúdo sintético) no bloco youtube do project.json e explica como o upload acontece - pelo workflow agendado do GitHub Actions ou, manualmente, com scripts/upload_youtube.py.
---

# Publicação no YouTube

## Quem publica

Quem executa o upload é sempre o workflow `render-and-upload.yml` (onde ficam os secrets de YouTube e Facebook).
Agentes **nunca** rodam `upload_youtube.py` / `upload_facebook.py` com credenciais locais, mas **disparam o
workflow via `gh workflow run`** sempre que o usuário pedir para gerar vídeos:

1. **1 vídeo postado na hora:** `upload=true`, `privacy=public`, `animate=true` (sem `publish_at`).
2. **Demais vídeos da fila agendados nativamente:** `upload=true`, `privacy=public`, `animate=true` e
   `publish_at=<ISO-8601 UTC>` nos próximos horários livres (Seg–Sáb `12h17`/`18h17` BRT = `15:17Z`/`21:17Z`;
   Domingo `10h17` BRT = `13:17Z`). Tanto YouTube (`publishAt`) quanto Facebook (`scheduled_publish_time`)
   publicam no horário exato sem depender do cron do GitHub Actions.
3. O cron diário segue como fallback para projetos `"status": "ready"` que ainda estejam sem `upload.json`.

Depois do upload o workflow grava `projects/<slug>/upload.json` (e `facebook_upload.json`) com `video_id` e
`publish_at`, impedindo duplicidade.

## Bloco `youtube` do project.json

| Campo | Regra |
| --- | --- |
| `title` | Até ~70 caracteres, com o gancho ou um número. `#Shorts` é adicionado se faltar |
| `description` | 1-2 frases + 3 a 5 hashtags do nicho |
| `tags` | 5-10 termos; o script corta se passar do limite da API |
| `category_id` | `24` entretenimento, `27` educação, `20` jogos, `22` pessoas e blogs |
| `made_for_kids` | **Obrigatório** (`true`/`false`). Conteúdo dirigido a crianças (jogos e personagens infantis, linguagem infantil) = `true`. Na dúvida, `true`. Sem o campo, o upload falha |
| `contains_synthetic_media` | `true` quando houver imagem/vídeo gerado por IA com aparência realista |
| `language` | `pt-BR` |

## Uso manual (fora do workflow)

```bash
# conferir o payload sem enviar
python scripts/upload_youtube.py --project projects/<slug>/project.json --dry-run

# gerar o token OAuth (uma vez, na sua máquina; abre o navegador)
python scripts/upload_youtube.py --auth-only

# subir como privado / agendar (UTC)
python scripts/upload_youtube.py --video renders/<slug>.mp4 --project projects/<slug>/project.json --privacy private
python scripts/upload_youtube.py --video renders/<slug>.mp4 --project projects/<slug>/project.json --publish-at 2026-12-05T21:00:00Z
```

O script recusa vídeo cujo `.render.json` tenha `missing_assets` ou duração fora do limite.

## Limites e cuidados

- Cota: `videos.insert` tem limite diário próprio de chamadas no projeto do Google Cloud; a fila publica 1 por dia.
- Comece com `private` e confira no YouTube Studio os primeiros uploads. Projeto de API não auditado pode deixar
  vídeos travados como privados; o script avisa quando isso acontece.
- App OAuth em modo "Testando" faz o token expirar em 7 dias. Mude para "Em produção" no Google Cloud.
