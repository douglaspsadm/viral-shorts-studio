# Biblioteca Reutilizável de Assets (`assets/library/`)

Use esta pasta para guardar texturas, cenários recorrentes, overlays e arquivos de domínio público baixados do **Archive.org** para reutilizar em múltiplos Shorts e Vídeos Longos sem regerar tudo do zero.

## Comandos úteis

```bash
# Reindexa todos os assets locais (assets/library + projects/*/assets)
python3 scripts/asset_library.py index

# Procura imagens já existentes antes de gerar novas
python3 scripts/asset_library.py search-local --query "oceano" --style papercraft

# Busca mídias de domínio público no Internet Archive (sem API key)
python3 scripts/asset_library.py search-archive --query "vintage world map" --media image --limit 8
```

Nos arquivos `project.json`, basta referenciar qualquer arquivo daqui pelo caminho relativo à raiz do repositório (ex.: `"image": "assets/library/archive/mapa.jpg"` ou `"transition_sfx": "assets/sfx/whoosh.wav"`). Tanto `render_short.py`, quanto `generate_images.py` e `animate_scenes.py` resolvem caminhos compartilhados automaticamente.
