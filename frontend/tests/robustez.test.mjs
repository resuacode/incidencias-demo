// Tests de robustez del frontend (spec_frontend.md): error sin loc y cargas concurrentes.
import assert from "node:assert/strict";
import { test } from "node:test";

import { iniciar } from "../app.js";
import { textoError } from "../logica.js";
import { crearApiFalsa } from "./ayudas/api_falsa.mjs";
import { crearPagina, enviar, escribir, esperar, porTestid, pulsar } from "./ayudas/dom_falso.mjs";

test("error de validacion sin ubicacion", async () => {
  const api = crearApiFalsa([]);
  api.forzar("POST", /incidencias$/, 422, {
    detail: [{ msg: "Valor no válido", type: "value_error" }],
  });
  const documento = crearPagina();
  await iniciar({ documento, fetch: api.fetch });

  escribir(documento, "campo-aula", "12");
  escribir(documento, "campo-descripcion", "No hay red");
  enviar(documento);
  await esperar();

  assert.equal(porTestid(documento, "mensaje").textContent, "Valor no válido");
});

test("texto de error sin ubicacion usa solo el mensaje", () => {
  const datos = { detail: [{ msg: "Valor no válido" }, { loc: ["body", "aula"], msg: "Falta" }] };

  assert.equal(textoError(datos, 422), "Valor no válido; aula: Falta");
});

test("una carga antigua no pisa a la nueva", async () => {
  const api = crearApiFalsa([{ id: 1, aula: "12", descripcion: "Antigua" }]);
  const documento = crearPagina();
  await iniciar({ documento, fetch: api.fetch });

  // Envoltorio: la primera lista pedida se queda esperando con los datos de ese momento.
  let soltarAntigua;
  let retenerSiguiente = true;
  const fetchLento = async (ruta, opciones) => {
    const respuesta = await api.fetch(ruta, opciones);
    if (retenerSiguiente && (opciones?.method ?? "GET") === "GET") {
      retenerSiguiente = false;
      const datos = await respuesta.json();
      await new Promise((resolver) => (soltarAntigua = resolver));
      return { ok: respuesta.ok, status: respuesta.status, json: async () => datos };
    }
    return respuesta;
  };
  const documento2 = crearPagina();
  await Promise.race([iniciar({ documento: documento2, fetch: fetchLento }), esperar()]);
  api.incidencias.push({ id: 2, aula: "14", descripcion: "Nueva", estado: "abierta", comentario: null, prioridad: "media" });

  pulsar(documento2, "reintentar"); // segunda carga: responde enseguida con 2 incidencias
  await esperar();
  assert.deepEqual(
    porTestid(documento2, "lista").children.map((c) => c.dataset.testid),
    ["incidencia-1", "incidencia-2"],
  );

  soltarAntigua(); // llega tarde la primera, con solo 1 incidencia
  await esperar();

  assert.deepEqual(
    porTestid(documento2, "lista").children.map((c) => c.dataset.testid),
    ["incidencia-1", "incidencia-2"],
  );
});
