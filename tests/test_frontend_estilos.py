"""Estilos del frontend (spec_frontend.md, sección Estilos): tokens, contraste y accesibilidad."""

import re
from pathlib import Path

import pytest

CSS = Path(__file__).resolve().parent.parent / "frontend" / "estilos.css"
HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
LITERAL = re.compile(r"#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|:\s*(white|black)\b")


def leer_css() -> str:
    assert CSS.exists(), "falta frontend/estilos.css"
    return re.sub(r"/\*.*?\*/", "", CSS.read_text(encoding="utf-8"), flags=re.DOTALL)


def bloque(texto: str, inicio: int) -> tuple[str, int]:
    """Devuelve el contenido de la llave que se abre en `inicio` y la posición de su cierre."""
    profundidad = 0
    for i in range(inicio, len(texto)):
        if texto[i] == "{":
            profundidad += 1
        elif texto[i] == "}":
            profundidad -= 1
            if profundidad == 0:
                return texto[inicio + 1 : i], i
    raise AssertionError("llaves sin cerrar")


def separar_oscuro(css: str) -> tuple[str, str]:
    """Devuelve (css sin el bloque oscuro, contenido del bloque oscuro)."""
    patron = re.search(r"@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)\s*\{", css)
    assert patron, "falta @media (prefers-color-scheme: dark)"
    interior, fin = bloque(css, patron.end() - 1)
    return css[: patron.start()] + css[fin + 1 :], interior


def tokens_de_root(css: str) -> dict[str, str]:
    encontrados = {}
    for m in re.finditer(r":root\s*\{", css):
        interior, _ = bloque(css, m.end() - 1)
        encontrados.update(re.findall(r"(--[\w-]+)\s*:\s*([^;]+);", interior))
    return {k: v.strip() for k, v in encontrados.items()}


def temas() -> tuple[dict[str, str], dict[str, str]]:
    claro_css, oscuro_css = separar_oscuro(leer_css())
    claro = tokens_de_root(claro_css)
    oscuro = tokens_de_root(oscuro_css)
    return claro, oscuro


def luminancia(color: str) -> float:
    canales = [int(color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    lineal = [
        c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in canales
    ]
    return 0.2126 * lineal[0] + 0.7152 * lineal[1] + 0.0722 * lineal[2]


def contraste(a: str, b: str) -> float:
    la, lb = sorted((luminancia(a), luminancia(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def pares(tokens: dict[str, str]) -> list[tuple[str, str]]:
    """Pares (texto, fondo): --x-texto con --x-fondo, y --color-texto-suave sobre la superficie."""
    resultado = []
    for nombre in tokens:
        if nombre.endswith("-texto"):
            fondo = nombre.removesuffix("-texto") + "-fondo"
            assert fondo in tokens, f"{nombre} no tiene su {fondo}"
            resultado.append((nombre, fondo))
    resultado.append(("--color-texto", "--color-superficie"))
    resultado.append(("--color-texto-suave", "--color-superficie"))
    return resultado


def test_estilos_los_colores_son_tokens_hexadecimales():
    claro, oscuro = temas()

    colores = {k: v for k, v in {**claro, **oscuro}.items() if v.startswith("#")}
    assert len(colores) >= 20
    for nombre, valor in colores.items():
        assert HEX.match(valor), f"{nombre}: {valor} no es #rrggbb"

    fuera_de_tokens = leer_css()
    claro_css, oscuro_css = separar_oscuro(fuera_de_tokens)
    for texto in (claro_css, oscuro_css):
        texto = re.sub(r":root\s*\{[^}]*\}", "", texto)
        assert not LITERAL.search(texto), "hay colores literales fuera de los tokens"


@pytest.mark.parametrize("tema", ["claro", "oscuro"])
def test_estilos_contraste_aa_en_los_dos_temas(tema):
    claro, oscuro = temas()
    tokens = claro if tema == "claro" else {**claro, **oscuro}

    lista = pares(tokens)

    assert len(lista) >= 12, lista
    for texto, fondo in lista:
        for nombre in (texto, fondo):
            assert nombre in tokens, f"falta {nombre}"
        ratio = contraste(tokens[texto], tokens[fondo])
        assert ratio >= 4.5, f"{tema}: {texto} sobre {fondo} = {ratio:.2f}"


def test_estilos_el_tema_oscuro_cambia_los_colores_base():
    claro, oscuro = temas()

    for nombre in ("--color-fondo", "--color-superficie", "--color-texto"):
        assert nombre in oscuro, nombre
        assert oscuro[nombre] != claro[nombre], nombre


def test_estilos_accesibilidad_y_adaptacion():
    css = leer_css()
    claro, _ = temas()

    assert ":focus-visible" in css
    assert re.search(r"prefers-reduced-motion\s*:\s*reduce", css)
    assert re.search(r"@media\s*\(\s*min-width\s*:", css)
    assert re.search(r"min-height\s*:\s*var\(--alto-control\)", css)

    valor = claro["--alto-control"]
    numero = float(re.match(r"[\d.]+", valor).group())
    assert (valor.endswith("rem") and numero >= 2.5) or (
        valor.endswith("px") and numero >= 40
    )


def test_estilos_sin_recursos_externos():
    css = leer_css()

    assert "@import" not in css
    assert not re.search(r"url\(\s*['\"]?(https?:)?//", css)
