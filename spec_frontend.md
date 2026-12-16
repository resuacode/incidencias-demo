# Especificación: frontend de incidencias del aula

## Objetivo
Una pantalla web sencilla para que el profesorado registre incidencias del aula,
vea su estado y las haga avanzar hasta cerrarlas, usando la API de `spec.md`.
La API no cambia: este documento solo describe la interfaz.

## Alcance técnico
- Páginas estáticas (HTML, JS y CSS) en `frontend/`, servidas por la propia API en `/ui/`
  (mismo origen: rutas relativas, sin CORS).
- Bajo `/ui/` solo se sirven `index.html`, `app.js`, `logica.js` y `estilos.css`.
  El resto de `frontend/` (`package.json`, `tests/`...) no se publica y da 404.
- Sin frameworks, sin paso de compilación, sin CDN, sin librerías externas.
- La lógica pura (reglas, validaciones, textos de error) vive en `frontend/logica.js`;
  la vista (DOM y peticiones) en `frontend/app.js`.
- Los datos de la API se pintan siempre como texto (`textContent`), nunca como HTML.
- `frontend/app.js` exporta `iniciar({ documento, fetch })`, que devuelve una promesa que se
  resuelve al terminar la primera carga (aunque falle). Solo se arranca solo cuando existe un
  `document` global (en el navegador), para poder importarlo desde los tests sin efectos.
- `frontend/package.json` mínimo (`{"type": "module"}`) para que Node trate los `.js` como módulos.
  No declara dependencias.
- Funciones de `frontend/logica.js`: `transicionesDesde(estado)`, `validarNueva(datos)`,
  `validarCierre(prioridad, comentario)` y `textoError(datos, codigo)`.

## Vista: pantalla única `/ui/`
| Zona               | Contenido                                                         |
| :----------------- | :---------------------------------------------------------------- |
| Formulario "Nueva" | aula, descripción, prioridad (`baja`/`media`/`alta`, por defecto `media`) y botón Crear |
| Mensaje            | región `role="alert"` para errores y avisos; oculta si no hay mensaje |
| Lista              | una tarjeta por incidencia, en orden de creación                  |
| Lista vacía        | texto "No hay incidencias." (solo si la lista está vacía)         |

Cada tarjeta muestra: id, aula, descripción, prioridad, estado y comentario (si lo hay).
Los botones de estado se llaman "En curso" y "Cerrar".

### Identificadores (contrato con los tests)
| Elemento                  | Identificador                                    |
| :------------------------ | :----------------------------------------------- |
| Formulario nueva          | `data-testid="formulario-nueva"`                 |
| Campos del formulario     | `campo-aula`, `campo-descripcion`, `campo-prioridad` |
| Botón crear               | `boton-crear`                                    |
| Mensaje                   | `mensaje`                                        |
| Lista / lista vacía       | `lista`, `vacio`                                 |
| Reintentar carga          | `reintentar`                                     |
| Resumen de contadores     | `resumen`                                        |
| Aviso de éxito            | `aviso` (`role="status"`)                        |
| Insignias de la tarjeta   | `estado-{id}`, `prioridad-{id}`                  |
| Tarjeta de incidencia     | `incidencia-{id}`, hija directa de `lista`, con `data-estado` y `data-prioridad` |
| Comentario de cierre      | `comentario-{id}`                                |
| Botones de estado         | `accion-{id}-en_curso`, `accion-{id}-cerrada`    |

## Reglas
- Al cargar la pantalla se lista con `GET /incidencias`.
- Tras cada acción que cambie datos (crear o cambiar estado), **y también tras un error del
  servidor**, se vuelve a listar desde la API: la pantalla nunca muestra datos inventados.
- Crear: se recortan los espacios sobrantes de `aula` y `descripcion` (`" 12 "` se envía como `"12"`)
  y se valida que no queden vacíos. Si no es válido no se envía nada y se muestra qué campo falla.
- Tras crear con éxito se vacía el formulario (la prioridad vuelve a `media`).
- Botones de estado según el estado actual (mismas transiciones que la API):
  - `abierta`: "En curso" y "Cerrar".
  - `en_curso`: "Cerrar".
  - `cerrada`: ninguno.
- Las tarjetas `abierta` y `en_curso` muestran siempre un campo de comentario junto al botón "Cerrar".
  Es opcional, salvo en prioridad `alta`, donde es obligatorio (no vacío ni solo espacios):
  si falta, no se envía y se muestra el aviso.
