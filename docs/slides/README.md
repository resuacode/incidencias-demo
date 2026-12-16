# Slides: dos frontends, dos métodos

Material para el alumnado, basado en [../comparativa_frontend.md](../comparativa_frontend.md).

- `comparativa_frontend.pdf`: versión lista para proyectar o repartir (20 diapositivas).
- `slides.md`: fuente de las slides, en [Slidev](https://sli.dev).
- `img/`: capturas de ambas versiones. Prefijo `A_` = prototipo (`feat/frontend`), `B_` = SDD + TDD.

## Cómo ver o regenerar las slides

El proyecto **no** incluye Slidev como dependencia (no hay `package.json` aquí). Se usa con `npx` desde esta carpeta:

```bash
npx @slidev/cli slides.md            # presentación en http://localhost:3030
npx @slidev/cli export slides.md     # genera el PDF (necesita playwright-chromium)
```

`npx` descarga Slidev la primera vez. Para exportar a PDF hace falta además `playwright-chromium`, o pasar un navegador con `--executable-path`.

Las capturas se hicieron con Chromium headless contra la API real; no se regeneran con este comando.
