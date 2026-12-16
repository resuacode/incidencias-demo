// Vista: pinta las incidencias y habla con la API. La lógica está en logica.js.
import { textoError, transicionesDesde, validarCierre, validarNueva } from "./logica.js";

const MENSAJE_RED = "No se pudo conectar con el servidor";

const ETIQUETAS = {
  abierta: "Abierta",
  en_curso: "En curso",
  cerrada: "Cerrada",
  baja: "Baja",
  media: "Media",
  alta: "Alta",
};
const TEXTO_BOTON = { en_curso: "En curso", cerrada: "Cerrar" };

class ErrorDeRed extends Error {}

export function iniciar({ documento, fetch }) {
  const buscar = (id) => documento.querySelector(`[data-testid="${id}"]`);
  const formulario = buscar("formulario-nueva");
  const campoAula = buscar("campo-aula");
  const campoDescripcion = buscar("campo-descripcion");
  const campoPrioridad = buscar("campo-prioridad");
  const botonCrear = buscar("boton-crear");
  const zonaMensaje = buscar("mensaje");
  const lista = buscar("lista");
  const vacio = buscar("vacio");
  const reintentar = buscar("reintentar");

  let creando = false;
  let ultimaCarga = 0; // número de la última carga pedida

  function mostrarMensaje(texto) {
    zonaMensaje.textContent = texto;
    zonaMensaje.hidden = !texto;
  }

  async function peticion(ruta, opciones = {}) {
    let respuesta;
    try {
      respuesta = await fetch(ruta, {
        headers: { "Content-Type": "application/json" },
        ...opciones,
      });
    } catch {
      throw new ErrorDeRed(MENSAJE_RED);
    }
    const datos = await respuesta.json().catch(() => null);
    if (!respuesta.ok) throw new Error(textoError(datos, respuesta.status));
    return datos;
  }

  function elemento(etiqueta, texto) {
    const el = documento.createElement(etiqueta);
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  function pintarTarjeta(incidencia) {
    const tarjeta = elemento("li");
    tarjeta.className = "tarjeta";
    tarjeta.dataset.testid = `incidencia-${incidencia.id}`;
    tarjeta.dataset.estado = incidencia.estado;
    tarjeta.dataset.prioridad = incidencia.prioridad;

    tarjeta.append(
      elemento("h3", `#${incidencia.id} · Aula ${incidencia.aula}`),
      elemento("p", incidencia.descripcion),
      elemento(
        "p",
        `Prioridad: ${ETIQUETAS[incidencia.prioridad]} · Estado: ${ETIQUETAS[incidencia.estado]}`,
      ),
    );
    if (incidencia.comentario) {
      tarjeta.append(elemento("p", `Comentario: ${incidencia.comentario}`));
    }

    const destinos = transicionesDesde(incidencia.estado);
    if (destinos.length > 0) {
      const comentario = elemento("input");
      comentario.type = "text";
      comentario.placeholder = "Comentario de cierre";
      comentario.dataset.testid = `comentario-${incidencia.id}`;
      tarjeta.append(comentario);

      for (const destino of destinos) {
        const boton = elemento("button", TEXTO_BOTON[destino]);
        boton.type = "button";
        boton.dataset.testid = `accion-${incidencia.id}-${destino}`;
        boton.addEventListener("click", () =>
          cambiarEstado(incidencia, destino, boton, comentario),
        );
        tarjeta.append(boton);
      }
    }
    return tarjeta;
  }

  // Vuelve a pedir la lista a la API. No toca el mensaje salvo que falle.
  async function cargar() {
    const numero = ++ultimaCarga;
    try {
      const incidencias = await peticion("/incidencias");
      if (numero !== ultimaCarga) return; // ya hay una carga más reciente
      lista.replaceChildren(...incidencias.map(pintarTarjeta));
      vacio.hidden = incidencias.length > 0;
      reintentar.hidden = true;
    } catch (error) {
      if (numero !== ultimaCarga) return;
      mostrarMensaje(error.message);
      vacio.hidden = true;
      reintentar.hidden = false;
    }
  }

  async function crear(evento) {
    evento.preventDefault();
    if (creando) return;

    const resultado = validarNueva({
      aula: campoAula.value,
      descripcion: campoDescripcion.value,
      prioridad: campoPrioridad.value,
    });
    if (!resultado.valido) {
      mostrarMensaje(Object.values(resultado.errores).join(". "));
      return;
    }

    creando = true;
    botonCrear.disabled = true;
    mostrarMensaje("");
    try {
      await peticion("/incidencias", {
        method: "POST",
        body: JSON.stringify(resultado.datos),
      });
      campoAula.value = "";
      campoDescripcion.value = "";
      campoPrioridad.value = "media";
      await cargar();
    } catch (error) {
      mostrarMensaje(error.message);
      if (!(error instanceof ErrorDeRed)) await cargar();
    } finally {
      creando = false;
      botonCrear.disabled = false;
    }
  }

  async function cambiarEstado(incidencia, destino, boton, campoComentario) {
    if (boton.disabled) return;

    const cuerpo = { estado: destino };
    if (destino === "cerrada") {
      const cierre = validarCierre(incidencia.prioridad, campoComentario.value);
      if (!cierre.valido) {
        mostrarMensaje(cierre.error);
        return;
      }
      if (cierre.comentario !== undefined) cuerpo.comentario = cierre.comentario;
    }

    boton.disabled = true;
    mostrarMensaje("");
    try {
      await peticion(`/incidencias/${incidencia.id}/estado`, {
        method: "PATCH",
        body: JSON.stringify(cuerpo),
      });
      await cargar();
    } catch (error) {
      mostrarMensaje(error.message);
      if (!(error instanceof ErrorDeRed)) await cargar();
    } finally {
      boton.disabled = false;
    }
  }

  formulario.addEventListener("submit", crear);
  reintentar.addEventListener("click", () => {
    mostrarMensaje("");
    return cargar();
  });

  return cargar();
}

// En el navegador arranca sola; al importarla desde los tests no hace nada.
if (typeof document !== "undefined") {
  iniciar({ documento: document, fetch: globalThis.fetch.bind(globalThis) });
}
