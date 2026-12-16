// La marca de error (aria-invalid) se quita al escribir en el campo (spec_frontend.md).
import assert from "node:assert/strict";
import { test } from "node:test";

import { iniciar } from "../app.js";
import { crearApiFalsa } from "./ayudas/api_falsa.mjs";
import { crearEvento, enviar, escribir, esperar, porTestid, pulsar } from "./ayudas/dom_falso.mjs";
import { crearPaginaCompleta } from "./ayudas/dom_falso_ext.mjs";

async function abrir(incidencias = []) {
  const api = crearApiFalsa(incidencias);
  const documento = crearPaginaCompleta();
  await iniciar({ documento, fetch: api.fetch });
  return { api, documento };
}

const marca = (doc, id) => porTestid(doc, id).getAttribute("aria-invalid");
const teclear = (doc, id, valor) => {
  escribir(doc, id, valor);
  porTestid(doc, id).dispatchEvent(crearEvento("input"));
};

test("la marca de error se quita al escribir en el campo", async () => {
  const { documento } = await abrir([]);
  enviar(documento); // aula y descripción vacías: las dos quedan marcadas
  await esperar();
  assert.equal(marca(documento, "campo-aula"), "true");
  assert.equal(marca(documento, "campo-descripcion"), "true");

  teclear(documento, "campo-aula", "1");

  assert.equal(marca(documento, "campo-aula"), null);
  assert.equal(marca(documento, "campo-descripcion"), "true");
});

test("la marca de error del comentario se quita al escribir", async () => {
  const { documento } = await abrir([{ id: 1, aula: "12", descripcion: "X", prioridad: "alta" }]);
  pulsar(documento, "accion-1-cerrada");
  await esperar();
  assert.equal(marca(documento, "comentario-1"), "true");

  teclear(documento, "comentario-1", "C");

  assert.equal(marca(documento, "comentario-1"), null);
});