- El comentario se recorta; si queda vacío (prioridad no alta) no se envía el campo `comentario`.
- Si falla la carga de la lista (red o error del servidor) se muestra el error, **no** se muestra
  "No hay incidencias." y aparece un botón "Reintentar" que vuelve a listar. El botón se oculta
  cuando la carga tiene éxito.
- Errores del servidor: se muestra el `detail` si es texto (p. ej. "Incidencia no encontrada");
  si es la lista de errores de validación (422) se muestra `campo: mensaje` por cada error;
  si no hay cuerpo legible, "Error {código}".
- Si un error de validación no trae `loc`, se muestra solo su `msg` (sin prefijo ni fallo).
- Fallo de red (no hay respuesta): mensaje "No se pudo conectar con el servidor".
- Si hay varias cargas de la lista a la vez, la pantalla muestra siempre el resultado de la
  **última pedida**: la respuesta de una carga anterior que llega tarde se descarta.
- Al hacer una acción con éxito se borra el mensaje anterior.
- Mientras una petición está en curso, el botón pulsado se desactiva (evita dobles envíos).

## Interfaz y accesibilidad
Reglas de presentación y de experiencia de uso. No cambian el contrato de datos ni de la API.

### Comportamiento
- **Insignias:** cada tarjeta muestra el estado y la prioridad como insignias de **texto**
  (`estado-{id}`: "Abierta", "En curso", "Cerrada"; `prioridad-{id}`: "Baja", "Media", "Alta"),
  con `data-estado`/`data-prioridad` para el estilo. El color nunca es la única señal.
- **Resumen:** `resumen` muestra `Abiertas: N · En curso: N · Cerradas: N` cuando hay al menos una
  incidencia, y está oculto si no hay ninguna. Lo calcula `resumen(incidencias)` en `logica.js`.
- **Aviso de éxito:** `aviso` (`role="status"`) muestra, tras una acción con éxito,
  "Incidencia #{id} creada", "Incidencia #{id} en curso" o "Incidencia #{id} cerrada".
  Está oculto en cualquier otro momento. Un error oculta el aviso y muestra `mensaje`;
  `mensaje` y `aviso` nunca se ven a la vez. Al empezar cualquier acción se oculta el aviso anterior.
- **Foco y validación:** si falla la validación al crear, los campos con error llevan
  `aria-invalid="true"` y el foco va al primero (aula antes que descripción). Si falta el comentario
  al cerrar una `alta`, lo mismo con `comentario-{id}`. El atributo se quita al volver a intentarlo
  y también **en cuanto el usuario escribe en ese campo** (evento `input`); solo en el campo
  que se edita, los demás conservan su marca.
  Tras crear con éxito el foco vuelve a `campo-aula`.
- **Botón Crear:** mientras espera la respuesta muestra "Creando…" y vuelve a "Crear" al terminar.
- **Carga:** `lista` lleva `aria-busy="true"` mientras se carga y `aria-busy="false"` al terminar
  (con éxito o con error).
- **Comentario de cierre:** el `placeholder` es "Comentario de cierre (obligatorio)" en prioridad
  `alta` y "Comentario de cierre (opcional)" en las demás. Lleva `aria-label`
  "Comentario de cierre de la incidencia {id}".
- **Elementos opcionales:** `resumen` y `aviso` son opcionales para `app.js`: si no están en la
  página, todo lo demás funciona igual. Tampoco falla si un elemento no soporta `focus()`.

### Estilos (`frontend/estilos.css`)
- Todos los colores se definen **solo** como variables CSS en `:root`, en formato `#rrggbb`;
  el resto del CSS usa `var(--...)`. No hay colores literales fuera de esos bloques.
- Hay un tema claro (`:root`) y un tema oscuro automático (`@media (prefers-color-scheme: dark)`
  que redefine las mismas variables). Sin interruptor.
- Contraste AA (≥ 4,5:1) en claro y en oscuro para: `--color-texto` sobre `--color-fondo` y sobre
  `--color-superficie`; `--color-texto-suave` sobre `--color-superficie`; y cada par
  `--{x}-texto` / `--{x}-fondo` (botón primario, peligro, aviso, error, insignias de estado y prioridad).
- Foco visible con `:focus-visible`; animaciones desactivadas con `prefers-reduced-motion: reduce`.
- Diseño móvil primero: una columna por defecto y mejoras con `@media (min-width: ...)`.
- Los controles tienen una altura mínima de 2,5rem (`--alto-control`).
- Solo tipografía de sistema: sin `@import`, `url(http...)` ni fuentes externas.

