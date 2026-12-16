// Tests de la interfaz y la accesibilidad (spec_frontend.md, sección "Interfaz y accesibilidad").
import assert from "node:assert/strict";
import { test } from "node:test";

import { iniciar } from "../app.js";
import { resumen } from "../logica.js";
import { crearApiFalsa } from "./ayudas/api_falsa.mjs";
import { crearPagina, enviar, escribir, esperar, porTestid, pulsar } from "./ayudas/dom_falso.mjs";
import { crearPaginaCompleta } from "./ayudas/dom_falso_ext.mjs";

async function abrir(incidencias = [], pagina = crearPaginaCompleta) {
  const api = crearApiFalsa(incidencias);
  const documento = pagina();
  await iniciar({ documento, fetch: api.fetch });
  return { api, documento };
}

const rellenar = (doc, aula, descripcion) => {
  escribir(doc, "campo-aula", aula);
  escribir(doc, "campo-descripcion", descripcion);
};
const atributo = (doc, id, nombre) => porTestid(doc, id).getAttribute(nombre);
const texto = (doc, id) => porTestid(doc, id).textContent;

test("insignias de texto en la tarjeta", async () => {
  const { documento } = await abrir([
    { id: 1, aula: "12", descripcion: "X", estado: "en_curso", prioridad: "alta" },
  ]);

  assert.equal(texto(documento, "estado-1"), "En curso");
  assert.equal(texto(documento, "prioridad-1"), "Alta");
  assert.equal(porTestid(documento, "estado-1").dataset.estado, "en_curso");
  assert.equal(porTestid(documento, "prioridad-1").dataset.prioridad, "alta");
});

test("resumen de incidencias", async () => {
  const estados = ["abierta", "abierta", "en_curso", "cerrada", "cerrada", "cerrada"];
  const { documento } = await abrir(
    estados.map((estado, i) => ({ id: i + 1, aula: "12", descripcion: "X", estado })),
  );

  assert.equal(texto(documento, "resumen"), "Abiertas: 2 · En curso: 1 · Cerradas: 3");
  assert.equal(porTestid(documento, "resumen").hidden, false);
});

test("resumen oculto sin incidencias", async () => {
  const { documento } = await abrir([]);

  assert.equal(porTestid(documento, "resumen").hidden, true);
});

test("el resumen se actualiza al cambiar de estado", async () => {
  const { documento } = await abrir([{ id: 1, aula: "12", descripcion: "X" }]);

  pulsar(documento, "accion-1-en_curso");
  await esperar();

  assert.equal(texto(documento, "resumen"), "Abiertas: 0 · En curso: 1 · Cerradas: 0");
});

test("la logica del resumen cuenta por estado", () => {
  assert.equal(
    resumen([{ estado: "abierta" }, { estado: "cerrada" }, { estado: "cerrada" }]),
    "Abiertas: 1 · En curso: 0 · Cerradas: 2",
  );
  assert.equal(resumen([]), "Abiertas: 0 · En curso: 0 · Cerradas: 0");
});

test("aviso al crear", async () => {
  const { documento } = await abrir([]);

  rellenar(documento, "12", "No hay red");
  enviar(documento);
  await esperar();

  assert.equal(texto(documento, "aviso"), "Incidencia #1 creada");
  assert.equal(porTestid(documento, "aviso").hidden, false);
  assert.equal(porTestid(documento, "mensaje").hidden, true);
});

test("aviso al cambiar de estado", async () => {
  const { documento } = await abrir([
    { id: 1, aula: "12", descripcion: "X", prioridad: "baja" },
  ]);

  pulsar(documento, "accion-1-cerrada");
  await esperar();

  assert.equal(texto(documento, "aviso"), "Incidencia #1 cerrada");
  assert.equal(porTestid(documento, "aviso").hidden, false);
});

test("un error oculta el aviso", async () => {
  const { api, documento } = await abrir([]);
  rellenar(documento, "12", "No hay red");
  enviar(documento);
  await esperar();
  assert.equal(porTestid(documento, "aviso").hidden, false);
  api.forzar("PATCH", /estado$/, 409, { detail: "Cambio de estado no permitido" });

  pulsar(documento, "accion-1-en_curso");
  await esperar();

  assert.equal(porTestid(documento, "aviso").hidden, true);
  assert.equal(porTestid(documento, "mensaje").hidden, false);
  assert.match(texto(documento, "mensaje"), /Cambio de estado no permitido/);
});

