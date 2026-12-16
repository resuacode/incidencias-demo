---
theme: default
title: Dos frontends, dos métodos
info: |
  Comparativa entre el frontend hecho directamente con IA (prototipo)
  y el hecho con SDD + TDD. Material para el alumnado.
class: text-center
transition: slide-left
mdc: true
aspectRatio: 16/9
canvasWidth: 1100
---

# Dos frontends, dos métodos

### Mismo API, mismo agente: ¿qué cambia si primero escribimos la spec y los tests?

<div class="pt-8 opacity-70">Taller de IA · Incidencias del aula</div>

<!--
Objetivo de la sesión: que el alumnado vea con ejemplos reales qué aporta SDD + TDD
y qué cuesta. No se trata de decir que un método es "bueno" y otro "malo".
-->

---

# El punto de partida

- Una **API REST de incidencias** (FastAPI) con su `spec.md` y 13 tests.
- Hace falta una pantalla web para usarla.
- Se construye **dos veces**, con el mismo agente de IA:

<div class="grid grid-cols-2 gap-8 mt-8">
<div class="border rounded p-4">

### A · Prototipo directo
Rama `feat/frontend`

Un prompt → código.
Sin spec, sin tests.

</div>
<div class="border rounded p-4">

### B · SDD + TDD
Ramas `feat/frontend-sdd` y `feat/frontend-ui`

spec → tests en rojo → código hasta verde → revisión.

</div>
</div>

---

# Los dos flujos de trabajo

### A · Directo

```mermaid {scale: 0.8}
flowchart LR
  P[Prompt] --> C[Código] --> M[Probar a mano]
```

<br>

### B · SDD + TDD

```mermaid {scale: 0.8}
flowchart LR
  S[Spec] --> RS[Revisión<br>de la spec] --> T[Tests<br>en rojo] --> RT[Revisión<br>de los tests] --> I[Código<br>hasta verde] --> RD[Revisión<br>del diff]
```

<br>

**A** depende de lo que se le ocurra al agente. En **B** el agente solo puede cumplir lo que está escrito.

---

# En números

| | **A · Prototipo** | **B · SDD + TDD** |
|---|---|---|
| Commits | 1 | 16 |
| Líneas de producción | 226 | 793 |
| Líneas de spec, tests y ayudas | 0 | 1.837 |
| Tests | 0 | 31 pytest + 59 `node:test` |
| Escenarios especificados | 0 | ~50 |
| Dependencias nuevas | 0 | 0 |

<br>

> Ojo: B hizo **dos rondas más** (robustez y modernización de la interfaz).
> Parte de la diferencia de tamaño es alcance, no método.

---
layout: image-right
image: ./img/A_lista.png
backgroundSize: contain
---

# A · El prototipo

Funciona y se entiende entero en 10 minutos.

- Lista, crea y cambia de estado.
- Solo muestra las transiciones válidas.
- Pinta con `textContent` (no hay XSS).
- Traduce los errores 422 de FastAPI.
- Cerrar una incidencia pide el comentario con `prompt()`.
- Contraste de colores correcto (AA).
- Se ve bien también en móvil.

**Un buen caso feliz.**

---
layout: image-right
image: ./img/B_claro.png
backgroundSize: contain
---

# B · La versión SDD + TDD

Misma funcionalidad, más cuidada:

- Resumen de contadores y avisos de éxito.
- Comentario de cierre dentro de la tarjeta.
- Validación antes de enviar.
- Estados de carga y botón **Reintentar**.
- Borde de color según la prioridad.
- Tokens de color y comprobación del contraste en un test.

---

# B · Tema oscuro, móvil y teclado

<div class="grid grid-cols-3 gap-4 items-start">
<img src="./img/B_oscuro_movil.png" class="h-[26rem] mx-auto rounded shadow" />
<img src="./img/B_movil.png" class="h-[26rem] mx-auto rounded shadow" />
<img src="./img/B_foco.png" class="h-[26rem] mx-auto rounded shadow" />
</div>