## Escenarios

### Listar sin incidencias
- **Dado** que la API no tiene incidencias
- **Cuando** abro la pantalla
- **Entonces** veo "No hay incidencias." y la lista no tiene tarjetas

### Listar en orden de creación
- **Dado** que la API tiene una incidencia del aula "12" y después otra del aula "14"
- **Cuando** abro la pantalla
- **Entonces** veo primero la tarjeta del aula "12" y después la del aula "14", y no veo "No hay incidencias."

### Crear una incidencia
- **Dado** que no hay incidencias
- **Cuando** relleno aula "12", descripción "El proyector no enciende", prioridad `alta` y pulso Crear
- **Entonces** se envía `POST /incidencias` con esos datos, aparece una tarjeta `abierta` y el formulario queda vacío

### Crear con el aula en blanco
- **Dado** que no hay incidencias
- **Cuando** relleno aula "   ", descripción "No hay red" y pulso Crear
- **Entonces** no se envía ninguna petición `POST`, veo un aviso que menciona el aula y no aparece ninguna tarjeta

### Crear con la descripción vacía
- **Dado** que no hay incidencias
- **Cuando** relleno aula "12", descripción "" y pulso Crear
- **Entonces** no se envía ninguna petición `POST` y veo un aviso que menciona la descripción

### Mostrar el error 422 del servidor al crear
- **Dado** que el servidor responde 422 con un error de validación en `descripcion`
- **Cuando** pulso Crear con datos que la pantalla da por válidos
- **Entonces** veo en el mensaje `descripcion` y el texto del error, y se vuelve a listar desde la API

### Botones de una incidencia abierta
- **Dado** una incidencia `abierta`
- **Cuando** la veo en la lista
- **Entonces** tiene los botones "En curso" y "Cerrar"

### Botones de una incidencia en curso
- **Dado** una incidencia `en_curso`
- **Cuando** la veo en la lista
- **Entonces** solo tiene el botón "Cerrar"

### Una incidencia cerrada no tiene botones
- **Dado** una incidencia `cerrada` con comentario "Cambiada la lámpara"
- **Cuando** la veo en la lista
- **Entonces** no tiene botones de estado ni campo de comentario, y muestra el comentario

### Pasar una incidencia a en curso
- **Dado** una incidencia `abierta`
- **Cuando** pulso "En curso"
- **Entonces** se envía `PATCH /incidencias/{id}/estado` con `{"estado": "en_curso"}` y la tarjeta pasa a `en_curso`

### Cerrar una incidencia de prioridad alta sin comentario
- **Dado** una incidencia `abierta` de prioridad `alta`
- **Cuando** pulso "Cerrar" con el comentario vacío o solo espacios
- **Entonces** no se envía ninguna petición `PATCH`, veo un aviso que menciona el comentario y la incidencia sigue `abierta`

### Cerrar una incidencia de prioridad alta con comentario
- **Dado** una incidencia `abierta` de prioridad `alta`
- **Cuando** escribo "Cambiada la lámpara" y pulso "Cerrar"
- **Entonces** se envía `{"estado": "cerrada", "comentario": "Cambiada la lámpara"}` y la tarjeta queda `cerrada` mostrando el comentario

### Cerrar una incidencia de prioridad baja sin comentario
- **Dado** una incidencia `abierta` de prioridad `baja`
- **Cuando** pulso "Cerrar" sin comentario
- **Entonces** se envía `{"estado": "cerrada"}` sin comentario y la tarjeta queda `cerrada`

### Mostrar el error 409 y refrescar
- **Dado** una incidencia que en pantalla está `abierta` pero en el servidor ya está `cerrada`
- **Cuando** pulso "En curso" y el servidor responde 409
- **Entonces** veo el mensaje de error y la tarjeta se actualiza a `cerrada` (por el nuevo listado)

### Mostrar el error 404
- **Dado** una incidencia que en pantalla existe pero el servidor ya no la tiene
- **Cuando** pulso "En curso" y el servidor responde 404 "Incidencia no encontrada"
- **Entonces** veo "Incidencia no encontrada" y la tarjeta desaparece (por el nuevo listado)

### Fallo de red
- **Dado** que el servidor no responde
- **Cuando** pulso Crear con datos válidos
- **Entonces** veo "No se pudo conectar con el servidor" y el formulario conserva lo que escribí

