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

  let rumbo = 0;
  /* Llamar en cada cuadro. direccion: vector de movimiento (o null), enAire: bool */
  function actualizar(t, dt, direccion, enAire, animar) {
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
    for (const { ala, lado } of alas) ala.rotation.z = (enAire && animar ? 0.9 + Math.sin(t * 28) * 0.6 : 0.12) * lado;
    cabeza.rotation.x = caminando ? Math.sin(f * 2) * 0.05 : 0;
  }
  return { grupo: g, actualizar, rumbo: () => rumbo };
}
