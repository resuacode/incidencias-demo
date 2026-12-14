// Cliente de la API de incidencias. Sin dependencias ni paso de compilación.
// Se sirve desde la propia API (/ui), así que las rutas son relativas.

const TRANSICIONES = {
  abierta: ["en_curso", "cerrada"],
  en_curso: ["cerrada"],
  cerrada: [],
};

const ETIQUETAS = {
  abierta: "Abierta",
  en_curso: "En curso",
  cerrada: "Cerrada",
  baja: "Baja",
  media: "Media",
  alta: "Alta",
};

const lista = document.getElementById("lista");
const vacio = document.getElementById("vacio");
const mensaje = document.getElementById("mensaje");
const formulario = document.getElementById("formulario-nueva");

function mostrarMensaje(texto) {
  mensaje.textContent = texto;
  mensaje.hidden = !texto;
}

// Convierte el error de la API (FastAPI) en un texto legible.
function textoError(datos, estado) {
  const detalle = datos && datos.detail;
  if (typeof detalle === "string") return detalle;
  if (Array.isArray(detalle)) {
    return detalle.map((e) => `${e.loc.slice(1).join(".")}: ${e.msg}`).join("; ");
  }
  return `Error ${estado}`;
}

async function peticion(ruta, opciones = {}) {
  const respuesta = await fetch(ruta, {
    headers: { "Content-Type": "application/json" },
    ...opciones,
  });
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) throw new Error(textoError(datos, respuesta.status));
  return datos;
}

function crearElemento(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

async function cambiarEstado(incidencia, nuevoEstado) {
  const cuerpo = { estado: nuevoEstado };
  if (nuevoEstado === "cerrada") {
    // El comentario es obligatorio si la prioridad es alta (spec.md)
    const obligatorio = incidencia.prioridad === "alta";
    const comentario = prompt(
      obligatorio ? "Comentario (obligatorio):" : "Comentario (opcional):"
    );
    if (comentario === null) return; // cancelado
    if (comentario.trim()) cuerpo.comentario = comentario;
  }
  try {
    await peticion(`/incidencias/${incidencia.id}/estado`, {
      method: "PATCH",
      body: JSON.stringify(cuerpo),
    });
    mostrarMensaje("");
    await cargar();
  } catch (error) {
    mostrarMensaje(error.message);
  }
}

function pintarIncidencia(incidencia) {
  const item = crearElemento("li", "tarjeta incidencia");

  const cabecera = crearElemento("div", "cabecera");
  cabecera.append(
    crearElemento("strong", "", `#${incidencia.id} · Aula ${incidencia.aula}`),
    crearElemento("span", `etiqueta prioridad-${incidencia.prioridad}`, ETIQUETAS[incidencia.prioridad]),
    crearElemento("span", `etiqueta estado-${incidencia.estado}`, ETIQUETAS[incidencia.estado])
  );
  item.append(cabecera, crearElemento("p", "", incidencia.descripcion));

  if (incidencia.comentario) {
    item.append(crearElemento("p", "comentario", `Solución: ${incidencia.comentario}`));
  }

  const acciones = crearElemento("div", "acciones");
  for (const destino of TRANSICIONES[incidencia.estado]) {
    const boton = crearElemento("button", "", `Pasar a ${ETIQUETAS[destino].toLowerCase()}`);
    boton.type = "button";
    boton.addEventListener("click", () => cambiarEstado(incidencia, destino));
    acciones.append(boton);
  }
  if (acciones.children.length) item.append(acciones);
  return item;
}

async function cargar() {
  try {
    const incidencias = await peticion("/incidencias");
    lista.replaceChildren(...incidencias.map(pintarIncidencia));
    vacio.hidden = incidencias.length > 0;
  } catch (error) {
    mostrarMensaje(error.message);
  }
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const datos = Object.fromEntries(new FormData(formulario));
  try {
    await peticion("/incidencias", { method: "POST", body: JSON.stringify(datos) });
    formulario.reset();
    mostrarMensaje("");
    await cargar();
  } catch (error) {
    mostrarMensaje(error.message);
  }
});

cargar();
