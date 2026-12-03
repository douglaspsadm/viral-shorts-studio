# Guia Passo a Passo — Conta Nova até Upload Automático via GitHub

Como criar o canal, gerar as credenciais do YouTube e deixar o repositório **privado** no GitHub publicando os
Shorts sozinho.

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

| Nome | Conteúdo |
| --- | --- |
| `YOUTUBE_CLIENT_SECRET` | todo o JSON de `credentials/client_secret.json` |
| `YOUTUBE_TOKEN` | todo o JSON de `credentials/youtube_token.json` |
| `HF_TOKEN` (opcional) | token do Hugging Face, só se for usar a animação de cenas |

Opcional: em **Variables**, crie `SCHEDULE_PRIVACY` (`private`, `unlisted` ou `public`) para definir a
privacidade dos uploads do cron. Sem ela, o padrão é `private`.

---

## Passo 5 — Como os vídeos são publicados

1. **Produção (na sua máquina):** peça ao agente `produtor-shorts-autonomo` no Antigravity, por exemplo
   "produza 3 Shorts de curiosidades de geografia". Ele cria `projects/<slug>/` com `project.json`, imagens e
   `decisions.md`, renderiza para conferir, marca `"status": "ready"` e faz push.
2. **Publicação (GitHub Actions):** todo dia às **17h de Brasília** o workflow
   `.github/workflows/render-and-upload.yml` pega o próximo projeto `ready` que ainda não tem `upload.json`,
   renderiza, sobe para o YouTube e grava `upload.json` com o link. Um vídeo por dia.
3. **Push** de um `project.json` só renderiza para conferência (o `.mp4` fica em **Actions → Artifacts**).
4. **Manual:** **Actions → Render & Upload YouTube Short → Run workflow**, escolhendo projeto, privacidade,
   agendamento, animação e se deve subir.

Confira os primeiros uploads no YouTube Studio antes de mudar `SCHEDULE_PRIVACY` para `public`.
