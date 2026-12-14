// Tests de la vista (frontend/app.js) con DOM y API falsos. Un test por escenario de
// spec_frontend.md.
import assert from "node:assert/strict";
import { test } from "node:test";

import { iniciar } from "../app.js";
import { crearApiFalsa } from "./ayudas/api_falsa.mjs";
import {
  crearPagina,
  esperar,
  enviar,
  escribir,
  porTestid,
  pulsar,
} from "./ayudas/dom_falso.mjs";

// Arranca la pantalla contra una API falsa y espera a la primera carga.
async function abrir(incidencias = []) {
  const api = crearApiFalsa(incidencias);
  const documento = crearPagina();
  await iniciar({ documento, fetch: api.fetch });
  return { api, documento };
}

const rellenar = (doc, aula, descripcion, prioridad = "media") => {
  escribir(doc, "campo-aula", aula);
  escribir(doc, "campo-descripcion", descripcion);
  escribir(doc, "campo-prioridad", prioridad);
};

const ids = (doc) => porTestid(doc, "lista").children.map((c) => c.dataset.testid);
const mensaje = (doc) => porTestid(doc, "mensaje");

test("listar sin incidencias", async () => {
  const { documento } = await abrir([]);

  assert.equal(porTestid(documento, "vacio").hidden, false);
  assert.equal(porTestid(documento, "vacio").textContent, "No hay incidencias.");
  assert.deepEqual(ids(documento), []);
});

test("listar en orden de creacion", async () => {
  const { documento } = await abrir([
    { id: 1, aula: "12", descripcion: "Proyector", prioridad: "alta" },
    { id: 2, aula: "14", descripcion: "Red", prioridad: "baja" },
  ]);

  assert.deepEqual(ids(documento), ["incidencia-1", "incidencia-2"]);
  assert.match(porTestid(documento, "incidencia-1").textContent, /12/);
  assert.match(porTestid(documento, "incidencia-2").textContent, /14/);
  assert.equal(porTestid(documento, "vacio").hidden, true);
});

test("crear una incidencia", async () => {
  const { api, documento } = await abrir([]);

  rellenar(documento, "12", "El proyector no enciende", "alta");
  enviar(documento);
  await esperar();

  assert.deepEqual(api.llamadasDe("POST"), [
    {
      metodo: "POST",
      ruta: "/incidencias",
      cuerpo: { aula: "12", descripcion: "El proyector no enciende", prioridad: "alta" },
    },
  ]);
  const tarjeta = porTestid(documento, "incidencia-1");
  assert.equal(tarjeta.dataset.estado, "abierta");
  assert.equal(tarjeta.dataset.prioridad, "alta");
  assert.match(tarjeta.textContent, /El proyector no enciende/);
  assert.equal(porTestid(documento, "campo-aula").value, "");
  assert.equal(porTestid(documento, "campo-descripcion").value, "");
  assert.equal(porTestid(documento, "campo-prioridad").value, "media");
});

test("crear con el aula en blanco", async () => {
  const { api, documento } = await abrir([]);

  rellenar(documento, "   ", "No hay red");
  enviar(documento);
  await esperar();

  assert.equal(api.llamadasDe("POST").length, 0);
  assert.equal(mensaje(documento).hidden, false);
  assert.match(mensaje(documento).textContent, /aula/i);
  assert.deepEqual(ids(documento), []);
});

test("crear con la descripcion vacia", async () => {
  const { api, documento } = await abrir([]);

  rellenar(documento, "12", "");
  enviar(documento);
  await esperar();

  assert.equal(api.llamadasDe("POST").length, 0);
  assert.equal(mensaje(documento).hidden, false);
  assert.match(mensaje(documento).textContent, /descripci[oó]n/i);
});

test("mostrar el error 422 del servidor al crear", async () => {
  const { api, documento } = await abrir([]);
  api.forzar("POST", /incidencias$/, 422, {
    detail: [{ loc: ["body", "descripcion"], msg: "No puede estar vacío", type: "value_error" }],
  });

  rellenar(documento, "12", "Algo");
  enviar(documento);
  await esperar();

  assert.equal(mensaje(documento).hidden, false);
  assert.match(mensaje(documento).textContent, /descripcion: No puede estar vacío/);
  assert.equal(api.llamadasDe("GET").length, 2);
});

