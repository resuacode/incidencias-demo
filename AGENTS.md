# AGENTS.md

## Proyecto
API REST de incidencias del aula. La API se especifica en `spec.md` y el frontend en `spec_frontend.md`: lee la que corresponda antes de cualquier tarea y no implementes nada que no esté en ella.

## Stack
- Python 3.13, FastAPI, pydantic, pytest. Linter: ruff.
- Datos en memoria (una lista o un diccionario). Sin base de datos.
- Frontend: HTML, JS (módulos nativos) y CSS, sin frameworks, sin npm, sin CDN. Tests con `node --test` (Node 20, sin dependencias).

## Estructura
- `app/main.py`: la API.
- `tests/`: los tests con pytest (API y contrato de `/ui/`).
- `frontend/`: `index.html`, `logica.js` (lógica pura), `app.js` (vista y peticiones), `estilos.css`. Se sirve en `/ui/`.
- `frontend/tests/`: tests del frontend con `node:test` (`*.test.mjs`).
- `.claude/`: hook `proteger_tests.py`, skills `tests-bdd`, `tests-frontend` y `revisar-diff`.

## Comandos
- Tests: `pytest -q`
- Tests del frontend: `node --test frontend/tests`
- Linter: `ruff check .`
- Todo junto antes de cada commit: `pytest -q && node --test frontend/tests && ruff check .`

## Normas
- No añadas dependencias sin preguntar antes.
- No modifiques ni borres nada en `tests/` ni en `frontend/tests/` salvo que te lo pida explícitamente. Un hook bloquea la edición de los tests ya guardados en git; no lo sortees con Bash.
- Nunca leas, crees ni modifiques ficheros `.env` ni escribas claves en el código.
- Haz cambios pequeños y explica qué ficheros has tocado.
- Código y comentarios en español; nombres de variables en español sin tildes.
- Frontend: los datos de la API se pintan con `textContent`; nunca `innerHTML`, `outerHTML`, `insertAdjacentHTML` ni `document.write`.
- Frontend: sin dependencias, CDN ni `npm install`. Si hace falta algo, pregunta.
- Flujo obligatorio en cada cambio: spec primero, después los tests en rojo (solo tests, confírmalo ejecutándolos), después el código mínimo hasta verde sin tocar los tests. Para un cambio de requisitos, empieza por la spec.
- Nombres de variables y funciones del frontend, en español sin tildes.
- Cuando termines una implementación, indica los ficheros tocados y usa `/revisar-diff` antes de proponer el commit.
- Estilos: los colores solo se definen como variables CSS (`#rrggbb`) en `:root` y en el tema oscuro; en el resto del CSS, `var(--...)`. Sin fuentes ni recursos externos.
- Frontend: los elementos nuevos de la pantalla (`resumen`, `aviso`) son opcionales para `app.js`; no rompas el contrato de la spec anterior.