<div class="grid grid-cols-3 gap-4 text-center text-sm mt-2 opacity-80">
<div>Tema oscuro (prefers-color-scheme)</div>
<div>Móvil, mismo diseño responsive</div>
<div>Foco visible con el teclado</div>
</div>

---

# Pusimos a prueba el prototipo

Navegador real (Chromium) contra la API real. Sin cambiar ni una línea del prototipo.

| Caso | Resultado en A |
|---|---|
| Descripción `<img onerror=…>` | **Bien** · Se muestra como texto, no se ejecuta |
| Cerrar una `alta` sin comentario | **Bien** · El servidor lo rechaza con un mensaje claro |
| Aula con solo espacios | **Aviso** · Llega al servidor: `aula: Value error, No puede estar vacío` |
| **Doble envío del formulario** | **Fallo** · **Crea 2 incidencias** |
| **Crear sin conexión** | **Fallo** · Muestra `Failed to fetch` (en inglés) |
| Sin conexión: ¿se puede reintentar? | **Fallo** · No hay botón |

<br>

**No hay fallos graves: hay decisiones que nadie tomó.**

---

# Caso 1 · Doble envío

<div class="grid grid-cols-2 gap-8 items-start">
<div>

### A · Prototipo

<img src="./img/A_lista.png" class="h-80 rounded shadow" />

Las incidencias **#3 y #4** son la misma, creada dos veces.

</div>
<div>

### B · SDD + TDD

La spec lo decía:

> *Mientras una petición está en curso, el botón pulsado se desactiva (evita dobles envíos).*

Y hay escenarios de test para **crear** y para **cambiar de estado**.

</div>
</div>

---

# Caso 2 · Se cae la red

<div class="grid grid-cols-2 gap-6 items-start">
<div>

### A · Prototipo
<img src="./img/A_sin_red.png" class="h-80 rounded shadow" />

`Failed to fetch`. Sin reintento.

</div>
<div>

### B · SDD + TDD
<img src="./img/B_sin_red.png" class="h-80 rounded shadow" />

Mensaje en español y datos del formulario conservados. Si falla la carga, aparece **Reintentar**.

</div>
</div>

---

# Caso 3 · Cerrar una incidencia de prioridad alta

<div class="grid grid-cols-2 gap-6 items-start">
<div>

### A · Prototipo
<img src="./img/A_cerrar_alta.png" class="h-72 rounded shadow" />

Ventana `prompt()`. El error llega **después** de enviar.

</div>
<div>

### B · SDD + TDD
<img src="./img/B_cerrar_alta.png" class="h-72 rounded shadow" />

Campo "obligatorio" en la tarjeta. **No se envía** nada hasta que está completo, y el foco va a ese campo.

</div>
</div>

---

# ¿Por qué B cubre esos casos?

Porque cada uno es **un escenario escrito antes del código**:

```md
### Crear con el aula en blanco
- **Dado** que no hay incidencias
- **Cuando** relleno aula "   ", descripción "No hay red" y pulso Crear
- **Entonces** no se envía ninguna petición `POST`, veo un aviso
  que menciona el aula y no aparece ninguna tarjeta
```

1. La spec obliga a **decidir** qué pasa (¿se envía? ¿qué mensaje?).
2. Cada escenario se convierte en un **test que falla**.
3. El agente escribe código hasta que **todos pasan**.

---

# Los candados: no perder el control del agente

<v-clicks>

- **Hook `PreToolUse`**: bloquea editar tests que ya están commiteados.
- **`git diff <commit-rojo> -- tests frontend/tests` vacío**: prueba de que el verde no se consiguió tocando los tests.
- **`AGENTS.md`**: sin dependencias nuevas, sin `innerHTML`, nada que no esté en la spec.
- **Skills** `tests-frontend` (solo escribe tests) y `revisar-diff` (solo lectura).
- **Revisión humana** de la spec y de los tests *antes* de implementar.

</v-clicks>

<br>

<v-click>

> Los candados tienen huecos: el hook no ve `sed` ni redirecciones de Bash.
> Por eso la revisión del diff sigue siendo obligatoria.

