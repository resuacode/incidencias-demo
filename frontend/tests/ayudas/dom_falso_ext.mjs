// Ampliación del DOM falso para la interfaz nueva: foco y elementos opcionales.
// No modifica dom_falso.mjs (congelado): añade `focus()` al prototipo en este proceso.
import { Elemento, crearPagina, porTestid } from "./dom_falso.mjs";

Elemento.prototype.focus = function () {
  this.documento.elementoActivo = this;
};

// Página con todo lo del contrato: la base más `resumen` y `aviso`.
export function crearPaginaCompleta() {
  const doc = crearPagina();
  const nuevo = (etiqueta, testid, extra = {}) => {
    const el = new Elemento(etiqueta, doc);
    el.atributos["data-testid"] = testid;
    Object.assign(el, extra);
    return el;
  };
  const resumen = nuevo("p", "resumen", { hidden: true });
  const aviso = nuevo("p", "aviso", { hidden: true });
  aviso.atributos.role = "status";
  doc.body.append(resumen, aviso);
  porTestid(doc, "boton-crear").textContent = "Crear";
  doc.elementoActivo = null;
  return doc;
}
