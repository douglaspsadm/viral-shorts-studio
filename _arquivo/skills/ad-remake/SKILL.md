---
name: ad-remake
description: Remake an existing ad with the ad-variation workflow.
disable-model-invocation: true
---

> **LOCAL ZERO-CREDIT MODE:** Desacoplada do servidor OpenArt. Use toda a direção criativa, roteiro, ganchos e plano de cenas desta skill, mas execute a geração 100% localmente via `scripts/render_short.py` (FFmpeg + TTS gratuito) sem gastar créditos.

Use the `ad-variation` skill for this request and follow it as written. Carry over everything the user provided, including the reference ad and their instructions.

If the `ad-variation` skill is not installed, tell the user to install it with `local skills in .agents/skills/ --skill ad-variation`.