### Crear recortando espacios
- **Dado** que no hay incidencias
- **Cuando** relleno aula " 12 ", descripción "  No hay red " y pulso Crear
- **Entonces** el `POST` lleva aula "12" y descripción "No hay red"

### Fallo al cargar la lista
- **Dado** que el servidor responde 500 al listar
- **Cuando** abro la pantalla
- **Entonces** veo un mensaje de error, no veo "No hay incidencias." y aparece el botón "Reintentar"

### Reintentar la carga
- **Dado** que la carga inicial falló y el servidor ya responde bien con una incidencia
- **Cuando** pulso "Reintentar"
- **Entonces** veo la tarjeta, desaparece el botón "Reintentar" y se borra el mensaje de error

### Evitar el doble envío al crear
- **Dado** que el servidor tarda en responder al `POST`
- **Cuando** envío el formulario dos veces seguidas con datos válidos
- **Entonces** solo se envía un `POST`, el botón Crear está desactivado mientras espera y se reactiva al terminar

### Evitar el doble envío al cambiar de estado
- **Dado** una incidencia `abierta` y que el servidor tarda en responder al `PATCH`
- **Cuando** pulso "En curso" dos veces seguidas
- **Entonces** solo se envía un `PATCH` y el botón está desactivado mientras espera

### Recortar el comentario al cerrar
- **Dado** una incidencia `abierta` de prioridad `alta`
- **Cuando** escribo "  Cambiada la lámpara " y pulso "Cerrar"
- **Entonces** el `PATCH` lleva el comentario "Cambiada la lámpara"

### Datos con HTML se muestran como texto
- **Dado** una incidencia con descripción `<img src=x onerror=alert(1)>`
- **Cuando** la veo en la lista
- **Entonces** el texto aparece tal cual y no se crea ningún elemento `img` en la página

### El servidor sirve la pantalla
- **Dado** la API arrancada
- **Cuando** pido `GET /ui/`, `/ui/app.js`, `/ui/logica.js` y `/ui/estilos.css`
- **Entonces** recibo 200 en las cuatro, y el HTML contiene todos los identificadores del contrato

### Error de validación sin ubicación
- **Dado** que el servidor responde 422 con un error de validación sin `loc` y con `msg` "Valor no válido"
- **Cuando** pulso Crear con datos que la pantalla da por válidos
- **Entonces** veo "Valor no válido" en el mensaje, sin fallar

### Una carga antigua no pisa a la nueva
- **Dado** una carga de la lista que tarda en responder con datos antiguos
- **Cuando** se pide otra carga que responde antes con datos nuevos y después llega la antigua
- **Entonces** la lista sigue mostrando los datos nuevos

### Solo se sirven los ficheros de la pantalla
- **Dado** la API arrancada
- **Cuando** pido `/ui/package.json`, `/ui/tests/vista.test.mjs` y `/ui/tests/ayudas/dom_falso.mjs`
- **Entonces** recibo 404 en los tres

### Insignias de texto en la tarjeta
- **Dado** una incidencia `en_curso` de prioridad `alta`
- **Cuando** la veo en la lista
- **Entonces** `estado-{id}` dice "En curso" y `prioridad-{id}` dice "Alta"

### Resumen de incidencias
- **Dado** dos incidencias `abierta`, una `en_curso` y tres `cerrada`
- **Cuando** abro la pantalla
- **Entonces** `resumen` dice "Abiertas: 2 · En curso: 1 · Cerradas: 3" y está visible

### Resumen oculto sin incidencias
- **Dado** que no hay incidencias
- **Cuando** abro la pantalla
- **Entonces** `resumen` está oculto

### El resumen se actualiza al cambiar de estado
- **Dado** una incidencia `abierta`
- **Cuando** pulso "En curso"
- **Entonces** `resumen` dice "Abiertas: 0 · En curso: 1 · Cerradas: 0"

### Aviso al crear
- **Dado** que no hay incidencias
- **Cuando** creo una incidencia con datos válidos
- **Entonces** `aviso` dice "Incidencia #1 creada", está visible y `mensaje` está oculto

### Aviso al cambiar de estado
- **Dado** una incidencia `abierta` de prioridad `baja`
- **Cuando** la cierro
- **Entonces** `aviso` dice "Incidencia #1 cerrada"

