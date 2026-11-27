/* ============================================================
   VERIFICADOR DE CONTRASTE (WCAG 2.2)
   Lee los colores YA calculados por el navegador (incluye los
   color-mix derivados) y mide cada combinación texto/fondo que
   usa el sitio. Uso: abrir cualquier tema con ?verificar=1
   Si el diseñador cambia un color de marca y algo baja del
   mínimo, aparece marcado como FALLA.
   ============================================================ */
(function () {
  "use strict";
  if (!/[?&]verificar=1/.test(location.search)) return;

  // [texto, fondo, mínimo, descripción]  4.5 = texto normal, 3 = texto grande o elementos de interfaz
  var PARES = [
    ["--color-texto", "--color-fondo", 4.5, "Texto sobre fondo"],
    ["--color-texto-suave", "--color-fondo", 4.5, "Texto suave sobre fondo"],
    ["--color-texto", "--color-fondo-alterno", 4.5, "Texto sobre fondo alterno"],
    ["--color-texto-suave", "--color-fondo-alterno", 4.5, "Texto suave sobre fondo alterno"],
    ["--color-texto", "--color-superficie", 4.5, "Texto sobre superficie"],
    ["--color-texto-suave", "--color-superficie", 4.5, "Texto suave sobre superficie"],
    ["--color-texto", "--color-superficie-alta", 4.5, "Texto sobre superficie alta"],
    ["--color-acento", "--color-fondo", 4.5, "Acento sobre fondo"],
    ["--color-acento", "--color-fondo-alterno", 4.5, "Acento sobre fondo alterno"],
    ["--color-acento", "--color-superficie", 3, "Acento (íconos) sobre superficie"],
    ["--color-acento-calido", "--color-fondo", 4.5, "Acento cálido sobre fondo"],
    ["--color-acento-calido", "--color-fondo-alterno", 4.5, "Acento cálido sobre fondo alterno"],
    ["--color-enlace", "--color-fondo", 4.5, "Enlace sobre fondo"],
    ["--color-cta-texto", "--color-cta-fondo", 4.5, "Texto del botón Reservar"],
    ["--color-cta-fondo", "--color-fondo", 3, "Botón Reservar contra el fondo"],
    ["--color-agua-texto", "--color-agua", 4.5, "Texto sobre banda de agua"],
    ["--color-madera-texto", "--color-madera", 4.5, "Texto sobre madera"],
    ["--color-madera-texto", "--color-madera-oscura", 4.5, "Texto sobre madera oscura"],
    ["--color-foco", "--color-fondo", 3, "Indicador de foco"]
  ];

  var sonda = document.createElement("span");
  document.body.appendChild(sonda);
  function rgb(variable) {
    sonda.style.color = "var(" + variable + ")";
    var c = getComputedStyle(sonda).color;
    var n = c.match(/[\d.]+/g).map(Number);
    if (c.indexOf("color(srgb") === 0) return [n[0] * 255, n[1] * 255, n[2] * 255];
    return n.slice(0, 3);
  }
  function lum(c) {
    var v = c.map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

  var filas = PARES.map(function (p) {
    var r = ratio(rgb(p[0]), rgb(p[1]));
    return { par: p[3], valor: r.toFixed(2), minimo: p[2], ok: r >= p[2] };
  });
  sonda.remove();
  var fallas = filas.filter(function (f) { return !f.ok; }).length;
  var salida = document.createElement("pre");
  salida.id = "resultado-contraste";
  salida.setAttribute("data-fallas", fallas);
  salida.textContent = "CONTRASTE · modo " + document.documentElement.dataset.modo + " · fallas: " + fallas + "\n" +
    filas.map(function (f) { return (f.ok ? "OK    " : "FALLA ") + f.valor.padStart(6) + " (mín " + f.minimo + ")  " + f.par; }).join("\n");
  salida.style.cssText = "position:fixed;inset:auto 1rem 1rem auto;z-index:999;max-height:80vh;overflow:auto;padding:1rem;font:12px/1.5 monospace;background:var(--color-fondo);color:var(--color-texto);border:2px solid var(--color-borde);border-radius:8px";
  document.body.appendChild(salida);
  if (window.console) console.table(filas);
})();
