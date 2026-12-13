# AGENTS.md — Guia de Agentes (`viral-shorts-studio`)

Fábrica **local e gratuita** de YouTube Shorts narrados: pauta → roteiro → `project.json` → imagens → render
`9:16` (edge-tts + FFmpeg) → fila → publicação automática pelo GitHub Actions.

## 1. Regras fixas
- **NUNCA** conecte `https://mcp.openart.ai/mcp` nem chame ferramentas `openart_*`. As skills adaptadas de
  `OpenArt-AI/skills` (licença MIT em `THIRD_PARTY_LICENSES/OPENART-SKILLS-MIT.txt`) foram reescritas para o
  fluxo local; as que não servem ao canal estão em `_arquivo/` e não devem ser usadas.
- **SEMPRE pesquise o que está funcionando agora antes de gerar qualquer vídeo:** rode
  `python3 scripts/research_shorts.py --query "<NICHO>" --days 14 --json` (com fallback de busca web se a rede
  bloquear) e registre as referências encontradas e o padrão viral escolhido em `projects/<slug>/decisions.md`.
  Nunca crie `project.json` sem essa pesquisa registrada.
- **Publicação híbrida garantida (sem depender só do cron do Actions):** o agente **nunca** executa
  `upload_youtube.py` / `upload_facebook.py` localmente com credenciais; quem faz upload é sempre o workflow
  `.github/workflows/render-and-upload.yml`. Porém, sempre que o usuário pedir para gerar vídeos:
  1. **Poste 1 vídeo NA HORA** disparando `render-and-upload.yml` (`upload=true`, `privacy=public`,
     `animate=true`, sem `publish_at`) para o próximo projeto pronto sem `upload.json`.
  2. **Agende nativamente os demais vídeos prontos** (YouTube `publishAt` + Facebook `scheduled_publish_time`)
     disparando `render-and-upload.yml` com `upload=true`, `privacy=public`, `animate=true` e `publish_at`
     nos próximos horários livres da grade (Seg–Sáb `12h17` = `15:17Z` e `18h17` = `21:17Z` BRT para Shorts
     `9:16`; Domingo `10h17` = `13:17Z` BRT para Vídeo Longo `16:9`), respeitando o teto diário de 4–5
     uploads na API do YouTube e conferindo `projects/*/upload.json` para não colidir horários.
  3. O cron diário do workflow permanece ativo como rede de segurança para eventuais projetos não agendados.
- **Separação visual obrigatória:** vídeos de **Roblox** (`roblox-*`) devem usar sempre **imagens 3D blocky
  estilo jogo Roblox** (`3D blocky Roblox game aesthetic`) — **nunca** `papercraft`. Vídeos de **Curiosidade**
  (`curiosidade-*`) devem usar a estética **Papercraft** (diorama pop-up em papel cartão da skill `papercraft`).
- **Ordem obrigatória de postagem (alternância estrita 1:1):** nos Shorts (`9:16`), siga sempre a sequência
  **1 Curiosidade (Papercraft) → 1 Roblox (3D Blocky)**. Nunca publique dois Shorts de Curiosidade seguidos
  nem dois de Roblox seguidos. Confira sempre o último Short publicado em `STATE.md` e `projects/*/upload.json`
  antes de produzir/postar o próximo.
- **Anti-duplicação em PRs:** se o workflow `render-and-upload.yml` for disparado em uma branch de feature,
  o merge para `main` só deve ocorrer **depois** que o workflow gravar `upload.json` na branch (para evitar
  que o cron em `main` publique o mesmo vídeo duas vezes).
- Nunca leia, imprima ou commite `credentials/`, `.env` ou valores de TOKEN/SECRET.

## 2. Início e fim de sessão
1. Leia `STATE.md` primeiro.
2. Ao terminar mudanças de código ou skills: `node --test tests/validate.test.mjs` e atualize `STATE.md`.
3. Commit + push só quando houver mudança pronta. Push em `projects/**/project.json` dispara um render de
   conferência no Actions (não sobe vídeo).
4. `perf-stack` é opcional: use as ferramentas dela só se já estiverem instaladas (o setup é para Linux).

## 3. Roteamento
| Pedido | Agente / Skill principal | Apoio |
| --- | --- | --- |
| Produzir Shorts sozinho, do zero até a fila | `produtor-shorts-autonomo` | todas abaixo |
| Pesquisar Shorts em alta para escolher nicho | `youtube-trend-hunter` (`pesquisador-tendencias-shorts`) | `scripts/research_shorts.py` |
| Analisar vídeo viral (URL ou `.mp4`) e criar história original | `analyze-viral-video` (`analisador-videos-virais`) | `scripts/analyze_video.py`, `shot-plan`, `ganchos-shorts` |
| Criar Short a partir de um print | `shorts-from-screenshot` | `shot-plan`, `ganchos-shorts` |
| Planejar roteiro, cenas e `project.json` | `shot-plan` | `ganchos-shorts` |
| Criar e escolher o gancho (0-3 s) | `ganchos-shorts` | `shot-plan` |
| Criar CTA falado, descrição e comentário fixado sem engagement bait | `ctas-shorts` | `shot-plan`, `ganchos-shorts` |
| Criar vídeo explicativo/curiosidade estilo colagem editorial Vox | `vox-explainer` | `ganchos-shorts`, `one-take` |
| Criar vídeo com estética artesanal de diorama pop-up em papel cartão | `papercraft` | `ganchos-shorts`, `one-take` |
| Refinar continuidade visual em plano-sequência e `motion_prompt` | `one-take` | `shot-plan`, `scripts/animate_scenes.py` |
| Cortar vídeos longos em clipes verticais `9:16` com checklist anti-rejeição | `ai-clipping` | `ganchos-shorts`, `video-resize`, FFmpeg |
| Renderizar ou conferir o `.mp4` | `local-shorts-render` | `scripts/render_short.py` |
| Metadados e publicação | `youtube-shorts-uploader` | workflow / `scripts/upload_youtube.py` |
| Mudar a proporção de um vídeo pronto | `video-resize` | FFmpeg |

<!-- orbita-governance:start -->
## ORBITA Governance Addendum (STANDARD Level)

> Existing project domain rules above remain fully in force.
> **Authority hierarchy:** Human Owner > this `AGENTS.md` > `.agents/rules/*` > `.agents/skills/*`.
> **Language policy:** All internal governance artifacts (`HANDOFF.md`, `.agents/rules/*`, `scripts/governance/*`, commit messages, PRs) MUST be written in **English**. User-facing responses MAY be in **Portuguese (PT-BR)**.

- **Session handoff:** read and update `HANDOFF.md` at session start/end (validated by `node scripts/governance/check-handoff.mjs`).
- **Mandatory governance check:** run `node scripts/governance/check-all.mjs` (zero-deps Node 22+) before committing.
- **On-demand Skills (§2.2.1):** consult `.agents/skills-catalog.json` and `.agents/rules/skills-governance.md` before loading any `SKILL.md`; never delete Skills without approval; simple tasks use no Skills.
- **Modular rules:** `.agents/rules/risk-and-gates.md` (N1/N2/N3 & stop limits), `.agents/rules/git-and-security.md` (branches, secrets, barriers).
- **Git & N3 safety:** work on a dedicated branch; never commit/push secrets; merging to `main`, force-pushing, rewriting shared history, or deleting Skills require explicit Human Owner approval (N3).
- **Loop limits:** stop and escalate after 2 identical failures, 2 rounds without verifiable progress, or 5 iterations.
<!-- orbita-governance:end -->
