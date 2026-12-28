# Mapa de Prompts, Agentes e Skills (`docs/PROMPTS-E-AGENTES.md`)

Este guia organiza **todas as camadas de prompt** do **Viral Shorts Studio** — de onde cada regra vem, como os agentes e skills se encaixam, e como escrever `visual_prompt`, `motion_prompt` e `project.json` sem erros.

---

## 1. Hierarquia de Autoridade dos Prompts

Quando um agente de IA trabalha neste repositório, ele segue esta ordem estrita de prioridade:

```text
1. Usuário (Human Owner)
2. AGENTS.md                     -> Regras fixas dos 2 canais, fluxo obrigatório e roteamento rápido
3. .agents/rules/*.md            -> Regras operacionais vivas (QA visual, segurança, economia de tokens)
4. .agents/agents/*.md           -> Prompts de sistema dos 3 agentes especializados
5. .agents/skills/*/SKILL.md     -> 14 skills modulares carregadas sob demanda via skills-catalog.json
6. references/<trilha>/spec.md   -> Especificação visual, narrativa e de ritmo de cada trilha
```

### Regras em `.agents/rules/`
| Arquivo | Função |
| :--- | :--- |
| [`.agents/rules/learned-fixes.md`](../.agents/rules/learned-fixes.md) | **Memória viva de QA:** erros já corrigidos (isolamento dos 2 canais, frases que disparam `3030` na Cloudflare, evitar personagens duplicados, duração `45–55s`, CTAs sem *engagement bait*, cotas gratuitas). Deve ser lido antes de toda produção. |
| [`.agents/rules/token-efficiency.md`](../.agents/rules/token-efficiency.md) | Economia de contexto: não varrer `_arquivo/`, `node_modules/`, `renders/` nem binários; carregar skills sob demanda. |
| [`.agents/rules/skills-governance.md`](../.agents/rules/skills-governance.md) | Sincronização obrigatória entre `.agents/skills/*/SKILL.md` e `.agents/skills-catalog.json`. |
| [`.agents/rules/risk-and-gates.md`](../.agents/rules/risk-and-gates.md) | Classificação de risco `N1/N2/N3` e limites de tentativas antes de parar. |
| [`.agents/rules/git-and-security.md`](../.agents/rules/git-and-security.md) | Branch dedicada, zero segredos no Git e aprovação humana (`N3`) para merge na `main`. |

---

## 2. Os 3 Agentes Autônomos (`.agents/agents/`)

| Agente | Arquivo | Quando usar | Entrada → Saída |
| :--- | :--- | :--- | :--- |
| **`produtor-shorts-autonomo`** | [`.agents/agents/produtor-shorts-autonomo.md`](../.agents/agents/produtor-shorts-autonomo.md) | Produzir 1 ou mais Shorts (`9:16`) ou Longos (`16:9`) **ponta a ponta** (pesquisa → roteiro → imagens via Actions → render `--strict` → QA Contact Sheet → agendamento → backup no Drive). | Nicho (`roblox`, `curiosidade`, `longo`) + quantidade → `projects/<slug>/` completo + agendado. |
| **`pesquisador-tendencias-shorts`** | [`.agents/agents/pesquisador-tendencias-shorts.md`](../.agents/agents/pesquisador-tendencias-shorts.md) | Descobrir os Shorts mais virais do momento por nicho usando `scripts/research_shorts.py` e mapear padrões de título/gancho. | Tema/nicho → ranking real de vídeos + 3 ideias replicáveis. |
| **`analisador-videos-virais`** | [`.agents/agents/analisador-videos-virais.md`](../.agents/agents/analisador-videos-virais.md) | Fazer engenharia reversa de um vídeo viral real (URL ou `.mp4`) via `scripts/analyze_video.py --write-spec` e gerar roteiros 100% originais no mesmo ritmo. | URL/`.mp4` → `spec.md` + dissecação em 6 blocos + 3 ângulos originais. |

### Exemplos prontos de comandos para o agente
- **Lote diário (os 2 canais):** *"Produza 2 Shorts de Roblox e 2 Shorts de Curiosidades para o próximo dia livre, gere as imagens via Actions, valide os contact sheets e agende."*
- **Multiplicação `1 → 3`:** *"Analise esta URL `<URL>` com `analisador-videos-virais` e produza 3 ângulos originais sem repetir personagens."*
- **Especial de Domingo `16:9`:** *"Crie o próximo compilado 16:9 de Roblox reutilizando 6 Shorts recentes ainda não compilados, validando com `--strict`."*

---

## 3. Catálogo das 15 Skills Modulares (`.agents/skills/`)

As 15 skills são catalogadas em [`.agents/skills-catalog.json`](../.agents/skills-catalog.json) e carregadas **sob demanda**:

