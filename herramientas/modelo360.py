"""
Convierte el mapa de profundidad de una foto 360 en un modelo 3D low poly (GLB).
Se corre una vez por escena; el navegador solo carga el modelo y le pega la foto.

Uso (Python de ComfyUI, solo necesita numpy y Pillow):
  ~/ComfyUI/.venv/bin/python herramientas/modelo360.py PROFUNDIDAD.png SALIDA.glb [--columnas 192] [--altura 1.6]

- PROFUNDIDAD.png es la salida de profundidad360.py (16 bits empacados en R/G, B = lejano).
- La malla es una rejilla sobre la esfera; cada vértice se coloca a su distancia real.
- Se descartan los triángulos que tocan el cielo o lo muy lejano (van al skybox).
- Los bordes de rocas se conservan: quedan caras pintadas en lugar de huecos.
  Con --corte se puede volver a cortar bordes extremos (0 = no cortar).
- Se eliminan las piezas sueltas pequeñas (las que quedarían flotando en el cielo).
- En cada cuadro se elige la diagonal que sigue la forma (evita el escalonado en objetos inclinados).
- El modelo queda con el punto de captura en (0, altura, 0) y el piso en y = 0.
"""
import argparse, json, math, struct
import numpy as np
from PIL import Image

D_MIN, D_MAX = 0.3, 200.0


def leer_profundidad(ruta):
    a = np.asarray(Image.open(ruta).convert("RGB")).astype(np.uint32)
    q = ((a[..., 0] << 8) | a[..., 1]) / 65535.0
    d = np.exp(math.log(D_MIN) + q * (math.log(D_MAX) - math.log(D_MIN)))
    return d, a[..., 2] > 127