test("botones de una incidencia abierta", async () => {
  const { documento } = await abrir([{ id: 1, aula: "12", descripcion: "X", estado: "abierta" }]);

  assert.equal(porTestid(documento, "accion-1-en_curso").textContent, "En curso");
  assert.equal(porTestid(documento, "accion-1-cerrada").textContent, "Cerrar");
  assert.ok(porTestid(documento, "comentario-1"));
});

test("botones de una incidencia en curso", async () => {
  const { documento } = await abrir([{ id: 1, aula: "12", descripcion: "X", estado: "en_curso" }]);

  assert.equal(porTestid(documento, "accion-1-en_curso"), null);
  assert.equal(porTestid(documento, "accion-1-cerrada").textContent, "Cerrar");
  assert.ok(porTestid(documento, "comentario-1"));
});

test("una incidencia cerrada no tiene botones", async () => {
  const { documento } = await abrir([
    { id: 1, aula: "12", descripcion: "X", estado: "cerrada", comentario: "Cambiada la lámpara" },
  ]);

  assert.equal(porTestid(documento, "accion-1-en_curso"), null);
  assert.equal(porTestid(documento, "accion-1-cerrada"), null);
  assert.equal(porTestid(documento, "comentario-1"), null);
  assert.match(porTestid(documento, "incidencia-1").textContent, /Cambiada la lámpara/);
});

test("pasar una incidencia a en curso", async () => {
  const { api, documento } = await abrir([{ id: 1, aula: "12", descripcion: "X" }]);

  pulsar(documento, "accion-1-en_curso");
  await esperar();

  assert.deepEqual(api.llamadasDe("PATCH"), [
    { metodo: "PATCH", ruta: "/incidencias/1/estado", cuerpo: { estado: "en_curso" } },
  ]);
  assert.equal(porTestid(documento, "incidencia-1").dataset.estado, "en_curso");
});

test("cerrar una incidencia de prioridad alta sin comentario", async () => {
  const { api, documento } = await abrir([
    { id: 1, aula: "12", descripcion: "X", prioridad: "alta" },
  ]);

  escribir(documento, "comentario-1", "   ");
  pulsar(documento, "accion-1-cerrada");
  await esperar();

  assert.equal(api.llamadasDe("PATCH").length, 0);
  assert.equal(mensaje(documento).hidden, false);
  assert.match(mensaje(documento).textContent, /comentario/i);
  assert.equal(porTestid(documento, "incidencia-1").dataset.estado, "abierta");
});

test("cerrar una incidencia de prioridad alta con comentario", async () => {
  const { api, documento } = await abrir([
    { id: 1, aula: "12", descripcion: "X", prioridad: "alta" },
  ]);

  escribir(documento, "comentario-1", "Cambiada la lámpara");
  pulsar(documento, "accion-1-cerrada");
  await esperar();

  assert.deepEqual(api.llamadasDe("PATCH")[0].cuerpo, {
    estado: "cerrada",
    comentario: "Cambiada la lámpara",
  });
  const tarjeta = porTestid(documento, "incidencia-1");
  assert.equal(tarjeta.dataset.estado, "cerrada");
  assert.match(tarjeta.textContent, /Cambiada la lámpara/);
});

test("cerrar una incidencia de prioridad baja sin comentario", async () => {
  const { api, documento } = await abrir([
    { id: 1, aula: "12", descripcion: "X", prioridad: "baja" },
  ]);

  pulsar(documento, "accion-1-cerrada");
  await esperar();

  assert.deepEqual(api.llamadasDe("PATCH")[0].cuerpo, { estado: "cerrada" });
  assert.equal(porTestid(documento, "incidencia-1").dataset.estado, "cerrada");
});

test("recortar el comentario al cerrar", async () => {
  const { api, documento } = await abrir([
    { id: 1, aula: "12", descripcion: "X", prioridad: "alta" },
  ]);

  escribir(documento, "comentario-1", "  Cambiada la lámpara ");
  pulsar(documento, "accion-1-cerrada");
  await esperar();

  assert.equal(api.llamadasDe("PATCH")[0].cuerpo.comentario, "Cambiada la lámpara");
});

test("crear recortando espacios", async () => {
  const { api, documento } = await abrir([]);

  rellenar(documento, " 12 ", "  No hay red ");
  enviar(documento);
  await esperar();

  assert.deepEqual(api.llamadasDe("POST")[0].cuerpo, {
    aula: "12",
    descripcion: "No hay red",
    prioridad: "media",
  });
});

