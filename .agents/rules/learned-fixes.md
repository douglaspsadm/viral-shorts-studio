# Learned Fixes & Visual QA Rules (`learned-fixes.md`)

> Living rulebook updated whenever a visual, pacing, or render issue is caught during review (`contact_sheet.jpg` or rendered `.mp4`). Agents MUST consult this file before producing new projects so fixed mistakes never repeat.

## 1. Visual Separation & Prompt Safety
- **Never contaminate Roblox prompts with Papercraft on safety retries:** `scripts/generate_images.py` previously prepended `"Whimsical miniature tabletop paper craft toy diorama"` on Cloudflare HTTP `400` (`3030`) retries regardless of niche. Always route `roblox-*` retries to a safe `3D blocky plastic toy game scene` prefix instead.
- **No papercraft in `roblox-*` projects:** Every `roblox-*` visual prompt MUST use `3D blocky Roblox game aesthetic`. Any mention of `papercraft` or `paper craft` fails strict editorial validation for unpublished projects.
- **No hands/anatomy close-ups without framing guardrails:** When a scene shows characters holding objects or gesturing, keep medium/wide framing (`centered main subject`, clear blocky hands for Roblox or simple folded-paper shapes for Papercraft) and inspect the rendered `.contact_sheet.jpg` before marking `status: "ready"`.

## 2. Narration & Captions
- **Never say "Roblox" in spoken `narration`:** Use `"nesse servidor"`, `"nessa cidade"`, `"nesse mundo"`, or `"nesse jogo"`. Keep `#roblox` only in YouTube metadata (`title`, `description`, `tags`).
- **Prefer dynamic word-by-word captions:** Use `"caption_style": "word_highlight"` (default in `render_short.py`) paired with niche presets (`roblox`, `papercraft`, `vox`) so viewers track spoken words without static blocks lagging behind cuts.
- **High-conversion CTAs (no generic `"Comenta aí!"` or cold yes/no questions):** Avoid ending with robotic `"Comenta aí!"` or flat yes/no questions (`"Você moraria lá?"`) that trigger instant swipes. Close Scene 6 directly on a polarizing 50/50 moral dilemma (`"Você puxava ele pra balsa ou deixava lá?"`) or fast A-vs-B trade-off choice (`"Espanha ou França?"`) answerable in 1–3 words, and pair with a ready-to-pin first comment in `decisions.md`.

## 3. Asset Reuse & Compiled Videos
- **Shared assets must resolve from `REPO_ROOT`:** Compiled 16:9 videos and multi-angle batches referencing `projects/<other>/assets/...` or `assets/library/...` are supported across `render_short.py`, `generate_images.py`, and `animate_scenes.py`.
- **Check local library before generating new images:** Run `python3 scripts/asset_library.py search-local --query "<topic>"` first to reuse verified textures, backgrounds, and Archive.org media.

## 4. Visual QA Loop (Mandatory Before `status: "ready"`)
1. Render locally (`render_short.py --strict`), which automatically outputs `<output>.contact_sheet.jpg`.
2. Inspect every scene cell in `<output>.contact_sheet.jpg` for: cropped subjects, unwanted text/watermarks inside artwork, wrong visual aesthetic, or broken framing.
3. If any scene fails, regenerate only that scene's image/prompt, re-render, and append a concise rule to this file if the failure mode could recur.

## 5. Scheduling & Anti-Double-Posting
- **Always schedule by default via `scripts/next_slot.py`:** Never post immediately when future slots exist, and never inspect only the current branch (unmerged PR branches hold future scheduled slots). `scripts/next_slot.py` scans both local `projects/` and `refs/remotes/origin/*` and `render-and-upload.yml` auto-schedules whenever `publish_now` is `false` (default).
- **Never dispatch two `render-and-upload.yml` runs at the same time:** Because the workflow shares `concurrency: group: shorts-pipeline`, dispatching a second run while the first is still `pending` cancels the earlier run. Wait for each upload run to finish before dispatching the next.
