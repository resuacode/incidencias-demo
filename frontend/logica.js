// Lógica pura del frontend: sin DOM ni peticiones, para poder probarla sola.

// Mismas transiciones que la API (spec.md).
const TRANSICIONES = {
  abierta: ["en_curso", "cerrada"],
  en_curso: ["cerrada"],
  cerrada: [],
};

export function transicionesDesde(estado) {
  return [...(TRANSICIONES[estado] ?? [])];
}

export function validarNueva({ aula, descripcion, prioridad }) {
  const datos = {
    aula: (aula ?? "").trim(),
    descripcion: (descripcion ?? "").trim(),
    prioridad,
  };
  const errores = {};
  if (!datos.aula) errores.aula = "El aula no puede estar vacía";
  if (!datos.descripcion) errores.descripcion = "La descripción no puede estar vacía";
  return { valido: Object.keys(errores).length === 0, errores, datos };
}

export function validarCierre(prioridad, comentario) {
  const limpio = (comentario ?? "").trim();
  if (prioridad === "alta" && !limpio) {
    return { valido: false, error: "El comentario es obligatorio para cerrar una incidencia de prioridad alta" };
  }
  return { valido: true, comentario: limpio || undefined };
}

// Convierte el cuerpo de error de la API (FastAPI) en un texto legible.
export function textoError(datos, codigo) {
  const detalle = datos?.detail;
  if (typeof detalle === "string") return detalle;
  if (Array.isArray(detalle) && detalle.length > 0) {
    return detalle
      .map((e) => {
        const campo = (e.loc ?? []).slice(1).join(".");
        return campo ? `${campo}: ${e.msg}` : String(e.msg);
      })
      .join("; ");
  }
  return `Error ${codigo}`;
}

// Texto del resumen: cuántas incidencias hay en cada estado.
export function resumen(incidencias) {
  const cuenta = (estado) => incidencias.filter((i) => i.estado === estado).length;
  return `Abiertas: ${cuenta("abierta")} · En curso: ${cuenta("en_curso")} · Cerradas: ${cuenta("cerrada")}`;
}
