# Contribuindo com o Viral Shorts Studio

Contribuições são muito bem-vindas! Este projeto é **100% open-source sob licença MIT** e projetado para operar sem APIs pagas obrigatórias.

## Como configurar o ambiente local

1. **Pré-requisitos:** Python `3.10+`, Node.js `20+` e `ffmpeg` no `PATH`.
2. **Instale as dependências:**
   ```bash
   pip install -r requirements.txt
   npm install
   ```
3. **Suba o Estúdio Web (opcional):**
   ```bash
   npm run dev
   # Acesse http://localhost:3000
   ```

## Fluxo de contribuição

1. Crie uma branch dedicada a partir da `main`:
   ```bash
   git checkout -b feat/minha-melhoria
   ```
2. Faça alterações enxutas e mantenha a separação editorial/visual descrita em [`AGENTS.md`](AGENTS.md) e [`docs/PROMPTS-E-AGENTES.md`](docs/PROMPTS-E-AGENTES.md).
3. Antes de abrir o Pull Request, valide tudo localmente:
   ```bash
   npm run test:repo
   node scripts/governance/check-all.mjs
   npm run lint
   ```
4. Abra um Pull Request explicando o motivo da mudança e como testou.

## Regras importantes

- **Nunca commite segredos:** nada de `.env`, `credentials/`, `client_secret.json`, tokens OAuth ou chaves de API. Veja [`SECURITY.md`](SECURITY.md).
- **Skills e Agentes:** ao adicionar ou alterar uma skill em `.agents/skills/<nome>/SKILL.md`, mantenha `.agents/skills-catalog.json` sincronizado e confira se `node scripts/governance/check-all.mjs` passa sem avisos.
- **Licenças de terceiros:** se adaptar alguma skill ou recurso externo compatível com MIT, inclua o aviso original em `THIRD_PARTY_LICENSES/`.
