"""Solo se publican los ficheros de la pantalla bajo /ui/ (spec_frontend.md)."""

import pytest


@pytest.mark.parametrize(
    "ruta",
    [
        "/ui/package.json",
        "/ui/tests/vista.test.mjs",
        "/ui/tests/ayudas/dom_falso.mjs",
    ],
)
def test_solo_se_sirven_los_ficheros_de_la_pantalla(client, ruta):
    assert client.get("/ui/").status_code == 200  # la pantalla sí se sirve

    respuesta = client.get(ruta)

    assert respuesta.status_code == 404, ruta
