# Guia Passo a Passo — Conta Nova até Upload Automático via GitHub

Este guia explica **tudo do zero** para você criar a conta, gerar as credenciais gratuitas do YouTube e deixar o **repositório privado no GitHub** renderizando e subindo seus Shorts automaticamente (custo R\$ 0,00).

---

## Passo 1 — Criar a Conta Google e o Canal do YouTube

1. Crie uma **conta Google nova** exclusiva para o seu projeto de canais (ex.: `seuprojeto.shorts@gmail.com`).
2. Acesse o [YouTube](https://www.youtube.com/) logado nessa conta e crie o **canal** (pode escolher o nome provisório e ajustar depois).
3. **Obrigatório (libera uploads e evita travas):**
   - Entre no [YouTube Studio](https://studio.youtube.com/).
   - Vá em **Configurações (engrenagem) → Canal → Qualificação para recursos**.
   - Ative os **Recursos intermediários** confirmando seu **número de telefone via SMS**.
4. **Dica de aquecimento:** nos primeiros 2 a 3 dias de conta nova, assista a alguns Shorts do seu nicho e faça 1–2 uploads por dia (não suba 10 vídeos no mesmo minuto em conta recém-criada).

---

## Passo 2 — Criar as Credenciais Gratuitas no Google Cloud (10.000 unidades/dia grátis)

1. Acesse o [Google Cloud Console](https://console.cloud.google.com/) usando a **mesma conta Google** do canal.
2. No topo, clique em **Selecionar projeto → Novo projeto** (nome: `viral-shorts-studio`) e crie.
3. No menu lateral: **APIs e Serviços → Biblioteca** → pesquise **`YouTube Data API v3`** → clique em **Ativar**.
4. Vá em **APIs e Serviços → Tela de permissão OAuth** (ou *Google Auth Platform*):
   - Tipo de usuário: **Externo (External)** → Criar.
   - Preencha o nome do app (`Viral Shorts Studio`) e seu e-mail.
   - Em **Escopos**, adicione: `https://www.googleapis.com/auth/youtube.upload`.
   - Em **Público-alvo / Usuários de teste (Test users)**, adicione o **e-mail da sua conta Google do canal** *(obrigatório enquanto o app estiver em modo "Testando", senão dá erro `403 access_denied`)*.
5. Vá em **APIs e Serviços → Credenciais → Criar credenciais → ID do cliente OAuth**:
   - Tipo de aplicativo: **App para computador (Desktop app)**.
   - Clique em **Criar** e depois em **Fazer download do JSON**.
   - Renomeie o arquivo baixado para `client_secret.json`.

---

## Passo 3 — Gerar o `youtube_token.json` (1 única vez)

Como o GitHub Actions roda sem tela/navegador, você faz a autorização **1 única vez** para gerar o arquivo `youtube_token.json` (que contém o `refresh_token` permanente):

1. No seu computador (com Python instalado), baixe o repositório privado ou apenas o `scripts/upload_youtube.py` e `requirements.txt`:
   ```bash
   pip install -r requirements.txt
   ```
2. Coloque o `client_secret.json` dentro da pasta `credentials/client_secret.json`.
3. Rode:
   ```bash
   python3 scripts/upload_youtube.py --auth-only
   ```
4. Vai abrir o navegador do Google → escolha o **canal do YouTube** → clique em **Continuar / Permitir**.
5. O script vai salvar o arquivo `credentials/youtube_token.json`.

*(Nota: nunca faça `git add` nesses dois arquivos; o `.gitignore` já bloqueia a pasta `credentials/`.)*

---

## Passo 4 — Subir as Credenciais nos Secrets do GitHub (Seguro e Criptografado)

1. Abra seu repositório **privado** no GitHub: `https://github.com/douglaspsadm/viral-shorts-studio`
2. Vá em **Settings → Secrets and variables → Actions**.
3. Clique em **New repository secret** e crie **2 secrets**:
   - **Secret 1:**
     - Name: `YOUTUBE_CLIENT_SECRET`
     - Secret: abra `credentials/client_secret.json` no Bloco de Notas, copie **todo o conteúdo JSON** e cole aqui.
   - **Secret 2:**
     - Name: `YOUTUBE_TOKEN`
     - Secret: abra `credentials/youtube_token.json` no Bloco de Notas, copie **todo o conteúdo JSON** e cole aqui.

---

## Passo 5 — Rodar Tudo Automático na Nuvem!

Com os 2 Secrets salvos:
1. Sempre que você mandar um **print** aqui no chat (ou pedir para pesquisar tendências e gerar um Short), eu crio `projects/<nome-do-short>/project.json` e dou `git push`.
2. O workflow [`.github/workflows/render-and-upload.yml`](../.github/workflows/render-and-upload.yml) dispara automaticamente no GitHub:
   - Instala `ffmpeg` + `edge-tts`
   - Narra em PT-BR, gera legendas virais `.ass` e renderiza em `1080x1920`
   - Salva o `.mp4` nos **Artifacts** da execução (para você baixar se quiser)
   - Sobe automaticamente para o seu YouTube como **Privado** (rascunho seguro para você conferir e publicar em 2 cliques no YouTube Studio).
3. Você também pode disparar manualmente na aba **Actions → Render & Upload YouTube Short → Run workflow** escolhendo qualquer `project.json` e a privacidade desejada.
