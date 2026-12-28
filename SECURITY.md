# Política de Segurança (`SECURITY.md`)

## Segredos e Credenciais

Este repositório é **público** e **não armazena nenhuma credencial, token ou chave privada** no código-fonte nem no histórico do Git.

- **Uso local:** coloque arquivos sensíveis apenas em `credentials/` ou `.env` (ambos bloqueados no `.gitignore` e verificados por `scripts/governance/check-secrets.mjs`).
- **Automação (GitHub Actions):** todas as chaves (`YOUTUBE_CLIENT_SECRET`, `YOUTUBE_TOKEN`, `YOUTUBE_TOKEN_CURIOSIDADES`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `NVIDIA_API_KEY`, `FB_PAGE_*`, `HF_TOKEN`) devem ser configuradas exclusivamente em **Settings → Secrets and variables → Actions**.
- **Validação automática:** toda PR passa por `node scripts/governance/check-all.mjs`, que executa varredura determinística de segredos antes do merge.

## Como reportar uma vulnerabilidade ou vazamento acidental

Se você encontrar qualquer problema de segurança ou credencial exposta:

1. **Não** abra uma Issue pública expondo o segredo ou vetor de ataque.
2. Utilize o recurso **Security → Advisories → Report a vulnerability** no repositório do GitHub ou entre em contato diretamente com o mantenedor (`@douglaspsadm`).
3. Caso algum token tenha sido exposto acidentalmente em um fork, revogue imediatamente a credencial no respectivo provedor (Google Cloud Console, Cloudflare, NVIDIA Build, Meta Developers ou Hugging Face) antes de limpar o histórico Git.
