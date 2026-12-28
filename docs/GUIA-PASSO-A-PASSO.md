# Guia Passo a Passo — Conta Nova até Upload Automático via GitHub

Como criar os canais, gerar as credenciais do YouTube/Facebook/IA e deixar o repositório no GitHub publicando os
Shorts e Vídeos Longos sozinho (recomendado **repositório público** para minutos ilimitados no GitHub Actions — seus
Secrets continuam 100% privados).

---

## Passo 1 — Conta Google e canal do YouTube

1. Crie uma **conta Google exclusiva** para o projeto.
2. Entre no [YouTube](https://www.youtube.com/) com essa conta e crie o **canal**.
3. **Obrigatório:** no [YouTube Studio](https://studio.youtube.com/), vá em **Configurações → Canal →
   Qualificação para recursos** e ative os **Recursos intermediários** confirmando o telefone por SMS.
4. Nos primeiros dias, publique pouco (1 a 2 vídeos por dia).

---

## Passo 2 — Credenciais no Google Cloud

1. No [Google Cloud Console](https://console.cloud.google.com/), com a **mesma conta** do canal, crie o projeto
   `viral-shorts-studio`.
2. **APIs e Serviços → Biblioteca** → `YouTube Data API v3` → **Ativar**.
3. **Google Auth Platform** (tela de permissão OAuth):
   - Tipo de usuário: **Externo**.
   - Nome do app e seu e-mail.
   - Escopo: `https://www.googleapis.com/auth/youtube.upload`.
   - Em **Público-alvo**, clique em **Publicar app** para mudar de "Testando" para **"Em produção"**.
     Em "Testando", o token expira a cada 7 dias e o upload automático para de funcionar.
     O app pode continuar "não verificado": na autorização aparece um aviso; clique em
     **Avançado → Acessar** (é o seu próprio app).
4. **Credenciais → Criar credenciais → ID do cliente OAuth → App para computador** → **Fazer download do JSON**
   e renomeie para `client_secret.json`.

---

## Passo 3 — Gerar o token (uma única vez, no seu computador)

1. `pip install -r requirements.txt`
2. Coloque o arquivo em `credentials/client_secret.json`.
3. Rode:
   ```bash
   python scripts/upload_youtube.py --auth-only
   ```
4. No navegador, escolha o **canal** e clique em **Permitir**. O token é salvo em
   `credentials/youtube_token.json`.

A pasta `credentials/` está no `.gitignore`. Nunca faça `git add` nela.

---

## Passo 4 — Secrets do GitHub

No repositório: **Settings → Secrets and variables → Actions → New repository secret**.

| Nome | Obrigatório? | Conteúdo |
| --- | :---: | --- |
| `YOUTUBE_CLIENT_SECRET` | Sim | Todo o JSON de `credentials/client_secret.json` (compartilhado entre os 2 canais) |
| `YOUTUBE_TOKEN` | Sim (Canal 1) | Todo o JSON de `credentials/youtube_token.json` (Canal 1 — `roblox`) |
| `YOUTUBE_TOKEN_CURIOSIDADES` | Sim (Canal 2) | Todo o JSON de `credentials/youtube_token_curiosidades.json` (Canal 2 — `curiosidades`) |
| `CLOUDFLARE_ACCOUNT_ID` | Recomendado | Account ID da sua conta gratuita Cloudflare Workers AI |
| `CLOUDFLARE_API_TOKEN` | Recomendado | Token API Cloudflare com permissão `Workers AI: Read/Edit` (`flux-2-klein-4b`) |
| `NVIDIA_API_KEY` | Recomendado | Chave gratuita `nvapi-...` do NVIDIA Build (fallback rápido de imagens — Passo 8) |
| `FB_PAGE_ID` | Opcional | ID numérico da Página do Facebook para Reels/Vídeos automáticos |
| `FB_PAGE_ACCESS_TOKEN` | Opcional | Page Access Token de longa duração da Página principal do Facebook |
| `FB_PAGE_ID_CURIOSIDADES` | Opcional | ID de uma 2ª Página do Facebook exclusiva do Canal 2 *(se omitido, vídeos novos usam `FB_PAGE_ID`)* |
| `FB_PAGE_ACCESS_TOKEN_CURIOSIDADES` | Opcional | Token da 2ª Página do Facebook (se configurada) |
| `HF_TOKEN` | Opcional | Token do Hugging Face para animar cenas-chave via ZeroGPU (`animate_scenes.py`) |

Opcional: em **Variables**, crie `SCHEDULE_PRIVACY` (`private`, `unlisted` ou `public`) para definir a
privacidade dos uploads do cron. Sem ela, o padrão é `private`.

---

## Passo 5 — Como os vídeos são produzidos e publicados (2 Canais Isolados)

1. **Produção & Roteiro (na sua máquina ou agente):** peça ao agente `produtor-shorts-autonomo` (veja [`docs/PROMPTS-E-AGENTES.md`](PROMPTS-E-AGENTES.md)) ou crie pelo Estúdio Web (`npm run dev`, porta `3000`). O projeto nasce em `projects/<slug>/project.json` com `"status": "draft"` + `decisions.md`.
2. **Geração de Imagens via GitHub Actions:** suba a branch e dispare **Actions → Generate Images (`generate-images.yml`)** (`provider=auto`, `mark_ready=false`, 1 projeto por vez). Ele gera em cascata **Cloudflare → NVIDIA NIM → HF Spaces → AI Horde** e commita em `projects/<slug>/assets/`.
3. **Render Local `--strict` & QA Visual:** rode `python3 scripts/render_short.py --project projects/<slug>/project.json --output renders/<slug>.mp4 --strict`, inspecione `renders/<slug>.contact_sheet.jpg` e **só então** mude `"status"` para `"ready"`.
4. **Publicação automática (GitHub Actions):** o workflow `.github/workflows/render-and-upload.yml` mantém filas totalmente separadas e resolve slots livres via `scripts/next_slot.py`:
   - **Canal 1 (`roblox`):** Seg–Sáb `12h17` / `18h17` BRT e Domingo `10h17` BRT (`16:9`) → usa `YOUTUBE_TOKEN` (e `FB_PAGE_ID`/`FB_PAGE_ACCESS_TOKEN`).
   - **Canal 2 (`curiosidades`):** Seg–Sáb `12h37` / `18h37` BRT e Domingo `10h37` BRT (`16:9`) → usa `YOUTUBE_TOKEN_CURIOSIDADES` (e `FB_PAGE_*_CURIOSIDADES` ou fallback da Página principal para vídeos novos).
5. **Manual & Agendamento:** em **Actions → Render & Upload YouTube Short → Run workflow**, escolha `channel` (`roblox` ou `curiosidades`), `project_path`, `upload=true`, `privacy=public`, `animate=true` e deixe `publish_now=false` (padrão agendado).
6. **Backup no Google Drive (recomendado):** após lotes de upload, rode `python3 scripts/archive_actions_artifacts.py --delete` para salvar os `.mp4` em `YouTube /github-actions-backup/{roblox|curiosidades}` e manter o armazenamento de artifacts do Actions em `0` (limite de `0,5 GB/mês` no GitHub Free).

Confira os primeiros uploads no YouTube Studio antes de mudar `SCHEDULE_PRIVACY` para `public`.

---

## Passo 6 — Configurar o 2º Canal (Curiosidades) vinculado à mesma conta Google

Você **não** precisa criar outro e-mail Google nem outro projeto no Google Cloud: basta criar um **canal secundário (Conta de Marca / Brand Account)** dentro da sua conta atual e gerar **apenas um novo token OAuth** apontando para esse segundo canal.

### 1. Criar o novo canal no YouTube
1. Acesse [youtube.com/account](https://www.youtube.com/account) logado na sua conta Google atual e clique em **Criar um novo canal** (dê nome e @handle focados em curiosidades/mistérios).
2. No [YouTube Studio](https://studio.youtube.com/), clique na sua foto no canto superior direito → **Alternar conta** e selecione o **novo canal de Curiosidades**.
3. Vá em **Configurações → Canal**:
   - **Qualificação para recursos:** ative os **Recursos intermediários** confirmando o telefone por SMS.
   - **Informações básicas → Palavras-chave:** adicione apenas termos de curiosidades/mistérios/ciência/história (nunca coloque `roblox`).

### 2. O que NÃO precisa mudar (continue usando igual)
- **Mesmo Google Cloud Console:** não crie outro projeto nem outra credencial OAuth.
- **Mesmo `YOUTUBE_CLIENT_SECRET` (`credentials/client_secret.json`):** continua idêntico para os dois canais.
- **Mesmos tokens de IA/render:** `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `NVIDIA_API_KEY` e `HF_TOKEN` continuam os mesmos.
- **Importante:** confirme no Google Cloud Console → **Google Auth Platform → Público-alvo** se o status está **Em produção** (se estiver em *"Testando"*, os tokens dos dois canais vencem a cada 7 dias).
- **Cota compartilhada:** o mesmo projeto Google Cloud tem ~10.000 unidades/dia (~6 uploads somando os dois canais). Com 2 Shorts no Canal Roblox + 2 Shorts no Canal Curiosidades (4/dia), você fica dentro da cota gratuita.

### 3. O que você PRECISA gerar (1 token novo + 1 secret no GitHub)
1. Na sua máquina, dentro da pasta do repositório, rode:
   ```bash
   python scripts/upload_youtube.py --auth-only --channel curiosidades
   ```
2. O navegador vai abrir a tela de login do Google:
   - Entre com a sua conta Google.
   - **Na etapa seguinte, o Google vai mostrar uma lista com seus canais:** escolha **especificamente o novo canal de Curiosidades** (não escolha o canal de Roblox!).
   - Clique em **Avançado → Acessar** (se aparecer aviso de app não verificado) e depois em **Permitir**.
3. O script salvará o arquivo **`credentials/youtube_token_curiosidades.json`** (sem mexer no `youtube_token.json` do canal Roblox).
4. No GitHub do repositório (**Settings → Secrets and variables → Actions → New repository secret**):
   - Crie o secret obrigatório **`YOUTUBE_TOKEN_CURIOSIDADES`** e cole todo o JSON de `credentials/youtube_token_curiosidades.json`.
   - *(Opcional — Facebook separado do Canal 2)* Se quiser publicar os Shorts de Curiosidades em uma **2ª Página do Facebook**, crie também **`FB_PAGE_ID_CURIOSIDADES`** e **`FB_PAGE_ACCESS_TOKEN_CURIOSIDADES`**. Se não configurar, os **vídeos novos** do Canal 2 compartilham automaticamente a Página principal (`FB_PAGE_ID`/`FB_PAGE_ACCESS_TOKEN`), enquanto vídeos antigos já postados (`facebook_upload.json` existente) não são duplicados.

### 4. Testar o primeiro envio no Canal 2
1. Rode em **Actions → Render & Upload YouTube Short → Run workflow**:
   - `channel`: `curiosidades`
   - `project_path`: `projects/curiosidade-<seu-piloto>/project.json`
   - `privacy`: `private`
   - `upload`: `true`
2. Confirme no YouTube Studio do **novo canal** que o Short apareceu lá como privado (e **não** no canal Roblox) antes de agendar em `public`.

---

## Passo 7 — Limites Gratuitos & Cadência Diária (2 Shorts/dia por canal)

O sistema suporta **2 Shorts por dia em cada canal (4 Shorts/dia no total)** mais **1 Vídeo Longo (`16:9`) no domingo por canal**, com mesclagem automática no Canal 2:
- **Enquanto houver vídeos antigos de Curiosidades na fila:** às **`12h37 BRT`** sobe **1 vídeo antigo** por dia (e no domingo às `10h37 BRT` o antigo longo) e às **`18h37 BRT`** sobe **1 vídeo novo** — mesclando **1 antigo + 1 novo por dia**. (Se não houver vídeo novo pronto no dia, sobe apenas o antigo das `12h37`.)
- **Depois que acabarem todos os antigos:** tanto `12h37` quanto `18h37 BRT` passam a subir **2 vídeos novos por dia** automaticamente, sem alterar nada no workflow.

### Teto de cada serviço gratuito com 4 Shorts/dia (~32–36 imagens/dia)

| Serviço | Limite Gratuito | Uso com 4 Shorts/dia | Comportamento / Recomendação |
| --- | --- | --- | --- |
| **YouTube Data API v3** (GCP compartilhado) | `10.000` unidades/dia (~6 uploads de `1.600` u.) | `~6.400` unidades/dia (4 uploads) | Aguenta com folga. **Nunca** dispare mais de **5 uploads totais no mesmo dia** (somando crons + agendamentos manuais), pois a cota só renova à meia-noite (horário do Pacífico). |
| **Cloudflare Workers AI** (`flux-2-klein-4b`) | `10.000` Neurons/dia | `32–36` imagens/dia (2×6 Roblox + 2×10–12 Curiosidades) | Fica próximo do teto diário (especialmente em dias com Vídeo Longo). Se zerar, `generate_images.py` cai automaticamente para **NVIDIA NIM → HF Spaces → AI Horde**. Recomendado configurar a **`NVIDIA_API_KEY` gratuita** (Passo 8) e reaproveitar cenas da biblioteca local / Archive.org sempre que possível. |
| **Hugging Face ZeroGPU** (`animate_scenes.py`) | Poucos minutos de GPU/dia (~3–6 clipes curtos) | Até `12` cenas animadas/dia (4×3) | Costuma bater o limite nos vídeos da tarde, **sem quebrar a publicação**: o workflow detecta o limite automaticamente e renderiza o vídeo com **Ken Burns + transições + SFX**. |
| **GitHub Actions** | **Ilimitado** (repo público) / `2.000` min/mês (repo privado) + `0,5 GB/mês` artifacts | `~3–12 min` por vídeo (maior quando HF ZeroGPU anima cenas) | **Recomendado manter o repositório público** (todos os Secrets continuam privados) para minutos ilimitados e usar `archive_actions_artifacts.py --delete` para zerar o uso de `0,5 GB` de artifacts. |
| **Facebook Graph API** | Bem acima de 4 Reels/dia | `4` Reels/dia na mesma Página | Tecnicamente dentro do limite sem restrições da API. |

---

## Passo 8 — Criar a `NVIDIA_API_KEY` gratuita (fallback rápido de imagens)

1. Acesse [build.nvidia.com](https://build.nvidia.com/) e clique em **Login / Sign Up** (pode criar conta gratuita com seu e-mail e verificar telefone se solicitado — não precisa cadastrar cartão).
2. Após entrar, abra diretamente a página do modelo [FLUX.2-klein-4b no catálogo NVIDIA](https://build.nvidia.com/black-forest-labs/flux.2-klein-4b) (ou clique no ícone do seu perfil no canto superior direito → **API Keys**).
3. Clique em **Get API Key** → **Generate Key** (ou **+ Generate API Key**), dê um nome (ex.: `viral-shorts-studio`) e **copie a chave** que começa com **`nvapi-...`** (ela só aparece completa na hora da criação).
4. **No GitHub Actions:** abra o repositório → **Settings → Secrets and variables → Actions → New repository secret**:
   - **Name:** `NVIDIA_API_KEY`
   - **Secret:** cole a chave `nvapi-...` e salve.
5. *(Opcional — para uso local na sua máquina)* Salve apenas a chave `nvapi-...` dentro de `credentials/nvidia_api_key.txt` (já ignorado pelo `.gitignore`) ou defina `NVIDIA_API_KEY=nvapi-...` no seu `.env` local.
6. O `scripts/generate_images.py` já reconhece a chave automaticamente usando o modelo `black-forest-labs/flux.2-klein-4b` (mesma família FLUX.2 do Cloudflare, mantendo o estilo visual consistente) sempre que o Cloudflare atingir o limite diário.


