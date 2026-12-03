# Trilhas Sonoras Compartilhadas (`assets/bgm/`)

Esta pasta centraliza trilhas de fundo (**BGM**) livres de direitos autorais (preferencialmente baixadas da **YouTube Audio Library**) para reutilização entre todos os projetos do repositório.

## Convenção de nomes sugerida

- `suspense.mp3` — mistério, tensão, regras absurdas, reviravoltas (padrão para Roblox Storytime)
- `epico.mp3` — batalhas, superação, viradas grandiosas
- `comedia.mp3` — humor leve, situações absurdas, sátira

## Como usar no `project.json`

Declare o caminho com barra POSIX no topo do manifesto:

```json
{
  "bgm": "assets/bgm/suspense.mp3"
}
```

O `scripts/render_short.py` procura o arquivo primeiro dentro da pasta do projeto (`projects/<slug>/assets/bgm/...`) e, se não existir lá, usa automaticamente esta pasta compartilhada na raiz do repositório (`assets/bgm/...`). O áudio de fundo é mixado em volume baixo (`0.14`) sob a narração e normalizado para `-14 LUFS`.
