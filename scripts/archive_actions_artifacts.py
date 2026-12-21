#!/usr/bin/env python3
"""Backup GitHub Actions artifacts to Google Drive and optionally delete them.

Designed to keep GitHub Free's 0.5 GB Actions storage limit clear while
preserving every rendered video + render.json inside the user's Google Drive
folders (`roblox` / `curiosidades`).

Usage:
  python3 scripts/archive_actions_artifacts.py \
    --repo douglaspsadm/viral-shorts-studio \
    --backup-folder-id 1VojPzuGtaRq6lhzWUoxFzAqYh6bf1mYq \
    --roblox-folder-id 1meJDAVYLmEmRCt-LBGLXvbP9dWWRIxCv \
    --curiosidades-folder-id 1LT2TohUxsde6oa3FFyrsQa5aBFiyiRcv \
    --delete
"""
from __future__ import annotations

import argparse
import json
import pathlib
import subprocess
import sys
import tempfile
import zipfile
from datetime import datetime, timezone

DEFAULT_REPO = "douglaspsadm/viral-shorts-studio"
DEFAULT_BACKUP_FOLDER_ID = "1VojPzuGtaRq6lhzWUoxFzAqYh6bf1mYq"  # YouTube / github-actions-backup
DEFAULT_ROBLOX_FOLDER_ID = "1meJDAVYLmEmRCt-LBGLXvbP9dWWRIxCv"
DEFAULT_CURIOSIDADES_FOLDER_ID = "1LT2TohUxsde6oa3FFyrsQa5aBFiyiRcv"

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent


def run_cmd(args: list[str], *, check: bool = True, capture: bool = True) -> subprocess.CompletedProcess[str]:
    return subprocess.run(args, check=check, capture_output=capture, text=True)


def list_artifacts(repo: str) -> list[dict]:
    res = run_cmd([
        "gh", "api", f"repos/{repo}/actions/artifacts", "--paginate",
        "--jq", ".artifacts[]",
    ])
    artifacts: list[dict] = []
    decoder = json.JSONDecoder()
    raw = res.stdout.strip()
    idx = 0
    while idx < len(raw):
        while idx < len(raw) and raw[idx].isspace():
            idx += 1
        if idx >= len(raw):
            break
        obj, end = decoder.raw_decode(raw, idx)
        artifacts.append(obj)
        idx = end
    return artifacts


def resolve_channel_from_name(artifact_name: str) -> str:
    slug = artifact_name
    if slug.startswith("short-"):
        slug = slug[len("short-"):]
    proj_file = REPO_ROOT / "projects" / slug / "project.json"
    if proj_file.exists():
        try:
            data = json.loads(proj_file.read_text(encoding="utf-8"))
            ch = str(data.get("channel") or "").strip().lower()
            if ch in ("roblox", "curiosidades"):
                return ch
        except Exception:
            pass
    low = slug.lower()
    if low.startswith(("curiosidade-", "papercraft-")) or (low.startswith("longo-") and not low.startswith("longo-roblox")):
        return "curiosidades"
    return "roblox"


