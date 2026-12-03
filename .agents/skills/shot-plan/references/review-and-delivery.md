# Revisão e entrega

Revise o vídeo inteiro, imagem e som, e não só o primeiro quadro. Compare com o `project.json`.

## Checagens técnicas (automáticas)

Leia `renders/<slug>.render.json`, gerado pelo `render_short.py`:

| Campo | Aceite |
| --- | --- |
| `ok` | `true` |
| `duration_sec` | entre 20 e 58 |
| `missing_assets` | lista vazia |

Exit code diferente de 0 = render reprovado.

## Checagens de conteúdo

Extraia um quadro do meio de cada cena para olhar a imagem com a legenda queimada:
```bash
ffmpeg -y -ss 5 -i renders/<slug>.mp4 -frames:v 1 renders/<slug>_frame_05s.png
```

- A narração diz exatamente o texto do `project.json`: nomes, números e termos obrigatórios corretos.
- Legenda legível, sem palavra de uma cena misturada com a da cena seguinte, sem quebra estranha.
- Personagem, paleta e estilo coerentes de uma cena para outra.
- A cena 1 mostra o gancho na imagem, não só no áudio.
- O final responde a pergunta do gancho; não termina com frase cortada.
- Nenhuma imagem com texto ilegível, mãos deformadas ou marca d'água de terceiros.

O que não puder ser assistido ou ouvido neste ambiente deve ser registrado como **não verificado**, nunca
como aprovado.

## Quando algo falha

Diga onde e por quê, corrija só a cena afetada (narração, imagem ou movimento), renderize de novo e revise
outra vez. Máximo de 2 novas tentativas no modo autônomo; depois disso, deixe `"status": "draft"` e
registre o motivo em `decisions.md`.

## Entrega

- `renders/<slug>.mp4` e `renders/<slug>.render.json`;
- o `project.json` na versão renderizada;
- lista do que passou, do que falhou e do que não foi verificado.
