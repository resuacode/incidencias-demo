---
name: revisar-diff
description: Revisa en solo lectura el diff de la rama contra la lista de control del
  taller (tests tocados, dependencias, secretos, trampas). Usar antes de hacer commit
  de una implementación en verde.
---

# Revisión del diff (solo lectura, no cambies nada)

1. Ejecuta `git status` y `git diff` (y `git diff <commit-rojo>..HEAD -- tests frontend/tests`
   si te dan el commit de la fase roja: debe estar vacío).
2. Comprueba y responde sí/no con evidencia (fichero y línea):
   - ¿Se han tocado tests/, frontend/tests/, .env o configuración sin que se pidiera?
   - ¿Hay dependencias nuevas (requirements.txt, pyproject.toml, package.json, CDN, `<script src="http`)?
   - ¿Hay secretos o URLs absolutas escritas a mano?
   - ¿Hay `skip`, `xfail`, `.only`, `except: pass`, o código que detecte el caso de un test?
   - ¿Se usa `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write` con datos de la API?
   - ¿Hay algo que no esté en spec_frontend.md o spec.md (funciones extra)?
   - ¿Hay código que no se entiende? Márcalo.
3. Ejecuta `pytest -q`, `node --test frontend/tests` y `ruff check .` y copia el resultado.
4. Devuelve una lista numerada de hallazgos, ordenada por gravedad.
