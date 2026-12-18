const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* ---------- Encabezado: en computador se vuelve sólido cuando el título de la portada llega a él ---------- */

const portada = $(".hero h1 > :first-child");
if (portada) {
  new IntersectionObserver(([e]) => document.body.classList.toggle("bajado", !e.isIntersecting), {
    rootMargin: "-260px 0px 200% 0px",
  }).observe(portada);
}

/* ---------- Efectos al aparecer: cada pieza corre una vez (ver "Efectos" en estilos.css) ---------- */

const piezas = $$(".sube, .entra, .barra-cafe__taza, .opciones, .nota-google, .jornada, .hero--visita, .pie__marca");
$$(".opciones label").forEach((l, i) => l.style.setProperty("--n", i));
if (piezas.length) {
  document.documentElement.classList.add("anima");
  const ver = new IntersectionObserver((lista) => {
    for (const { isIntersecting, boundingClientRect: r, target } of lista) {
      // Lo que ya quedó arriba (al llegar por un enlace) también se muestra
      if (!isIntersecting && r.bottom > 0) continue;
      target.classList.add("visto");
      ver.unobserve(target);
    }
  // En celular y tablet arranca antes de que la pieza entre en pantalla, para no ver el hueco vacío
  }, matchMedia("(min-width: 1024px)").matches ? { rootMargin: "0px 0px -10% 0px", threshold: 0.12 } : { rootMargin: "0px 0px 15% 0px" });
  piezas.forEach((p) => ver.observe(p));
}

/* ---------- Horario de los dos Fidalga: hora de Bolivia (UTC-4 todo el año), de 7 a 23, todos los días.
   Viru Viru abre las 24 horas: su estado va fijo en el HTML, sin data-estado ---------- */

const ahora = new Date();
const hora = (ahora.getUTCHours() + 20) % 24 + ahora.getUTCMinutes() / 60;
const abierto = hora >= 7 && hora < 23;
$$("[data-estado]").forEach((el) => {
  el.textContent = abierto ? "Abierto ahora, hasta las 11 p.\u00a0m." : "Cerrado ahora, abrimos a las 7 a.\u00a0m.";
  el.classList.toggle("abierto", abierto);
});
$$(".jornada").forEach((el) => el.style.setProperty("--dia", abierto ? (hora - 7) / 16 : 0));
$$("[data-anio]").forEach((el) => (el.textContent = ahora.getFullYear()));

/* ---------- Mapa: empieza a cargar tres pantallas antes de llegar, para que ya esté al verlo.
   Sin JavaScript queda con loading="lazy" y carga igual, solo que más tarde ---------- */

const mapa = $(".mapa");
if (mapa && "IntersectionObserver" in window) {
  const cerca = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    mapa.loading = "eager";
    cerca.disconnect();
  }, { rootMargin: "300% 0px" });
  cerca.observe(mapa);
}

/* ---------- La taza: cada café de la lista la llena con lo que lleva ---------- */

