import os

RAIZ = os.getcwd()
SAIDA = os.path.join(RAIZ, "repo_consolidado.txt")
ESTE_SCRIPT = os.path.abspath(__file__)

EXTENSOES = {".js", ".mjs", ".cjs", ".html", ".css", ".json",
             ".webmanifest", ".md", ".txt", ".yml", ".yaml"}
IGNORAR = {".git", "node_modules", "dist", "build", "__pycache__",
           ".venv", "venv", ".idea", "graphify-out", "pesquisas"}
SEM_EXTENSAO = {"LICENSE"}

def listar_arquivos():
    for pasta, subpastas, arquivos in os.walk(RAIZ):
        subpastas[:] = [d for d in subpastas if d not in IGNORAR]
        for a in arquivos:
            caminho = os.path.abspath(os.path.join(pasta, a))
            if caminho in (os.path.abspath(SAIDA), ESTE_SCRIPT):
                continue
            ext = os.path.splitext(a)[1].lower()
            if ext in EXTENSOES or a in SEM_EXTENSAO:
                yield caminho

arquivos = sorted(listar_arquivos())

with open(SAIDA, "w", encoding="utf-8") as out:
    out.write("===== ESTRUTURA =====\n")
    for c in arquivos:
        out.write(os.path.relpath(c, RAIZ) + "\n")

    for c in arquivos:
        out.write(f"\n\n===== ARQUIVO: {os.path.relpath(c, RAIZ)} =====\n")
        try:
            with open(c, encoding="utf-8", errors="replace") as f:
                out.write(f.read())
        except Exception as e:
            out.write(f"[erro ao ler: {e}]")

print("Gerado:", SAIDA, os.path.getsize(SAIDA) // 1024, "KB")