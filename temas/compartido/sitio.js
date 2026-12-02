/* ============================================================
   COMPORTAMIENTO COMPARTIDO DE LAS MAQUETAS
   - Íconos (sprite en línea)
   - Modos: oscuro · claro · alto contraste, y tamaño de texto
   - Llenado de datos desde la fuente única (datos.js)
   - Botones de reserva por WhatsApp
   - Registro y panel de pendientes
   ============================================================ */
(function () {
  "use strict";
  var D = window.DATOS;
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var guardar = function (k, v) { try { localStorage.setItem("sb." + k, v); } catch (e) {} };

  /* ---------- Íconos ---------- */
  var I = {
    ola: '<path d="M2 9c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/><path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/>',
    bici: '<circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5 9 9h6l3.5 7.5M9 9 7.5 6H6m6 10.5L15 9m-1-3h2.5"/>',
    bus: '<rect x="4" y="3" width="16" height="15" rx="2"/><path d="M4 11h16M7 21v-3m10 3v-3"/><circle cx="8" cy="15" r=".5"/><circle cx="16" cy="15" r=".5"/>',
    elevador: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="m9 8 3-3 3 3m-6 8 3 3 3-3"/>',
    accesible: '<circle cx="12" cy="4" r="2"/><path d="M12 7v6h5l2 5"/><path d="M9.5 10.5a6 6 0 1 0 6.9 8"/>',
    familia: '<circle cx="7" cy="5" r="2.5"/><circle cx="17" cy="5" r="2.5"/><circle cx="12" cy="11" r="1.8"/><path d="M4 21v-8a3 3 0 0 1 6 0v8m4 0v-8a3 3 0 0 1 6 0v8M10 21v-4a2 2 0 0 1 4 0v4"/>',
    comida: '<path d="M4 3v8a3 3 0 0 0 6 0V3M7 3v18m9-18c-2 2-2.5 5-2.5 8h3V21"/>',
    regadera: '<path d="M4 21V8a5 5 0 0 1 10 0"/><path d="M10 8h8"/><path d="M12 12v1m3-1v2m3-2v1m-6 3v1m3-1v2m3-2v1"/>',
    wifi: '<path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0m-10.5 3.5a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1"/>',
    estacionamiento: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>',
    salvavidas: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="m5.6 5.6 3.6 3.6m5.6 5.6 3.6 3.6m0-12.8-3.6 3.6m-5.6 5.6-3.6 3.6"/>',
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    telefono: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    whatsapp: '<path d="M3 21l1.6-4.7A9 9 0 1 1 8 19.6z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2.2-1-1 1a4.5 4.5 0 0 1-2.7-2.7l1-1-1-2.2z"/>',
    estrella: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    prohibido: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    flecha: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    hoja: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19 13 11"/>',
    tienda: '<path d="M3 9h18l-1.5-5h-15zM5 9v11h14V9M9 20v-6h6v6"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    luna: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5z"/>',
    contraste: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/>',
    globo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18"/>',
    profundidad: '<path d="M12 3v18m-4-4 4 4 4-4"/><path d="M4 6h16"/>',
    ojo: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    cueva: '<path d="M2 20h20M4 20c0-8 3.5-14 8-14s8 6 8 14"/><path d="M9 20c0-3 1.3-5 3-5s3 2 3 5"/>',
    mirador: '<circle cx="7" cy="15" r="4"/><circle cx="17" cy="15" r="4"/><path d="M11 15h2M5 11l2-7h3l1 7m2 0 1-7h3l2 7"/>',
    juegos: '<path d="M12 3c-3 4-5 6.5-5 9a5 5 0 0 0 10 0c0-2.5-2-5-5-9z"/><path d="M3 21h18"/>',
    escuela: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6"/>',
    empresa: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 13h18"/>',
    cafe: '<path d="M4 8h12v6a5 5 0 0 1-10 0z"/><path d="M16 9h2a2.5 2.5 0 0 1 0 5h-2M8 2v3m4-3v3"/>',
    texto: '<path d="M4 18 9 6l5 12M5.8 14h6.4M15 18l3-7 3 7m-5.2-2h4.4"/>',
    corazon: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
    camara: '<path d="M4 7h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="3.5"/>'
  };
  var sprite = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">';
  Object.keys(I).forEach(function (k) { sprite += '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + I[k] + "</symbol>"; });
  document.body.insertAdjacentHTML("afterbegin", sprite + "</svg>");

  /* ---------- Aviso emergente ---------- */
  var aviso = document.createElement("div");
  aviso.className = "aviso"; aviso.setAttribute("role", "status"); aviso.setAttribute("aria-live", "polite"); aviso.hidden = true;
  document.body.appendChild(aviso);
  var tAviso;
  function avisar(msg) { aviso.textContent = msg; aviso.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(function () { aviso.hidden = true; }, 3800); }

  /* ---------- Modos y tamaño de texto ---------- */
  var raiz = document.documentElement;
  function marcar(accion, valor) {
    $$('[data-accion="' + accion + '"]').forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.valor === valor)); });
  }
  function ponerModo(m) { raiz.dataset.modo = m; guardar("modo", m); marcar("modo", m); }
  function ponerTexto(t) { raiz.dataset.texto = t; guardar("texto", t); marcar("texto", t); }
  marcar("modo", raiz.dataset.modo || "oscuro");
  marcar("texto", raiz.dataset.texto || "normal");
  marcar("idioma", "es");
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-accion]");
    if (!b) return;
    var a = b.dataset.accion, v = b.dataset.valor;
    if (a === "modo") { ponerModo(v); avisar(v === "contraste" ? "Modo alto contraste activado" : v === "claro" ? "Modo claro activado" : "Modo oscuro activado"); }
    if (a === "texto") { ponerTexto(v); }
    if (a === "idioma" && v !== "es") { e.preventDefault(); avisar("La versión en inglés estará disponible en el sitio final."); }
    if (a === "pendientes") { abrirPendientes(); }
  });

  /* ---------- Datos desde la fuente única ---------- */
  function obtener(ruta) { return ruta.split(".").reduce(function (o, k) { return o ? o[k] : undefined; }, D); }
  function chip(txt) { return '<span class="pendiente">' + txt + "</span>"; }
  var fmt = new Intl.NumberFormat("es-MX");

  $$("[data-precio]").forEach(function (el) {
    var t = D.tarifas[el.dataset.precio];
    if (!t) return;
    el.innerHTML = t.pendiente || t.precio == null ? chip("Precio por confirmar") : "$" + fmt.format(t.precio) + '<span class="moneda"> MXN</span>';
  });
  $$("[data-dato]").forEach(function (el) {
    var d = obtener(el.dataset.dato);
    if (d == null) return;
    var v = typeof d === "object" ? d.valor : d;
    el.innerHTML = v == null ? chip(d.etiqueta || "Dato pendiente") : v;
  });
  $$("[data-dato-enlace]").forEach(function (el) {
    var d = obtener(el.dataset.datoEnlace);
    if (d && d.enlace) el.href = d.enlace;
  });
  $$("[data-mapa]").forEach(function (el) {
    el.src = "https://maps.google.com/maps?q=" + encodeURIComponent(D.contacto.mapaConsulta) + "&z=14&output=embed";
  });

  /* ---------- Reservar por WhatsApp ---------- */
  var wa = D.contacto.whatsappReserva;
  $$("[data-reservar]").forEach(function (el) {
    var p = D.paquetes[el.dataset.reservar];
    var texto = "Hola, me gustaría información para visitar Cenotes Santa Bárbara" + (p ? " con el " + p.nombre + " (" + p.titulo + ")" : "") + ".";
    if (wa.valor) { el.href = "https://wa.me/" + wa.valor + "?text=" + encodeURIComponent(texto); el.target = "_blank"; el.rel = "noopener"; }
    else {
      el.href = "#";
      el.addEventListener("click", function (e) { e.preventDefault(); avisar("Pendiente: número de WhatsApp de atención. Mensaje que se enviará: “" + texto + "”"); });
    }
  });

  /* ---------- Pendientes ---------- */
  function listaPendientes() {
    var l = [];
    var visitar = function (o, ruta) {
      if (!o || typeof o !== "object") return;
      if (o.pendiente) l.push({ etiqueta: o.etiqueta || ruta, tipo: "Dato" });
      else if (o.porConfirmar) l.push({ etiqueta: (o.etiqueta || ruta) + " (por confirmar)", tipo: "Confirmar" });
      Object.keys(o).forEach(function (k) { if (k !== "pendientesExtra") visitar(o[k], ruta ? ruta + "." + k : k); });
    };
    visitar(D, "");
    D.pendientesExtra.forEach(function (p) { l.push({ etiqueta: p.etiqueta, tipo: p.responsable }); });
    if ($$(".foto-pendiente").length) l.push({ etiqueta: $$(".foto-pendiente").length + " fotografías provisionales en esta página", tipo: "Cliente" });
    return l;
  }
  var panel = document.createElement("div");
  panel.className = "panel-pendientes"; panel.hidden = true;
  panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "true"); panel.setAttribute("aria-labelledby", "titulo-pendientes");
  document.body.appendChild(panel);
  function abrirPendientes() {
    var l = listaPendientes();
    panel.innerHTML = '<div class="panel-pendientes__caja"><h2 id="titulo-pendientes">Pendientes por reemplazar</h2>' +
      "<p>Datos y recursos provisionales en esta maqueta. El sitio final no se publica en el dominio definitivo mientras quede alguno.</p><ul>" +
      l.map(function (p) { return "<li><span>" + p.tipo + "</span><span>" + p.etiqueta + "</span></li>"; }).join("") +
      '</ul><button type="button" class="boton boton--cta" data-cerrar>Cerrar</button></div>';
    panel.hidden = false;
    panel.querySelector("[data-cerrar]").focus();
  }
  panel.addEventListener("click", function (e) { if (e.target === panel || e.target.closest("[data-cerrar]")) panel.hidden = true; });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") panel.hidden = true; });
  $$("[data-conteo-pendientes]").forEach(function (el) { el.textContent = listaPendientes().length; });

  /* ---------- Año ---------- */
  $$("[data-anio]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
