// Tests de la lógica pura del frontend (spec_frontend.md, sección Reglas).
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  textoError,
  transicionesDesde,
  validarCierre,
  validarNueva,
} from "../logica.js";

test("transiciones desde abierta son en_curso y cerrada", () => {
  assert.deepEqual(transicionesDesde("abierta"), ["en_curso", "cerrada"]);
});

test("transiciones desde en_curso es solo cerrada", () => {
  assert.deepEqual(transicionesDesde("en_curso"), ["cerrada"]);
});

test("una incidencia cerrada o de estado desconocido no tiene transiciones", () => {
  assert.deepEqual(transicionesDesde("cerrada"), []);
  assert.deepEqual(transicionesDesde("inventado"), []);
});

test("validar nueva recorta aula y descripcion", () => {
  const r = validarNueva({ aula: " 12 ", descripcion: "  No hay red ", prioridad: "alta" });

  assert.equal(r.valido, true);
  assert.deepEqual(r.datos, { aula: "12", descripcion: "No hay red", prioridad: "alta" });
});

test("validar nueva rechaza un aula solo con espacios", () => {
  const r = validarNueva({ aula: "   ", descripcion: "No hay red", prioridad: "alta" });

  assert.equal(r.valido, false);
  assert.match(r.errores.aula, /aula/i);
  assert.equal(r.errores.descripcion, undefined);
});

test("validar nueva rechaza una descripcion vacia", () => {
  const r = validarNueva({ aula: "12", descripcion: "", prioridad: "alta" });

  assert.equal(r.valido, false);
  assert.match(r.errores.descripcion, /descripci[oó]n/i);
  assert.equal(r.errores.aula, undefined);
});

test("validar nueva informa de los dos campos a la vez", () => {
  const r = validarNueva({ aula: "", descripcion: " ", prioridad: "baja" });

  assert.equal(r.valido, false);
  assert.ok(r.errores.aula);
  assert.ok(r.errores.descripcion);
});

test("cerrar una incidencia alta sin comentario no es valido", () => {
  for (const comentario of [undefined, "", "   "]) {
    const r = validarCierre("alta", comentario);

    assert.equal(r.valido, false);
    assert.match(r.error, /comentario/i);
  }
});

test("cerrar una incidencia alta con comentario lo recorta", () => {
  const r = validarCierre("alta", "  Cambiada la lámpara ");

  assert.equal(r.valido, true);
  assert.equal(r.comentario, "Cambiada la lámpara");
});

test("cerrar una incidencia no alta sin comentario no envia comentario", () => {
  for (const prioridad of ["baja", "media"]) {
    const r = validarCierre(prioridad, "   ");

    assert.equal(r.valido, true);
    assert.equal(r.comentario, undefined);
  }
});

test("texto de error usa el detail si es texto", () => {
  assert.equal(textoError({ detail: "Incidencia no encontrada" }, 404), "Incidencia no encontrada");
});

test("texto de error une los errores de validacion como campo y mensaje", () => {
  const datos = {
    detail: [
      { loc: ["body", "descripcion"], msg: "No puede estar vacío", type: "value_error" },
      { loc: ["body", "prioridad"], msg: "Valor no válido", type: "literal_error" },
    ],
  };

  assert.equal(
    textoError(datos, 422),
    "descripcion: No puede estar vacío; prioridad: Valor no válido",
  );
});

test("texto de error sin cuerpo legible usa el codigo", () => {
  assert.equal(textoError(null, 500), "Error 500");
  assert.equal(textoError({}, 502), "Error 502");
});