</v-click>

---

# A · Ventajas e inconvenientes

<div class="grid grid-cols-2 gap-8">
<div>

### Ventajas

- Rapidísimo: 1 commit, 226 líneas.
- Se lee entero, sin saltar entre ficheros.
- Sin fricción ni normas.
- Buen resultado base si la API está bien especificada.
- Ideal como **boceto**.

</div>
<div>

### Inconvenientes

- No hay contrato: hace lo que hace "por casualidad".
- Los casos límite quedan sin decidir.
- Cambiar algo es un riesgo: no hay red de seguridad.
- El revisor solo puede leer código.
- No se puede **demostrar** que funciona.
- Reglas de negocio mezcladas con el DOM.

</div>
</div>

---

# B · Ventajas e inconvenientes

<div class="grid grid-cols-2 gap-8">
<div>

### Ventajas

- Las decisiones se toman **antes** y quedan escritas.
- 90 tests detectan regresiones.
- El método **controla al agente**.
- Revisar spec y tests es más barato que revisar código.
- Mejor diseño: lógica separada de la vista.
- Historial que cuenta qué se decidió y por qué.

</div>
<div>

### Inconvenientes

- Más volumen: ~2,3 líneas de spec/tests por cada línea de código.
- Exige **atención humana** en cada fase.
- Los tests se acoplan a la estructura (`data-testid`).
- Un DOM falso **no es un navegador**: hizo falta probar en Chromium.
- Riesgo de especificar de más.
- Tests en verde ≠ verdad.

</div>
</div>

---

# Y B también se equivocó

Los fallos del proceso los **detectaron las propias comprobaciones**:

| Fallo | Cómo se detectó |
|---|---|
| Un commit salió con `ruff` fallando (`\| tail -1` ocultó el error) | Revisión de la salida; se corrigió con `--amend` |
| Dos tests pasaban **sin implementación** (aserciones vacías) | Revisión humana de los tests, antes de congelarlos |
| `/ui/` devolvía 404 por un caso de la lista blanca | Un test |

<br>

> Un test en verde solo vale lo que valen sus aserciones.
> Por eso la revisión humana de los tests **no es opcional**.

---

# Lo que enseña la comparación

1. **En el caso feliz, A y B hacen lo mismo.** La diferencia está en los casos límite.
2. **El método da evidencia, no solo código.** B es verificable; A, solo legible.
3. **El coste es real y se paga al principio.** Compensa si el código va a vivir.
4. **Los candados importan tanto como los tests.** Sin ellos, el agente podría "arreglar" los tests.
5. **Se pueden combinar:** boceto rápido → decidir qué especificar → rehacer con spec y tests.

---

# ¿Cuándo usar cada método?

| Situación | Método |
|---|---|
| Demo, exploración, idea desechable | **A** · directo, avisando de que es un boceto |
| Código que se mantendrá o tocarán otros | **B** · SDD + TDD |
| Trabajo con agentes sin supervisión continua | **B** · con hook, normas y revisión del diff |
| Dudas | Boceto rápido y, si sobrevive, spec y tests antes de seguir |

---

# Limitaciones de esta comparación

- **Alcance distinto:** B hizo dos rondas más que A.
- **Una sola muestra:** dos ejecuciones, en sesiones distintas, con un agente.
- **Sin medir tiempo ni coste** de tokens.
- **Las sondas las diseñé yo**, conociendo la spec de B: miden lo que B decidió que importaba.
- Probado solo en Chromium.

---
layout: center
class: text-center
---

# Para debatir

1. ¿Qué otro caso límite se os ocurre que **ninguna** de las dos versiones cubra?
2. ¿Qué escenario **quitaríais** de la spec por no merecer el coste?
3. ¿En qué proyectos vuestros habría bastado un prototipo?
4. ¿Qué haríais para que un agente no pudiera "arreglar" un test en lugar del código?

<div class="pt-8 opacity-70 text-sm">
Informe completo: <code>docs/comparativa_frontend.md</code>
</div>
