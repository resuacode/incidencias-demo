// DOM mínimo para probar la vista sin jsdom ni navegador.
// Soporta: createElement, createTextNode, append/appendChild/replaceChildren/remove,
// textContent, setAttribute/getAttribute, dataset, className/classList, hidden, disabled,
// value, addEventListener/dispatchEvent/click, getElementById, querySelector(All) con
// [data-testid="x"], .clase, #id y etiqueta. `innerHTML` está PROHIBIDO: lanza un error.

const kebab = (k) => k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());

export class Elemento {
  constructor(etiqueta, documento) {
    this.etiqueta = etiqueta.toLowerCase();
    this.tagName = etiqueta.toUpperCase();
    this.documento = documento;
    this.nodos = [];
    this.padre = null;
    this.atributos = {};
    this.oyentes = {};
    this.value = "";
    this.hidden = false;
    this.disabled = false;
    this.className = "";
    this.id = "";
    this.type = "";
    this.name = "";
  }

  get dataset() {
    const el = this;
    return new Proxy(
      {},
      {
        get: (_, k) => el.atributos["data-" + kebab(String(k))],
        set: (_, k, v) => {
          el.atributos["data-" + kebab(String(k))] = String(v);
          return true;
        },
      },
    );
  }

  get classList() {
    const el = this;
    const lista = () => el.className.split(/\s+/).filter(Boolean);
    return {
      add: (...c) => (el.className = [...new Set([...lista(), ...c])].join(" ")),
      remove: (...c) => (el.className = lista().filter((x) => !c.includes(x)).join(" ")),
      contains: (c) => lista().includes(c),
      toggle: (c, forzar) => {
        const tiene = lista().includes(c);
        const poner = forzar === undefined ? !tiene : forzar;
        poner ? this.classList.add(c) : this.classList.remove(c);
        return poner;
      },
    };
  }

  get innerHTML() {
    throw new Error("innerHTML está prohibido en el frontend");
  }
  set innerHTML(_) {
    throw new Error("innerHTML está prohibido en el frontend");
  }
  get outerHTML() {
    throw new Error("outerHTML está prohibido en el frontend");
  }
  set outerHTML(_) {
    throw new Error("outerHTML está prohibido en el frontend");
  }
  insertAdjacentHTML() {
    throw new Error("insertAdjacentHTML está prohibido en el frontend");
  }

  get children() {
    return this.nodos.filter((n) => n instanceof Elemento);
  }
  get firstChild() {
    return this.nodos[0] ?? null;
  }

  get textContent() {
    return this.nodos.map((n) => (typeof n === "string" ? n : n.textContent)).join("");
  }
  set textContent(texto) {
    this.nodos.forEach((n) => n instanceof Elemento && (n.padre = null));
    this.nodos = texto === "" || texto == null ? [] : [String(texto)];
  }

  setAttribute(nombre, valor) {
    if (nombre === "hidden" || nombre === "disabled") this[nombre] = true;
    else if (nombre === "class") this.className = String(valor);
    else if (nombre === "id") this.id = String(valor);
    else this.atributos[nombre] = String(valor);
  }
  getAttribute(nombre) {
    if (nombre === "class") return this.className;
    if (nombre === "id") return this.id;
    return this.atributos[nombre] ?? null;
  }
  removeAttribute(nombre) {
    if (nombre === "hidden" || nombre === "disabled") this[nombre] = false;
    else delete this.atributos[nombre];
  }

  append(...nodos) {
    for (const n of nodos) {
      if (n instanceof Elemento) {
        n.remove();
        n.padre = this;
      }
      this.nodos.push(n);
    }
  }
  appendChild(nodo) {
    this.append(nodo);
    return nodo;
  }
  replaceChildren(...nodos) {
    this.nodos.forEach((n) => n instanceof Elemento && (n.padre = null));
    this.nodos = [];
    this.append(...nodos);
  }
  remove() {
    if (this.padre) {
      this.padre.nodos = this.padre.nodos.filter((n) => n !== this);
      this.padre = null;
    }
  }
  removeChild(nodo) {
    nodo.remove();
    return nodo;
  }

