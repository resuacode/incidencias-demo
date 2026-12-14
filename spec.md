# Especificación: API de incidencias del aula

## Objetivo
Registrar y seguir las incidencias del aula (equipos que no van,
proyector, red...) hasta que se resuelven.

## Entidad: Incidencia
| Campo       | Tipo   | Reglas                                         |
| :---------- | :----- | :--------------------------------------------- |
| id          | entero | Lo asigna el sistema. Único.                   |
| aula        | texto  | Obligatorio. No vacío ni solo espacios.        |
| descripcion | texto  | Obligatorio. No vacío ni solo espacios.        |
| prioridad   | texto  | Obligatorio. Uno de: `baja`, `media`, `alta`.  |
| estado      | texto  | Uno de: `abierta`, `en_curso`, `cerrada`.      |
|             |        | Al crearla siempre es `abierta`.               |
| comentario  | texto  | Cómo se resolvió. `null` hasta que se indica.  |

## Operaciones
| Operación                | Método y ruta                   |
| :----------------------- | :------------------------------ |
| Crear una incidencia     | `POST /incidencias`             |
| Listar incidencias       | `GET /incidencias`              |
| Consultar una incidencia | `GET /incidencias/{id}`         |
| Cambiar el estado        | `PATCH /incidencias/{id}/estado`|

### Listado
- Devuelve las incidencias en orden de creación.
- Si no hay incidencias, devuelve `[]`.

### Cambio de estado
- El `PATCH` recibe `{"estado": "en_curso"}` y devuelve 200 con la incidencia completa.
- Un estado que no existe devuelve 422.
- Solo se permiten estas transiciones:
  - `abierta` → `en_curso`
  - `abierta` → `cerrada`
  - `en_curso` → `cerrada`
- Cualquier otra transición devuelve 409 y el estado no cambia.
- Al cerrar se puede añadir un comentario: `{"estado": "cerrada", "comentario": "Cambiada la lámpara"}`.
- Para cerrar una incidencia de prioridad `alta`, el comentario es obligatorio: no
  vacío ni solo espacios. Si falta, devuelve 422 y el estado no cambia.

### Incidencia no encontrada
Si la incidencia no existe, tanto al consultarla como al cambiar su estado, se
devuelve 404 con el mensaje `Incidencia no encontrada`.

## Escenarios

### Crear una incidencia
- **Dado** que no hay incidencias
- **Cuando** creo una con aula "12", descripción "El proyector no enciende" y prioridad `alta`
- **Entonces** recibo 201, la incidencia tiene un id y su estado es `abierta`

### Crear una incidencia con descripción vacía
- **Dado** que no hay incidencias
- **Cuando** creo una con aula "12", descripción "" y prioridad `alta`
- **Entonces** recibo 422 y no se crea ninguna incidencia

### Crear una incidencia con una prioridad que no existe
- **Dado** que no hay incidencias
- **Cuando** creo una con aula "12", descripción "No hay red" y prioridad `urgente`
- **Entonces** recibo 422 y no se crea ninguna incidencia

### Consultar una incidencia que no existe
- **Dado** que no hay incidencias
- **Cuando** consulto la incidencia 999
- **Entonces** recibo 404 con el mensaje "Incidencia no encontrada"

### Reabrir una incidencia cerrada
- **Dado** una incidencia en estado `cerrada`
- **Cuando** cambio su estado a `abierta`
- **Entonces** recibo 409 y la incidencia sigue `cerrada`

### Cerrar dos veces la misma incidencia
- **Dado** una incidencia en estado `cerrada`
- **Cuando** cambio su estado a `cerrada`
- **Entonces** recibo 409

### Crear una incidencia con un aula que solo tiene espacios
- **Dado** que no hay incidencias
- **Cuando** creo una con aula "   ", descripción "No hay red" y prioridad `alta`
- **Entonces** recibo 422 y no se crea ninguna incidencia

### Pasar una incidencia de abierta a en_curso
- **Dado** una incidencia en estado `abierta`
- **Cuando** cambio su estado a `en_curso`
- **Entonces** recibo 200 con la incidencia completa y su estado es `en_curso`

### Listar las incidencias en orden de creación
- **Dado** que he creado una incidencia en el aula "12" y después otra en el aula "14"
- **Cuando** listo las incidencias
- **Entonces** recibo primero la del aula "12" y después la del aula "14"

### Cambiar el estado de una incidencia que no existe
- **Dado** que no hay incidencias
- **Cuando** cambio el estado de la incidencia 999 a `en_curso`
- **Entonces** recibo 404 con el mensaje "Incidencia no encontrada"

### Cerrar una incidencia de prioridad alta sin comentario
- **Dado** una incidencia `abierta` con prioridad `alta`
- **Cuando** cambio su estado a `cerrada` sin comentario
- **Entonces** recibo 422 y la incidencia sigue `abierta`

### Cerrar una incidencia de prioridad alta con comentario
- **Dado** una incidencia `abierta` con prioridad `alta`
- **Cuando** cambio su estado a `cerrada` con el comentario "Cambiada la lámpara"
- **Entonces** recibo 200, el estado es `cerrada` y se guarda el comentario

### Cerrar una incidencia de prioridad baja sin comentario
- **Dado** una incidencia `abierta` con prioridad `baja`
- **Cuando** cambio su estado a `cerrada` sin comentario
- **Entonces** recibo 200 y el estado es `cerrada`

## Interfaz web
La API también sirve una pantalla estática en `/ui/`. Su especificación está en
`spec_frontend.md`; no cambia ninguna ruta ni regla de esta API.

## Fuera de alcance
- Filtros en el listado.
- Paginación.
- Usuarios.
- Editar incidencias.
- Borrar incidencias.

## Preguntas abiertas
- ¿Hay que recortar los espacios sobrantes (guardar `" 12 "` como `"12"`)?
- ¿Hay una longitud máxima para `aula` y `descripcion`?
- Si llega un tipo incorrecto (`"aula": 12`), ¿se rechaza con 422 o se convierte a texto?
- ¿Se aceptan mayúsculas en la prioridad (`Alta`, `ALTA`) o dan 422?
- Si al crear se envían `id`, `estado` u otros campos de más, ¿se ignoran o dan 422?
- Si la incidencia no existe y además el estado es inválido, ¿se devuelve 404 o 422?
- ¿Los `id` son consecutivos empezando en 1?
- ¿`GET /incidencias/abc` da 422 o 404? ¿Y un `id` 0 o negativo da 404?
- ¿Se pueden crear dos incidencias abiertas con la misma aula y descripción?
