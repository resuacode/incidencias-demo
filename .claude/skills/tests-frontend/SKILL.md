---
name: tests-frontend
description: Escribe los tests del frontend (pytest y node:test) a partir de los
  escenarios Dado/Cuando/Entonces de spec_frontend.md. Usar cuando se pidan tests
  nuevos del frontend o convertir escenarios del frontend en tests.
---

# Tests del frontend a partir de escenarios BDD

1. Lee spec_frontend.md y localiza los escenarios que no tienen test.
2. Un test por escenario. Reparto:
   - Servicio y estructura del HTML (`/ui/`, ficheros, identificadores): pytest en
     tests/test_frontend.py, con la fixture `client` de tests/conftest.py y el
     módulo `html.parser` de la biblioteca estándar.
   - Lógica y vista (reglas, validación, errores, pintado): `node:test` en
     frontend/tests/*.test.mjs, con `fetch` y DOM simulados e inyectados. Sin jsdom.
3. Nombre: `test_` (pytest) o título del `test()` (node) = título del escenario,
   en español y sin tildes.
4. Estructura, con una línea en blanco entre partes: Dado (preparar), Cuando (una
   sola acción), Entonces (comprobar resultado concreto, no solo "no falla").
5. No añadas dependencias (nada de npm install, jsdom ni playwright). Si hacen falta, pregunta.
6. No escribas en app/ ni en frontend/ salvo en frontend/tests/. No crees
   logica.js, app.js ni index.html: la fase roja es SOLO tests.
7. Ejecuta `pytest -q` y `node --test frontend/tests` y confirma que los nuevos
   FALLAN. Si alguno pasa ya, di por qué.
8. Si la spec contradice un test o ayudante que ya existía, avisa y espera: no lo cambies.
9. Nunca `skip`, `xfail`, `only` ni asserts relajados.
