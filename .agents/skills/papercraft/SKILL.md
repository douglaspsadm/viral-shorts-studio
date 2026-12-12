---
name: papercraft
description: Aplica a estética artesanal de diorama pop-up em papel cartão (folhas foscas, bordas cortadas com sombra colorida, lente macro tilt-shift e escala de maquete) na direção visual e geração de cenas em projects/<slug>/project.json (9:16 ou 16:9). Adaptada sob licença MIT de xikhar/papercraft para o pipeline local gratuito.
---

# Papercraft (Diorama Pop-Up em Papel Cartão)

Direção visual artesanal que transforma histórias, cenários e curiosidades em **maquetes pop-up fotografadas em papel cartão**: peças planas dobradas e encaixadas em camadas, acabamento 100% fosco, sombras suaves tingidas pela paleta do cenário e profundidade de campo macro (*tilt-shift*).

> **Adaptação local:** baseada nos princípios materiais de `xikhar/papercraft` (licença MIT em `THIRD_PARTY_LICENSES/PAPERCRAFT-MIT.txt`), adaptada para gerar `visual_prompt` e `motion_prompt` de alta consistência em `projects/<slug>/project.json` no pipeline local (`render_short.py` + `animate_scenes.py`).

## Quando usar

- **Vídeos de Curiosidade (`curiosidade-*`):** histórias e curiosidades de lugares reais, cidades, natureza, ciência, arquitetura, expedições ou mini-mundos.
- Quando quiser um visual tátil de maquete/livro pop-up que se destaca imediatamente no feed de Shorts (`9:16`) e vídeos longos (`16:9`).
- **NÃO usar em vídeos de Roblox (`roblox-*` / Roblox Storytime):** vídeos de Roblox devem sempre usar estética **3D blocky estilo jogo Roblox** (`3D blocky Roblox game aesthetic`), nunca papel dobrado ou diorama papercraft.

## 1. Modelo material obrigatório (o que faz parecer papel de verdade)

Inclua e preserve estas regras em todos os `visual_prompt` do projeto:

1. **Folhas planas com espessura de cartão:** formas construídas por corte, dobra e encaixe (árvores em cruz de papel, prédios dobrados como caixas, relevos em camadas empilhadas) — nunca aparência de plástico, argila ou 3D liso.
2. **100% fosco (dead matte):** iluminação difusa, sem reflexo especular, sem verniz ou brilho molhado.
3. **Luz lateral baixa + sombras coloridas pelo mundo:** luz principal lateral a 45–60° projetando sombras suaves com cor do ambiente (âmbar quente de dia, azul-lilás na neve, azul-marinho à noite) — nunca sombra preta dura.
4. **Borda cortada nítida:** contorno fino escuro na silhueta com filete claro apenas no lado voltado para a luz (nunca halo branco grosso de adesivo).
5. **Lente macro *tilt-shift* olhando de cima (40–55°):** faixa nítida no centro com desfoque suave acima e abaixo, reforçando a escala de miniatura artesanal; chão impresso preenchendo toda a moldura (sem borda de mesa aparente).
6. **Paleta própria do tema:** chão claro/dessaturado para que personagens e construções carreguem as cores fortes com 1–2 acentos contrastantes (creme em vez de branco puro; tinta escura em vez de preto chapado).

## 2. Bloco-base para `visual_prompt`

Repita esta assinatura em todas as cenas do mesmo projeto para travar a consistência:
- `handcrafted pop-up papercraft diorama photographed with macro tilt-shift lens from 45-degree angle, dead-matte cardstock paper pieces with thin cut edges and layered paper collage details, soft warm side lighting with colored ambient shadows, miniature scale world, centered main subject, no text, no watermark`
- Prefixe sempre com `Vertical 9:16,` (Shorts) ou `Horizontal 16:9,` (Longos).

## 3. Movimento e cota ZeroGPU

- Em cenas com `"animate": true` (3 intercaladas em Shorts; máx. 6 em Longos), use `motion_prompt` calmo de maquete viva:
  `"Gentle handcrafted papercraft diorama animation, subtle paper hinge sway and soft wind motion on layered cardstock pieces, smooth macro tilt-shift camera drift, dead-matte lighting preserved"`
- Nas cenas `"animate": false`, varie `motion` (`zoom_in`, `pan_right`, `zoom_out`, `pan_left`, `static`) sem repetir seguido.

## 4. Regras do canal

- Respeite o orçamento de 12 imagens novas/dia (6 cenas por Short).
- Nunca falar a palavra "Roblox" na narração (`narration`).
- Declare `"aspect"`, `"made_for_kids": false` e `"contains_synthetic_media": false` (estética artesanal estilizada).
- Valide com `python scripts/render_short.py --project projects/<slug>/project.json --aspect <9:16|16:9> --validate-only --strict`.
