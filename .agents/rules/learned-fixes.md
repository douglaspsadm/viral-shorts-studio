# Learned Fixes & Visual QA Rules (`learned-fixes.md`)

> Living rulebook updated whenever a visual, pacing, or render issue is caught during review (`contact_sheet.jpg` or rendered `.mp4`). Agents MUST consult this file before producing new projects so fixed mistakes never repeat.

## 1. Two-Channel Isolation & Visual Separation
- **Channel 1 (`roblox`) vs Channel 2 (`curiosidades`) MUST NEVER share audiences or tokens:** Keep Channel 1 (`roblox-*`, `especial-*`, `longo-roblox-*`) exclusively on `3D blocky Roblox game aesthetic` + `category_id: "20"` + `YOUTUBE_TOKEN`. Keep Channel 2 (`curiosidade-*`) exclusively on **Dark Cinematic Photorealistic Documentary** (`cinematic`) + `category_id: "27"`/`"24"` + `YOUTUBE_TOKEN_CURIOSIDADES`, with **ZERO** `#roblox` hashtags/tags/mentions and **ZERO** `papercraft`. Never cross-fallback YouTube or Facebook tokens between channels.
- **Never contaminate prompts on Cloudflare `3030` safety retries:** `scripts/generate_images.py` routes `roblox-*` retries to `3D blocky plastic toy game scene`, legacy `papercraft-*` retries to `paper craft toy diorama`, and `curiosidade-*` retries to `Atmospheric cinematic documentary still frame`.
- **No papercraft in `roblox-*` or new `curiosidade-*` projects:** Every `roblox-*` visual prompt MUST use `3D blocky Roblox game aesthetic`; every new `curiosidade-*` visual prompt MUST use dark cinematic documentary photography (`contains_synthetic_media: true`).
- **No hands/anatomy close-ups without framing guardrails:** Keep medium/wide framing (`centered main subject`, clear blocky hands for Roblox or natural documentary framing for Curiosidades) and inspect the rendered `.contact_sheet.jpg` before marking `status: "ready"`.

## 2. Narration, Pacing & Captions
- **Use 10–12 short scenes (`3.5–4.5 s` each) for Curiosity Shorts:** Avoid 6 long scenes (~8 s each) that force Wan 2.2 `3.5 s` animated clips to loop visibly and stall mid-video retention. Tell 1 deep micro-story or *"E se..."* scenario (no generic lists) with a pattern interrupt around 15–20 s.
- **Never say "Roblox" in spoken `narration`:** Use `"nesse servidor"`, `"nessa cidade"`, `"nesse mundo"`, or `"nesse jogo"`. Keep `#roblox` strictly on Channel 1 (`roblox`) metadata.
- **Prefer dynamic word-by-word captions:** Use `"caption_style": "word_highlight"` (default in `render_short.py`) paired with channel presets (`roblox`, `cinematic`, `vox`) so viewers track spoken words without static blocks lagging behind cuts.
- **High-conversion CTAs (no generic `"Comenta aí!"` or cold yes/no questions):** Avoid ending with robotic `"Comenta aí!"` or flat yes/no questions (`"Você moraria lá?"`) that trigger instant swipes. Close directly on a polarizing 50/50 moral dilemma (`"Você puxava ele pra balsa ou deixava lá?"`) or fast A-vs-B trade-off choice (`"Espanha ou França?"`) answerable in 1–3 words, and pair with a ready-to-pin first comment in `decisions.md`.
- **Keep channel voice pitch distinct:** Use `"voice_pitch": "+6Hz"` for Channel 1 (`roblox`) and documentary `"voice_pitch": "-2Hz"` (or `"+0Hz"`) for Channel 2 (`curiosidades`). Never reuse Roblox's `"+6Hz"` pitch on dark cinematic curiosities.