### A. Pesquisa & Engenharia Reversa
| Skill | Função |
| :--- | :--- |
| [`youtube-trend-hunter`](../.agents/skills/youtube-trend-hunter/SKILL.md) | Pesquisa Shorts em alta no YouTube por nicho (`scripts/research_shorts.py`) e identifica padrões de título e retenção. |
| [`analyze-viral-video`](../.agents/skills/analyze-viral-video/SKILL.md) | Disseca vídeo completo (URL ou `.mp4`) com `scripts/analyze_video.py`, extraindo estrutura narrativa, cortes e virada final. |
| [`shorts-from-screenshot`](../.agents/skills/shorts-from-screenshot/SKILL.md) | Recebe um print (screenshot) de Short/Reel/TikTok e faz engenharia reversa de gancho, legenda e ritmo. |

### B. Roteiro, Gancho Retenção v2 & Loop/CTA
| Skill | Função |
| :--- | :--- |
| [`viral-hooks-engine`](../.agents/skills/viral-hooks-engine/SKILL.md) | **Motor 0–3s & Loop Sem Costura (MIT):** `snap_zoom`, `hook_sfx` em `0.0s`, público duplo (Mães 25–44 + Crianças no Canal 1) e retenção rápida `32–42s` no Canal 2. |
| [`ganchos-shorts`](../.agents/skills/ganchos-shorts/SKILL.md) | Gera e pontua 3 ganchos distintos em **≤ 8–9 palavras (`0–2.5s`)** para a Cena 1. |
| [`shot-plan`](../.agents/skills/shot-plan/SKILL.md) | Planeja o roteiro cena a cena (`28–36s` Canal 1 · `32–42s` Canal 2) e gera `projects/<slug>/project.json`. |
| [`ctas-shorts`](../.agents/skills/ctas-shorts/SKILL.md) | Cria fechamentos em **Loop Sem Costura**, dilemas 50/50 secos e comentários fixados sem *engagement bait*. |

### C. Direção Visual & Continuidade
| Skill | Função |
| :--- | :--- |
| [`one-take`](../.agents/skills/one-take/SKILL.md) | Continuidade visual em plano-sequência (elemento-âncora entre cenas, direção de câmera e pausas secas `static`). |
| [`vox-explainer`](../.agents/skills/vox-explainer/SKILL.md) | Estética editorial estilo Vox (colagem em papel rasgado e ritmo jornalístico). |
| [`papercraft`](../.agents/skills/papercraft/SKILL.md) | *(Legado — preservada para histórico)* Estética de diorama pop-up em papel cartão; **proibida** em projetos novos dos Canais 1 e 2. |

### D. Render, Recorte, Upload & Economia
| Skill | Função |
| :--- | :--- |
| [`local-shorts-render`](../.agents/skills/local-shorts-render/SKILL.md) | Render local com `scripts/render_short.py --strict` (`edge-tts` + FFmpeg + `snap_zoom` + `hook_sfx` + `silenceremove` + `.contact_sheet.jpg`). |
| [`ai-clipping`](../.agents/skills/ai-clipping/SKILL.md) | Recorta vídeos longos `16:9` em clipes verticais `9:16` com área segura e pontuação de gancho/payoff. |
| [`video-resize`](../.agents/skills/video-resize/SKILL.md) | Converte proporção de vídeos prontos (`16:9 ↔ 9:16`) com FFmpeg local. |
| [`youtube-shorts-uploader`](../.agents/skills/youtube-shorts-uploader/SKILL.md) | Prepara o bloco `youtube` do `project.json` (`#Shorts`, `made_for_kids`, `contains_synthetic_media`) e o fluxo de upload via Actions. |
| [`perf-stack`](../.agents/skills/perf-stack/SKILL.md) | Boas práticas opcionais de performance e compressão de contexto em sessões longas de código. |

---

## 4. As 4 Trilhas de Referência (`references/*/spec.md`)

| Trilha | Canal | Formato | Cenas / Duração (Retenção v2) | Estética & Preset | Spec |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **`roblox-shorts`** | Canal 1 (`roblox`) | `9:16` | **8 cenas rápidas (`28–36 s`)** | `3D blocky Roblox`, `roblox`, `+12%` / `+6Hz`, `snap_zoom`, `smoothleft` | [`references/roblox-shorts/spec.md`](../references/roblox-shorts/spec.md) |
| **`roblox-longos`** | Canal 1 (`roblox`) | `16:9` | Compilado / capítulos (`8–20 min`) | `3D blocky Roblox`, `roblox`, `+6Hz`, `fade` | [`references/roblox-longos/spec.md`](../references/roblox-longos/spec.md) |
| **`curiosidades-shorts`** | Canal 2 (`curiosidades`) | `9:16` | **10–12 cenas ultra-curtas (`32–42 s`)** | **Cinematográfico Sombrio**, `cinematic`, `+12%` / `-2Hz`, `snap_zoom`, `fadeblack` | [`references/curiosidades-shorts/spec.md`](../references/curiosidades-shorts/spec.md) |
| **`curiosidades-longos`** | Canal 2 (`curiosidades`) | `16:9` | 18–24 cenas / 4–6 capítulos (`8–12 min`) | **Cinematográfico Documental**, `cinematic`, `-2Hz`/`+0Hz`, `fadeblack` | [`references/curiosidades-longos/spec.md`](../references/curiosidades-longos/spec.md) |

