# Comparativa de los dos frontends: prototipo directo vs. SDD + TDD

Informe sobre las dos implementaciones del frontend de la API de incidencias.

| | **A. Prototipo** (`feat/frontend`) | **B. SDD + TDD** (`feat/frontend-sdd` + `feat/frontend-ui`) |
|---|---|---|
| Método | Un prompt, sin spec previa, sin tests | spec → tests en rojo → implementación hasta verde → revisión |
| Commits | 1 (`2811433`) | 16 (9 + 7), uno por fase |
| Ficheros de producción | `index.html`, `app.js`, `estilos.css` | `index.html`, `app.js`, `logica.js`, `estilos.css` |
| Líneas de producción | 226 | 793 |
| Líneas de spec, tests y ayudas | 0 | 1.837 (spec 372, tests JS 1.156, tests Python 309) |
| Tests | 0 | 31 pytest (13 de la API + 18 nuevos) y 59 `node:test` |

**Cómo leer este informe.** La comparación no es del todo justa y conviene tenerlo presente:

- **Alcance distinto.** B hizo dos rondas más (robustez y modernización de la interfaz) que A nunca tuvo. Parte de la diferencia de tamaño es alcance, no método.
- **Una sola muestra.** Son dos ejecuciones, en sesiones distintas, hechas por un agente. No hay medición de tiempo ni de coste.
- **Las pruebas sobre A son mías.** Las sondas de la sección 3 las diseñé yo, conociendo la spec de B. Miden sobre todo lo que B decidió que importaba.

## 1. Qué es cada una

**A. Prototipo.** Una página de 226 líneas en total. `app.js` es un script clásico con todo mezclado (estado, red, DOM y reglas). Resuelve lo esencial:

- Lista las incidencias.
- Crea incidencias con un formulario.
- Muestra solo los botones de transición válidos.
- Cierra pidiendo el comentario con `prompt()`.
- Pinta los datos con `textContent`.
- Convierte los errores 422 de FastAPI en texto legible.
- Respeta la regla de la API de que `alta` exige comentario (la pregunta con `prompt()` y la comprueba el servidor).

Funciona y es legible.

**B. SDD + TDD.** Parte de `spec_frontend.md`, con unos 50 escenarios Dado/Cuando/Entonces y un contrato de identificadores `data-testid`. Separa la lógica pura (`logica.js`) de la vista (`app.js`). Añade:

- Un hook que protege los tests ya commiteados.
- Dos skills (`tests-frontend` y `revisar-diff`).
- Whitelist de ficheros servidos en `/ui`.
- Tema claro y oscuro, resumen de contadores, avisos, estados de carga y reintento.

## 2. Comparación por dimensiones

| Dimensión | A. Prototipo | B. SDD + TDD |
|---|---|---|
| **Tiempo hasta algo usable** | Muy corto: un commit | Largo: spec, revisión de la spec, tests, revisión de los tests, implementación |
| **Qué se sabe que hace** | Solo lo que dice el código | Lo dice la spec y lo comprueban los tests |
| **Cierre de incidencias** | `prompt()` del navegador | Campo de comentario en la tarjeta, validado antes de enviar |
| **Validación en cliente** | Solo `required` del HTML | `validarNueva` y `validarCierre`, con recorte de espacios |
| **Doble envío** | Permitido | Botón desactivado ("Creando…") |
| **Respuestas tardías de cargas antiguas** | Pueden pisar a las nuevas | Contador `ultimaCarga` las descarta |
| **Fallo de red** | Muestra "Failed to fetch" en inglés | "No se pudo conectar con el servidor" y botón Reintentar |
| **Errores 422** | `loc.slice(1)` falla si falta `loc` | `textoError` admite `detail` como texto o lista, con o sin `loc` |
| **Accesibilidad** | `role="status"` y poco más | `aria-invalid`, `aria-busy`, `role="alert"`, foco, `:focus-visible`, `aria-label` |
| **Estilos** | Un tema, sin `@media`, sin estilos de foco | Tokens, tema oscuro, responsive, `prefers-reduced-motion` |
| **Contraste de colores** | Cumple AA (5,4:1 a 8,6:1, lo he calculado) | Cumple AA y lo comprueba un test sobre los tokens |
| **Superficie servida** | Todo el directorio `frontend/` | Lista blanca de 4 ficheros; el resto da 404 |
| **Seguridad de datos** | `textContent`, por buen criterio | `textContent`, además verificado por tests y por la norma de AGENTS.md |
| **Cambiar algo en el futuro** | Se hace a ojo, sin red de seguridad | Spec primero, test rojo, cambio; la regresión salta |
| **Complejidad** | Se lee entera en 10 minutos | Cuatro módulos, un DOM falso de 249 líneas y 3 capas de test |
| **Dependencias** | Ninguna | Ninguna (Node 20 trae `node:test`) |