### Un error oculta el aviso
- **Dado** que acabo de ver "Incidencia #1 creada" en `aviso`
- **Cuando** una acción siguiente falla con un error del servidor
- **Entonces** `aviso` está oculto y `mensaje` muestra el error

### Foco y marca de error al crear
- **Dado** que no hay incidencias
- **Cuando** envío el formulario con aula y descripción en blanco
- **Entonces** `campo-aula` y `campo-descripcion` llevan `aria-invalid="true"` y el foco está en `campo-aula`

### La marca de error se quita al corregir
- **Dado** un formulario con `aria-invalid="true"` en el aula
- **Cuando** lo envío de nuevo con datos válidos
- **Entonces** ningún campo lleva `aria-invalid`

### La marca de error se quita al escribir en el campo
- **Dado** un formulario con `aria-invalid="true"` en el aula y en la descripción
- **Cuando** escribo en el aula
- **Entonces** el aula ya no lleva `aria-invalid` y la descripción conserva el suyo

### La marca de error del comentario se quita al escribir
- **Dado** una incidencia `abierta` de prioridad `alta` cuyo comentario lleva `aria-invalid="true"`
- **Cuando** escribo en el comentario
- **Entonces** el comentario ya no lleva `aria-invalid`

### Foco al campo aula tras crear
- **Dado** que no hay incidencias
- **Cuando** creo una incidencia con datos válidos
- **Entonces** el foco está en `campo-aula`

### Marca de error en el comentario de cierre
- **Dado** una incidencia `abierta` de prioridad `alta`
- **Cuando** pulso "Cerrar" sin comentario
- **Entonces** `comentario-{id}` lleva `aria-invalid="true"` y tiene el foco

### Botón Crear mientras espera
- **Dado** que el servidor tarda en responder al `POST`
- **Cuando** envío el formulario con datos válidos
- **Entonces** `boton-crear` dice "Creando…" y, al responder, vuelve a decir "Crear"

### La lista indica que está cargando
- **Dado** que el servidor tarda en responder al listado
- **Cuando** abro la pantalla
- **Entonces** `lista` tiene `aria-busy="true"` y, al terminar la carga, `aria-busy="false"`

### Comentario de cierre accesible
- **Dado** una incidencia `abierta` de prioridad `alta` y otra de prioridad `baja`
- **Cuando** las veo en la lista
- **Entonces** el comentario de la alta dice "(obligatorio)", el de la baja "(opcional)", y ambos tienen su `aria-label`

### La pantalla funciona sin resumen ni aviso
- **Dado** una página que no tiene `resumen` ni `aviso`
- **Cuando** creo una incidencia y cambio su estado
- **Entonces** todo funciona igual y no hay errores

### Estilos: tokens y contraste
- **Dado** `estilos.css`
- **Cuando** leo los tokens de color del tema claro y del oscuro
- **Entonces** todos son `#rrggbb`, no hay colores literales fuera de esos bloques, y todos los pares texto/fondo y `--color-texto-suave` cumplen contraste ≥ 4,5:1

### Estilos: accesibilidad y adaptación
- **Dado** `estilos.css`
- **Cuando** lo reviso
- **Entonces** tiene tema oscuro por `prefers-color-scheme`, `:focus-visible`, `prefers-reduced-motion: reduce`, una media query `min-width`, `--alto-control` ≥ 2,5rem y ningún recurso externo

### La API no se ve afectada
- **Dado** la API arrancada
- **Cuando** uso cualquier ruta de `spec.md`
- **Entonces** se comporta igual que antes (los tests de `tests/test_incidencias.py` siguen pasando)

## Fuera de alcance
- Filtros, paginación, orden alternativo, búsqueda.
- Editar o borrar incidencias; reabrir.
- Usuarios, login, permisos.
- Refresco automático (polling) o tiempo real.
- Frameworks, build, npm, CDN, tests en navegador real (Playwright/Selenium).
- Interruptor de tema, filtros, orden inverso, confirmación antes de cerrar, fechas, iconos externos.
- Internacionalización (solo español).
- Límite de longitud de `aula` y `descripcion` (la API no lo define).

## Preguntas abiertas
- ¿Qué pasa si dos pestañas modifican la misma incidencia? Se cubre solo con 409/404 + relistado.
- ¿Hace falta confirmar antes de cerrar? De momento no.
- Revisión de la spec hecha con el agente: decisiones tomadas = recortar espacios, reintentar en la carga
  inicial, campo de comentario siempre visible, sin límite de longitud.
