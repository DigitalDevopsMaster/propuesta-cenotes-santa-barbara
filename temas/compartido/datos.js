/* ============================================================
   FUENTE ÚNICA DE DATOS
   Cada precio, teléfono u horario que aparece en la página sale
   de aquí. Si cambia un valor, cambia en todos los lugares.
   En el sitio final esto vive en la base de datos y se edita
   desde el admin.

   Regla: cualquier dato sin confirmar lleva `pendiente: true`.
   El sitio lista los pendientes y no se publica en el dominio
   final mientras exista alguno.
   ============================================================ */
window.DATOS = {
  negocio: {
    nombre: "Cenotes Santa Bárbara",
    descriptor: "Cenotes & Restaurant",
    ubicacion: "Homún, Yucatán, México"
  },

  contacto: {
    telefono:       { valor: "999 116 1512", enlace: "tel:+529991161512", fuente: "Sitio actual" },
    whatsappReserva:{ valor: null, pendiente: true, etiqueta: "Número de WhatsApp para reservas" },
    direccion:      { valor: "Calle 19 s/n, Homún, Yucatán, C.P. 97580", porConfirmar: true, etiqueta: "Dirección exacta" },
    mapaConsulta:   "Cenotes Santa Bárbara, Homún, Yucatán"
  },

  horario: {
    general:  { valor: null, pendiente: true, etiqueta: "Horario de apertura y cierre" },
    desayuno: { valor: "desde las 9:00", fuente: "Modalidades de visita 2026" }
  },

  redes: [
    { red: "Facebook",  url: "https://www.facebook.com/cenotessantabarbara" },
    { red: "Instagram", url: "https://www.instagram.com/cenotesantabarbara" },
    { red: "YouTube",   url: "https://www.youtube.com/@cenotesantabarbara" },
    { red: "TikTok",    url: "https://www.tiktok.com/@cenotes.santabarbara" }
  ],

  /* Tarifas 2026 (MXN, IVA incluido).
     Fuente: "Tarifa con transporte 2026" del sitio actual.
     Niño: de 4 a 10 años. */
  tarifas: {
    "p1-taquilla-adulto":   { paquete: "p1", visitante: "Adulto",          transporte: false, precio: null, pendiente: true, etiqueta: "Precio en taquilla · Paquete 1 adulto" },
    "p1-taquilla-nino":     { paquete: "p1", visitante: "Niño (4 a 10)",   transporte: false, precio: null, pendiente: true, etiqueta: "Precio en taquilla · Paquete 1 niño" },
    "p2-taquilla-adulto":   { paquete: "p2", visitante: "Adulto",          transporte: false, precio: null, pendiente: true, etiqueta: "Precio en taquilla · Paquete 2 adulto" },
    "p2-taquilla-nino":     { paquete: "p2", visitante: "Niño (4 a 10)",   transporte: false, precio: null, pendiente: true, etiqueta: "Precio en taquilla · Paquete 2 niño" },
    "p1-transporte-adulto": { paquete: "p1", visitante: "Adulto",          transporte: true,  precio: 1310 },
    "p1-transporte-nino":   { paquete: "p1", visitante: "Niño (4 a 10)",   transporte: true,  precio: 1160 },
    "p2-transporte-adulto": { paquete: "p2", visitante: "Adulto",          transporte: true,  precio: 1450 },
    "p2-transporte-nino":   { paquete: "p2", visitante: "Niño (4 a 10)",   transporte: true,  precio: 1300 }
  },
  condicionesTransporte: "Transporte redondo Mérida – Santa Bárbara – Mérida. Mínimo 6 personas.",

  paquetes: {
    p1: { nombre: "Paquete 1", titulo: "Experiencia en cenotes" },
    p2: { nombre: "Paquete 2", titulo: "Cenotes + comida yucateca" }
  },

  /* Pendientes que no son datos de texto (recursos gráficos, cuentas) */
  pendientesExtra: [
    { etiqueta: "Logo oficial en SVG (el actual se extrajo del manual)", responsable: "Diseñador" },
    { etiqueta: "PNG transparentes de Toh en alta calidad", responsable: "Diseñador" },
    { etiqueta: "Pictogramas oficiales en SVG", responsable: "Diseñador" },
    { etiqueta: "Fotografías en alta resolución", responsable: "Cliente" },
    { etiqueta: "Reseñas reales de visitantes", responsable: "Cliente" },
    { etiqueta: "Dominio final", responsable: "Cliente" },
    { etiqueta: "Cuenta de Google del cliente (Analytics y Search Console)", responsable: "Cliente" },
    { etiqueta: "Traducción al inglés revisada", responsable: "DigitalDevops" }
  ]
};
