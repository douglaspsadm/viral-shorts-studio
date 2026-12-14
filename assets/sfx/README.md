# Efeitos Sonoros Compartilhados (`assets/sfx/`)

Pacote inicial gratuito e livre de direitos autorais gerado localmente via `scripts/generate_audio_assets.py` (FFmpeg `lavfi`), pronto para uso no campo `"transition_sfx"` de qualquer `project.json`.

| Arquivo | Uso recomendado | Duração |
| --- | --- | --- |
| `assets/sfx/whoosh_suave.mp3` | Transições `smoothleft`, `smoothright`, `wipeleft` (Shorts Roblox e Curiosidades) | ~0,38 s |
| `assets/sfx/impacto_seco.mp3` | Viradas dramáticas, clímax e ganchos de consequência | ~0,48 s |
| `assets/sfx/pop_virada.mp3` | Listas numeradas, mudanças rápidas de fato ou destaque de legenda | ~0,22 s |
| `assets/sfx/riser_tensao.mp3` | Construção de suspense antes da revelação final | ~0,85 s |

## Como usar no `project.json`
```json
{
  "transition": "smoothleft",
  "transition_duration": 0.22,
  "transition_sfx": "assets/sfx/whoosh_suave.mp3"
}
```

Você pode substituir qualquer arquivo acima ou adicionar novos `.mp3`/`.wav` nesta pasta e clicar em **Reindexar biblioteca** no Estúdio Web (ou rodar `python3 scripts/asset_library.py index`).