## 3. Asset Reuse, Generation Workflow & Compiled Videos
- **Generate images via `.github/workflows/generate-images.yml` (never local no-key fallback):** `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, and `NVIDIA_API_KEY` live in GitHub Actions Secrets, not in local VMs. `scripts/generate_images.py` blocks silent anonymous AI Horde (`320×576`) fallback unless `--allow-anon-horde` is explicitly passed. Always push `project.json` as `"status": "draft"` and dispatch `gh workflow run generate-images.yml --ref <branch> -f project_path=projects/<slug>/project.json -f provider=auto -f mark_ready=false` sequentially (1 project at a time due to `concurrency: group: image-gen`). Use `-f force=true` (or delete defective files) because `generate_images.py` skips existing files >10 KB by default.
- **Shared assets must resolve from `REPO_ROOT`:** Compiled 16:9 videos and multi-angle batches referencing `projects/<other>/assets/...` or `assets/library/...` are supported across `render_short.py`, `generate_images.py`, and `animate_scenes.py`.
- **Check local library before generating new images:** Run `python3 scripts/asset_library.py search-local --query "<topic>"` first to reuse verified textures, backgrounds, and Archive.org media.

## 4. Visual QA Loop (Mandatory Before `status: "ready"`)
1. Keep `"status": "draft"` until image generation and Visual QA pass (`mark_ready` defaults to `false` in `generate-images.yml`).
2. Render locally (`render_short.py --strict`), which automatically rejects low-resolution images (`< 512×768` for `9:16`, `< 768×512` for `16:9`) on unpublished projects and outputs `<output>.contact_sheet.jpg`.
3. Inspect every scene cell in `<output>.contact_sheet.jpg` for: cropped subjects, unwanted text/watermarks inside artwork, wrong visual aesthetic, or broken framing.
4. If any scene fails, regenerate only that scene's image/prompt via `generate-images.yml` (`-f force=true` or delete that file), re-render, and append a concise rule to this file if the failure mode could recur.

## 5. Scheduling & Anti-Double-Posting
- **Always schedule by default via `scripts/next_slot.py`:** Never post immediately when future slots exist, and never inspect only the current branch (unmerged PR branches hold future scheduled slots). `scripts/next_slot.py` scans both local `projects/` and `refs/remotes/origin/*` and `render-and-upload.yml` auto-schedules whenever `publish_now` is `false` (default).
- **Never dispatch two `render-and-upload.yml` runs at the same time:** Because the workflow shares `concurrency: group: shorts-pipeline`, dispatching a second run while the first is still `pending` cancels the earlier run. Wait for each upload run to finish before dispatching the next.

## 6. Free-Tier Quotas & Daily Cadence (2 Shorts/day per Channel)
- **Target steady-state cadence (4 Shorts/day total = 2 Roblox + 2 Curiosidades):** While the 17 legacy Curiosidades videos remain, Channel 2 automatically **mixes 1 legacy (`12h37 BRT`, Sunday `10h37 BRT`) + 1 new (`18h37 BRT`) per day**; once all legacy migrations finish, both `12h37` and `18h37 BRT` automatically publish 2 new videos/day.
- **YouTube Data API v3 (`10,000` units/day shared GCP project):** 4 uploads/day consume `~6,400` units (`1,600`/upload). Never trigger more than **5 total uploads in the same UTC/PT day** across both channels (including manual pre-scheduling batches).
- **Image generation (`32–36` images/day at 4 Shorts/day):** Approaches Cloudflare Workers AI's `10,000` Neurons/day free tier (especially alongside a Sunday 16:9 Long). Always check `asset_library.py search-local` / Archive.org first to reuse verified assets, and keep `NVIDIA_API_KEY` (free tier) configured as the primary fallback before HF Spaces / AI Horde.
- **Hugging Face ZeroGPU (`animate_scenes.py`):** 4 Shorts/day (up to 12 animated scenes) will frequently exhaust free ZeroGPU minutes on afternoon runs; this is expected and safe because `render-and-upload.yml` automatically falls back to Ken Burns + transitions + SFX without failing upload.
- **GitHub Actions & Facebook:** Compute minutes have ample headroom (`~240 min/month` vs `2,000` free private minutes), and 4 Reels/day fits Facebook Graph API limits. However, GitHub Free caps **Actions artifact storage at `0.5 GB/month`**: keep `retention-days: 1` in `render-and-upload.yml` and run `python3 scripts/archive_actions_artifacts.py --delete` after upload runs to back up artifacts into Google Drive (`YouTube /github-actions-backup/{roblox|curiosidades}`), verify exact byte size, and delete them from Actions immediately.

