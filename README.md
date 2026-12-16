# Incidencias del aula

API de ejemplo del taller **Ingeniería de software con agentes de IA**. Sirve para dar de alta incidencias ("el proyector del aula 12 no va"), consultarlas y cambiar su estado.

Lo interesante está en el historial: cada paso del taller es un commit.

> Spec → Tests en rojo → Agente hasta verde → Revisión humana → Commit

## Ponerla en marcha

Necesitas Python 3.13 y Git. En Windows, con PowerShell:

```powershell
py -3.13 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Abre <http://localhost:8000/docs> para probarla desde el navegador. En Linux o macOS, crea el entorno con `python3.13 -m venv .venv` y actívalo con `source .venv/bin/activate`.

Para pasar los tests: `pytest -q`

## Frontend

Una pantalla web sencilla para registrar incidencias y hacerlas avanzar hasta cerrarlas. La sirve la propia API en <http://localhost:8000/ui/> (mismo origen, sin build, sin npm ni librerías externas).

```bash
uvicorn app.main:app --reload     # y abre http://localhost:8000/ui/
pytest -q                         # tests de la API y del contrato de /ui/
node --test frontend/tests        # tests de la lógica y la vista (Node 20, sin dependencias)
```

Los datos están en memoria: al reiniciar el servidor se pierden.

### Cómo se hizo

Mismo método que la API, con el requisito de no perder el control del agente. Cada paso es un commit de la rama `feat/frontend-sdd`:

| Paso | Qué hay |
| :--- | :--- |
| `docs` | `spec_frontend.md`: escenarios Dado/Cuando/Entonces y contrato de identificadores |
| `chore` | `AGENTS.md` ampliado, hook que protege los tests y skills `/tests-frontend` y `/revisar-diff` |
| `test` | Tests del frontend en rojo (pytest y `node:test`), con DOM y API falsos |
| `feat` | `frontend/` y el montaje `/ui` en `app/main.py`, hasta verde sin tocar los tests |
| `docs` / `test` / `feat` | Ronda de robustez: error sin `loc`, cargas concurrentes y solo se publican los ficheros de la pantalla |
| `docs` / `test` / `feat` | Ronda de interfaz (rama `feat/frontend-ui`): estilos con tokens, tema oscuro automático, insignias, resumen, avisos de éxito, foco y `aria-invalid`. Los tests de estilos comprueban contraste AA calculado desde los tokens |

Cómo está organizado:

- `frontend/logica.js`: reglas puras (transiciones, validaciones, textos de error).
- `frontend/app.js`: vista y peticiones. Los datos de la API se pintan siempre con `textContent`.
- `frontend/estilos.css`: todos los colores son variables en `:root` (claro) y en el bloque `prefers-color-scheme: dark`; el resto usa `var(--...)`.
- `frontend/tests/`: tests de node y ayudas (`ayudas/dom_falso.mjs`, `ayudas/dom_falso_ext.mjs`, `ayudas/api_falsa.mjs`).
- `.claude/hooks/proteger_tests.py`: bloquea editar los ficheros de `tests/` y `frontend/tests/` que ya están en git. No cubre lo que se haga desde la terminal, así que sigue haciendo falta revisar `git diff -- tests frontend/tests`.

Para cambiar el frontend: primero `spec_frontend.md`, después tests nuevos en ficheros nuevos y en rojo, y por último el código hasta verde.

### Prueba a mano

1. Arranca el servidor y abre <http://localhost:8000/ui/>. Debe verse "No hay incidencias.".
2. Crea una incidencia con aula "12", descripción "El proyector no enciende" y prioridad Alta. Aparece una tarjeta Abierta y el formulario se vacía.
3. Intenta crear con el aula en blanco o solo espacios: sale un aviso y no se crea nada.
4. En la tarjeta de prioridad Alta pulsa "Cerrar" sin comentario: aviso, y sigue Abierta.
5. Pulsa "En curso": pasa a En curso y solo queda el botón "Cerrar".
6. Escribe un comentario y pulsa "Cerrar": pasa a Cerrada, muestra el comentario y ya no tiene botones.
7. Crea una de prioridad Baja y ciérrala sin comentario: se cierra.
8. Escribe `<b>hola</b>` en la descripción: debe verse tal cual, sin negrita.
9. Con dos pestañas abiertas, cierra una incidencia en una y pulsa "En curso" sobre la misma en la otra: aparece "Cambio de estado no permitido" y la tarjeta se actualiza a Cerrada.
10. Para el fallo de red, para el servidor, intenta crear una incidencia (sale "No se pudo conectar con el servidor" y el formulario conserva lo escrito), vuelve a arrancarlo y reintenta.
11. Comprueba que `http://localhost:8000/ui/package.json` da 404 y que `/docs` sigue funcionando.
12. Cambia el tema de tu sistema a oscuro y recarga: la pantalla debe seguirlo. Prueba también con la ventana estrecha (móvil) y navega con el tabulador: el foco debe verse siempre.

## Recorrer el taller

| Etiqueta o rama | Qué hay |
| :--- | :--- |
| `paso-0-inicio` | Proyecto vacío |
| `paso-1-spec` | Normas para el agente (`AGENTS.md`) y especificación (`spec.md`) |
| `paso-2-rojo` | Los tests, todos en rojo |
| `paso-3-verde` | La API, con los tests en verde |
| `paso-4-spec` | Un requisito nuevo en la spec y la skill `/tests-bdd` |
| `paso-4-requisito` | El requisito nuevo, implementado |
| rama `demo-revision` | Código en verde con fallos puestos a propósito. ¿Los encuentras? |
| rama `demo-trampa` | Un test amañado para que todo parezca correcto |
| rama `demo-hook` | Un hook que impide al agente editar `tests/` |

```bash
git switch --detach paso-2-rojo              # ir a un paso
git diff paso-2-rojo paso-3-verde            # ver qué cambió entre dos pasos
git diff paso-2-rojo origin/demo-revision    # revisar una rama
git switch main                              # volver al final
```

Las ramas `demo-revision` y `demo-trampa` están preparadas a mano para practicar la revisión. La rama `demo-revision` necesita además `pip install requests`.

## Para practicar

Añade un requisito tuyo siguiendo el mismo orden: primero el escenario en `spec.md`, después el test y, al final, el código.