test("mostrar el error 409 y refrescar", async () => {
  const { api, documento } = await abrir([{ id: 1, aula: "12", descripcion: "X" }]);
  api.incidencias[0].estado = "cerrada"; // alguien la cerró mientras tanto

  pulsar(documento, "accion-1-en_curso");
  await esperar();

  assert.equal(mensaje(documento).hidden, false);
  assert.match(mensaje(documento).textContent, /Cambio de estado no permitido/);
  assert.equal(porTestid(documento, "incidencia-1").dataset.estado, "cerrada");
});

test("mostrar el error 404", async () => {
  const { api, documento } = await abrir([{ id: 1, aula: "12", descripcion: "X" }]);
  api.incidencias.length = 0; // alguien la borró mientras tanto

  pulsar(documento, "accion-1-en_curso");
  await esperar();

  assert.match(mensaje(documento).textContent, /Incidencia no encontrada/);
  assert.equal(porTestid(documento, "incidencia-1"), null);
  assert.equal(porTestid(documento, "vacio").hidden, false);
});

test("fallo de red al crear", async () => {
  const { api, documento } = await abrir([]);
  api.fallarRed("POST", /incidencias$/);

  rellenar(documento, "12", "No hay red", "alta");
  enviar(documento);
  await esperar();

  assert.equal(mensaje(documento).hidden, false);
  assert.match(mensaje(documento).textContent, /No se pudo conectar con el servidor/);
  assert.equal(porTestid(documento, "campo-aula").value, "12");
  assert.equal(porTestid(documento, "campo-descripcion").value, "No hay red");
  assert.equal(porTestid(documento, "campo-prioridad").value, "alta");
});

test("fallo al cargar la lista", async () => {
  const api = crearApiFalsa([]);
  api.forzar("GET", /incidencias$/, 500, { detail: "Error interno" });
  const documento = crearPagina();

  await iniciar({ documento, fetch: api.fetch });

  assert.equal(mensaje(documento).hidden, false);
  assert.match(mensaje(documento).textContent, /Error interno/);
  assert.equal(porTestid(documento, "vacio").hidden, true);
  assert.equal(porTestid(documento, "reintentar").hidden, false);
});

test("reintentar la carga", async () => {
  const api = crearApiFalsa([{ id: 1, aula: "12", descripcion: "X" }]);
  api.forzar("GET", /incidencias$/, 500, { detail: "Error interno" });
  const documento = crearPagina();
  await iniciar({ documento, fetch: api.fetch });

  pulsar(documento, "reintentar");
  await esperar();

  assert.ok(porTestid(documento, "incidencia-1"));
  assert.equal(porTestid(documento, "reintentar").hidden, true);
  assert.equal(mensaje(documento).hidden, true);
  assert.equal(mensaje(documento).textContent, "");
});

test("evitar el doble envio al crear", async () => {
  const { api, documento } = await abrir([]);
  const liberar = api.retener("POST", /incidencias$/);

  rellenar(documento, "12", "No hay red");
  enviar(documento);
  enviar(documento);
  await esperar();

  assert.equal(api.llamadasDe("POST").length, 1);
  assert.equal(porTestid(documento, "boton-crear").disabled, true);

  liberar();
  await esperar();

  assert.equal(porTestid(documento, "boton-crear").disabled, false);
});

test("evitar el doble envio al cambiar de estado", async () => {
  const { api, documento } = await abrir([{ id: 1, aula: "12", descripcion: "X" }]);
  const liberar = api.retener("PATCH", /estado$/);
  const boton = porTestid(documento, "accion-1-en_curso");

  boton.click();
  boton.click();
  await esperar();

  assert.equal(api.llamadasDe("PATCH").length, 1);
  assert.equal(boton.disabled, true);

  liberar();
  await esperar();
});

test("datos con HTML se muestran como texto", async () => {
  const peligrosa = "<img src=x onerror=alert(1)>";
  const { documento } = await abrir([{ id: 1, aula: "12", descripcion: peligrosa }]);

  assert.ok(porTestid(documento, "incidencia-1").textContent.includes(peligrosa));
  assert.equal(documento.etiquetasCreadas.includes("img"), false);
});

test("las peticiones usan rutas del mismo origen", async () => {
  const { api, documento } = await abrir([{ id: 1, aula: "12", descripcion: "X" }]);
  pulsar(documento, "accion-1-en_curso");
  await esperar();

  for (const llamada of api.llamadas) assert.match(llamada.ruta, /^\/incidencias/);
});