  addEventListener(tipo, funcion) {
    (this.oyentes[tipo] ??= []).push(funcion);
  }
  dispatchEvent(evento) {
    evento.target ??= this;
    for (const f of this.oyentes[evento.type] ?? []) f(evento);
    return !evento.defaultPrevented;
  }
  click() {
    if (this.disabled) return;
    this.dispatchEvent(crearEvento("click"));
  }

  *descendientes() {
    for (const n of this.nodos) {
      if (n instanceof Elemento) {
        yield n;
        yield* n.descendientes();
      }
    }
  }
  querySelectorAll(selector) {
    const coincide = crearSelector(selector);
    return [...this.descendientes()].filter(coincide);
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }
}

function crearSelector(selector) {
  let m;
  if ((m = selector.match(/^\[data-([\w-]+)="([^"]*)"\]$/))) {
    return (el) => el.atributos["data-" + m[1]] === m[2];
  }
  if (selector.startsWith(".")) return (el) => el.classList.contains(selector.slice(1));
  if (selector.startsWith("#")) return (el) => el.id === selector.slice(1);
  return (el) => el.etiqueta === selector.toLowerCase();
}

export function crearEvento(tipo, extra = {}) {
  return {
    type: tipo,
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
    ...extra,
  };
}

export class Documento {
  constructor() {
    this.etiquetasCreadas = [];
    this.body = new Elemento("body", this);
  }
  createElement(etiqueta) {
    this.etiquetasCreadas.push(etiqueta.toLowerCase());
    return new Elemento(etiqueta, this);
  }
  createTextNode(texto) {
    return String(texto);
  }
  getElementById(id) {
    return this.body.querySelector("#" + id);
  }
  querySelector(selector) {
    return this.body.querySelector(selector);
  }
  querySelectorAll(selector) {
    return this.body.querySelectorAll(selector);
  }
}

// Página equivalente a la parte estática de index.html (contrato de spec_frontend.md).
export function crearPagina() {
  const doc = new Documento();
  const nuevo = (etiqueta, testid, extra = {}) => {
    const el = new Elemento(etiqueta, doc);
    el.atributos["data-testid"] = testid;
    Object.assign(el, extra);
    return el;
  };
  const formulario = nuevo("form", "formulario-nueva");
  const aula = nuevo("input", "campo-aula");
  const descripcion = nuevo("input", "campo-descripcion");
  const prioridad = nuevo("select", "campo-prioridad", { value: "media" });
  const crear = nuevo("button", "boton-crear", { type: "submit" });
  formulario.append(aula, descripcion, prioridad, crear);
  const mensaje = nuevo("p", "mensaje", { hidden: true });
  mensaje.atributos.role = "alert";
  const lista = nuevo("ul", "lista");
  const vacio = nuevo("p", "vacio", { hidden: true });
  vacio.textContent = "No hay incidencias.";
  const reintentar = nuevo("button", "reintentar", { hidden: true });
  reintentar.textContent = "Reintentar";
  doc.body.append(formulario, mensaje, lista, vacio, reintentar);
  return doc;
}

// Utilidades de los tests
export const porTestid = (doc, id) => doc.querySelector(`[data-testid="${id}"]`);

export function escribir(doc, id, valor) {
  porTestid(doc, id).value = valor;
}

export function enviar(doc, id = "formulario-nueva") {
  porTestid(doc, id).dispatchEvent(crearEvento("submit"));
}

export function pulsar(doc, id) {
  porTestid(doc, id).click();
}

// Deja correr todas las promesas pendientes (el fetch falso solo usa microtareas).
export const esperar = () => new Promise((resolver) => setImmediate(resolver));