## 3. Pruebas reales sobre el prototipo

Ejecuté el prototipo en Chromium (headless, por DevTools) contra la API real, con un `git worktree` aparte para no tocar ninguna rama. Resultados:

| Caso | Resultado en A | Valoración |
|---|---|---|
| Carga inicial vacía | Muestra "No hay incidencias." | Correcto |
| Aula solo con espacios | Llega al servidor y muestra `aula: Value error, No puede estar vacío` | Funciona, pero con el texto técnico de pydantic |
| Descripción `<img onerror=…>` | No se ejecuta (`window.__xss` sigue sin definir) y se muestra como texto | Correcto |
| Cerrar una `alta` con comentario vacío | El servidor rechaza y se muestra "El comentario es obligatorio" | Correcto, pero solo después de enviar |
| **Doble envío síncrono del formulario** | **Crea 2 incidencias** | Defecto: no hay protección |
| **Crear sin conexión** | Mensaje `Failed to fetch`; el formulario conserva lo escrito | Conserva los datos, pero el mensaje es inútil para el usuario |
| Excepciones JS durante todo el recorrido | Ninguna | Correcto |
| Marcas de accesibilidad de formulario | 0 elementos con `aria-invalid`; sin botón de reintento | Ausentes |

Capturas del prototipo: están en el scratchpad de la sesión (`capturas_proto/`), que un reinicio puede borrar. No están en el repositorio.

**Conclusión de las sondas.** El prototipo no tiene fallos graves ni inseguridades. Lo que falla son los casos límite que nadie pidió: doble clic, red caída, mensajes en inglés. Es justo el tipo de cosa que una spec obliga a decidir antes de escribir código.

## 4. Ventajas e inconvenientes de cada método

### Hacerlo directo (A)

**Ventajas**

- **Velocidad.** Un commit y 226 líneas. Para una demo o para explorar una idea es inmejorable.
- **Poca superficie.** Se entiende entero, sin saltar entre spec, tests y ayudas.
- **Sin fricción.** No hay hooks, skills ni normas que cumplir.
- **Buen resultado base.** Un agente con una API bien especificada (`spec.md`) ya produce algo correcto y seguro en el caso feliz.
- **Mejor como boceto.** Sirve para ver la forma de la pantalla antes de decidir qué se especifica.

**Inconvenientes**

- **No hay contrato.** Nadie sabe qué debería hacer en un caso no previsto: es lo que el código hace por casualidad.
- **Los casos límite quedan sin decidir.** Los defectos de la sección 3 no son errores de programación, son decisiones que nadie tomó.
- **Cualquier cambio es un riesgo.** Sin tests, una modificación puede romper algo sin que nadie se entere.
- **Revisión pobre.** El revisor solo puede leer el código: no tiene una spec contra la que comparar.
- **No hay evidencia.** No se puede demostrar que funciona, solo que "parece que va".
- **Mezcla de responsabilidades.** Las reglas de negocio están dentro del DOM, así que no se pueden probar sin navegador.
- **Más difícil de mantener con IA.** El siguiente agente que toque el código no tiene normas ni límites claros.

### Hacerlo con SDD + TDD (B)

**Ventajas**

