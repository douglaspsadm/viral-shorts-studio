---
name: local-shorts-render
description: Renderiza um project.json em YouTube Short vertical (1080x1920, 9:16) 100% local com scripts/render_short.py - narração edge-tts, Ken Burns nas imagens (ou clipe animado), legendas .ass queimadas e volume normalizado. Use para gerar ou conferir o .mp4 antes da fila de publicação.
---

# Render local de Shorts

## O que o script faz

| Etapa | Como |
| --- | --- |
| Narração | `edge-tts` com a `voice` do projeto (ex.: `pt-BR-AntonioNeural`). Sem rede: `espeak-ng`, se instalado |
| Imagem da cena | `video` (clipe animado) se o arquivo existir; senão `image` com Ken Burns conforme `motion` |
| Legendas | `.ass` em blocos de 3 palavras, sem misturar cenas, queimadas no vídeo |
| Áudio | Normalizado em -14 LUFS; `bgm` opcional mixado a 14% |
| Saída | `renders/<slug>.mp4` + `renders/<slug>.render.json` |

O campo `caption` **não** é desenhado no vídeo.

## Comandos

```bash
# validar (no fluxo automático, sempre com --strict)
python scripts/render_short.py --project projects/<slug>/project.json --validate-only --strict

# renderizar
python scripts/render_short.py --project projects/<slug>/project.json --output renders/<slug>.mp4 --strict
```

No Linux/GitHub Actions use `python3`. `--tts-engine offline` serve só para teste sem internet.

## `--strict` (obrigatório em automação)

Falha (exit code ≠ 0) quando:
- uma cena não tem `image` nem `video`, ou nenhum dos dois arquivos existe;
- o `bgm` declarado não existe;
- não há TTS disponível (nunca gera vídeo mudo).

Clipe animado ausente com imagem válida **não** é erro: vira aviso e a cena usa Ken Burns. É o caso normal no
GitHub Actions, onde os `.mp4` não são versionados.

Sem `--strict`, cenas sem asset viram fundo liso. Use isso só para preview.

## Conferência

Leia `renders/<slug>.render.json`:

| Campo | Aceite |
| --- | --- |
| `ok` | `true` |
| `duration_sec` | 20 a 58 |
| `missing_assets` | vazio |
| `warnings` | conferir (ex.: clipe animado ausente) |

Revisão de conteúdo: `shot-plan/references/review-and-delivery.md`.

## Ajustes opcionais no project.json

| Campo | Padrão | Uso |
| --- | --- | --- |
| `voice_rate` | `+0%` | Ex.: `+5%` deixa a narração mais rápida |
| `voice_pitch` | `+0Hz` | Tom da voz |
| `caption_font` | `Arial` | Fonte da legenda; coloque o `.ttf` em `assets/fonts/` na raiz para ficar igual no Windows e no Linux |
| `bgm` | - | Caminho de música royalty-free relativo ao projeto |