---

## 5. Templates de `visual_prompt` e `motion_prompt`

### Canal 1 — Roblox (`3D Blocky`, `9:16`)
```text
Vertical 9:16, 3D blocky Roblox game aesthetic, [ambiente iluminado e colorido],
[1 personagem OU "exactly two distinct characters: <A> on the left, while a separate <B> on the right, no duplicate characters"],
[ação clara e expressiva], centered main subject, family friendly, no text, no watermark
```

### Canal 2 — Curiosidades (`Cinematográfico Fotorrealista / Sombrio`, `9:16`)
```text
Vertical 9:16, dark atmospheric cinematic documentary photography, photorealistic,
dramatic chiaroscuro lighting, shallow depth of field, 35mm film grain,
[sujeito principal e cenário documental de alto contraste],
centered main subject, no text, no watermark
```

### Guardrails Obrigatórios (evitam erro `3030` da Cloudflare e falhas de QA)
1. **Evite falsos-positivos `3030`:** não combine `"small blocky girl"`/`"kid"` com `"adult"`/`"policeman"` e evite `"tie ... ropes"` / `"untying ropes"` (prefira `"blocky inspector character"`, `"blocky townsfolk"`, `"glowing magnetic safety clamps"`).
2. **Evite personagens duplicados:** sempre que houver 2 avatares na mesma cena Roblox, use `"exactly two distinct characters: ... no duplicate characters"`.
3. **Sem texto na arte:** finalize sempre com `centered main subject, no text, no watermark` — as legendas são geradas pelo FFmpeg (`.ass`), nunca pela IA de imagem.
4. **Separação rígida de canais:**
   - Canal 1 (`roblox`): **nunca** fale a palavra `"Roblox"` em `narration` (use *"nessa cidade"*, *"nesse mundo"*, *"naquela escola"*); **proibido** `papercraft`.
   - Canal 2 (`curiosidades`): **proibido** `papercraft` e **proibido** `#roblox`/`roblox` em qualquer campo (`title`, `description`, `tags`, `visual_prompt`).
5. **`motion_prompt` (para cenas com `"animate": true`):** 1 frase curta em inglês descrevendo movimento suave de câmera + ação principal (ex.: *"Slow dramatic push-in toward the glowing blue atmosphere encircling dark Earth from orbit"*).

---

## 6. Estrutura Anotada do `project.json` (Retenção v2)

```json
{
  "title": "Título legível do vídeo",
  "channel": "roblox | curiosidades",
  "status": "draft | ready",
  "aspect": "9:16 | 16:9",
  "voice": "pt-BR-AntonioNeural",
  "voice_rate": "+12%",
  "voice_pitch": "+6Hz (Roblox) | -2Hz (Curiosidades)",
  "trim_silence": true,
  "auto_punch_in": true,
  "caption_style": "word_highlight",
  "caption_preset": "roblox | cinematic | vox",
  "transition": "smoothleft | fadeblack | fade",
  "transition_duration": 0.22,
  "hook_sfx": "assets/sfx/impacto_seco.mp3 (Roblox) | assets/sfx/sub_drop_revelacao.mp3 (Curiosidades)",
  "bgm": "assets/bgm/curiosidade_cinematic_loop.mp3",
  "transition_sfx": "assets/sfx/swoosh_cinematico.mp3",
  "reference_notes": {
    "format": "Descrição breve do formato e referência usada",
    "skills_used": ["youtube-trend-hunter", "viral-hooks-engine", "ganchos-shorts", "ctas-shorts", "shot-plan"]
  },
  "scenes": [
    {
      "image": "assets/cena_01.jpg",
      "narration": "Gancho ultra-curto (<= 8-9 palavras, ~2.2s, sem falar 'Roblox').",
      "caption": "LEGENDA CURTA DE APOIO",
      "visual_prompt": "Prompt em inglês seguindo o template do canal.",
      "motion": "snap_zoom (Cena 1) | zoom_in | zoom_out | pan_left | pan_right | static",
      "animate": true,
      "motion_prompt": "Movimento de câmera para o HF ZeroGPU (usado quando animate=true)."
    }
  ],
  "youtube": {
    "title": "Título final com hashtags (#Shorts)",
    "description": "Descrição curta + dilema 50/50 + hashtags do canal.",
    "tags": ["curiosidades", "fatos reais", "shorts"],
    "category_id": "20 (Roblox) | 27 ou 24 (Curiosidades)",
    "language": "pt-BR",
    "made_for_kids": false,
    "contains_synthetic_media": true
  }
}
```

> **Checklist rápido antes de mudar `"status": "ready"`:**
> 1. `projects/<slug>/decisions.md` contém `## Pesquisa de tendências` + comentário fixado sugerido.
> 2. Todas as imagens foram geradas via `generate-images.yml` (ou reutilizadas de `assets/library/` / `projects/*/assets/`).
> 3. `render_short.py --strict` passou com 0 avisos (Shorts `< 58s`) e todas as células do `.contact_sheet.jpg` foram aprovadas visualmente.