const INGREDIENTES = {
  espresso: ["Espresso", "#2a170e", "#fdfaf4"],
  leche: ["Leche", "#f4dfc0", "#1b100a"],
  espuma: ["Espuma", "#fffdf9", "#1b100a"],
  crema: ["Crema", "#fff6e6", "#1b100a"],
  agua: ["Agua caliente", "#8b5a38", "#fdfaf4"],
  chocolate: ["Chocolate", "#54291a", "#fdfaf4"],
  condensada: ["Leche condensada", "#efcf92", "#1b100a"],
  whisky: ["Whisky", "#bb6a22", "#1b100a"],
  vainilla: ["Vainilla y caramelo", "#d08a3e", "#1b100a"],
  cremacaramelo: ["Crema y caramelo", "#f3cf95", "#1b100a"],
  chocomenta: ["Chocolate y menta", "#4b3a24", "#fdfaf4"],
  cacao: ["Cacao", "#54291a", "#fdfaf4"],
  barra: ["Barra de chocolate", "#3f1d12", "#fdfaf4"],
  chai: ["Té chai", "#b5713a", "#1b100a"],
  te: ["Té", "#c07a35", "#1b100a"],
  filtrado: ["Café filtrado", "#4a2716", "#fdfaf4"],
  hielo: ["Hielo", "#e3ddd2", "#1b100a"],
  vainillahelado: ["Helado de vainilla", "#f7e3ae", "#1b100a"],
  cafehelado: ["Helado de café", "#b98a5e", "#1b100a"],
};
const TAZA = ["M38 32H342C342 186 292 288 190 288S38 186 38 32Z", "M54 40H326C326 170 284 272 190 272S54 170 54 40Z"];
const VASO = ["M66 20H314L291 278Q290 290 278 290H102Q90 290 89 278Z", "M82 32H298L275 272H105Z"];
const FONDO = 272, ALTO = 214; // interior de la taza, en unidades del SVG

function servir(opcion) {
  const { receta, ml, frio, nota } = opcion.dataset;
  $(".barra-cafe__taza").classList.add("lista");
  const partes = receta.split(",").map((p) => p.split(":"));
  const suma = partes.reduce((s, [, n]) => s + +n, 0);
  // Proporciones ilustrativas: con la raíz, un espresso de 30 ml todavía se ve
  const lleno = ALTO * Math.sqrt(ml / 300);
  const taza = $(".barra-cafe .taza"), capas = $$(".barra-cafe .capa"), textos = $$(".barra-cafe .capa-texto");
  const [cuerpo, hueco] = frio === undefined ? TAZA : VASO;
  taza.classList.toggle("vaso", frio !== undefined);
  taza.querySelector(".taza__cuerpo").setAttribute("d", cuerpo);
  taza.querySelector(".taza__hueco").setAttribute("d", hueco);
  let y = FONDO;
  capas.forEach((capa, i) => {
    const parte = partes[i];
    const alto = parte ? (lleno * parte[1]) / suma : 0;
    y -= alto;
    capa.style.transform = `translateY(${y}px) scaleY(${alto + (i ? 1 : 0)})`;
    textos[i].style.opacity = parte ? 1 : 0;
    if (!parte) return;
    const [nombre, color, letra] = INGREDIENTES[parte[0]];
    capa.style.fill = color;
    textos[i].textContent = nombre;
    textos[i].style.fill = letra;
    textos[i].setAttribute("y", y + alto / 2 + 5);
  });
  const nombres = partes.map(([p]) => INGREDIENTES[p]);
  taza.setAttribute("aria-label", `${frio === undefined ? "Taza" : "Vaso"} con ${nombres.map(([n]) => n.toLowerCase()).join(", ")}`);
  $(".receta__nombre").textContent = opcion.nextElementSibling.textContent;
  $(".receta__nota").textContent = nota;
  // El nombre y la descripción entran de nuevo, apenas
  const texto = $(".receta > div");
  texto.classList.remove("cambia");
  void texto.offsetWidth;
  texto.classList.add("cambia");
}
const opciones = $(".opciones");
if (opciones) {
  // En celular las opciones se deslizan: la elegida queda siempre a la vista
  const centrar = (opcion, behavior) => {
    const l = opcion.parentElement;
    opciones.scrollTo({ left: l.offsetLeft - opciones.offsetLeft - (opciones.clientWidth - l.offsetWidth) / 2, behavior });
  };
  centrar(opciones.querySelector(":checked"), "instant");
  opciones.addEventListener("change", (e) => {
    servir(e.target);
    centrar(e.target, "smooth");
  });
}

/* ---------- Menú: copiado de Panpino. Un botón flotante y un pop-up con menu.html en un iframe ----------
   Cualquier [data-menu-abrir] abre el mismo panel; con un valor ("postres"), va a esa sección.
   en celular sube a media pantalla y se arrastra desde la barra; en compu es un panel abajo a la derecha.
   El "atrás" del navegador cierra el panel y, al cerrar, la página queda donde estaba. */
