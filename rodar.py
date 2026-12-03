#!/usr/bin/env python3
"""
Gera repo_consolidado.txt (estrutura + conteúdo dos arquivos) SEM credenciais.

Proteções:
  1. Bloqueia pastas/arquivos sensíveis (credentials/, .env, *token*, *secret*, chaves...).
  2. Mascara segredos que estiverem DENTRO de arquivos permitidos (tokens, client_secret, chaves privadas).
  3. Ignora binários, pastas pesadas (.git, venv, renders, node_modules...) e arquivos grandes.
  4. Ao final, faz uma varredura no arquivo gerado e ABORTA (apaga a saída) se ainda sobrar algum segredo.

Uso:
  python rodar.py                       # consolida a pasta atual
  python rodar.py --root C:\\caminho\\viral-shorts-studio --out repo_consolidado.txt
"""

from __future__ import annotations

import argparse
import fnmatch
import re
import sys
from pathlib import Path

# ---------------------------------------------------------------- bloqueios
EXCLUDED_DIRS = {
    ".git", ".idea", ".vscode", "__pycache__", ".venv", "venv", "env",
    "node_modules", ".pytest_cache", ".mypy_cache",
    "credentials", "secrets", ".secrets",
    "renders", "output", "dist", "build","_arquivo"
}

# Comparado com o NOME do arquivo (minúsculo)
EXCLUDED_FILE_PATTERNS = [
    ".env", ".env.*", "*.env",
    "*secret*", "*token*", "*credential*", "*password*", "*senha*",
    "*.pem", "*.key", "*.p12", "*.pfx", "*.crt", "*.jks", "*.keystore",
    "id_rsa*", "id_ed25519*", ".netrc", ".npmrc", ".pypirc",
    "service_account*.json", "client_secret*.json",
    "repo_consolidado*.txt",  # não consolidar a própria saída
]

TEXT_EXTENSIONS = {
    ".py", ".md", ".txt", ".json", ".yml", ".yaml", ".toml", ".ini", ".cfg",
    ".js", ".mjs", ".cjs", ".ts", ".html", ".css", ".sh", ".ps1", ".bat",
    ".sql", ".csv", ".xml", ".ass", ".srt", "",
}
TEXT_FILENAMES = {"Dockerfile", "Makefile", "LICENSE", ".gitignore", ".gitattributes"}
MAX_FILE_BYTES = 300_000

# ---------------------------------------------------------------- mascaramento
SECRET_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    # chaves JSON sensíveis: "client_secret": "xxx", "refresh_token": "xxx" ...
    (re.compile(r'("(?:client_secret|refresh_token|access_token|token|id_token|api_key|apikey|password|private_key|private_key_id)"\s*:\s*")[^"]+(")', re.I),
     r"\1***REDACTED***\2"),
    # atribuições com valor LITERAL entre aspas: HF_TOKEN = "abc...", token: 'abc...'
    # (não mexe em código como os.environ.get("HF_TOKEN") nem em ${{ secrets.X }})
    (re.compile(r'(?im)^(\s*[\w.-]*(?:secret|token|api_?key|password|senha)[\w.-]*\s*[:=]\s*)(["\'])(?!\$\{\{)(?!\*\*\*)[^"\'\s]{8,}\2'),
     r"\1\2***REDACTED***\2"),
    # .env / .ini sem aspas: API_KEY=abc123... (só valores "limpos", sem parênteses ou espaços)
    (re.compile(r'(?im)^(\s*[A-Z0-9_]*(?:SECRET|TOKEN|API_?KEY|PASSWORD|SENHA)[A-Z0-9_]*\s*=\s*)(?!\$\{\{)(?!\*\*\*)([A-Za-z0-9_\-./+=]{8,})\s*$'),
     r"\1***REDACTED***"),
    (re.compile(r"hf_[A-Za-z0-9]{20,}"), "hf_***REDACTED***"),                     # Hugging Face
    (re.compile(r"GOCSPX-[A-Za-z0-9_\-]{10,}"), "GOCSPX-***REDACTED***"),          # Google OAuth secret
    (re.compile(r"ya29\.[A-Za-z0-9_\-\.]{20,}"), "ya29.***REDACTED***"),           # Google access token
    (re.compile(r"1//0[A-Za-z0-9_\-]{20,}"), "1//***REDACTED***"),                 # Google refresh token
    (re.compile(r"AIza[0-9A-Za-z_\-]{35}"), "AIza***REDACTED***"),                 # Google API key
    (re.compile(r"gh[pousr]_[A-Za-z0-9]{30,}"), "gh*_***REDACTED***"),            # GitHub
    (re.compile(r"github_pat_[A-Za-z0-9_]{30,}"), "github_pat_***REDACTED***"),
    (re.compile(r"sk-[A-Za-z0-9_\-]{20,}"), "sk-***REDACTED***"),                  # OpenAI e similares
    (re.compile(r"AKIA[0-9A-Z]{16}"), "AKIA***REDACTED***"),                       # AWS
    (re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----.*?-----END [A-Z ]*PRIVATE KEY-----", re.S),
     "-----PRIVATE KEY ***REDACTED***-----"),
]

