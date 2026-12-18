#!/usr/bin/env python3
"""
Gerador automático de imagens ausentes de um project.json usando APIs GRATUITAS
(multi-provedor com fallback em cascata):

  1. Cloudflare Workers AI (padrão: @cf/black-forest-labs/flux-2-klein-4b) — 10.000 Neurons/dia grátis
  2. NVIDIA NIM (opcional, se NVIDIA_API_KEY estiver configurada) — free tier por rate limit
  3. AI Horde (rede comunitária gratuita, funciona até sem conta com chave anônima)
  4. Hugging Face ZeroGPU Spaces (somente se explicitamente incluído em --provider/--providers,
     para poupar a cota do HF_TOKEN usada na animação de vídeo em animate_scenes.py)

Pula cenas cuja imagem já exista no disco.
"""

from __future__ import annotations

import argparse
import base64
import inspect
import io
import json
import os
import shutil
import sys
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
PREDICT_TIMEOUT_SEC = int(os.environ.get("IMAGE_GEN_TIMEOUT", os.environ.get("HF_IMAGE_TIMEOUT", "180")))
AI_HORDE_TIMEOUT_SEC = int(os.environ.get("AI_HORDE_TIMEOUT", "240"))

DEFAULT_CF_MODEL = os.environ.get("CLOUDFLARE_IMAGE_MODEL", "@cf/black-forest-labs/flux-2-klein-4b")
DEFAULT_NVIDIA_MODEL = os.environ.get("NVIDIA_IMAGE_MODEL", "black-forest-labs/flux.2-klein-4b")
DEFAULT_AI_HORDE_KEY = "0000000000"

DEFAULT_IMAGE_SPACES = [
    "black-forest-labs/FLUX.1-schnell",
    "evalstate/flux1_schnell",
    "multimodalart/FLUX.1-merged",
]

VALID_PROVIDERS = ("cloudflare", "nvidia", "aihorde", "hf")

ASPECT_DIMS = {
    "9:16": (768, 1344),
    "16:9": (1344, 768),
}

# Dimensões menores (múltiplos de 64, <= 576px em ambos os lados) para o tier anônimo do AI Horde não exigir kudos upfront
AI_HORDE_ANON_DIMS = {
    "9:16": (320, 576),
    "16:9": (576, 320),
}


def _read_secret(env_var: str, fallback_file: str) -> str:
    val = os.environ.get(env_var, "").strip()
    if val:
        return val
    p = Path(fallback_file)
    if p.exists():
        return p.read_text(encoding="utf-8").strip()
    return ""


