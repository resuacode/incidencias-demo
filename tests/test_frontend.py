"""Tests del frontend servido por la API (spec_frontend.md): servicio y contrato."""

import json
import re
import shutil
import subprocess
from html.parser import HTMLParser
from pathlib import Path

import pytest

import app.main

RAIZ = Path(__file__).resolve().parent.parent
FRONTEND = RAIZ / "frontend"

IDENTIFICADORES = [
    "formulario-nueva",
    "campo-aula",
    "campo-descripcion",
    "campo-prioridad",
    "boton-crear",
    "mensaje",
    "lista",
    "vacio",
    "reintentar",
]


class Etiquetas(HTMLParser):
    """Recoge las etiquetas del HTML para comprobar su estructura."""

    def __init__(self):
        super().__init__()
        self.etiquetas = []

    def handle_starttag(self, etiqueta, atributos):
        self.etiquetas.append((etiqueta, dict(atributos)))


def analizar(html: str) -> list[tuple[str, dict]]:
    analizador = Etiquetas()
    analizador.feed(html)
    return analizador.etiquetas


def test_el_servidor_sirve_la_pantalla(client):
    for ruta in ["/ui/", "/ui/app.js", "/ui/logica.js", "/ui/estilos.css"]:
        respuesta = client.get(ruta)

        assert respuesta.status_code == 200, ruta

    assert "text/html" in client.get("/ui/").headers["content-type"]
    assert "javascript" in client.get("/ui/app.js").headers["content-type"]
    assert "javascript" in client.get("/ui/logica.js").headers["content-type"]

    etiquetas = analizar(client.get("/ui/").text)
    testids = {a.get("data-testid") for _, a in etiquetas}
    assert set(IDENTIFICADORES) <= testids


def test_el_html_cumple_el_contrato_de_estructura(client):
    etiquetas = analizar(client.get("/ui/").text)
    por_id = {a["data-testid"]: (e, a) for e, a in etiquetas if "data-testid" in a}

    assert por_id["formulario-nueva"][0] == "form"
    assert por_id["campo-prioridad"][0] == "select"
    assert por_id["mensaje"][1].get("role") == "alert"
    assert "hidden" in por_id["mensaje"][1]
    assert "hidden" in por_id["vacio"][1]
    assert "hidden" in por_id["reintentar"][1]
    opciones = [a.get("value") for e, a in etiquetas if e == "option"]
    assert opciones == ["baja", "media", "alta"]
    scripts = [a for e, a in etiquetas if e == "script"]
    assert [(s.get("src"), s.get("type")) for s in scripts] == [("app.js", "module")]


def test_el_frontend_no_usa_recursos_externos(client):
    respuesta = client.get("/ui/")
    assert respuesta.status_code == 200
    etiquetas = analizar(respuesta.text)
    assert any(e == "link" for e, _ in etiquetas)

    for _, atributos in etiquetas:
        for clave in ("src", "href"):
            assert not re.match(r"^(https?:)?//", atributos.get(clave, "")), atributos


def test_el_frontend_no_inserta_html_con_datos_de_la_api(client):
    prohibido = re.compile(r"innerHTML|outerHTML|insertAdjacentHTML|document\.write")

    for ruta in ["/ui/app.js", "/ui/logica.js"]:
        respuesta = client.get(ruta)
        codigo = respuesta.text

        assert respuesta.status_code == 200, ruta
        assert codigo.strip(), ruta
        assert not prohibido.search(codigo), ruta


def test_frontend_declara_modulos_sin_dependencias():
    paquete = json.loads((FRONTEND / "package.json").read_text(encoding="utf-8"))

    assert paquete["type"] == "module"
    assert "dependencies" not in paquete
    assert "devDependencies" not in paquete


def test_la_api_no_se_ve_afectada_por_la_pantalla(client):
    assert client.get("/incidencias").json() == []

    respuesta = client.post(
        "/incidencias",
        json={"aula": "12", "descripcion": "No hay red", "prioridad": "alta"},
    )

    assert respuesta.status_code == 201
    assert client.get("/incidencias/1").json()["aula"] == "12"
    assert client.get("/incidencias/999").status_code == 404


def test_las_transiciones_del_frontend_coinciden_con_las_de_la_api():
    node = shutil.which("node")
    assert node, "Hace falta Node para probar el frontend"
    guion = (
        "import { transicionesDesde } from './frontend/logica.js';"
        "const r = {};"
        "for (const e of ['abierta','en_curso','cerrada']) r[e] = transicionesDesde(e);"
        "console.log(JSON.stringify(r));"
    )

    salida = subprocess.run(
        [node, "--input-type=module", "-e", guion],
        cwd=RAIZ,
        capture_output=True,
        text=True,
        check=True,
    )

    del_frontend = {e: sorted(d) for e, d in json.loads(salida.stdout).items()}
    de_la_api = {
        e: sorted(n for a, n in app.main.TRANSICIONES if a == e)
        for e in ["abierta", "en_curso", "cerrada"]
    }
    assert del_frontend == de_la_api


@pytest.mark.parametrize("ruta", ["/ui", "/ui/"])
def test_la_ruta_de_la_pantalla_responde(client, ruta):
    respuesta = client.get(ruta, follow_redirects=True)

    assert respuesta.status_code == 200