# Padrões usados na verificação final (se algo passar, a saída é apagada)
LEAK_CHECK = [p for p, _ in SECRET_PATTERNS[3:]]


def is_excluded_file(path: Path) -> bool:
    name = path.name.lower()
    return any(fnmatch.fnmatch(name, pat) for pat in EXCLUDED_FILE_PATTERNS)


def is_text_file(path: Path) -> bool:
    if path.name in TEXT_FILENAMES:
        return True
    if path.suffix.lower() not in TEXT_EXTENSIONS:
        return False
    try:
        with path.open("rb") as f:
            return b"\x00" not in f.read(4096)
    except OSError:
        return False


def redact(text: str) -> tuple[str, int]:
    total = 0
    for pattern, repl in SECRET_PATTERNS:
        text, n = pattern.subn(repl, text)
        total += n
    return text, total


def collect_files(root: Path) -> tuple[list[Path], list[str]]:
    files: list[Path] = []
    skipped: list[str] = []
    for path in sorted(root.rglob("*")):
        rel = path.relative_to(root)
        if any(part in EXCLUDED_DIRS for part in rel.parts[:-1]) or (path.is_dir() and path.name in EXCLUDED_DIRS):
            continue
        if not path.is_file():
            continue
        if is_excluded_file(path):
            skipped.append(f"{rel} (sensível)")
            continue
        if not is_text_file(path):
            continue
        if path.stat().st_size > MAX_FILE_BYTES:
            skipped.append(f"{rel} (grande demais)")
            continue
        files.append(path)
    return files, skipped


def main() -> int:
    ap = argparse.ArgumentParser(description="Consolida o repositório em um .txt sem credenciais.")
    ap.add_argument("--root", default=".", help="Pasta raiz do repositório (padrão: pasta atual)")
    ap.add_argument("--out", default="repo_consolidado.txt", help="Arquivo de saída")
    args = ap.parse_args()

    root = Path(args.root).resolve()
    out = Path(args.out).resolve()
    if not root.is_dir():
        print(f"[erro] Pasta não encontrada: {root}", file=sys.stderr)
        return 1

    files, skipped = collect_files(root)
    files = [f for f in files if f.resolve() != out]
    self_path = Path(__file__).resolve()

    parts = ["===== ESTRUTURA =====\n"]
    parts += [f"{f.relative_to(root)}\n" for f in files]
    parts.append("\n")

    total_redacted = 0
    for f in files:
        try:
            content = f.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            content = f.read_text(encoding="latin-1")
        if f.resolve() != self_path:
            content, n = redact(content)
        else:
            n = 0
        if n:
            print(f"[mascarado] {f.relative_to(root)}: {n} segredo(s)")
        total_redacted += n
        parts.append(f"\n===== ARQUIVO: {f.relative_to(root)} =====\n{content}\n")

    result = "".join(parts)

    # Verificação final: se ainda houver algo com cara de segredo, não grava.
    body_wo_self = re.sub(r"===== ARQUIVO: [^\n]*rodar\.py =====.*?(?=\n===== ARQUIVO: |\Z)", "", result, flags=re.S)
    leaks = [p.pattern for p in LEAK_CHECK if p.search(body_wo_self)]
    if leaks:
        print("[ABORTADO] Possível segredo restante na saída. Nada foi gravado.", file=sys.stderr)
        for pat in leaks:
            print(f"  padrão: {pat}", file=sys.stderr)
        if out.exists():
            out.unlink()
        return 3

    out.write_text(result, encoding="utf-8")
    print(f"[ok] {len(files)} arquivos consolidados em {out}")
    print(f"[ok] {total_redacted} segredo(s) mascarado(s) dentro dos arquivos")
    if skipped:
        print("[info] Ignorados:")
        for s in skipped:
            print(f"  - {s}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