- **Las decisiones se toman antes y quedan escritas.** La revisión de la spec encontró ambigüedades que habrían sido bugs.
- **Red de seguridad.** 59 tests de Node y 18 de Python detectan regresiones, y se pasaron tres fases de cambios (robustez, interfaz, marcas de error) sin romper las anteriores.
- **El método controla al agente.**
  - El hook impide que modifique los tests ya commiteados.
  - `git diff <commit-rojo> -- tests frontend/tests` vacío demuestra que el verde se logró sin tocar los tests.
  - Las normas de AGENTS.md acotan lo que puede hacer.
- **Revisión más barata.** Revisar una spec y unos tests es más rápido que descubrir lo mismo en el código.
- **Mejor diseño.** Separar lógica y vista fue consecuencia de querer probar sin navegador.
- **Cambios futuros ordenados.** La regla "spec → test rojo → código" ya está en AGENTS.md.
- **Trazabilidad.** El historial cuenta qué se decidió, qué se probó y cuándo se implementó.

**Inconvenientes**

- **Coste en volumen.** 2,3 líneas de spec/tests por cada línea de producción (1.837 frente a 793), y 16 commits frente a 1.
- **Coste en atención humana.** Hay que revisar spec y tests antes de implementar. Si se revisan por encima, el método no aporta lo que promete.
- **Los tests acoplan a la estructura.** El contrato de `data-testid` y el DOM falso hay que mantenerlos si cambia la interfaz.
- **Los tests no lo prueban todo.** El DOM falso no es un navegador. Aun con 59 tests en verde, hizo falta una prueba real en Chromium para validar el aspecto y el foco.
- **Riesgo de sobreingeniería.** Es fácil especificar más de lo que hace falta (resumen, tema oscuro) solo porque la spec lo hace barato.
- **Las herramientas de control tienen huecos.** El hook no cubre `sed` ni redirecciones de Bash, así que la revisión del diff sigue siendo obligatoria.
- **Un test en verde no es una verdad.** Dos tests pasaron sin código (aserciones vacías) hasta que los reforcé.

### Errores del propio proceso B

Para ser honestos con el método, estos fallos ocurrieron en B y los detectaron las propias comprobaciones, no el azar:

- **Ruff.** Un commit salió con `ruff check` fallando porque `| tail -1` ocultó el código de salida. Se arregló con `--amend`.
- **Tests vacíos.** Dos tests de pytest pasaban sin implementación. Se corrigieron antes de congelarlos.
- **Ruta raíz de `/ui/`.** La whitelist daba 404, porque la raíz llega como `"."`. Lo detectó un test.

## 5. Qué enseña la comparación

1. **El método no cambia tanto el caso feliz como los casos límite.** En lo básico, A y B hacen lo mismo. La diferencia está en doble envío, red caída, mensajes de error, accesibilidad y respuestas fuera de orden.
2. **Lo que da el método es evidencia, no solo código.** B no es "mejor programado", es verificable. Con A hay que fiarse de la lectura.
3. **El coste es real y se paga al principio.** Merece la pena si el código va a vivir, cambiar o tocarlo otros (humanos o agentes). En un desechable, no.
4. **Los candados importan tanto como los tests.** Sin el hook y sin el `git diff` de la fase roja, un agente podría "arreglar" los tests en lugar del código.
5. **Los dos métodos se pueden combinar.** El prototipo es un buen boceto. Usarlo para decidir qué especificar, y luego rehacerlo con spec y tests, saca lo mejor de ambos.

## 6. Recomendación

| Situación | Método recomendado |
|---|---|
| Demo, exploración, idea desechable | A: directo, y avisar de que es un boceto |
| Código que se mantendrá, que tocarán otros o que cambiará | B: SDD + TDD |
| Trabajo con agentes de IA sin supervisión continua | B, con hook, normas y revisión del diff |
| Duda | Boceto rápido y, si sobrevive, spec y tests antes de seguir |

## 7. Limitaciones

- Dos ejecuciones no permiten concluir sobre el método en general.
- No se midió tiempo ni coste de tokens.
- Las sondas de la sección 3 cubren los casos que B especificó. Pueden existir debilidades de B que ninguna de las dos versiones haya probado, y la revisión de B la hizo el mismo agente que la implementó.
- Las dos versiones se probaron solo en Chromium.
