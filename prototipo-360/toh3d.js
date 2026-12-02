/* ============================================================
   Toh 3D low poly (procedural)
   Colores tomados de la ilustración oficial de Toh (personaje),
   centralizados aquí para cambiarlos en un solo lugar.
   ============================================================ */
export const COLORES_TOH = {
  cuerpo: 0xf2c21b,      // amarillo del pecho
  cabeza: 0x8f9b2c,      // oliva de la cabeza
  anillo: 0x3ec1c9,      // turquesa alrededor de los ojos
  ojo: 0xffffff,
  pupila: 0x14202a,
  pico: 0x5e6366,
  ala: 0xf07a1e,         // naranja de las alas
  puntaAla: 0x1f9aa8,    // turquesa de las puntas y la cola
  patas: 0x55585c,
  visor: 0x1f9aa8,       // marco del visor de snorkel
  vidrio: 0xbfe9f0,
  tubo: 0xcb7137,        // naranja Toh
};

export function crearToh3D(THREE) {
  const mat = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  const g = new THREE.Group();          // raíz: se mueve por el mundo
  const cuerpo = new THREE.Group();     // gira hacia donde camina y se contonea
  g.add(cuerpo);

  const malla = (geo, color, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m;
  };
  // Cuerpo y cabeza
  const torso = malla(new THREE.IcosahedronGeometry(0.36, 1), COLORES_TOH.cuerpo, 0, 0.47, 0, 1, 1.12, 0.95);
  const cabeza = new THREE.Group(); cabeza.position.set(0, 0.92, 0.02);
  cabeza.add(malla(new THREE.IcosahedronGeometry(0.3, 1), COLORES_TOH.cabeza, 0, 0, 0, 1, 0.95, 0.95));
  cabeza.add(malla(new THREE.IcosahedronGeometry(0.22, 1), COLORES_TOH.cuerpo, 0, -0.1, 0.12, 1.1, 0.8, 0.9));   // mejillas
  for (const lado of [-1, 1]) {
    const ojo = new THREE.Group(); ojo.position.set(0.13 * lado, 0.04, 0.22); ojo.rotation.y = 0.35 * lado;
    ojo.add(malla(new THREE.TorusGeometry(0.075, 0.025, 5, 10), COLORES_TOH.anillo, 0, 0, 0));
    ojo.add(malla(new THREE.IcosahedronGeometry(0.07, 1), COLORES_TOH.ojo, 0, 0, 0.005, 1, 1, 0.6));
    ojo.add(malla(new THREE.IcosahedronGeometry(0.038, 0), COLORES_TOH.pupila, 0, -0.005, 0.045));
    cabeza.add(ojo);
  }
  const pico = malla(new THREE.ConeGeometry(0.09, 0.22, 5), COLORES_TOH.pico, 0, -0.07, 0.31);
  pico.rotation.x = Math.PI / 2 + 0.35; cabeza.add(pico);
  // Alas
  const alas = [];
  for (const lado of [-1, 1]) {
    const ala = new THREE.Group(); ala.position.set(0.33 * lado, 0.58, -0.02);
    ala.add(malla(new THREE.IcosahedronGeometry(0.2, 0), COLORES_TOH.ala, 0, -0.06, 0, 0.45, 1.15, 0.9));
    ala.add(malla(new THREE.IcosahedronGeometry(0.12, 0), COLORES_TOH.puntaAla, 0.02 * lado, -0.27, -0.04, 0.45, 1.1, 0.8));
    ala.rotation.z = 0.12 * lado; cuerpo.add(ala); alas.push({ ala, lado });
  }
  // Cola
  const cola = malla(new THREE.ConeGeometry(0.12, 0.38, 4), COLORES_TOH.puntaAla, 0, 0.22, -0.34);
  cola.rotation.x = -2.2; cuerpo.add(cola);
  // Patas
  const patas = [];
  for (const lado of [-1, 1]) {
    const pata = new THREE.Group(); pata.position.set(0.13 * lado, 0.1, 0.04);
    pata.add(malla(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 5), COLORES_TOH.patas, 0, 0, 0));
    pata.add(malla(new THREE.ConeGeometry(0.07, 0.16, 4), COLORES_TOH.patas, 0, -0.07, 0.06, 1, 1, 0.6));
    pata.children[1].rotation.x = Math.PI / 2;
    cuerpo.add(pata); patas.push({ pata, lado });
  }
  cuerpo.add(torso, cabeza);
  // Snorkel: visor sobre los ojos y tubo al costado (solo bajo el agua)
  const snorkel = new THREE.Group(); snorkel.visible = false;
  const marco = malla(new THREE.TorusGeometry(0.2, 0.035, 5, 14), COLORES_TOH.visor, 0, 0.04, 0.24, 1.25, 0.75, 1);
  const vidrio = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14), new THREE.MeshLambertMaterial({ color: COLORES_TOH.vidrio, transparent: true, opacity: 0.35 }));
  vidrio.position.set(0, 0.04, 0.245); vidrio.scale.set(1.25, 0.75, 1);
  const correa = malla(new THREE.TorusGeometry(0.305, 0.02, 4, 18), COLORES_TOH.visor, 0, 0.04, 0, 1, 0.85, 1); correa.rotation.x = Math.PI / 2;
  const tubo = malla(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), COLORES_TOH.tubo, 0.3, 0.22, 0.05);
  const boquilla = malla(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 6), COLORES_TOH.tubo, 0.22, -0.06, 0.18); boquilla.rotation.x = Math.PI / 2;
  snorkel.add(marco, vidrio, correa, tubo, boquilla); cabeza.add(snorkel);

  let rumbo = 0;
  /* Llamar en cada cuadro. direccion: vector de movimiento (o null), enAire: bool */
  function actualizar(t, dt, direccion, enAire, animar, nadando = false) {
    if (direccion && direccion.lengthSq() > 1e-6) {
      const objetivo = Math.atan2(direccion.x, direccion.z);
      let d = objetivo - rumbo; d = Math.atan2(Math.sin(d), Math.cos(d));
      rumbo += d * Math.min(1, dt * 10);
    }
    cuerpo.rotation.y = rumbo;
    const caminando = !!direccion && direccion.lengthSq() > 1e-6 && animar;
    const f = t * 11;
    cuerpo.position.y = caminando && !enAire ? Math.abs(Math.sin(f)) * 0.06 : 0;
    cuerpo.rotation.z = caminando && !enAire ? Math.sin(f) * 0.12 : 0;   // contoneo
    for (const { pata, lado } of patas) pata.rotation.x = caminando && !enAire ? Math.sin(f + (lado > 0 ? 0 : Math.PI)) * 0.6 : 0;
    if (nadando) {   // nado: alas lentas como brazadas, cuerpo inclinado al avanzar
      for (const { ala, lado } of alas) ala.rotation.z = (animar ? 0.6 + Math.sin(t * 5) * 0.5 : 0.4) * lado;
      cuerpo.rotation.x = caminando ? 0.45 : Math.sin(t * 1.5) * 0.06;
      cuerpo.position.y = animar ? Math.sin(t * 2) * 0.05 : 0; cuerpo.rotation.z = 0;
      for (const { pata } of patas) pata.rotation.x = animar ? Math.sin(t * 6) * 0.4 : 0;
    } else {
      cuerpo.rotation.x = 0;
      for (const { ala, lado } of alas) ala.rotation.z = (enAire && animar ? 0.9 + Math.sin(t * 28) * 0.6 : 0.12) * lado;
    }
    cabeza.rotation.x = caminando ? Math.sin(f * 2) * 0.05 : 0;
  }
  return { grupo: g, actualizar, rumbo: () => rumbo, ponerSnorkel: (on) => { snorkel.visible = on; } };
}

