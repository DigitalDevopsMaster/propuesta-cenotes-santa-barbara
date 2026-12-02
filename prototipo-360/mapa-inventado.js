/* ============================================================
   Mapa inventado: cenote abierto 100% 3D (low poly, procedural)
   Toda la geometría es conocida, así que las colisiones son exactas.
   Medidas en metros. El borde superior está en y = 0 y el agua en y = -5.8.
   ============================================================ */
const PALETA = {   // colores del mapa (naturaleza), centralizados aquí
  pasto: 0x5e8b3a, pastoOscuro: 0x46702b, roca: 0x8a8174, rocaOscura: 0x5f5850, arena: 0xc8b48a,
  fondo: 0x2f5d5a, tronco: 0x6b4a2f, hoja: 0x3f7d34, hojaClara: 0x5f9a3d, madera: 0x805338,
  aguaCerca: 0x2bb3b8, aguaLejos: 0x0f6b78, cieloAlto: 0x4a90c8, cieloHorizonte: 0xd9eef2,
};
export const AGUA_Y = -5.8;

/* Ruido determinista (mismo mapa siempre) */
function azar(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function ruido(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = azar(ix, iz), b = azar(ix + 1, iz), c = azar(ix, iz + 1), d = azar(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/* Rampa en espiral: baja del borde (θ = 0) a la plataforma (θ = 200°) */
const RAMPA = { r0: 8.0, r1: 6.4, ancho: 1.7, th0: 0, th1: (200 * Math.PI) / 180, y0: 0, y1: -5.5 };
function alturaRampa(r, th) {
  let a = th < 0 ? th + Math.PI * 2 : th;
  if (a > RAMPA.th1) return null;
  const t = a / RAMPA.th1;
  const rc = RAMPA.r0 + (RAMPA.r1 - RAMPA.r0) * t;
  if (Math.abs(r - rc) > RAMPA.ancho / 2) return null;
  return RAMPA.y0 + (RAMPA.y1 - RAMPA.y0) * t;
}
export function altura(x, z) {
  const r = Math.hypot(x, z), th = Math.atan2(z, x);
  if (r > 9.2) return (ruido(x * 0.25, z * 0.25) - 0.5) * 0.8 + Math.max(0, (r - 18) * 0.25);   // selva alrededor, sube en los bordes
  const yr = alturaRampa(r, th);
  if (yr !== null) return yr;
  // plataforma de madera al final de la rampa
  const px = Math.cos(RAMPA.th1) * 5.2, pz = Math.sin(RAMPA.th1) * 5.2;
  if (Math.hypot(x - px, z - pz) < 1.9) return -5.65;   // debajo de las tablas (evita parpadeo)
  if (r > 7.0 && r <= 9.2 && Math.abs(th) < 0.22) return 0;   // entrada: une la selva con la rampa
  if (r > 8.5) return -(9.2 - r) * 9;                          // pared casi vertical del cenote
  // fondo: orilla poco profunda cerca de la plataforma, más hondo al centro
  const dPlat = Math.hypot(x - px, z - pz);
  const orilla = Math.min(1, Math.max(0, (dPlat - 1.9) / 2.5));
  return Math.max(-6.3 - orilla * 2.2 - (1 - r / 8.5) * 0.8, -9.2) + (r > 7.6 ? -(r - 7.6) * 0 : 0);
}

export function crearMapaInventado(THREE) {
  const grupo = new THREE.Group();       // todo lo visible
  const colision = new THREE.Group();    // lo que tiene colisión (también se ve); un objeto solo puede tener un padre
  grupo.add(colision);
  const lit = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...extra });

  /* --- Terreno: rejilla con colores por altura y pendiente --- */
  const N = 150, L = 50;
  const geo = new THREE.PlaneGeometry(L, L, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) pos.setY(i, altura(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), pend = nor.getY(i), r = Math.hypot(x, z);
    if (y < AGUA_Y - 0.2) c.set(PALETA.fondo);
    else if (pend < 0.6) c.set(azar(x, z) > 0.5 ? PALETA.roca : PALETA.rocaOscura);
    else if (r < 9.2) c.set(PALETA.arena);
    else c.set(ruido(x * 0.6, z * 0.6) > 0.5 ? PALETA.pasto : PALETA.pastoOscuro);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const terreno = new THREE.Mesh(geo.toNonIndexed(), lit(0xffffff, { vertexColors: true }));
  terreno.geometry.computeVertexNormals();
  colision.add(terreno);

  /* --- Agua --- */
  const agua = new THREE.Mesh(new THREE.CircleGeometry(8.8, 48),
    new THREE.MeshLambertMaterial({ color: PALETA.aguaCerca, transparent: true, opacity: 0.72, emissive: PALETA.aguaLejos, emissiveIntensity: 0.25 }));
  agua.rotation.x = -Math.PI / 2; agua.position.y = AGUA_Y; grupo.add(agua);

  /* --- Plataforma de madera con barandal --- */
  const px = Math.cos(RAMPA.th1) * 5.2, pz = Math.sin(RAMPA.th1) * 5.2;
  const tabla = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.2, 10), lit(PALETA.madera));
  tabla.position.set(px, -5.6, pz); colision.add(tabla);

  /* --- Rocas --- */
  for (let i = 0; i < 26; i++) {
    const th = azar(i, 3) * Math.PI * 2, r = 10 + azar(i, 7) * 9;
    const x = Math.cos(th) * r, z = Math.sin(th) * r, s = 0.4 + azar(i, 11) * 1.1;
    const roca = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), lit(azar(i, 5) > 0.5 ? PALETA.roca : PALETA.rocaOscura));
    roca.position.set(x, altura(x, z) + s * 0.4, z); roca.rotation.set(azar(i, 1) * 3, azar(i, 2) * 3, 0); roca.scale.y = 0.7;
    colision.add(roca);
  }
  /* --- Árboles low poly en la orilla --- */
  for (let i = 0; i < 34; i++) {
    const th = azar(i, 13) * Math.PI * 2, r = 10.5 + azar(i, 17) * 12;
    const x = Math.cos(th) * r, z = Math.sin(th) * r;
    if (Math.abs(th) < 0.35 && r < 13) continue;   // libre la entrada de la rampa
    const alto = 2.5 + azar(i, 19) * 3;
    const base = altura(x, z);
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, alto, 6), lit(PALETA.tronco)); tronco.position.set(x, base + alto / 2, z);
    const copa = new THREE.Mesh(new THREE.IcosahedronGeometry(1 + azar(i, 23) * 0.9, 0), lit(azar(i, 29) > 0.5 ? PALETA.hoja : PALETA.hojaClara));
    copa.position.set(x, base + alto + 0.5, z); copa.scale.y = 0.8;
    colision.add(tronco); grupo.add(copa);
  }
  /* --- Raíces colgantes sobre el agua --- */
  for (let i = 0; i < 18; i++) {
    const th = azar(i, 31) * Math.PI * 2, x = Math.cos(th) * 8.6, z = Math.sin(th) * 8.6, largo = 2 + azar(i, 37) * 3.2;
    const raiz = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, largo, 4), lit(PALETA.tronco));
    raiz.position.set(x, -largo / 2 + 0.1, z); grupo.add(raiz);
  }

  /* --- Cascada animada (shader) --- */
  const thC = -1.2, cx = Math.cos(thC) * 8.7, cz = Math.sin(thC) * 8.7;
  const uCascada = { tiempo: { value: 0 } };
  const cascada = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 5.9, 1, 8), new THREE.ShaderMaterial({
    uniforms: uCascada, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform float tiempo; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        float v = n(vec2(vUv.x * 9.0, vUv.y * 6.0 + tiempo * 3.0)) * 0.6 + n(vec2(vUv.x * 22.0, vUv.y * 14.0 + tiempo * 5.0)) * 0.4;
        float bordes = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
        vec3 color = mix(vec3(0.55, 0.82, 0.86), vec3(0.97), smoothstep(0.4, 0.85, v));
        gl_FragColor = vec4(color, (0.55 + 0.4 * v) * bordes);
      }`,
  }));
  cascada.position.set(cx, AGUA_Y + 2.95, cz); cascada.lookAt(0, AGUA_Y + 2.95, 0); grupo.add(cascada);
  const espuma = new THREE.Mesh(new THREE.CircleGeometry(1.1, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }));
  espuma.rotation.x = -Math.PI / 2; espuma.position.set(cx * 0.92, AGUA_Y + 0.02, cz * 0.92); grupo.add(espuma);

  /* --- Cielo degradado --- */
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { alto: { value: new THREE.Color(PALETA.cieloAlto) }, horizonte: { value: new THREE.Color(PALETA.cieloHorizonte) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform vec3 alto; uniform vec3 horizonte; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(horizonte, alto, smoothstep(0.0, 0.6, vP.y)), 1.0); }",
  }));
  cielo.renderOrder = -2; cielo.frustumCulled = false;

  return {
    grupo, colision, cielo,
    inicio: { x: 10.5, z: 1.2 },
    anguloInicial: Math.PI / 2 + 0.15,   /* la cámara mira hacia el centro del cenote */
    letrero: { x: px + 1.2, z: pz + 1.0 },
    fuentes: { cascada: new THREE.Vector3(cx, AGUA_Y + 1, cz) },
    actualizar(t) { uCascada.tiempo.value = t; },
  };
}
