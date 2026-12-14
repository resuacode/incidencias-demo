// API falsa en memoria con la misma lógica de spec.md, para probar la vista.
// Registra las llamadas y permite forzar respuestas, fallos de red y esperas.

export function crearApiFalsa(inicial = []) {
  const api = {
    incidencias: inicial.map((i) => ({
      estado: "abierta",
      comentario: null,
      prioridad: "media",
      ...i,
    })),
    llamadas: [],
    forzados: [],
    retenidos: [],
  };

  const TRANSICIONES = {
    abierta: ["en_curso", "cerrada"],
    en_curso: ["cerrada"],
    cerrada: [],
  };

  const respuesta = (status, cuerpo) => ({
    ok: status < 400,
    status,
    json: async () => {
      if (cuerpo === undefined) throw new SyntaxError("sin cuerpo");
      return structuredClone(cuerpo);
    },
  });

  // La siguiente petición que coincida devuelve esta respuesta (o falla de red).
  api.forzar = (metodo, patron, status, cuerpo) =>
    api.forzados.push({ metodo, patron, status, cuerpo });
  api.fallarRed = (metodo, patron) =>
    api.forzados.push({ metodo, patron, red: true });

  // La siguiente petición que coincida espera hasta que se llame a la función devuelta.
  api.retener = (metodo, patron) => {
    let liberar;
    const espera = new Promise((resolver) => (liberar = resolver));
    api.retenidos.push({ metodo, patron, espera });
    return liberar;
  };

  const normalizar = (ruta) => (ruta.startsWith("http") ? ruta : "/" + ruta.replace(/^\.?\/+/, ""));

  api.fetch = async (ruta, opciones = {}) => {
    const metodo = (opciones.method ?? "GET").toUpperCase();
    const url = normalizar(String(ruta));
    const cuerpo = opciones.body === undefined ? undefined : JSON.parse(opciones.body);
    api.llamadas.push({ metodo, ruta: url, cuerpo });

    const iRetenido = api.retenidos.findIndex((r) => r.metodo === metodo && r.patron.test(url));
    if (iRetenido >= 0) await api.retenidos.splice(iRetenido, 1)[0].espera;

    const iForzado = api.forzados.findIndex((f) => f.metodo === metodo && f.patron.test(url));
    if (iForzado >= 0) {
      const f = api.forzados.splice(iForzado, 1)[0];
      if (f.red) throw new TypeError("fetch failed");
      return respuesta(f.status, f.cuerpo);
    }

    if (metodo === "GET" && url === "/incidencias") return respuesta(200, api.incidencias);

    if (metodo === "POST" && url === "/incidencias") {
      const nueva = { id: api.incidencias.length + 1, estado: "abierta", comentario: null, ...cuerpo };
      api.incidencias.push(nueva);
      return respuesta(201, nueva);
    }

    const m = url.match(/^\/incidencias\/(\d+)\/estado$/);
    if (metodo === "PATCH" && m) {
      const inc = api.incidencias.find((i) => i.id === Number(m[1]));
      if (!inc) return respuesta(404, { detail: "Incidencia no encontrada" });
      if (!TRANSICIONES[inc.estado].includes(cuerpo.estado)) {
        return respuesta(409, { detail: "Cambio de estado no permitido" });
      }
      if (cuerpo.estado === "cerrada") {
        if (inc.prioridad === "alta" && !(cuerpo.comentario ?? "").trim()) {
          return respuesta(422, { detail: "El comentario es obligatorio" });
        }
        inc.comentario = cuerpo.comentario ?? null;
      }
      inc.estado = cuerpo.estado;
      return respuesta(200, inc);
    }
    return respuesta(404, { detail: "Not Found" });
  };

  api.llamadasDe = (metodo) => api.llamadas.filter((l) => l.metodo === metodo);
  return api;
}