test("foco y marca de error al crear", async () => {
  const { documento } = await abrir([]);

  rellenar(documento, "", "   ");
  enviar(documento);
  await esperar();

  assert.equal(atributo(documento, "campo-aula", "aria-invalid"), "true");
  assert.equal(atributo(documento, "campo-descripcion", "aria-invalid"), "true");
  assert.equal(documento.elementoActivo, porTestid(documento, "campo-aula"));
});

test("la marca de error se quita al corregir", async () => {
  const { documento } = await abrir([]);
  rellenar(documento, "", "");
  enviar(documento);
  await esperar();

  rellenar(documento, "12", "No hay red");
  enviar(documento);
  await esperar();

  assert.equal(atributo(documento, "campo-aula", "aria-invalid"), null);
  assert.equal(atributo(documento, "campo-descripcion", "aria-invalid"), null);
});

test("foco al campo aula tras crear", async () => {
  const { documento } = await abrir([]);
  porTestid(documento, "campo-descripcion").focus();

  rellenar(documento, "12", "No hay red");
  enviar(documento);
  await esperar();

  assert.equal(documento.elementoActivo, porTestid(documento, "campo-aula"));
});

test("marca de error en el comentario de cierre", async () => {
  const { documento } = await abrir([
    { id: 1, aula: "12", descripcion: "X", prioridad: "alta" },
  ]);

  pulsar(documento, "accion-1-cerrada");
  await esperar();

  assert.equal(atributo(documento, "comentario-1", "aria-invalid"), "true");
  assert.equal(documento.elementoActivo, porTestid(documento, "comentario-1"));
});

test("boton crear mientras espera", async () => {
  const { api, documento } = await abrir([]);
  const liberar = api.retener("POST", /incidencias$/);

  rellenar(documento, "12", "No hay red");
  enviar(documento);
  await esperar();
  assert.equal(texto(documento, "boton-crear"), "Creando…");

  liberar();
  await esperar();

  assert.equal(texto(documento, "boton-crear"), "Crear");
});

test("la lista indica que esta cargando", async () => {
  const api = crearApiFalsa([{ id: 1, aula: "12", descripcion: "X" }]);
  const liberar = api.retener("GET", /incidencias$/);
  const documento = crearPaginaCompleta();

  const arranque = iniciar({ documento, fetch: api.fetch });
  await esperar();
  assert.equal(atributo(documento, "lista", "aria-busy"), "true");

  liberar();
  await arranque;

  assert.equal(atributo(documento, "lista", "aria-busy"), "false");
});

test("la lista deja de estar cargando aunque falle", async () => {
  const api = crearApiFalsa([]);
  api.forzar("GET", /incidencias$/, 500, { detail: "Error interno" });
  const documento = crearPaginaCompleta();

  await iniciar({ documento, fetch: api.fetch });

  assert.equal(atributo(documento, "lista", "aria-busy"), "false");
});

test("comentario de cierre accesible", async () => {
  const { documento } = await abrir([
    { id: 1, aula: "12", descripcion: "X", prioridad: "alta" },
    { id: 2, aula: "14", descripcion: "Y", prioridad: "baja" },
  ]);

  assert.match(porTestid(documento, "comentario-1").placeholder, /\(obligatorio\)/);
  assert.match(porTestid(documento, "comentario-2").placeholder, /\(opcional\)/);
  assert.equal(
    atributo(documento, "comentario-1", "aria-label"),
    "Comentario de cierre de la incidencia 1",
  );
  assert.equal(
    atributo(documento, "comentario-2", "aria-label"),
    "Comentario de cierre de la incidencia 2",
  );
});

test("la pantalla funciona sin resumen ni aviso", async () => {
  // crearPagina no tiene resumen, aviso ni focus(): tiene que seguir funcionando.
  const { documento } = await abrir([], crearPagina);

  rellenar(documento, "", "");
  enviar(documento); // validación fallida: intenta enfocar
  await esperar();
  rellenar(documento, "12", "No hay red");
  enviar(documento);
  await esperar();
  pulsar(documento, "accion-1-en_curso");
  await esperar();

  assert.equal(porTestid(documento, "incidencia-1").dataset.estado, "en_curso");
  assert.equal(porTestid(documento, "resumen"), null);
  assert.equal(porTestid(documento, "aviso"), null);
});
