"""Hook PreToolUse (Edit|Write): impide modificar tests ya guardados en git.

- Rutas protegidas: tests/ y frontend/tests/.
- Si el fichero ya está en git (HEAD o índice), se bloquea (exit 2).
- Si es un fichero nuevo, se permite: así se pueden escribir los tests de
  una fase roja, pero los ya aprobados y commiteados quedan congelados.
Límite conocido: no ve lo que se haga desde Bash (sed, redirecciones...).
Por eso se revisa siempre `git diff -- tests frontend/tests`.
"""

import json
import os
import subprocess
import sys

CARPETAS = ("tests/", "frontend/tests/")


def main() -> int:
    entrada = json.load(sys.stdin)
    ruta = entrada.get("tool_input", {}).get("file_path", "")
    raiz = os.environ.get("CLAUDE_PROJECT_DIR") or os.getcwd()

    relativa = os.path.relpath(os.path.abspath(ruta), raiz).replace("\\", "/")
    if not any(relativa.startswith(c) for c in CARPETAS):
        return 0

    consulta = subprocess.run(
        ["git", "ls-files", "--error-unmatch", relativa],
        check=False,
        cwd=raiz,
        capture_output=True,
    )
    if consulta.returncode == 0:
        print(
            f"Prohibido modificar {relativa}: los tests guardados en git no se tocan. "
            "Cambia el código, o pide al usuario que lo haga él.",
            file=sys.stderr,
        )
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
