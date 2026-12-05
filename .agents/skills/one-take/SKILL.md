---
name: one-take
description: Direção de continuidade visual em plano-sequência para Shorts e Vídeos Longos no viral-shorts-studio — evita sensação de "slides soltos" conectando cada cena à anterior por elemento-âncora, direção de câmera e alternância de movimento com pausas secas (static) no project.json e nos motion_prompt do ZeroGPU.
---

# One Take (Direção de Continuidade e Plano-Sequência)

Guia de direção visual e ritmo para transformar sequências de cenas do `project.json` em uma **narrativa contínua que flui sem sensação de apresentação de slides**.

> **Nota de autoria e licença:** esta skill é uma especificação autoral em PT-BR baseada em princípios gerais de direção cinematográfica de continuidade e plano-sequência para o pipeline local (`render_short.py` + `animate_scenes.py`). **Não** inclui código, scripts ou templates do repositório `feitangyuan/onetake` (que usa licença *PolyForm Noncommercial 1.0.0*, restrita a uso não comercial).

## Quando usar

- Ao revisar ou refinar qualquer `project.json` (3D blocky, `vox-explainer`, `papercraft` ou compilados `16:9`) antes de gerar as imagens e animar as cenas.
- Especialmente útil para elevar a retenção média em Shorts (> 85%) e evitar cortes bruscos que derrubam a atenção.

## 1. Regra da Ponte Visual (o que sobrevive de uma cena para a outra)

Nunca desenhe cenas isoladas. Em cada troca da Cena *N* para a Cena *N+1*, **pelo menos um elemento concreto precisa atravessar o corte**:
- **Objeto-âncora:** o objeto em destaque no fim da Cena *N* (ex.: relógio dourado, contrato, chave, farol, portão congelado) reaparece em nova escala ou posição na Cena *N+1*.
- **Continuidade de cor/luz:** a cor dominante de alerta ou destaque (ex.: brilho vermelho, aura dourada, aurora verde) puxa o olhar de uma cena para a seguinte.
- **Direção de movimento coerente:** se a Cena *N* aproxima de um detalhe (`zoom_in`), a Cena *N+1* pode abrir revelando a consequência (`zoom_out`) ou deslizar acompanhando o olhar do personagem (`pan_right`).

## 2. Ritmo e Contraste (movimento + pausa seca)

Cadência uniforme cansa o espectador. Varie a energia entre as cenas:
- **Cena 1 (Gancho):** entrada imediata em movimento (`zoom_in`, `"animate": true`) direto no ponto focal.
- **Cenas de desenvolvimento (2 a 4):** alterne abertura/contexto (`pan_right`, `zoom_out`, `pan_left`) com variação de enquadramento (plano aberto → médio → detalhe).
- **Cena 5 (Clímax / Virada):** aproximação dramática (`zoom_in`, `"animate": true`).
- **Cena 6 (Punchline / Fechamento):** **pausa seca (`static`, `"animate": false`)** — segurar a câmera parada no golpe final faz a frase e a imagem "cravarem" na memória.

## 3. Como escrever `motion_prompt` contínuo para o ZeroGPU (`animate_scenes.py`)

Para as cenas marcadas com `"animate": true` (3 por Short, máx. 6 por Longo), preencha `motion_prompt` descrevendo **um único movimento limpo de câmera + micro-ação do sujeito** que empurra o olhar para a próxima cena:
- **Aproximação de tensão:** `"Continuous smooth push-in camera movement toward the glowing focal object, subtle character reaction, natural motion blur, no hard cuts"`
- **Abertura de revelação:** `"Smooth continuous pull-back camera revealing the wider environment around the character, subtle ambient motion, cohesive lighting"`
- **Acompanhamento lateral:** `"Steady horizontal tracking shot following the subject across the scene, gentle parallax background, crisp focal subject"`

## 4. Checklist rápido antes de renderizar

1. Cada par de cenas consecutivas compartilha um elemento-âncora visual (personagem, objeto ou cor-guia)?
2. Nenhuma dupla de cenas seguidas repete o mesmo `motion`?
3. Existe pelo menos uma cena de respiro/impacto seco (`static`) na punchline final?
4. O sujeito principal permanece na zona segura central (livre das legendas `.ass` e da interface do YouTube Shorts / Facebook Reels)?