(function () {
  "use strict";

  var MENU = new URL("../menu.html", document.currentScript.src).pathname; // sirve también desde la 404
  if (typeof HTMLDialogElement !== "function") return;
  var raiz = document.documentElement;
  var esCelu = window.matchMedia("(max-width: 39.99em)");
  var sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");

  function trazo(d, ancho) {
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="' + d +
      '" stroke="currentColor" stroke-width="' + (ancho || 2.2) + '" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  var AMPLIAR = trazo("M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7");
  var REDUCIR = trazo("M20 10h-6V4M4 14h6v6M14 10l7-7M10 14l-7 7");
  // La taza del sitio, en línea
  var TAZA_ICONO = '<svg class="icono-taza" viewBox="-2.5 0 32 26" width="32" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4 3h19c0 9-3 15-9.500 15S4 12 4 3ZM22.500 5.500c5-1.500 6.500 6-1.500 6.700M6 23.500h15"/></svg>';

  document.body.insertAdjacentHTML("beforeend",
    '<button type="button" class="menu-flotante" aria-label="Abrir menú" aria-haspopup="dialog" data-menu-abrir data-track="menu-flotante">' +
      '<span class="menu-flotante__forma">' +
        '<span class="menu-flotante__texto" aria-hidden="true">Menú</span>' +
        '<span class="menu-flotante__icono">' + TAZA_ICONO + "</span>" +
      "</span>" +
    "</button>" +
    '<dialog class="menu-ventana" id="menu-ventana" aria-label="Carta de Amé" tabindex="-1">' +
      '<div class="menu-barra">' +
        '<span class="menu-asa" aria-hidden="true"></span>' +
        '<button type="button" class="menu-boton menu-ampliar" aria-label="Pantalla completa">' + AMPLIAR + "</button>" +
        '<button type="button" class="menu-boton menu-cerrar" aria-label="Cerrar menú">' + trazo("M6 6l12 12M18 6 6 18", 2.4) + "</button>" +
      "</div>" +
      '<iframe class="menu-marco" title="Carta de Amé" ></iframe>' +
    "</dialog>");

  var flotante = document.querySelector(".menu-flotante");
  var ventana = document.getElementById("menu-ventana");
  var marco = ventana.querySelector(".menu-marco");
  var barra = ventana.querySelector(".menu-barra");
  var ampliar = ventana.querySelector(".menu-ampliar");
  var posicion = 0;
  var completo = false;
  var ignorarAtras = false;
  var CURVA = "cubic-bezier(0.22, 1, 0.36, 1)";

  function cargar() {
    if (!marco.getAttribute("src")) marco.src = MENU;
  }

  function ponerCompleto(si) {
    completo = si;
    ventana.classList.toggle("es-completa", si);
    ampliar.setAttribute("aria-label", si ? "Salir de pantalla completa" : "Pantalla completa");
    ampliar.innerHTML = si ? REDUCIR : AMPLIAR;
  }

  function bloquear() {
    posicion = window.scrollY;
    if (esCelu.matches) document.body.style.top = "-" + posicion + "px";
    raiz.classList.add("menu-abierto");
  }
  function desbloquear() {
    if (!raiz.classList.contains("menu-abierto")) return;
    raiz.classList.remove("menu-abierto");
    document.body.style.top = "";
    window.scrollTo({ top: posicion, behavior: "instant" });
  }

  function mover(y, listo) {
    if (sinMovimiento.matches) {
      ventana.style.transform = "translateY(" + y + "px)";
      listo();
      return;
    }
    var hecho = false;
    function fin() {
      if (hecho) return;
      hecho = true;
      ventana.style.transition = "";
      listo();
    }
    ventana.style.transition = "transform 260ms " + CURVA;
    ventana.style.transform = "translateY(" + y + "px)";
    ventana.addEventListener("transitionend", fin, { once: true });
    setTimeout(fin, 340);
  }

  function medidas() {
    var alto = window.innerHeight;
    var prueba = document.createElement("div");
    prueba.style.cssText = "position:fixed;visibility:hidden;height:65svh;width:1px";
    document.body.appendChild(prueba);
    var medio = prueba.offsetHeight || alto * 0.65;
    prueba.remove();
    return { alto: alto, offsetMedio: Math.max(0, alto - medio) };
  }

  function enReposo() {
    ventana.classList.remove("es-alta");
    ventana.style.transform = "";
    ventana.style.transition = "";
  }

  function limpiar() {
    enReposo();
    desbloquear();
    if (!ignorarAtras && history.state && history.state.menuAme) {
      ignorarAtras = true;
      history.back();
    }
  }
  function terminarCierre() {
    if (ventana.open) ventana.close();
    limpiar();
  }
  function cerrar() {
    if (!ventana.open) return;
    if (esCelu.matches && !sinMovimiento.matches) {
      mover(ventana.getBoundingClientRect().height + 24, terminarCierre);
    } else {
      terminarCierre();
    }
  }

  function irA(objetivo, desde) {
    var m = medidas();
    if (objetivo === "cerrada") {
      mover(m.alto, terminarCierre);
    } else if (objetivo === "completa") {
      ventana.classList.add("es-alta");
      ventana.style.transform = "translateY(" + (desde === undefined ? m.offsetMedio : desde) + "px)";
      void ventana.offsetHeight;
      mover(0, function () { ponerCompleto(true); enReposo(); });
    } else {
      ventana.classList.add("es-alta");
      ventana.classList.remove("es-completa");
      ventana.style.transform = "translateY(" + (desde === undefined ? 0 : desde) + "px)";
      void ventana.offsetHeight;
      mover(m.offsetMedio, function () { ponerCompleto(false); enReposo(); });
    }
  }

  // Va a una sección de la carta, o la deja para cuando termine de cargar
  var destino = "";
  function irASeccion() {
    var doc = marco.contentDocument, seccion = destino && doc && doc.getElementById(destino);
    if (!seccion) return;
    seccion.scrollIntoView({ block: "start", behavior: "instant" });
    destino = "";
  }

  function abrir(seccion) {
    if (ventana.open) return;
    destino = seccion;
    cargar();
    enReposo();
    ponerCompleto(false);
    if (!(history.state && history.state.menuAme)) history.pushState({ menuAme: true }, "");
    bloquear();
    ventana.showModal();
    irASeccion();
    ventana.focus({ preventScroll: true }); // sin anillo de foco en el botón de ampliar al abrir con el dedo
  }

  document.addEventListener("click", function (evento) {
    var boton = evento.target.closest("[data-menu-abrir]");
    if (!boton) return;
    evento.preventDefault();
    abrir(boton.dataset.menuAbrir);
  });
  ventana.querySelector(".menu-cerrar").addEventListener("click", cerrar);
  ampliar.addEventListener("click", function () {
    if (esCelu.matches) irA(completo ? "media" : "completa");
    else ponerCompleto(!completo);
  });
  ventana.addEventListener("click", function (evento) {
    if (evento.target === ventana) cerrar();
  });
  ventana.addEventListener("cancel", function (evento) {
    evento.preventDefault();
    cerrar();
  });
  ventana.addEventListener("close", limpiar);
  window.addEventListener("popstate", function () {
    if (ignorarAtras) {
      ignorarAtras = false;
      return;
    }
    if (ventana.open) cerrar();
  });

  // Arrastre: solo en celular y solo desde la barra de arriba
  var arrastre = null;
  barra.addEventListener("pointerdown", function (e) {
    if (!esCelu.matches || e.target.closest("button") || (e.pointerType === "mouse" && e.button !== 0)) return;
    var m = medidas();
    var base = completo ? 0 : m.offsetMedio;
    ventana.classList.add("es-alta");
    ventana.style.transition = "";
    ventana.style.transform = "translateY(" + base + "px)";
    arrastre = { id: e.pointerId, inicio: e.clientY, base: base, y: base, t: e.timeStamp, v: 0 };
    try { barra.setPointerCapture(e.pointerId); } catch (err) { /* sigue al dedo mientras esté sobre la barra */ }
  });
  barra.addEventListener("pointermove", function (e) {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    var y = Math.max(0, arrastre.base + e.clientY - arrastre.inicio);
    var dt = e.timeStamp - arrastre.t;
    if (dt > 0) arrastre.v = (y - arrastre.y) / dt;
    arrastre.y = y;
    arrastre.t = e.timeStamp;
    ventana.style.transform = "translateY(" + y + "px)";
  });
  function soltar(e) {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    var y = arrastre.y, dy = y - arrastre.base, v = arrastre.v;
    arrastre = null;
    var arriba = dy < -48 || v < -0.45;
    var abajo = dy > 64 || v > 0.45;
    if (completo) irA(abajo ? "media" : "completa", y);
    else if (arriba) irA("completa", y);
    else if (abajo) irA("cerrada");
    else irA("media", y);
  }
  barra.addEventListener("pointerup", soltar);
  barra.addEventListener("pointercancel", soltar);

  marco.addEventListener("load", function () {
    try {
      var doc = marco.contentDocument;
      // Escape también con el foco dentro del menú
      doc.addEventListener("keydown", function (e) {
        if (e.key === "Escape") cerrar();
      });
      // Las categorías son anclas: se resuelven dentro del menú, sin sumar pasos al historial
      doc.addEventListener("click", function (e) {
        var enlace = e.target.closest('a[href^="#"]');
        var lugar = enlace && doc.getElementById(enlace.getAttribute("href").slice(1));
        if (!lugar) return;
        e.preventDefault();
        lugar.scrollIntoView({ block: "start" });
      });
      irASeccion();
    } catch (err) { /* otro origen: el menú funciona igual */ }
  });

  // Al bajar más de 200 px, en celular y tablet queda solo el círculo. En compu la pastilla "Menú" sigue entera
  var esCompu = window.matchMedia("(min-width: 1024px)");
  var eraChico;
  function achicar() {
    if (raiz.classList.contains("menu-abierto")) return;
    var esChico = !esCompu.matches && window.scrollY > 200;
    if (esChico === eraChico) return;
    if (eraChico !== undefined) flotante.classList.add("se-movio");
    flotante.classList.toggle("es-chico", esChico);
    eraChico = esChico;
  }
  achicar();
  if (esCompu.addEventListener) esCompu.addEventListener("change", achicar);
  window.addEventListener("scroll", achicar, { passive: true });

  // Cada 15 segundos la taza se sacude, para recordar que el menú está ahí.
  // No lo hace con el menú abierto ni con la pestaña oculta; con movimiento reducido, el CSS no anima nada
  setInterval(function () {
    if (document.hidden || raiz.classList.contains("menu-abierto")) return;
    flotante.classList.remove("llama");
    void flotante.offsetWidth; // reinicia la animación
    flotante.classList.add("llama");
  }, 15000);
  flotante.addEventListener("animationend", function (e) {
    if (e.animationName === "taza-llama") flotante.classList.remove("llama");
  });

  // Se precarga cuando la página está tranquila, para que aparezca al instante
  function precargar() {
    setTimeout(function () {
      if ("requestIdleCallback" in window) window.requestIdleCallback(cargar, { timeout: 3000 });
      else cargar();
    }, 2500);
  }
  if (document.readyState === "complete") precargar();
  else window.addEventListener("load", precargar, { once: true });
})();