/* ============================================================
   Toh v3 híbrido: forma low poly + texturas proyectadas desde los sprites
   (frente, lado y espalda). Ojos y pico salen dibujados de la ilustración.
   ============================================================ */
const PROYECCION = {
  base: 0.06,          // fracción inferior del sprite ocupada por la sombra del piso
  alto: 1.26,          // altura del modelo que corresponde al sprite completo (sin sombra)
  anchoFrente: 1.22, anchoLado: 1.04, anchoEspalda: 0.98, centroLado: 0.53,
};
export function crearTohHibrido(THREE) {
  const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo);
  const uniforms = {
    frente: { value: null }, lado: { value: null }, espalda: { value: null }, listo: { value: 0 },
    p: { value: new THREE.Vector4(PROYECCION.base, PROYECCION.alto, PROYECCION.centroLado, 0) },
    anchos: { value: new THREE.Vector3(PROYECCION.anchoFrente, PROYECCION.anchoLado, PROYECCION.anchoEspalda) },
    luz: { value: new THREE.Vector3(0.4, 0.85, 0.35).normalize() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexColors: true,
    vertexShader: `attribute vec3 aLocal; attribute vec3 aNorm; varying vec3 vL; varying vec3 vN; varying vec3 vW; varying vec3 vC;
      void main(){ vL = aLocal; vN = aNorm; vC = color; vW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D frente; uniform sampler2D lado; uniform sampler2D espalda; uniform float listo;
      uniform vec4 p; uniform vec3 anchos; uniform vec3 luz; varying vec3 vL; varying vec3 vN; varying vec3 vW; varying vec3 vC;
      vec4 leer(sampler2D t, float u, float v){ if (u < 0.0 || u > 1.0 || v < 0.0 || v > 1.0) return vec4(0.0); return texture2D(t, vec2(u, v)); }
      void main(){
        vec3 n = normalize(vN);
        float v = p.x + vL.y / p.y * (1.0 - p.x);
        vec4 cF = leer(frente, 0.5 + vL.x / anchos.x, v);
        vec4 cB = leer(espalda, 0.5 - vL.x / anchos.z, v);
        vec4 cS = leer(lado, p.z - vL.z / anchos.y, v);            /* el pico queda a la izquierda del sprite en ambos costados */
        vec3 w = pow(vec3(max(n.z, 0.0) + abs(n.y) * 0.35, max(-n.z, 0.0), abs(n.x)), vec3(3.0));
        w *= vec3(cF.a, cB.a, cS.a);
        float suma = w.x + w.y + w.z;
        vec3 col = suma > 0.02 && listo > 0.5 ? (cF.rgb * w.x + cB.rgb * w.y + cS.rgb * w.z) / suma : vC;
        float l = 0.62 + 0.45 * max(dot(normalize(vW), luz), 0.0);
        gl_FragColor = vec4(col * l, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  /* Pieza: geometría ya colocada en el espacio del cuerpo (o de su grupo animado) */
  function pieza(geo, color, mat = new THREE.Matrix4(), padre = cuerpo, enReposo = new THREE.Matrix4()) {
    geo = geo.toNonIndexed(); geo.applyMatrix4(mat); geo.computeVertexNormals();
    const n = geo.attributes.position.count, c = new THREE.Color(color), cols = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) cols.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    const local = geo.attributes.position.clone().applyMatrix4(enReposo), nor = geo.attributes.normal.clone();
    nor.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(enReposo));
    geo.setAttribute("aLocal", local); geo.setAttribute("aNorm", nor);
    const m = new THREE.Mesh(geo, material); padre.add(m); return m;
  }
  const M = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) =>
    new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  // Cuerpo, cabeza, pico y cola (estáticos respecto al cuerpo)
  pieza(new THREE.IcosahedronGeometry(0.37, 1), COLORES_TOH.cuerpo, M(0, 0.48, 0, 1, 1.12, 0.95));
  pieza(new THREE.IcosahedronGeometry(0.33, 1), COLORES_TOH.cabeza, M(0, 0.94, 0.02, 1, 0.95, 0.95));
  pieza(new THREE.ConeGeometry(0.13, 0.34, 6), COLORES_TOH.pico, M(0, 0.86, 0.36, 1.15, 1, 0.8, Math.PI / 2 + 0.45));   // pico grande y grueso
  pieza(new THREE.ConeGeometry(0.13, 0.4, 5), COLORES_TOH.puntaAla, M(0, 0.24, -0.36, 1.3, 1, 0.6, -2.2));
  // Alas: una pieza ovalada alargada cada una (animadas desde el hombro)
  const alas = [];
  for (const lado of [-1, 1]) {
    const pivote = new THREE.Group(); pivote.position.set(0.34 * lado, 0.68, -0.02); cuerpo.add(pivote);
    const enReposo = new THREE.Matrix4().makeTranslation(0.34 * lado, 0.68, -0.02);
    pieza(new THREE.IcosahedronGeometry(0.22, 1), COLORES_TOH.ala, M(0.02 * lado, -0.2, -0.02, 0.38, 1.45, 0.85, 0.15, 0, 0.12 * lado), pivote, enReposo);
    alas.push({ ala: pivote, lado });
  }
  // Patas: parte ancha al frente, tres garras adelante y una atrás
  const patas = [], gris = new THREE.MeshLambertMaterial({ color: COLORES_TOH.patas, flatShading: true });
  for (const lado of [-1, 1]) {
    const pata = new THREE.Group(); pata.position.set(0.13 * lado, 0.12, 0.03);
    const pierna = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.14, 6), gris); pierna.position.y = -0.0;
    const pie = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 4), gris); pie.rotation.x = -Math.PI / 2; pie.position.set(0, -0.08, 0.02);   // ancho al frente, punta atrás
    pata.add(pierna, pie);
    for (const a of [-0.45, 0, 0.45]) { const garra = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.1, 4), gris); garra.rotation.set(Math.PI / 2, 0, 0); garra.position.set(Math.sin(a) * 0.06, -0.09, 0.08 + Math.cos(a) * 0.03); garra.rotation.y = a; pata.add(garra); }
    const trasera = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.09, 4), gris); trasera.rotation.x = -Math.PI / 2; trasera.position.set(0, -0.09, -0.08); pata.add(trasera);
    cuerpo.add(pata); patas.push({ pata, lado });
  }
  // Snorkel (mismo diseño que la v2)
  const snorkel = new THREE.Group(); snorkel.visible = false;
  const lit = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o });
  const marco = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 5, 14), lit(COLORES_TOH.visor)); marco.position.set(0, 0.98, 0.27); marco.scale.set(1.25, 0.75, 1);
  const vidrio = new THREE.Mesh(new THREE.CircleGeometry(0.21, 14), lit(COLORES_TOH.vidrio, { transparent: true, opacity: 0.35 })); vidrio.position.set(0, 0.98, 0.275); vidrio.scale.set(1.25, 0.75, 1);
  const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), lit(COLORES_TOH.tubo)); tubo.position.set(0.32, 1.16, 0.06);
  snorkel.add(marco, vidrio, tubo); cuerpo.add(snorkel);

  let rumbo = 0;
  function actualizar(t, dt, direccion, enAire, animar, nadando = false) {
    if (direccion && direccion.lengthSq() > 1e-6) { let d = Math.atan2(direccion.x, direccion.z) - rumbo; d = Math.atan2(Math.sin(d), Math.cos(d)); rumbo += d * Math.min(1, dt * 10); }
    cuerpo.rotation.y = rumbo;
    const caminando = !!direccion && direccion.lengthSq() > 1e-6 && animar, f = t * 11;
    if (nadando) {
      cuerpo.rotation.x = caminando ? 0.45 : Math.sin(t * 1.5) * 0.06; cuerpo.position.y = animar ? Math.sin(t * 2) * 0.05 : 0; cuerpo.rotation.z = 0;
      for (const { ala, lado } of alas) ala.rotation.z = (animar ? 0.6 + Math.sin(t * 5) * 0.5 : 0.4) * lado;
      for (const { pata } of patas) pata.rotation.x = animar ? Math.sin(t * 6) * 0.4 : 0;
      return;
    }
    cuerpo.rotation.x = 0;
    cuerpo.position.y = caminando && !enAire ? Math.abs(Math.sin(f)) * 0.06 : 0;
    cuerpo.rotation.z = caminando && !enAire ? Math.sin(f) * 0.12 : 0;
    for (const { pata, lado } of patas) pata.rotation.x = caminando && !enAire ? Math.sin(f + (lado > 0 ? 0 : Math.PI)) * 0.6 : 0;
    for (const { ala, lado } of alas) ala.rotation.z = (enAire && animar ? 0.9 + Math.sin(t * 28) * 0.6 : 0.05) * lado;
  }
  return {
    grupo: g, actualizar, rumbo: () => rumbo, ponerSnorkel: (on) => { snorkel.visible = on; },
    ponerTexturas({ frente, lado, espalda }) { uniforms.frente.value = frente; uniforms.lado.value = lado; uniforms.espalda.value = espalda; uniforms.listo.value = frente && lado && espalda ? 1 : 0; },
  };
}