def _save_bytes_as_target(raw: bytes, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    try:
        from PIL import Image  # type: ignore

        with Image.open(io.BytesIO(raw)) as im:
            if dst.suffix.lower() in (".jpg", ".jpeg"):
                im.convert("RGB").save(dst, format="JPEG", quality=92)
            elif dst.suffix.lower() == ".png":
                im.save(dst, format="PNG")
            else:
                im.convert("RGB").save(dst, quality=92)
        return
    except Exception:
        dst.write_bytes(raw)


def _save_path_as_target(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    if src.suffix.lower() == dst.suffix.lower():
        shutil.copy2(src, dst)
        return
    try:
        from PIL import Image  # type: ignore

        with Image.open(src) as im:
            im.convert("RGB").save(dst, quality=92)
    except Exception:
        shutil.copy2(src, dst)


def _encode_multipart(fields: dict[str, str]) -> tuple[bytes, str]:
    boundary = f"----ViralShortsBoundary{uuid.uuid4().hex}"
    chunks: list[bytes] = []
    for name, value in fields.items():
        chunks.append(f"--{boundary}\r\n".encode("utf-8"))
        chunks.append(f'Content-Disposition: form-data; name="{name}"\r\n\r\n'.encode("utf-8"))
        chunks.append(f"{value}\r\n".encode("utf-8"))
    chunks.append(f"--{boundary}--\r\n".encode("utf-8"))
    return b"".join(chunks), f"multipart/form-data; boundary={boundary}"


def _decode_base64_image(b64_text: str) -> bytes:
    cleaned = b64_text.strip()
    if cleaned.startswith("data:") and "," in cleaned:
        cleaned = cleaned.split(",", 1)[1]
    return base64.b64decode(cleaned)


def build_safe_retry_prompt(prompt: str, project_slug: str = "") -> str:
    """Reescreve prompt apos erro 3030 da Cloudflare preservando a separacao visual dos dois canais:
    - roblox-* (Canal 1): 3D blocky seguro (nunca papercraft).
    - papercraft-* ou prompt explicitamente papercraft (legado): papercraft diorama.
    - curiosidade-* / demais (Canal 2): cinematografico documental sombrio.
    """
    low_slug = project_slug.strip().lower()
    low_prompt = prompt.lower()
    is_roblox = low_slug.startswith("roblox-") or ("blocky" in low_prompt and "papercraft" not in low_prompt)
    is_papercraft = low_slug.startswith("papercraft-") or "papercraft" in low_prompt or "paper craft" in low_prompt
    if is_roblox:
        prefix = "Friendly colorful 3D blocky plastic toy game scene, family-friendly cartoon adventure"
    elif is_papercraft:
        prefix = "Whimsical miniature tabletop paper craft toy diorama"
    else:
        prefix = "Atmospheric cinematic documentary still frame, dramatic natural lighting, shallow depth of field, editorial photography"
    if prefix.lower() in low_prompt:
        return prompt
    return f"{prefix}, {prompt}"


def _call_cloudflare(
    prompt: str,
    width: int,
    height: int,
    account_id: str,
    api_token: str,
    model: str,
    project_slug: str = "",
    _retried: bool = False,
) -> bytes:
    url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/{model}"
    headers = {
        "Authorization": f"Bearer {api_token}",
        "User-Agent": "viral-shorts-studio/1.0",
    }

    # Modelos FLUX.2 (flux-2-klein-4b, flux-2-klein-9b, flux-2-dev) exigem multipart/form-data
    is_multipart = "flux-2-" in model.lower()
    if is_multipart:
        body, content_type = _encode_multipart({
            "prompt": prompt,
            "width": str(width),
            "height": str(height),
        })
        headers["Content-Type"] = content_type
    else:
        payload: dict[str, Any] = {"prompt": prompt}
        if "flux-1-schnell" in model.lower():
            payload["steps"] = 4
        else:
            payload["width"] = width
            payload["height"] = height
        body = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"

    req = urllib.request.Request(url, data=body, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=PREDICT_TIMEOUT_SEC) as resp:
            ctype = (resp.headers.get("Content-Type") or "").lower()
            raw = resp.read()
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")[:400]
        if exc.code == 400 and "3030" in err_body and not _retried:
            safer_prompt = build_safe_retry_prompt(prompt, project_slug=project_slug)
            if safer_prompt != prompt:
                return _call_cloudflare(
                    safer_prompt,
                    width,
                    height,
                    account_id,
                    api_token,
                    model,
                    project_slug=project_slug,
                    _retried=True,
                )
        raise RuntimeError(f"Cloudflare HTTP {exc.code}: {err_body}") from exc

    if ctype.startswith("image/"):
        return raw

    parsed = json.loads(raw.decode("utf-8"))
    if parsed.get("success") is False:
        raise RuntimeError(f"Cloudflare erro: {parsed.get('errors')}")

    result = parsed.get("result") or parsed
    b64_img = result.get("image") if isinstance(result, dict) else None
    if not b64_img:
        raise RuntimeError(f"Resposta Cloudflare sem campo 'image': chaves={list(parsed.keys())}")
    return _decode_base64_image(str(b64_img))


def _call_nvidia(
    prompt: str,
    width: int,
    height: int,
    api_key: str,
    model: str,
) -> bytes:
    url = f"https://ai.api.nvidia.com/v1/genai/{model}"
    is_flux2 = "flux.2" in model.lower() or "klein" in model.lower()
    payload: dict[str, Any] = {
        "prompt": prompt,
        "width": width,
        "height": height,
        "steps": 4 if (is_flux2 or "schnell" in model.lower()) else 20,
    }
    if not is_flux2:
        payload["seed"] = 0
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Accept": "application/json",
        "Content-Type": "application/json",
        "User-Agent": "viral-shorts-studio/1.0",
    }
    req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=PREDICT_TIMEOUT_SEC) as resp:
            raw = resp.read()
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")[:400]
        raise RuntimeError(f"NVIDIA NIM HTTP {exc.code}: {err_body}") from exc

    parsed = json.loads(raw.decode("utf-8"))
    if isinstance(parsed.get("artifacts"), list) and parsed["artifacts"]:
        b64_img = parsed["artifacts"][0].get("base64")
        if b64_img:
            return _decode_base64_image(str(b64_img))
    if isinstance(parsed.get("data"), list) and parsed["data"]:
        first = parsed["data"][0]
        if isinstance(first, dict):
            b64_img = first.get("b64_json") or first.get("base64") or first.get("image")
            if b64_img:
                return _decode_base64_image(str(b64_img))
    if parsed.get("image"):
        return _decode_base64_image(str(parsed["image"]))
    raise RuntimeError(f"Resposta NVIDIA NIM sem imagem: chaves={list(parsed.keys())}")


