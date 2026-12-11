/* ============================================================
   Cenote Xooch' (Santa Bárbara): modelo interpretado a partir de las fotos del sitio.
   Medidas a ojo, en metros. Agua en y = 0, selva en y = 13.
   - Bóveda cerrada con el ojo hacia un lado; árbol en la orilla del ojo con raíces hasta el agua.
   - Paredes verticales con franja clara en la línea del agua.
   - Entrada: escalera en zanja con vegetación que pasa por un arco de piedra (túnel corto),
     sigue por una escalera de madera dentro del cenote y llega a una plataforma en el agua.
   Toda la geometría es conocida: las colisiones son exactas. Texturas de roca recortadas de las
   fotos (carpeta local/xooch, no se publica); sin ellas se usan solo colores.
   ============================================================ */
const PALETA = {
  rocaOscura: 0x47443a, rocaClara: 0xb3a88e, banda: 0xd2c9ab, musgo: 0x6b7440, bajoAgua: 0x2c6a5c,
  fondo: 0x15574f, pasto: 0x557a34, pastoOscuro: 0x3f6428, tierra: 0x7a6a4c, rocaZanja: 0x8f8775,
  tronco: 0x6e5a44, raiz: 0xd6c7a3, hoja: 0x4f8a36, hojaClara: 0x7aa646, madera: 0x6b4a2f, cuerda: 0xe8e2cf,
  aguaClara: 0x2fc7b8, aguaHonda: 0x0b5a60, cieloAlto: 0x3f8fd6, cieloHorizonte: 0xd6ecf5,
};
export const AGUA_Y = 0;
const SUELO = 13;                                   // nivel de la selva
const OJO = { x: -1.5, z: -2.5 };                   // centro del ojo (no está al centro de la bóveda)
const ENTRADA = 0.6;                                // ángulo de la entrada (radianes)
const RW = 14;                                      // radio de la pared en la línea del agua
const DIR_E = { x: Math.cos(ENTRADA), z: Math.sin(ENTRADA) }, PERP_E = { x: -DIR_E.z, z: DIR_E.x };

