---
name: youtube-shorts-uploader
description: Prepara metadados otimizados para alcance (título curto com gancho, #Shorts, descrição, tags) e realiza o upload automático do vídeo vertical para o YouTube via YouTube Data API v3 (OAuth 2.0 gratuito), com suporte a dry-run, rascunho privado e agendamento.
---

# YouTube Shorts Uploader (Upload Automático Oficial)

Use esta skill após gerar o `.mp4` com `local-shorts-render` para subir o Short automaticamente no canal do usuário via **YouTube Data API v3** (gratuita na cota padrão do Google Cloud: 10.000 unidades/dia ≈ 6 uploads/dia sem custo).

## 1. Pré-requisitos (Configuração Única)

1. Crie um projeto gratuito no [Google Cloud Console](https://console.cloud.google.com/).
2. Ative a **YouTube Data API v3**.
3. Crie uma credencial **OAuth 2.0 Client ID (Desktop app)** e baixe o JSON como `credentials/client_secret.json` (arquivo ignorado pelo `.gitignore` — **nunca** commitar!).
4. Instale as dependências Python:
   ```bash
   pip install -r requirements.txt
   ```

## 2. Regras de Segurança Antes de Subir

- **Padrão seguro:** sempre prefira `--privacy private` ou `--privacy unlisted` na primeira execução de um lote novo, ou use `--publish-at` para agendar.
- Só publique diretamente como `--privacy public` quando o usuário confirmar explicitamente.
- Sempre rode `--dry-run` antes para validar metadados, duração e tamanho do arquivo.

## 3. Comandos

Simulação segura (sem enviar nada):
```bash
python3 scripts/upload_youtube.py \
  --video output/<slug>.mp4 \
  --project projects/<slug>/project.json \
  --dry-run
```

Upload real (privado para revisão):
```bash
python3 scripts/upload_youtube.py \
  --video output/<slug>.mp4 \
  --project projects/<slug>/project.json \
  --privacy private
```

Upload agendado (publicação automática em data/hora UTC):
```bash
python3 scripts/upload_youtube.py \
  --video output/<slug>.mp4 \
  --project projects/<slug>/project.json \
  --privacy private \
  --publish-at "2026-12-05T21:00:00Z"
```

## 4. Otimização de Metadados para Shorts

- **Título:** até 70 caracteres (máx. 100 da API), com curiosidade ou número + `#Shorts`.
- **Descrição:** 2 linhas de contexto + 3 a 5 hashtags relevantes (`#Shorts`, nicho do vídeo).
- **Conteúdo infantil:** `made_for_kids: false` por padrão (salvo se o canal for explicitamente infantil).