def _call_aihorde(
    prompt: str,
    aspect: str,
    width: int,
    height: int,
    api_key: str,
) -> bytes:
    # No tier anônimo, reduzimos resolução para evitar rejeição por limite de kudos
    if api_key == DEFAULT_AI_HORDE_KEY:
        width, height = AI_HORDE_ANON_DIMS.get(aspect, (576, 1024))
    else:
        width = max(512, (width // 64) * 64)
        height = max(512, (height // 64) * 64)

    headers = {
        "apikey": api_key,
        "Client-Agent": "viral-shorts-studio:1.0:github",
        "User-Agent": "viral-shorts-studio/1.0",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    payload: dict[str, Any] = {
        "prompt": f"{prompt} ### text, watermark, logo, blurry, low quality",
        "params": {
            "width": width,
            "height": height,
            "steps": 20,
            "cfg_scale": 7,
            "sampler_name": "k_euler",
            "n": 1,
        },
        "nsfw": False,
        "censor_nsfw": True,
        "r2": True,
        "shared": False,
    }
    custom_models = [m.strip() for m in os.environ.get("AI_HORDE_MODELS", "").split(",") if m.strip()]
    if custom_models:
        payload["models"] = custom_models

    submit_req = urllib.request.Request(
        "https://aihorde.net/api/v2/generate/async",
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    try:
        with urllib.request.urlopen(submit_req, timeout=30) as resp:
            submit_data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")[:400]
        raise RuntimeError(f"AI Horde submit HTTP {exc.code}: {err_body}") from exc

    job_id = submit_data.get("id")
    if not job_id:
        raise RuntimeError(f"AI Horde sem job id: {submit_data}")

    deadline = time.monotonic() + AI_HORDE_TIMEOUT_SEC
    check_url = f"https://aihorde.net/api/v2/generate/check/{job_id}"
    poll_headers = {
        "Client-Agent": headers["Client-Agent"],
        "User-Agent": headers["User-Agent"],
    }
    while time.monotonic() < deadline:
        time.sleep(5)
        check_req = urllib.request.Request(check_url, headers=poll_headers)
        with urllib.request.urlopen(check_req, timeout=30) as resp:
            chk = json.loads(resp.read().decode("utf-8"))
        if chk.get("faulted"):
            raise RuntimeError(f"AI Horde job {job_id} falhou na fila.")
        if chk.get("done"):
            break
    else:
        raise RuntimeError(f"AI Horde timeout após {AI_HORDE_TIMEOUT_SEC}s (job {job_id}).")

    status_url = f"https://aihorde.net/api/v2/generate/status/{job_id}"
    status_req = urllib.request.Request(status_url, headers=poll_headers)
    with urllib.request.urlopen(status_req, timeout=30) as resp:
        status_data = json.loads(resp.read().decode("utf-8"))

    gens = status_data.get("generations") or []
    if not gens or not gens[0].get("img"):
        raise RuntimeError(f"AI Horde sem imagem no resultado do job {job_id}.")

    img_ref = str(gens[0]["img"])
    if img_ref.startswith("http://") or img_ref.startswith("https://"):
        img_req = urllib.request.Request(img_ref, headers={"User-Agent": "viral-shorts-studio/1.0"})
        with urllib.request.urlopen(img_req, timeout=60) as resp:
            return resp.read()
    return _decode_base64_image(img_ref)


def _extract_image_path(result: Any) -> Path | None:
    if isinstance(result, str) and Path(result).exists():
        return Path(result)
    if isinstance(result, dict):
        for key in ("path", "image", "url", "value"):
            found = _extract_image_path(result.get(key))
            if found:
                return found
    if isinstance(result, (list, tuple)):
        for item in result:
            found = _extract_image_path(item)
            if found:
                return found
    return None


def _call_zerogpu_image_space(space_id: str, prompt: str, width: int, height: int, hf_token: str) -> Path | None:
    from gradio_client import Client  # type: ignore

    sig = inspect.signature(Client.__init__)
    if "token" in sig.parameters:
        client = Client(space_id, token=hf_token)
    elif "hf_token" in sig.parameters:
        client = Client(space_id, hf_token=hf_token)
    else:
        client = Client(space_id)

    api = client.view_api(return_format="dict")
    named = api.get("named_endpoints", {})

    target_ep = None
    target_params: list[dict[str, Any]] = []
    for ep_name, ep_info in named.items():
        params = ep_info.get("parameters", [])
        names = [str(p.get("parameter_name", "")).lower() for p in params]
        if any("prompt" in n for n in names) and not any("video" in n for n in names):
            target_ep = ep_name
            target_params = params
            break

    if not target_ep:
        raise RuntimeError(f"Endpoint text-to-image não encontrado em {space_id}: {list(named.keys())}")

    kwargs: dict[str, Any] = {}
    for p in target_params:
        pname = str(p.get("parameter_name", ""))
        low = pname.lower()
        if "negative" in low:
            kwargs[pname] = "text, watermark, logo, blurry, low quality, glossy plastic"
        elif "prompt" in low:
            kwargs[pname] = prompt
        elif low == "width":
            kwargs[pname] = width
        elif low == "height":
            kwargs[pname] = height
        elif "randomize" in low:
            kwargs[pname] = True
        elif "step" in low:
            kwargs[pname] = 4
        elif p.get("parameter_has_default"):
            kwargs[pname] = p.get("parameter_default")

    job = client.submit(api_name=target_ep, **kwargs)
    result = job.result(timeout=PREDICT_TIMEOUT_SEC)
    return _extract_image_path(result)


def resolve_provider_chain(provider_arg: str, creds: dict[str, str]) -> list[str]:
    if provider_arg == "auto":
        chain: list[str] = []
        if creds["cf_account_id"] and creds["cf_api_token"]:
            chain.append("cloudflare")
        if creds["nvidia_api_key"]:
            chain.append("nvidia")
        # AI Horde funciona mesmo sem chave (usa chave anônima como fallback gratuito)
        chain.append("aihorde")
        return chain

    chosen = [p.strip().lower() for p in provider_arg.split(",") if p.strip()]
    for p in chosen:
        if p not in VALID_PROVIDERS:
            raise ValueError(f"Provedor inválido '{p}'. Use: auto ou lista de {', '.join(VALID_PROVIDERS)}")
    return chosen


def has_authenticated_provider(providers: list[str], creds: dict[str, str]) -> bool:
    """Retorna True se algum provedor da cadeia possui credenciais reais configuradas."""
    for provider in providers:
        if provider == "cloudflare" and creds.get("cf_account_id") and creds.get("cf_api_token"):
            return True
        if provider == "nvidia" and creds.get("nvidia_api_key"):
            return True
        if provider == "aihorde":
            horde_key = (creds.get("ai_horde_api_key") or "").strip()
            if horde_key and horde_key != DEFAULT_AI_HORDE_KEY:
                return True
        if provider == "hf" and creds.get("hf_token"):
            return True
    return False


def generate_missing_images(
    project_path: Path,
    providers: list[str],
    creds: dict[str, str],
    cf_model: str,
    nvidia_model: str,
    spaces: list[str],
    dry_run: bool = False,
    force: bool = False,
    allow_anon_horde: bool = False,
) -> int:
    data: dict[str, Any] = json.loads(project_path.read_text(encoding="utf-8"))
    project_dir = project_path.parent
    project_slug = project_dir.name
    aspect = data.get("aspect") or "9:16"
    width, height = ASPECT_DIMS.get(aspect, ASPECT_DIMS["9:16"])

    scenes = data.get("scenes", [])
    missing_jobs: list[tuple[int, Path, str]] = []
    for idx, scene in enumerate(scenes, start=1):
        rel = scene.get("image")
        if not rel:
            continue
        norm = str(rel).replace("\\", "/")
        target = (project_dir / norm).resolve()
        shared = (REPO_ROOT / norm).resolve()
        if not force and (
            (target.exists() and target.stat().st_size > 10_000)
            or (shared.exists() and shared.stat().st_size > 10_000)
        ):
            continue
        prompt = str(scene.get("visual_prompt") or "").strip()
        if not prompt:
            print(f"[erro] Cena {idx} sem 'visual_prompt' para gerar {rel}", file=sys.stderr)
            return 1
        missing_jobs.append((idx, target, prompt))

    anon_horde_only = not has_authenticated_provider(providers, creds)

    if dry_run:
        payload: dict[str, Any] = {
            "ok": True,
            "dry_run": True,
            "aspect": aspect,
            "dimensions": [width, height],
            "providers": providers,
            "cloudflare_model": cf_model,
            "nvidia_model": nvidia_model,
            "missing_count": len(missing_jobs),
            "missing_scenes": [j[0] for j in missing_jobs],
            "force": force,
            "uses_anon_horde_only": anon_horde_only,
        }
        if anon_horde_only:
            payload["warning"] = "Sem chaves Cloudflare/NVIDIA no ambiente; use .github/workflows/generate-images.yml"
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 0

    if not missing_jobs:
        print("[ok] Todas as imagens do projeto já existem; nada a gerar.")
        return 0

    if anon_horde_only and not allow_anon_horde:
        rel_proj = (
            project_path.relative_to(REPO_ROOT).as_posix()
            if project_path.is_relative_to(REPO_ROOT)
            else f"projects/{project_slug}/project.json"
        )
        print(
            "[erro] Nenhuma chave autenticada encontrada neste ambiente "
            "(CLOUDFLARE_ACCOUNT_ID/CLOUDFLARE_API_TOKEN ou NVIDIA_API_KEY).\n"
            "Esses secrets ficam no GitHub Actions. Fallback silencioso para AI Horde anônimo "
            "(lento e 320x576) foi bloqueado.\n"
            "Use o workflow oficial:\n"
            f"  gh workflow run generate-images.yml --ref <branch> -f project_path={rel_proj} "
            "-f provider=auto -f mark_ready=false\n"
            "(Em emergência explícita, passe --allow-anon-horde.)",
            file=sys.stderr,
        )
        return 1

    generated_count = 0
    for idx, target, prompt in missing_jobs:
        ok = False
        for provider in providers:
            try:
                if provider == "cloudflare":
                    if not (creds["cf_account_id"] and creds["cf_api_token"]):
                        print(f"[aviso] Pulando cloudflare na cena {idx}: CLOUDFLARE_ACCOUNT_ID/CLOUDFLARE_API_TOKEN ausentes.", file=sys.stderr)
                        continue
                    print(f"[image] Cena {idx}: gerando {width}x{height} via Cloudflare Workers AI ({cf_model})...")
                    img_bytes = _call_cloudflare(
                        prompt,
                        width,
                        height,
                        creds["cf_account_id"],
                        creds["cf_api_token"],
                        cf_model,
                        project_slug=project_slug,
                    )
                    if len(img_bytes) > 10_000:
                        _save_bytes_as_target(img_bytes, target)
                        generated_count += 1
                        ok = True
                        print(f"[ok] Cena {idx} salva em {target.name} via cloudflare ({cf_model})")
                        break

                elif provider == "nvidia":
                    if not creds["nvidia_api_key"]:
                        print(f"[aviso] Pulando nvidia na cena {idx}: NVIDIA_API_KEY ausente.", file=sys.stderr)
                        continue
                    print(f"[image] Cena {idx}: gerando {width}x{height} via NVIDIA NIM ({nvidia_model})...")
                    img_bytes = _call_nvidia(prompt, width, height, creds["nvidia_api_key"], nvidia_model)
                    if len(img_bytes) > 10_000:
                        _save_bytes_as_target(img_bytes, target)
                        generated_count += 1
                        ok = True
                        print(f"[ok] Cena {idx} salva em {target.name} via nvidia ({nvidia_model})")
                        break

                elif provider == "aihorde":
                    horde_key = creds["ai_horde_api_key"] or DEFAULT_AI_HORDE_KEY
                    mode = "cadastrada" if horde_key != DEFAULT_AI_HORDE_KEY else "anônima"
                    print(f"[image] Cena {idx}: gerando via AI Horde (chave {mode})...")
                    img_bytes = _call_aihorde(prompt, aspect, width, height, horde_key)
                    if len(img_bytes) > 10_000:
                        _save_bytes_as_target(img_bytes, target)
                        generated_count += 1
                        ok = True
                        print(f"[ok] Cena {idx} salva em {target.name} via aihorde")
                        break

                elif provider == "hf":
                    if not creds["hf_token"]:
                        print(f"[aviso] Pulando hf na cena {idx}: HF_TOKEN ausente.", file=sys.stderr)
                        continue
                    for space_id in spaces:
                        print(f"[image] Cena {idx}: gerando {width}x{height} via ZeroGPU Space '{space_id}'...")
                        try:
                            out_img = _call_zerogpu_image_space(space_id, prompt, width, height, creds["hf_token"])
                            if out_img and out_img.exists() and out_img.stat().st_size > 10_000:
                                _save_path_as_target(out_img, target)
                                generated_count += 1
                                ok = True
                                print(f"[ok] Cena {idx} salva em {target.name} via hf ({space_id})")
                                break
                        except Exception as exc:
                            print(f"[aviso] Space '{space_id}' falhou na cena {idx}: {exc}", file=sys.stderr)
                    if ok:
                        break
            except Exception as exc:
                print(f"[aviso] Provedor '{provider}' falhou na cena {idx}: {exc}", file=sys.stderr)

        if not ok:
            print(f"[erro] Não foi possível gerar a imagem da cena {idx} em nenhum provedor ({providers}).", file=sys.stderr)
            return 2

    print(f"[ok] Imagens geradas: {generated_count}/{len(missing_jobs)} ({width}x{height}).")
    return 0


def test_provider(provider: str, creds: dict[str, str], cf_model: str, nvidia_model: str) -> int:
    target = provider.strip().lower()
    if target == "auto":
        target = "nvidia" if creds.get("nvidia_api_key") else "cloudflare"
    prompt = "Dark cinematic documentary photograph of a quiet foggy mountain road at dusk, photorealistic, no text"
    if target == "nvidia":
        key = creds.get("nvidia_api_key") or ""
        if not key:
            print("[erro] NVIDIA_API_KEY ausente neste ambiente.", file=sys.stderr)
            return 1
        img_bytes = _call_nvidia(prompt, 768, 1024, key, nvidia_model)
        if len(img_bytes) <= 10_000:
            print(f"[erro] NVIDIA NIM retornou payload muito pequeno ({len(img_bytes)} bytes).", file=sys.stderr)
            return 1
        print(f"[ok] Provedor 'nvidia' ({nvidia_model}) respondeu com imagem válida ({len(img_bytes) // 1024} KB).")
        return 0
    if target == "cloudflare":
        acc = creds.get("cf_account_id") or ""
        tok = creds.get("cf_api_token") or ""
        if not (acc and tok):
            print("[erro] CLOUDFLARE_ACCOUNT_ID/CLOUDFLARE_API_TOKEN ausentes neste ambiente.", file=sys.stderr)
            return 1
        img_bytes = _call_cloudflare(prompt, 768, 1024, acc, tok, cf_model)
        if len(img_bytes) <= 10_000:
            print(f"[erro] Cloudflare retornou payload muito pequeno ({len(img_bytes)} bytes).", file=sys.stderr)
            return 1
        print(f"[ok] Provedor 'cloudflare' ({cf_model}) respondeu com imagem válida ({len(img_bytes) // 1024} KB).")
        return 0
    print(f"[erro] --test-provider suporta 'nvidia', 'cloudflare' ou 'auto' (recebido: {target!r}).", file=sys.stderr)
    return 1


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Gera imagens ausentes de um project.json via APIs gratuitas (Cloudflare Workers AI, NVIDIA NIM, AI Horde, HF ZeroGPU)."
    )
    parser.add_argument("--project", required=False, default="", help="Caminho do project.json")
    parser.add_argument(
        "--test-provider",
        default="",
        help="Executa teste rápido de 1 imagem (nvidia, cloudflare ou auto) sem alterar projetos",
    )
    parser.add_argument(
        "--provider",
        default=os.environ.get("IMAGE_PROVIDER", "auto"),
        help="Provedor ou lista separada por vírgula: auto (padrão: cloudflare->nvidia->aihorde), cloudflare, nvidia, aihorde, hf",
    )
    parser.add_argument("--cf-model", default=DEFAULT_CF_MODEL, help="Modelo Cloudflare Workers AI")
    parser.add_argument("--nvidia-model", default=DEFAULT_NVIDIA_MODEL, help="Modelo NVIDIA NIM")
    parser.add_argument(
        "--spaces",
        default=os.environ.get("HF_IMAGE_SPACES", ",".join(DEFAULT_IMAGE_SPACES)),
        help="Lista de Spaces HF text-to-image separados por vírgula (usado apenas se --provider incluir hf)",
    )
    parser.add_argument("--token-file", default="credentials/hf_token.txt", help="Fallback local para HF_TOKEN")
    parser.add_argument("--dry-run", action="store_true", help="Lista cenas sem imagem e provedores ativos sem chamar APIs")
    parser.add_argument("--force", action="store_true", help="Regenera imagens mesmo que os arquivos já existam no disco")
    parser.add_argument(
        "--allow-anon-horde",
        action="store_true",
        help="Permite fallback explícito ao AI Horde anônimo (320x576) sem chaves Cloudflare/NVIDIA",
    )
    args = parser.parse_args()

    creds = {
        "cf_account_id": _read_secret("CLOUDFLARE_ACCOUNT_ID", "credentials/cloudflare_account_id.txt"),
        "cf_api_token": _read_secret("CLOUDFLARE_API_TOKEN", "credentials/cloudflare_api_token.txt"),
        "nvidia_api_key": _read_secret("NVIDIA_API_KEY", "credentials/nvidia_api_key.txt"),
        "ai_horde_api_key": _read_secret("AI_HORDE_API_KEY", "credentials/ai_horde_api_key.txt"),
        "hf_token": _read_secret("HF_TOKEN", args.token_file),
    }

    if args.test_provider:
        return test_provider(args.test_provider, creds, args.cf_model, args.nvidia_model)

    if not args.project:
        print("[erro] Informe --project <caminho/project.json> ou --test-provider <nvidia|cloudflare>.", file=sys.stderr)
        return 1

    project_path = Path(args.project).resolve()
    if not project_path.exists():
        print(f"[erro] Arquivo não encontrado: {project_path}", file=sys.stderr)
        return 1

    try:
        providers = resolve_provider_chain(args.provider, creds)
    except ValueError as exc:
        print(f"[erro] {exc}", file=sys.stderr)
        return 1

    spaces = [s.strip() for s in args.spaces.split(",") if s.strip()]
    return generate_missing_images(
        project_path=project_path,
        providers=providers,
        creds=creds,
        cf_model=args.cf_model,
        nvidia_model=args.nvidia_model,
        spaces=spaces,
        dry_run=args.dry_run,
        force=args.force,
        allow_anon_horde=args.allow_anon_horde,
    )


if __name__ == "__main__":
    raise SystemExit(main())