/* Ruido determinista (mismo cenote siempre) */
function azar(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function ruido(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = azar(ix, iz), b = azar(ix + 1, iz), c = azar(ix, iz + 1), d = azar(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const ruidoAng = (th, k, s) => ruido(Math.cos(th) * k + s, Math.sin(th) * k + s * 1.7) * 2 - 1;   // periódico en θ
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const difAng = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/* Forma de la bóveda */
function radioPared(th) {
  const cercaEntrada = suave(0.15, 0.45, Math.abs(difAng(th, ENTRADA)));   // junto a la entrada la pared es regular
  return RW + cercaEntrada * (ruidoAng(th, 1.6, 1) * 1.1 + ruidoAng(th, 5, 3) * 0.35);
}
function radioOjo(th) { return 5.0 * (1 + ruidoAng(th, 1.2, 7) * 0.22 + ruidoAng(th, 4.5, 9) * 0.07); }
const bordeOjo = (th) => ({ x: OJO.x + Math.cos(th) * radioOjo(th), z: OJO.z + Math.sin(th) * radioOjo(th) });

/* Escalera de la entrada: una línea recta que baja desde la selva hasta la plataforma */
const ESC = { arriba: 34, boca: 16.9, tunel: 13.4, plataforma: 9.1 };   // distancias sobre el eje de la entrada
const alturaEsc = (a) => 3.2 + (a - 14.5) * 0.5;                          // 27°, peldaños de 25 cm
const ejeEntrada = (x, z) => ({ a: x * DIR_E.x + z * DIR_E.z, l: x * PERP_E.x + z * PERP_E.z });
const enEje = (a, l) => ({ x: DIR_E.x * a + PERP_E.x * l, z: DIR_E.z * a + PERP_E.z * l });

/* Selva: plana con ondulación suave; la zanja de la escalera baja hasta los peldaños */
function alturaSuelo(x, z) {
  let y = SUELO + (ruido(x * 0.18, z * 0.18) - 0.5) * 0.5;
  const { a, l } = ejeEntrada(x, z);
  if (a > ESC.boca - 0.4) {
    const fondo = Math.min(SUELO, alturaEsc(Math.min(a, ESC.arriba)) - 0.3);
    const t = suave(1.3, 3.2, Math.abs(l));                         // costados en talud
    y = fondo + (y - fondo) * t;
  }
  return y;
}

export function crearMapaXooch(THREE) {
  const grupo = new THREE.Group(), colision = new THREE.Group(); grupo.add(colision);
  const lit = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...extra });
  const cargador = new THREE.TextureLoader();
  const conTextura = (mat, url, repetir = 1) => cargador.load(url, (t) => {   // si falta la foto, quedan los colores
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(repetir, repetir);
    t.anisotropy = 8; mat.map = t; mat.needsUpdate = true;
  }, undefined, () => {});
  const c = new THREE.Color(), c2 = new THREE.Color();

  /* ---------- Bóveda + selva: una sola rejilla polar (columnas = ángulo, filas = de abajo del agua a la orilla de la selva) ---------- */
  const NT = 288;
  const filas = [];
  for (let k = 0; k <= 9; k++) filas.push({ tipo: "pared", y: -4 + k * (7.2 / 9) });           // pared: -4 a 3.2
  for (let k = 1; k <= 26; k++) filas.push({ tipo: "boveda", s: k / 26 });                      // bóveda hasta el ojo
  filas.push({ tipo: "labio" });                                                                 // canto del ojo
  const RADIOS = []; for (let r = 0.4; r < 40; r += r < 22 ? 0.5 : 1.5) RADIOS.push(r);           // selva hacia afuera
  for (const r of RADIOS) filas.push({ tipo: "selva", r });
  const NJ = filas.length;
  const pos = new Float32Array((NT + 1) * NJ * 3), col = new Float32Array((NT + 1) * NJ * 3), uv = new Float32Array((NT + 1) * NJ * 2);
  const tipoV = [];
  for (let j = 0; j < NJ; j++) {
    const f = filas[j];
    for (let i = 0; i <= NT; i++) {
      const th = (i / NT) * Math.PI * 2, dx = Math.cos(th), dz = Math.sin(th), rw = radioPared(th), bo = bordeOjo(th);
      let x, y, z, u, v;
      if (f.tipo === "pared") {
        const muesca = 0.9 * suave(-0.8, 0.2, f.y) * (1 - suave(1.2, 2.4, f.y));   // hueco en la línea del agua (franja clara)
        const r = rw + muesca + ruido(th * 9, f.y * 0.8) * 0.35;
        x = dx * r; z = dz * r; y = f.y; u = th * RW / 3; v = y / 3;
      } else if (f.tipo === "boveda") {
        const h = 1 - Math.cos(f.s * Math.PI / 2), vv = Math.sin(f.s * Math.PI / 2);
        const bx = dx * rw, bz = dz * rw;
        x = bx + (bo.x - bx) * h; z = bz + (bo.z - bz) * h; y = 3.2 + (SUELO - 0.9 - 3.2) * vv;
        const rugoso = (ruido(th * 14, f.s * 7) - 0.5) * 1.1 * Math.sin(f.s * Math.PI);     // roca irregular, sin mover el canto
        const rr = Math.hypot(x, z) || 1; x += (x / rr) * rugoso; z += (z / rr) * rugoso; y += rugoso * 0.5;
        u = th * RW / 3; v = (3.2 + f.s * 14) / 3;
      } else if (f.tipo === "labio") {
        x = bo.x; z = bo.z; y = SUELO; u = th * RW / 3; v = 19 / 3;
      } else {
        x = bo.x + dx * f.r; z = bo.z + dz * f.r; y = alturaSuelo(x, z); u = x / 3; v = z / 3;   /* hacia afuera desde el canto del ojo */
      }
      const k3 = (j * (NT + 1) + i) * 3;
      pos[k3] = x; pos[k3 + 1] = y; pos[k3 + 2] = z; uv[(j * (NT + 1) + i) * 2] = u; uv[(j * (NT + 1) + i) * 2 + 1] = v;
      /* colores: bajo el agua verdoso, franja clara con musgo, roca oscura que aclara cerca del ojo, selva verde */
      if (f.tipo === "pared" && y < -0.2) c.set(PALETA.bajoAgua);
      else if (f.tipo === "pared" && y < 1.8) c.set(PALETA.banda).lerp(c2.set(PALETA.musgo), ruido(th * 20, y) * 0.6);
      else if (f.tipo === "pared" || f.tipo === "boveda") {
        const luz = f.tipo === "boveda" ? Math.pow(f.s, 2.2) : 0;
        c.set(PALETA.rocaOscura).lerp(c2.set(PALETA.rocaClara), luz * 0.8);
        if (ruido(th * 11, y * 0.6) > 0.7) c.lerp(c2.set(PALETA.musgo), 0.45);
      } else if (f.tipo === "labio" || f.r < 1.2) c.set(PALETA.tierra);
      else {
        const { a, l } = ejeEntrada(x, z);
        if (a > ESC.boca - 0.4 && Math.abs(l) < 3.2 && y < SUELO - 0.6) c.set(PALETA.rocaZanja).lerp(c2.set(PALETA.musgo), ruido(x, z) * 0.5);
        else c.set(ruido(x * 0.5, z * 0.5) > 0.5 ? PALETA.pasto : PALETA.pastoOscuro);
      }
      col.set([c.r, c.g, c.b], k3);
      tipoV.push(f.tipo);
    }
  }
  /* Caras; se omiten las que tapan el túnel y la boca de la zanja */
  const idx = [];
  const enTunel = (x, y, z) => { const { a, l } = ejeEntrada(x, z); return a > 12.3 && a < 16.2 && Math.abs(l) < 1.3 && y > alturaEsc(a) - 0.5 && y < alturaEsc(a) + 3.3; };
  const enBoca = (x, z) => { const { a, l } = ejeEntrada(x, z); return a > 15.6 && a < 18.2 && Math.abs(l) < 1.5; };
  const P = (k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
  for (let j = 0; j < NJ - 1; j++) for (let i = 0; i < NT; i++) {
    const a = j * (NT + 1) + i, b = a + 1, d = a + NT + 1, e = d + 1;
    const cx = (pos[a * 3] + pos[e * 3]) / 2, cy = (pos[a * 3 + 1] + pos[e * 3 + 1]) / 2, cz = (pos[a * 3 + 2] + pos[e * 3 + 2]) / 2;
    if (filas[j].tipo !== "selva" && enTunel(cx, cy, cz)) continue;
    if (filas[j].tipo === "selva" && enBoca(cx, cz)) {
      const ys = [a, b, d, e].map((k) => P(k)[1]);
      if (Math.max(...ys) - Math.min(...ys) > 2) continue;   // la pendiente que taparía la boca del túnel
    }
    idx.push(a, d, b, b, d, e);
  }
  const geoB = new THREE.BufferGeometry();
  geoB.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geoB.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geoB.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geoB.setIndex(idx);
  const geoBN = geoB.toNonIndexed(); geoBN.computeVertexNormals();
  const matRoca = lit(0xffffff, { vertexColors: true, side: THREE.DoubleSide });
  conTextura(matRoca, "local/xooch/roca-boveda.jpg");
  const boveda = new THREE.Mesh(geoBN, matRoca); colision.add(boveda);

  /* ---------- Fondo del cenote: hondo al centro, poco profundo junto a la plataforma ---------- */
  const plat = enEje(7.6, 0);
  const geoF = new THREE.PlaneGeometry(36, 36, 72, 72); geoF.rotateX(-Math.PI / 2);
  const pf = geoF.attributes.position, cf = new Float32Array(pf.count * 3);
  for (let i = 0; i < pf.count; i++) {
    const x = pf.getX(i), z = pf.getZ(i), r = Math.hypot(x, z);
    const dPlat = Math.hypot(x - plat.x, z - plat.z);
    let y = -9 + (r / RW) * 5 + (ruido(x * 0.4, z * 0.4) - 0.5) * 1.2;
    y = Math.max(y, -1.1 - suave(2.5, 6, dPlat) * 8);     // repisa poco profunda junto a la plataforma
    pf.setY(i, Math.min(y, -0.9));
    c.set(PALETA.fondo).lerp(c2.set(PALETA.banda), suave(-3, -1, y) * 0.5); cf.set([c.r, c.g, c.b], i * 3);
  }
  geoF.setAttribute("color", new THREE.BufferAttribute(cf, 3));
  const fondo = new THREE.Mesh(geoF.toNonIndexed(), lit(0xffffff, { vertexColors: true })); fondo.geometry.computeVertexNormals();
  colision.add(fondo);

  /* ---------- Agua: turquesa, más clara bajo el ojo (mancha de sol), con ondas ---------- */
  const uAgua = { tiempo: { value: 0 }, ojo: { value: new THREE.Vector2(OJO.x + 1.2, OJO.z + 0.8) },
    clara: { value: new THREE.Color(PALETA.aguaClara) }, honda: { value: new THREE.Color(PALETA.aguaHonda) } };
  const agua = new THREE.Mesh(new THREE.CircleGeometry(17, 96), new THREE.ShaderMaterial({
    uniforms: uAgua, transparent: true, depthWrite: false,
    vertexShader: "varying vec3 vP; void main(){ vec4 m = modelMatrix * vec4(position,1.0); vP = m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }",
    fragmentShader: `uniform float tiempo; uniform vec2 ojo; uniform vec3 clara; uniform vec3 honda; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        float sol = 1.0 - smoothstep(3.0, 7.5, length(vP.xz - ojo));
        float onda = n(vP.xz * 1.3 + vec2(tiempo * 0.25, tiempo * 0.18)) * 0.6 + n(vP.xz * 3.1 - vec2(tiempo * 0.4, 0.0)) * 0.4;
        float borde = smoothstep(9.0, 14.5, length(vP.xz));
        vec3 col = mix(honda, clara, sol * 0.85 + 0.25) * (0.85 + 0.3 * onda);
        col = mix(col, honda * 0.6, borde * 0.6);
        col += vec3(1.0) * smoothstep(0.82, 0.98, onda) * (0.15 + 0.35 * sol);   /* destellos */
        gl_FragColor = vec4(col, 0.84);
      }`,
  }));
  agua.rotation.x = -Math.PI / 2; agua.position.y = AGUA_Y; agua.renderOrder = 2; grupo.add(agua);

  /* ---------- Haz de luz que entra por el ojo ---------- */
  const haz = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.4, SUELO, 32, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying float vY; void main(){ vY = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "varying float vY; void main(){ gl_FragColor = vec4(vec3(1.0, 0.97, 0.85) * (0.03 + 0.07 * vY), 1.0); }",
  }));
  haz.position.set(OJO.x + 0.6, SUELO / 2, OJO.z + 0.4); haz.rotation.z = 0.08; haz.renderOrder = 3; grupo.add(haz);

  /* ---------- Escaleras ---------- */
  const piedra = lit(0xa39a86), madera = lit(PALETA.madera);
  conTextura(piedra, "local/xooch/roca-banda.jpg", 0.5);
  function escalon(a0, a1, ancho, alto, mat) {
    const ytop = alturaEsc((a0 + a1) / 2), largo = a1 - a0, m = enEje((a0 + a1) / 2, 0);
    const b = new THREE.Mesh(new THREE.BoxGeometry(largo, alto, ancho), mat);
    b.position.set(m.x, ytop - alto / 2, m.z); b.rotation.y = -ENTRADA; colision.add(b);
  }
  const PASO = 0.5;   // 25 cm de alto por 50 cm de huella
  for (let a = ESC.arriba; a > ESC.tunel; a -= PASO) escalon(a - PASO, a, a > ESC.boca ? 2.6 : 2.4, 1.2, piedra);   // piedra: selva → túnel
  for (let a = ESC.tunel; a > ESC.plataforma; a -= PASO) escalon(a - PASO, a, 1.6, 0.12, madera);                  // madera: dentro del cenote
  /* barandales de la escalera de madera y plataforma */
  const poste = (a, l, y0, alto) => { const m = enEje(a, l); const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, alto, 0.1), madera); p.position.set(m.x, y0 + alto / 2, m.z); grupo.add(p); };
  const travesano = (a0, a1, l, y0, y1) => {
    const p0 = enEje(a0, l), p1 = enEje(a1, l), largo = Math.hypot(p1.x - p0.x, y1 - y0, p1.z - p0.z);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, largo), madera);
    t.position.set((p0.x + p1.x) / 2, (y0 + y1) / 2, (p0.z + p1.z) / 2); t.lookAt(p1.x, y1, p1.z); grupo.add(t);
  };
  for (const l of [-0.85, 0.85]) {
    for (let a = ESC.tunel; a >= ESC.plataforma - 0.01; a -= 1.07) poste(a, l, alturaEsc(a), 1.0);
    travesano(ESC.tunel, ESC.plataforma, l, alturaEsc(ESC.tunel) + 1.0, alturaEsc(ESC.plataforma) + 1.0);
    travesano(ESC.tunel, ESC.plataforma, l, alturaEsc(ESC.tunel) + 0.5, alturaEsc(ESC.plataforma) + 0.5);
  }
  /* plataforma en el agua */
  const yPlat = alturaEsc(ESC.plataforma);
  const tabla = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 3.4), madera);
  tabla.position.set(plat.x, yPlat - 0.07, plat.z); tabla.rotation.y = -ENTRADA; colision.add(tabla);
  for (const [a, l] of [[6.0, -1.7], [6.0, 1.7], [9.1, -1.7], [9.1, 1.7], [7.55, -1.7], [7.55, 1.7]]) poste(a, l, yPlat - 1.4, 2.4);
  for (const l of [-1.7, 1.7]) travesano(6.0, 9.1, l, yPlat + 0.9, yPlat + 0.9);
  /* escalerita para bajar al agua (frente de la plataforma) */
  const esc = enEje(5.9, 0);
  for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.05), madera); p.position.set(esc.x, yPlat - 0.35 - k * 0.3, esc.z); p.rotation.y = -ENTRADA + Math.PI / 2; grupo.add(p); }

  /* ---------- Túnel con arco de piedra ---------- */
  {
    const perfil = []; const R = 1.2;
    perfil.push([R, -0.5], [R, 2.0]);
    for (let k = 1; k < 8; k++) { const t = (k / 8) * Math.PI; perfil.push([Math.cos(t) * R, 2.0 + Math.sin(t) * R]); }
    perfil.push([-R, 2.0], [-R, -0.5]);
    const NA = 8, vs = [], ix = [];
    for (let s = 0; s <= NA; s++) {
      const a = ESC.tunel + (ESC.boca + 0.3 - ESC.tunel) * (s / NA);
      for (const [l, h] of perfil) { const m = enEje(a, l); const rug = s > 0 && s < NA ? (ruido(a * 3, l * 3 + h) - 0.5) * 0.18 : 0; vs.push(m.x, alturaEsc(a) + h + rug, m.z); }
    }
    const np = perfil.length;
    for (let s = 0; s < NA; s++) for (let k = 0; k < np - 1; k++) { const a = s * np + k, b = a + 1, d = a + np, e = d + 1; ix.push(a, b, d, b, e, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(vs, 3)); g.setIndex(ix);
    const gN = g.toNonIndexed(); gN.computeVertexNormals();
    const matT = lit(0x8c8472, { side: THREE.DoubleSide }); conTextura(matT, "local/xooch/roca-banda.jpg");
    colision.add(new THREE.Mesh(gN, matT));
    /* frente de roca sobre el arco, en la boca de la zanja */
    const aB = ESC.boca + 0.3, yA = alturaEsc(aB) + 3.2, alto = SUELO + 0.3 - yA, m = enEje(aB, 0);
    const frente = new THREE.Mesh(new THREE.BoxGeometry(0.8, alto, 6.4), lit(PALETA.rocaZanja)); conTextura(frente.material, "local/xooch/roca-banda.jpg");
    frente.position.set(m.x, yA + alto / 2, m.z); frente.rotation.y = -ENTRADA; colision.add(frente);
    for (const l of [-1.9, 1.9]) {   // jambas del arco
      const mj = enEje(aB, l), yj = alturaEsc(aB) - 0.4, hj = yA - yj;
      const j = new THREE.Mesh(new THREE.BoxGeometry(0.8, hj, 1.4), frente.material); j.position.set(mj.x, yj + hj / 2, mj.z); j.rotation.y = -ENTRADA; colision.add(j);
    }
  }

  /* ---------- Árbol del ojo con su manojo de raíces ---------- */
  const thArbol = ENTRADA + Math.PI + 0.35, bo = bordeOjo(thArbol);
  const haciaOjo = new THREE.Vector2(OJO.x - bo.x, OJO.z - bo.z).normalize();
  const baseArbol = new THREE.Vector3(bo.x - haciaOjo.x * 0.6, SUELO, bo.z - haciaOjo.y * 0.6);
  {
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.7, 9, 7), lit(PALETA.tronco));
    tronco.position.set(baseArbol.x + haciaOjo.x * 0.8, SUELO + 4.4, baseArbol.z + haciaOjo.y * 0.8);
    tronco.rotation.set(haciaOjo.y * 0.18, 0, -haciaOjo.x * 0.18); colision.add(tronco);
    const copaC = new THREE.Vector3(baseArbol.x + haciaOjo.x * 1.6, SUELO + 9.5, baseArbol.z + haciaOjo.y * 1.6);
    for (let k = 0; k < 9; k++) {
      const s = 1.6 + azar(k, 41) * 1.6, th = azar(k, 43) * Math.PI * 2, r = azar(k, 47) * 3;
      const copa = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), lit(azar(k, 53) > 0.5 ? PALETA.hoja : PALETA.hojaClara));
      copa.position.set(copaC.x + Math.cos(th) * r, copaC.y + (azar(k, 59) - 0.3) * 2.2, copaC.z + Math.sin(th) * r); copa.scale.y = 0.75; grupo.add(copa);
    }
    for (let k = 0; k < 5; k++) {   // ramas
      const th = (k / 5) * Math.PI * 2, rama = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 3.2, 5), lit(PALETA.tronco));
      rama.position.set(copaC.x + Math.cos(th) * 1.2, copaC.y - 1.4, copaC.z + Math.sin(th) * 1.2); rama.rotation.set(Math.sin(th) * 0.7, 0, -Math.cos(th) * 0.7); grupo.add(rama);
    }
  }
  const matRaiz = lit(PALETA.raiz);
  function raiz(x, z, yArriba, yAbajo, grosor) {
    const largo = yArriba - yAbajo, r = new THREE.Mesh(new THREE.CylinderGeometry(grosor * 0.6, grosor, largo, 4), matRaiz);
    r.position.set(x, yAbajo + largo / 2, z); r.rotation.set((azar(x, z) - 0.5) * 0.03, 0, (azar(z, x) - 0.5) * 0.03); grupo.add(r);
  }
  /* el manojo cuelga del canto del ojo, frente al árbol, hasta el agua */
  for (let k = 0; k < 22; k++) {
    const d = 0.5 + azar(k, 61) * 1.4, lat = (azar(k, 67) - 0.5) * 1.6;
    const x = bo.x + haciaOjo.x * d - haciaOjo.y * lat, z = bo.z + haciaOjo.y * d + haciaOjo.x * lat;
    raiz(x, z, SUELO - 0.2, AGUA_Y - 0.3 + azar(k, 71) * (k % 4 === 0 ? 3 : 0.4), 0.03 + azar(k, 73) * 0.05);
  }
  /* raíces sueltas alrededor del ojo */
  for (let k = 0; k < 14; k++) {
    const th = azar(k, 79) * Math.PI * 2, b = bordeOjo(th);
    const dir = new THREE.Vector2(OJO.x - b.x, OJO.z - b.z).normalize(), d = 0.2 + azar(k, 83) * 0.5;
    raiz(b.x + dir.x * d, b.z + dir.y * d, SUELO - 0.4, AGUA_Y + azar(k, 89) * 6, 0.03);
  }

  /* ---------- Cuerda sobre el agua (los nadadores se sostienen de ella) ---------- */
  {
    const p0 = enEje(6.0, 0.8), fin = enEje(-9.5, 2.5);
    const largo = Math.hypot(fin.x - p0.x, fin.z - p0.z);
    const cuerda = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, largo, 5), lit(PALETA.cuerda));
    cuerda.position.set((p0.x + fin.x) / 2, 0.12, (p0.z + fin.z) / 2); cuerda.lookAt(fin.x, 0.12, fin.z); cuerda.rotateX(Math.PI / 2); grupo.add(cuerda);
    for (let k = 1; k < 6; k++) {   // boyas
      const t = k / 6, b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), lit(k % 2 ? 0xe9b44c : 0xf3efe2));
      b.position.set(p0.x + (fin.x - p0.x) * t, 0.08, p0.z + (fin.z - p0.z) * t); grupo.add(b);
    }
  }

  /* ---------- Selva alrededor: árboles y matas (fuera del ojo y de la zanja) ---------- */
  for (let i = 0; i < 70; i++) {
    const th = azar(i, 13) * Math.PI * 2, r = 9 + azar(i, 17) * 28, x = Math.cos(th) * r, z = Math.sin(th) * r;
    const bo2 = bordeOjo(th); if (Math.hypot(x - OJO.x, z - OJO.z) < Math.hypot(bo2.x - OJO.x, bo2.z - OJO.z) + 1.5) continue;
    const { a, l } = ejeEntrada(x, z); if (a > ESC.boca - 2 && Math.abs(l) < 3.6) continue;
    const base = alturaSuelo(x, z), alto = 3 + azar(i, 19) * 4;
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, alto, 6), lit(PALETA.tronco)); tronco.position.set(x, base + alto / 2, z); colision.add(tronco);
    const copa = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 + azar(i, 23) * 1.2, 0), lit(azar(i, 29) > 0.5 ? PALETA.hoja : PALETA.hojaClara));
    copa.position.set(x, base + alto + 0.6, z); copa.scale.y = 0.8; grupo.add(copa);
  }
  for (let i = 0; i < 90; i++) {   // matas en el canto del ojo y en los taludes de la zanja
    let x, z;
    if (i < 50) { const th = azar(i, 97) * Math.PI * 2, b = bordeOjo(th), d = 0.4 + azar(i, 101) * 2.5, rr = Math.hypot(b.x - OJO.x, b.z - OJO.z); x = OJO.x + (b.x - OJO.x) * (1 + d / rr); z = OJO.z + (b.z - OJO.z) * (1 + d / rr); }
    else { const a = ESC.boca + azar(i, 103) * (ESC.arriba - ESC.boca), l = (azar(i, 107) > 0.5 ? 1 : -1) * (1.6 + azar(i, 109) * 1.6); ({ x, z } = enEje(a, l)); }
    const s = 0.4 + azar(i, 113) * 0.6, mata = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), lit(azar(i, 127) > 0.5 ? PALETA.hoja : PALETA.hojaClara));
    mata.position.set(x, alturaSuelo(x, z) + s * 0.4, z); mata.scale.y = 0.7; grupo.add(mata);
  }

  /* ---------- Cielo ---------- */
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { alto: { value: new THREE.Color(PALETA.cieloAlto) }, horizonte: { value: new THREE.Color(PALETA.cieloHorizonte) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform vec3 alto; uniform vec3 horizonte; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(horizonte, alto, smoothstep(0.0, 0.6, vP.y)), 1.0); }",
  }));
  cielo.renderOrder = -2; cielo.frustumCulled = false;

  const inicio = enEje(33.2, 0), letrero = enEje(31.5, 2.2);
  return {
    grupo, colision, cielo, aguaY: AGUA_Y,
    /* ruta para la prueba automática: escalera, arco, plataforma, agua y de regreso a la plataforma */
    ruta: [["zanja", enEje(18, 0)], ["arco", enEje(15, 0)], ["madera", enEje(11, 0)], ["plataforma", enEje(7.6, 0)], ["agua", enEje(2.5, 0.5)], ["plataforma", enEje(7.6, 0)]],
    inicio: { x: inicio.x, z: inicio.z },
    anguloInicial: Math.atan2(DIR_E.x, DIR_E.z),       /* cámara detrás de Toh, mirando la escalera que baja */
    letrero: { x: letrero.x, z: letrero.z, buscarDesde: SUELO + 3, mirar: [0, SUELO, 0] },
    fuentes: { cascada: new THREE.Vector3(bo.x + haciaOjo.x, 0.3, bo.z + haciaOjo.y) },   /* goteo de las raíces */
    actualizar(t) { uAgua.tiempo.value = t; },
  };
}
