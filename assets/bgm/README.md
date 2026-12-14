# Trilhas Sonoras Compartilhadas (`assets/bgm/`)

Esta pasta centraliza trilhas de fundo (**BGM**) livres de direitos autorais (preferencialmente baixadas da **YouTube Audio Library**) para reutilização entre todos os projetos do repositório.

## Trilhas incluídas no pacote inicial (`scripts/generate_audio_assets.py`)

- `assets/bgm/roblox_tensao_loop.mp3` — tensão e mistério contínuo (30 s, ideal para Shorts e histórias Roblox 3D Blocky)
- `assets/bgm/curiosidade_papercraft_loop.mp3` — ambiente editorial leve e limpo (30 s, ideal para Curiosidades Papercraft)
- `assets/bgm/especial_longo_ambiente.mp3` — cama documental atmosférica (45 s, ideal para Vídeos Longos `16:9`)

Você também pode adicionar trilhas da **YouTube Audio Library** (ex.: `suspense.mp3`, `epico.mp3`, `comedia.mp3`) diretamente nesta pasta e reindexar a biblioteca.

## Como usar no `project.json`

Declare o caminho com barra POSIX no topo do manifesto:

```json
{
  "bgm": "assets/bgm/roblox_tensao_loop.mp3"
}
```

O `scripts/render_short.py` procura o arquivo primeiro dentro da pasta do projeto (`projects/<slug>/assets/bgm/...`) e, se não existir lá, usa automaticamente esta pasta compartilhada na raiz do repositório (`assets/bgm/...`). O áudio de fundo é mixado em volume baixo (`0.14`) sob a narração e normalizado para `-14 LUFS`.
