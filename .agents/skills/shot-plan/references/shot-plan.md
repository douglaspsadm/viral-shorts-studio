# Plano de cenas

## Primeiro a cena funciona, depois vira imagem

O roteiro responde "o que acontece". O plano responde "o que o espectador vê agora e o que vê em seguida".
Plano bonito não salva cena que não funciona no texto.

## O que cada cena define

| Campo do `project.json` | O que é | Regra |
| --- | --- | --- |
| `narration` | Texto falado exato da cena | 8-25 palavras, frase que soa falada; sem rubricas |
| `visual_prompt` | Descrição da imagem da cena | Sujeito + ação congelada + enquadramento + luz/cor + estilo; sempre "vertical 9:16" |
| `image` | Caminho da imagem | `assets/cena_01.jpg` (sempre `/`, nunca `\`) |
| `video` | Clipe animado opcional | Preenchido pelo `animate_scenes.py`; tem prioridade sobre `image` |
| `motion` | Movimento de câmera | `zoom_in`, `zoom_out`, `pan_left`, `pan_right`, `static` |
| `caption` | Rótulo curto da cena (opcional) | Hoje **não** é desenhado pelo render; serve como resumo da cena |

## Propósito de cada cena

Toda cena precisa trazer algo novo para quem assiste: uma informação, uma virada, uma reação. Cena sem
propósito que você consiga nomear sai do roteiro.

## Imagem que cabe no tempo

Uma cena de 3 a 9 s mostra **uma** imagem. Escreva no `visual_prompt` um momento só, com um sujeito claro,
que leia bem numa tela de celular. Muitos elementos viram ruído.

## Movimento motivado

- `zoom_in`: aproximar de um detalhe, aumentar tensão, revelação.
- `zoom_out`: mostrar contexto, consequência, "o tamanho do problema".
- `pan_left` / `pan_right`: percorrer um cenário, passagem de tempo, comparação lado a lado.
- `static`: impacto seco, frase forte, pausa.

Evite o mesmo movimento em duas cenas seguidas.

## Cada corte traz algo novo

Entre uma cena e outra, mude pelo menos um destes: enquadramento, ponto de vista, assunto, ritmo ou emoção.
Mantenha o que precisa continuar igual (personagem, paleta, estilo) repetindo as mesmas palavras de
identidade em todos os `visual_prompt`.

## Final

A última cena fecha a pergunta aberta no gancho. Um final que conecta com a primeira frase favorece o
replay, mas nunca termine com frase cortada ou "porque..." sem resposta.

## Modelo de `project.json`

Quando houver trilha disponível em `assets/bgm/` (ex.: `suspense.mp3`, `epico.mp3`, `comedia.mp3`), sempre
preencha o campo opcional `"bgm"` para evitar vídeos com voz seca e risco de reprovação por conteúdo
repetitivo.

```json
{
  "title": "Título interno",
  "status": "draft",
  "voice": "pt-BR-AntonioNeural",
  "voice_rate": "+5%",
  "bgm": "assets/bgm/suspense.mp3",
  "scenes": [
    {
      "narration": "Gancho de até 12 palavras.",
      "caption": "RESUMO DA CENA",
      "visual_prompt": "Vertical 9:16, ...",
      "image": "assets/cena_01.jpg",
      "motion": "zoom_in"
    }
  ],
  "youtube": {
    "title": "Título público (até ~90 caracteres)",
    "description": "Uma ou duas frases.\n\n#Shorts #Tema",
    "tags": ["shorts", "tema"],
    "category_id": "24",
    "language": "pt-BR",
    "made_for_kids": false,
    "contains_synthetic_media": false
  }
}
```

## Tabela mostrada no modo interativo

Ajuste ao tamanho do vídeo: poucos itens, sem enfeite.

```markdown
# Título
Forma: ~45s, 9:16, PT-BR, voz pt-BR-AntonioNeural
Ideia central: uma frase.
Suposições: decisões tomadas, em uma linha.

| Cena | Narração | Imagem (visual_prompt resumido) | Movimento |
| --- | --- | --- | --- |
| 1 | "..." | ... | zoom_in |

Total: N palavras (~X s). Público: made_for_kids = true/false.
```