def drive_find_exact(folder_id: str, filename: str) -> dict | None:
    res = run_cmd([
        "gdrive", "readonly", "search",
        "--parent-id", folder_id,
        "--name-exact", filename,
        "--json",
    ])
    items = json.loads(res.stdout or "[]")
    if items:
        return items[0]
    return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Archive GitHub Actions artifacts to Google Drive.")
    parser.add_argument("--repo", default=DEFAULT_REPO)
    parser.add_argument("--backup-folder-id", default=DEFAULT_BACKUP_FOLDER_ID)
    parser.add_argument("--roblox-folder-id", default=DEFAULT_ROBLOX_FOLDER_ID)
    parser.add_argument("--curiosidades-folder-id", default=DEFAULT_CURIOSIDADES_FOLDER_ID)
    parser.add_argument("--delete", action="store_true", help="Delete artifacts from GitHub Actions after verifying Drive upload.")
    parser.add_argument("--dry-run", action="store_true", help="List planned actions without downloading, uploading, or deleting.")
    parser.add_argument("--limit", type=int, default=0, help="Process at most N artifacts (0 = all).")
    parser.add_argument("--manifest-out", default="/tmp/actions_archive_manifest.json")
    args = parser.parse_args()

    artifacts = [a for a in list_artifacts(args.repo) if not a.get("expired")]
    artifacts.sort(key=lambda a: a.get("created_at") or "")
    if args.limit > 0:
        artifacts = artifacts[:args.limit]

    total_bytes = sum(int(a.get("size_in_bytes") or 0) for a in artifacts)
    print(f"Found {len(artifacts)} active artifacts ({total_bytes / 1024 / 1024:.2f} MB) in {args.repo}.")
    if args.dry_run:
        for a in artifacts:
            ch = resolve_channel_from_name(a["name"])
            date_str = (a.get("created_at") or "")[:10]
            print(f"  [DRY-RUN] {ch:12s} | {date_str}_{a['id']}_{a['name']}.zip ({int(a.get('size_in_bytes') or 0)/1024/1024:.2f} MB)")
        return 0

    results: list[dict] = []
    deleted_count = 0
    uploaded_count = 0
    skipped_count = 0
    failed_count = 0

    with tempfile.TemporaryDirectory(prefix="actions-archive-") as tmpdir:
        tmp_path = pathlib.Path(tmpdir)
        for i, a in enumerate(artifacts, start=1):
            aid = int(a["id"])
            name = str(a["name"])
            created_at = str(a.get("created_at") or "")
            date_str = created_at[:10] or "unknown-date"
            channel = resolve_channel_from_name(name)
            folder_id = args.curiosidades_folder_id if channel == "curiosidades" else args.roblox_folder_id
            filename = f"{date_str}_{aid}_{name}.zip"
            local_zip = tmp_path / filename

            entry: dict = {
                "id": aid,
                "name": name,
                "channel": channel,
                "created_at": created_at,
                "github_size_bytes": int(a.get("size_in_bytes") or 0),
                "drive_filename": filename,
                "drive_folder_id": folder_id,
                "drive_file_id": None,
                "drive_size_bytes": None,
                "uploaded": False,
                "deleted_from_github": False,
                "error": None,
            }

            try:
                existing = drive_find_exact(folder_id, filename)
                if existing and int(existing.get("size") or 0) > 0:
                    entry["drive_file_id"] = existing["id"]
                    entry["drive_size_bytes"] = int(existing.get("size") or 0)
                    skipped_count += 1
                    print(f"[{i}/{len(artifacts)}] EXISTS {channel}/{filename} (id={existing['id']}, {entry['drive_size_bytes']} B)", flush=True)
                else:
                    # Stream directly to disk so large artifacts never sit in RAM.
                    with open(local_zip, "wb") as out_f:
                        proc = subprocess.run(
                            ["gh", "api", f"repos/{args.repo}/actions/artifacts/{aid}/zip"],
                            stdout=out_f,
                            stderr=subprocess.PIPE,
                        )
                    if proc.returncode != 0:
                        raise RuntimeError(f"gh download failed: {proc.stderr.decode(errors='replace').strip()}")
                    local_size = local_zip.stat().st_size
                    if local_size <= 0 or not zipfile.is_zipfile(local_zip):
                        raise RuntimeError(f"Downloaded file invalid or empty ({local_size} B)")

                    up_proc = run_cmd(["gdrive", "mutate", "upload", str(local_zip), "--parent", folder_id])
                    verified = drive_find_exact(folder_id, filename)
                    if not verified:
                        raise RuntimeError(f"Drive verification failed after upload: {up_proc.stdout.strip()}")
                    drive_size = int(verified.get("size") or 0)
                    if drive_size != local_size:
                        raise RuntimeError(f"Size mismatch: local={local_size} B vs drive={drive_size} B")

                    entry["drive_file_id"] = verified["id"]
                    entry["drive_size_bytes"] = drive_size
                    entry["uploaded"] = True
                    uploaded_count += 1
                    print(f"[{i}/{len(artifacts)}] UPLOADED {channel}/{filename} ({drive_size / 1024 / 1024:.2f} MB -> {verified['id']})", flush=True)

                if args.delete and entry["drive_file_id"] and (entry["drive_size_bytes"] or 0) > 0:
                    run_cmd(["gh", "api", "-X", "DELETE", f"repos/{args.repo}/actions/artifacts/{aid}"])
                    entry["deleted_from_github"] = True
                    deleted_count += 1
                    print(f"    DELETED artifact {aid} from GitHub Actions", flush=True)

            except Exception as exc:
                failed_count += 1
                entry["error"] = str(exc)
                print(f"[{i}/{len(artifacts)}] ERROR {filename}: {exc}", file=sys.stderr, flush=True)
            finally:
                if local_zip.exists():
                    local_zip.unlink()
                results.append(entry)

    manifest = {
        "repo": args.repo,
        "archived_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "backup_folder_id": args.backup_folder_id,
        "roblox_folder_id": args.roblox_folder_id,
        "curiosidades_folder_id": args.curiosidades_folder_id,
        "summary": {
            "total": len(results),
            "uploaded": uploaded_count,
            "already_existed": skipped_count,
            "deleted": deleted_count,
            "failed": failed_count,
        },
        "items": results,
    }
    manifest_path = pathlib.Path(args.manifest_out)
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Upload manifest snapshot to Drive backup root
    snap_name = f"manifest-{datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')}.json"
    snap_path = manifest_path.parent / snap_name
    snap_path.write_text(manifest_path.read_text(encoding="utf-8"), encoding="utf-8")
    try:
        run_cmd(["gdrive", "mutate", "upload", str(snap_path), "--parent", args.backup_folder_id])
        print(f"Uploaded manifest {snap_name} to Drive folder {args.backup_folder_id}.")
    except Exception as exc:
        print(f"Warning: failed to upload manifest to Drive: {exc}", file=sys.stderr)
    finally:
        if snap_path.exists():
            snap_path.unlink()

    print(json.dumps(manifest["summary"], indent=2))
    return 0 if failed_count == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
