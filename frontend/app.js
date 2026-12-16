// Vista: pinta las incidencias y habla con la API. La lógica está en logica.js.
import {
  resumen as textoResumen,
  textoError,
  transicionesDesde,
  validarCierre,
  validarNueva,
} from "./logica.js";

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
const TEXTO_AVISO = { en_curso: "en curso", cerrada: "cerrada" };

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
  // Opcionales: la pantalla funciona igual si no están en la página.
  const zonaResumen = buscar("resumen");
  const zonaAviso = buscar("aviso");

  let creando = false;
  let ultimaCarga = 0; // número de la última carga pedida

  // Un error oculta el aviso: mensaje y aviso nunca se ven a la vez.
  function mostrarMensaje(texto) {
    zonaMensaje.textContent = texto;
    zonaMensaje.hidden = !texto;
    if (texto) mostrarAviso("");
  }

  function mostrarAviso(texto) {
    if (!zonaAviso) return;
    zonaAviso.textContent = texto;
    zonaAviso.hidden = !texto;
  }

  function marcar(campo, invalido) {
    if (invalido) campo.setAttribute("aria-invalid", "true");
    else campo.removeAttribute("aria-invalid");
  }

  const enfocar = (campo) => campo.focus?.();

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

  function elemento(etiqueta, texto, clase) {
    const el = documento.createElement(etiqueta);
    if (texto !== undefined) el.textContent = texto;
    if (clase) el.className = clase;
    return el;
  }

  function insignia(incidencia, tipo) {
    const valor = incidencia[tipo];
    const el = elemento("span", ETIQUETAS[valor], "insignia");
    el.dataset.testid = `${tipo}-${incidencia.id}`;
    el.dataset[tipo] = valor;
    return el;
  }

  function pintarTarjeta(incidencia) {
    const tarjeta = elemento("li", undefined, "tarjeta");
    tarjeta.dataset.testid = `incidencia-${incidencia.id}`;
    tarjeta.dataset.estado = incidencia.estado;
    tarjeta.dataset.prioridad = incidencia.prioridad;

    const insignias = elemento("div", undefined, "insignias");
    insignias.append(insignia(incidencia, "estado"), insignia(incidencia, "prioridad"));
    const cabecera = elemento("div", undefined, "cabecera");
    cabecera.append(elemento("h3", `#${incidencia.id} · Aula ${incidencia.aula}`), insignias);

    tarjeta.append(cabecera, elemento("p", incidencia.descripcion, "descripcion"));
    if (incidencia.comentario) {
      tarjeta.append(elemento("p", `Comentario: ${incidencia.comentario}`, "comentario"));
    }

    const destinos = transicionesDesde(incidencia.estado);
    if (destinos.length > 0) {
      const acciones = elemento("div", undefined, "acciones");
      const comentario = elemento("input");
      comentario.type = "text";
      const obligatorio = incidencia.prioridad === "alta" ? "obligatorio" : "opcional";
      comentario.placeholder = `Comentario de cierre (${obligatorio})`;
      comentario.setAttribute("aria-label", `Comentario de cierre de la incidencia ${incidencia.id}`);
      comentario.dataset.testid = `comentario-${incidencia.id}`;
      comentario.addEventListener("input", () => marcar(comentario, false));
      acciones.append(comentario);

      for (const destino of destinos) {
        const boton = elemento("button", TEXTO_BOTON[destino], `boton-${destino}`);
        boton.type = "button";
        boton.dataset.testid = `accion-${incidencia.id}-${destino}`;
        boton.addEventListener("click", () =>
          cambiarEstado(incidencia, destino, boton, comentario),
        );
        acciones.append(boton);
      }
      tarjeta.append(acciones);
    }
    return tarjeta;
  }

  // Vuelve a pedir la lista a la API. No toca el mensaje salvo que falle.
  // Devuelve true si la carga ha ido bien.
  async function cargar() {
    const numero = ++ultimaCarga;
    lista.setAttribute("aria-busy", "true");
    try {
      const incidencias = await peticion("/incidencias");
      if (numero !== ultimaCarga) return false; // ya hay una carga más reciente
      lista.replaceChildren(...incidencias.map(pintarTarjeta));
      vacio.hidden = incidencias.length > 0;
      reintentar.hidden = true;
      if (zonaResumen) {
        zonaResumen.textContent = textoResumen(incidencias);
        zonaResumen.hidden = incidencias.length === 0;
      }
      return true;
    } catch (error) {
      if (numero !== ultimaCarga) return false;
      mostrarMensaje(error.message);
      vacio.hidden = true;
      reintentar.hidden = false;
      return false;
    } finally {
      if (numero === ultimaCarga) lista.setAttribute("aria-busy", "false");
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
    marcar(campoAula, Boolean(resultado.errores.aula));
    marcar(campoDescripcion, Boolean(resultado.errores.descripcion));
    if (!resultado.valido) {
      mostrarMensaje(Object.values(resultado.errores).join(". "));
      enfocar(resultado.errores.aula ? campoAula : campoDescripcion);
      return;
    }

    creando = true;
    botonCrear.disabled = true;
    botonCrear.textContent = "Creando…";
    mostrarMensaje("");
    mostrarAviso("");
    try {
      const creada = await peticion("/incidencias", {
        method: "POST",
        body: JSON.stringify(resultado.datos),
      });
      campoAula.value = "";
      campoDescripcion.value = "";
      campoPrioridad.value = "media";
      enfocar(campoAula);
      if (await cargar()) mostrarAviso(`Incidencia #${creada.id} creada`);
    } catch (error) {
      mostrarMensaje(error.message);
      if (!(error instanceof ErrorDeRed)) await cargar();
    } finally {
      creando = false;
      botonCrear.disabled = false;
      botonCrear.textContent = "Crear";
    }
  }

  async function cambiarEstado(incidencia, destino, boton, campoComentario) {
    if (boton.disabled) return;

    const cuerpo = { estado: destino };
    marcar(campoComentario, false);
    if (destino === "cerrada") {
      const cierre = validarCierre(incidencia.prioridad, campoComentario.value);
      if (!cierre.valido) {
        marcar(campoComentario, true);
        mostrarMensaje(cierre.error);
        enfocar(campoComentario);
        return;
      }
      if (cierre.comentario !== undefined) cuerpo.comentario = cierre.comentario;
    }

    boton.disabled = true;
    mostrarMensaje("");
    mostrarAviso("");
    try {
      await peticion(`/incidencias/${incidencia.id}/estado`, {
        method: "PATCH",
        body: JSON.stringify(cuerpo),
      });
      if (await cargar()) {
        mostrarAviso(`Incidencia #${incidencia.id} ${TEXTO_AVISO[destino]}`);
      }
    } catch (error) {
      mostrarMensaje(error.message);
      if (!(error instanceof ErrorDeRed)) await cargar();
    } finally {
      boton.disabled = false;
    }
  }

  formulario.addEventListener("submit", crear);
  // La marca de error de un campo desaparece en cuanto se escribe en él.
  for (const campo of [campoAula, campoDescripcion]) {
    campo.addEventListener("input", () => marcar(campo, false));
  }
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