def muestrear(d, lejos, cols, filas):
    """Mediana por celda: reduce ruido y define la resolución low poly."""
    H, W = d.shape
    prof = np.zeros((filas + 1, cols + 1)); lej = np.zeros((filas + 1, cols + 1), bool)
    for j in range(filas + 1):
        y0 = int(np.clip((j - 0.5) / filas * H, 0, H - 1)); y1 = int(np.clip((j + 0.5) / filas * H, y0 + 1, H))
        for i in range(cols + 1):
            x0 = int(((i - 0.5) / cols * W)) % W; x1 = x0 + max(1, W // cols)
            idx = np.arange(x0, x1) % W
            celda = d[y0:y1][:, idx]; lj = lejos[y0:y1][:, idx]
            lej[j, i] = lj.mean() > 0.5
            prof[j, i] = np.median(celda[~lj]) if (~lj).any() else D_MAX
    return prof, lej


def construir(prof, lej, altura, corte, alto_grados=25.0, alto_dist=12.0, nadir=62.0):
    filas, cols = prof.shape[0] - 1, prof.shape[1] - 1
    pos = []
    for j in range(filas + 1):
        v = 1 - j / filas                                   # j=0 arriba
        el = (v - 0.5) * math.pi
        for i in range(cols + 1):
            u = i / cols
            th = (u - 0.5) * 2 * math.pi
            dvec = (math.sin(th) * math.cos(el), math.sin(el), -math.cos(th) * math.cos(el))
            z = min(prof[j, i], 60.0)
            if el < -math.radians(nadir):          # bajo la cámara: trípode/logo; ahí siempre es piso
                z = altura / math.sin(-el)
                prof[j, i] = z; lej[j, i] = False
            pos.append((dvec[0] * z, altura + dvec[1] * z, dvec[2] * z))
    pos = np.array(pos, np.float32)
    idx = []
    def k(j, i): return j * (cols + 1) + i
    descartados = 0
    for j in range(filas):
        for i in range(cols):
            a, b, c, d = k(j, i), k(j, i + 1), k(j + 1, i), k(j + 1, i + 1)
            zs = [prof[j, i], prof[j, i + 1], prof[j + 1, i], prof[j + 1, i + 1]]
            borde = corte > 0 and max(zs) / max(min(zs), 0.01) > corte
            # lo alto y lejano (copas, cielo entre ramas) va al skybox: ahí no hace falta volumen
            el_min = (0.5 - (j + 1) / filas) * 180.0  # elevación de la fila más baja de la celda
            alto_lejano = el_min > alto_grados and min(zs) > alto_dist
            if any([lej[j, i], lej[j, i + 1], lej[j + 1, i], lej[j + 1, i + 1]]) or borde or alto_lejano:
                descartados += 1; continue
            # diagonal que sigue la forma: la que une los vértices de profundidad más parecida
            if abs(math.log(zs[1] / zs[2])) <= abs(math.log(zs[0] / zs[3])):
                idx += [a, c, b, b, c, d]      # diagonal b-c
            else:
                idx += [a, c, d, a, d, b]      # diagonal a-d
    return pos, np.array(idx, np.uint32), descartados


def quitar_piezas_sueltas(pos, idx, minimo):
    """Componentes conectados por vértices compartidos; se quedan los que tengan al menos `minimo` triángulos."""
    tri = idx.reshape(-1, 3)
    padre = np.arange(len(pos))
    def raiz(a):
        while padre[a] != a:
            padre[a] = padre[padre[a]]; a = padre[a]
        return a
    for a, b, c in tri:
        ra, rb, rc = raiz(a), raiz(b), raiz(c)
        padre[rb] = ra; padre[raiz(rc)] = ra
    raices = np.array([raiz(t[0]) for t in tri])
    unicas, conteo = np.unique(raices, return_counts=True)
    validas = set(unicas[conteo >= minimo])
    conservar = np.array([r in validas for r in raices])
    print(f"piezas: {len(unicas)} · eliminadas {int((conteo < minimo).sum())} ({int((~conservar).sum())} triángulos sueltos)")
    return tri[conservar].ravel().astype(np.uint32)


def guardar_glb(ruta, pos, idx):
    pb, ib = pos.tobytes(), idx.tobytes()
    pad = lambda b: b + b"\x00" * ((4 - len(b) % 4) % 4)
    pb, ib = pad(pb), pad(ib)
    gltf = {
        "asset": {"version": "2.0", "generator": "modelo360.py"},
        "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0, "name": "escena360"}],
        "meshes": [{"primitives": [{"attributes": {"POSITION": 0}, "indices": 1, "mode": 4}]}],
        "buffers": [{"byteLength": len(pb) + len(ib)}],
        "bufferViews": [{"buffer": 0, "byteOffset": 0, "byteLength": len(pb), "target": 34962},
                        {"buffer": 0, "byteOffset": len(pb), "byteLength": len(ib), "target": 34963}],
        "accessors": [{"bufferView": 0, "componentType": 5126, "count": len(pos), "type": "VEC3",
                       "min": pos.min(0).tolist(), "max": pos.max(0).tolist()},
                      {"bufferView": 1, "componentType": 5125, "count": len(idx), "type": "SCALAR"}],
    }
    js = json.dumps(gltf, separators=(",", ":")).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    binario = pb + ib
    total = 12 + 8 + len(js) + 8 + len(binario)
    with open(ruta, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack("<II", len(binario), 0x004E4942)); f.write(binario)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("profundidad"); ap.add_argument("salida")
    ap.add_argument("--columnas", type=int, default=192, help="resolución horizontal de la malla (filas = la mitad)")
    ap.add_argument("--altura", type=float, default=1.6)
    ap.add_argument("--corte", type=float, default=0.0, help="cortar bordes con relación de profundidad mayor a esto (0 = no cortar)")
    ap.add_argument("--minimo", type=int, default=300, help="triángulos mínimos para conservar una pieza")
    a = ap.parse_args()
    d, lejos = leer_profundidad(a.profundidad)
    prof, lej = muestrear(d, lejos, a.columnas, a.columnas // 2)
    pos, idx, desc = construir(prof, lej, a.altura, a.corte)
    idx = quitar_piezas_sueltas(pos, idx, a.minimo)
    guardar_glb(a.salida, pos, idx)
    print(f"{a.salida}: {len(pos)} vértices, {len(idx) // 3} triángulos ({desc} celdas descartadas)")


if __name__ == "__main__":
    main()
