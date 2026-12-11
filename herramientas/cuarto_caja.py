"""
Cuarto como caja: a partir de una foto 360 de interior y su mapa de profundidad, arma una caja
(piso, 4 paredes, techo) del tamaño y giro del cuarto. El visor proyecta la foto desde el punto
de captura, así que cada pared recibe su vista. La malla viene subdividida para editarla en el modelador.

Uso (Python de ComfyUI):
  ~/ComfyUI/.venv/bin/python -I herramientas/cuarto_caja.py FOTO.jpg PROFUNDIDAD.png SALIDA.glb
      [--altura 1.6] [--techo 2.6] [--celda 0.5] [--foto-salida FOTO-relleno.jpg]

- Tamaño y giro: se usa la línea donde termina el piso en cada dirección (el piso es lo mejor calibrado;
  la parte alta de las paredes sale curva e inflada en la profundidad estimada). Se prueban giros de 0 a 90°
  y se queda el que más puntos pega a las paredes. El techo no se estima: va fijo (--techo) y se ajusta a mano.
- Mallas con nombre: "caminable" (piso), "pared" (paredes) y "techo". El visor y el modelador respetan esos nombres.
- --foto-salida: guarda la foto con el piso y techo faltantes rellenados (copia un parche de la misma foto).
"""
import argparse, json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
from modelo360 import leer_profundidad  # noqa: E402


def direcciones(H, W):
    v = 1 - (np.arange(H) + 0.5) / H
    u = (np.arange(W) + 0.5) / W
    el = (v - 0.5) * math.pi
    th = (u - 0.5) * 2 * math.pi
    return np.meshgrid(th, el)


def contorno_piso(d, lejos, altura):
    """Línea piso-pared: en cada dirección, hasta dónde llega el piso (el piso es lo mejor calibrado)."""
    H, W = d.shape
    th, el = direcciones(H, W)
    r = d * np.cos(el); y = altura + d * np.sin(el)
    piso = (~lejos) & (el < math.radians(-6)) & (np.abs(y) < 0.25) & (r < 15)
    xs, zs = [], []
    for k in range(0, W, max(1, W // 360)):
        col = r[:, k][piso[:, k]]
        if len(col) < 3: continue
        rr = np.percentile(col, 97)
        xs.append(rr * math.sin(th[0, k])); zs.append(-rr * math.cos(th[0, k]))
    return np.array(xs), np.array(zs)


def ajustar_caja(d, lejos, altura, techo=2.6):
    x, z = contorno_piso(d, lejos, altura)
    mejor = None
    for g in np.arange(0, 90, 0.5):
        a = math.radians(g)
        xr, zr = x * math.cos(a) - z * math.sin(a), x * math.sin(a) + z * math.cos(a)
        lados = [np.percentile(xr, 92), np.percentile(xr, 8), np.percentile(zr, 92), np.percentile(zr, 8)]
        dist = np.minimum.reduce([np.abs(xr - lados[0]), np.abs(xr - lados[1]), np.abs(zr - lados[2]), np.abs(zr - lados[3])])
        puntaje = (dist < 0.2).mean()
        if mejor is None or puntaje > mejor[0]:
            mejor = (puntaje, g, lados)
    puntaje, g, (xmax, xmin, zmax, zmin) = mejor
    return dict(giro=float(g), xmin=float(xmin), xmax=float(xmax), zmin=float(zmin), zmax=float(zmax),
                techo=float(techo), puntaje=round(float(puntaje), 3))


def rejilla(origen, eje_u, eje_v, lu, lv, celda):
    """Plano subdividido. Devuelve vértices e índices (caras hacia donde apunta eje_u × eje_v)."""
    nu, nv = max(1, round(lu / celda)), max(1, round(lv / celda))
    pts = [origen + eje_u * (lu * i / nu) + eje_v * (lv * j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    idx = []
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i; b = a + 1; c = a + nu + 1; e = c + 1
            idx += [a, b, e, a, e, c]
    return np.array(pts, np.float32), np.array(idx, np.uint32)


def caja(c, celda):
    """Caja en coordenadas del cuarto (alineadas a las paredes), luego girada al marco de la foto."""
    X0, X1, Z0, Z1, T = c["xmin"], c["xmax"], c["zmin"], c["zmax"], c["techo"]
    V = np.array
    partes = {"caminable": [rejilla(V([X0, 0, Z1]), V([1, 0, 0]), V([0, 0, -1]), X1 - X0, Z1 - Z0, celda)],
              "techo": [rejilla(V([X0, T, Z0]), V([1, 0, 0]), V([0, 0, 1]), X1 - X0, Z1 - Z0, celda)],
              "pared": [rejilla(V([X0, 0, Z0]), V([1, 0, 0]), V([0, 1, 0]), X1 - X0, T, celda),     # z mínima
                        rejilla(V([X1, 0, Z1]), V([-1, 0, 0]), V([0, 1, 0]), X1 - X0, T, celda),    # z máxima
                        rejilla(V([X0, 0, Z1]), V([0, 0, -1]), V([0, 1, 0]), Z1 - Z0, T, celda),    # x mínima
                        rejilla(V([X1, 0, Z0]), V([0, 0, 1]), V([0, 1, 0]), Z1 - Z0, T, celda)]}    # x máxima
    a = math.radians(c["giro"]); ca, sa = math.cos(a), math.sin(a)
    salida = {}
    for nombre, lista in partes.items():
        pos, idx, base = [], [], 0
        for p, i in lista:
            q = p.copy()
            q[:, 0], q[:, 2] = p[:, 0] * ca + p[:, 2] * sa, -p[:, 0] * sa + p[:, 2] * ca   # deshace el giro del ajuste
            pos.append(q); idx.append(i + base); base += len(p)
        salida[nombre] = (np.concatenate(pos).astype(np.float32), np.concatenate(idx).astype(np.uint32))
    return salida


def guardar_glb(ruta, mallas):
    import struct
    bin_, vistas, acc, meshes, nodes = b"", [], [], [], []
    for n, (pos, idx) in mallas.items():
        for datos, tipo, comp, destino in ((pos, "VEC3", 5126, 34962), (idx, "SCALAR", 5125, 34963)):
            b = datos.tobytes(); vistas.append({"buffer": 0, "byteOffset": len(bin_), "byteLength": len(b), "target": destino})
            a = {"bufferView": len(vistas) - 1, "componentType": comp, "count": int(datos.size if tipo == "SCALAR" else len(datos)), "type": tipo}
            if tipo == "VEC3": a.update(min=pos.min(0).tolist(), max=pos.max(0).tolist())
            acc.append(a); bin_ += b + b"\x00" * ((4 - len(b) % 4) % 4)
        meshes.append({"name": n, "primitives": [{"attributes": {"POSITION": len(acc) - 2}, "indices": len(acc) - 1, "mode": 4}]})
        nodes.append({"mesh": len(meshes) - 1, "name": n})
    gltf = {"asset": {"version": "2.0", "generator": "cuarto_caja.py"}, "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}],
            "nodes": nodes, "meshes": meshes, "buffers": [{"byteLength": len(bin_)}], "bufferViews": vistas, "accessors": acc}
    js = json.dumps(gltf, separators=(",", ":")).encode(); js += b" " * ((4 - len(js) % 4) % 4)
    with open(ruta, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)))
        f.write(struct.pack("<II", len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack("<II", len(bin_), 0x004E4942)); f.write(bin_)


def rellenar_foto(img, altura, techo, d=None, lejos=None):
    """Piso y techo sin foto: se copia un parche de la misma foto desplazado hacia la zona más limpia."""
    a = np.asarray(img.convert("RGB")).astype(np.float32); H, W, _ = a.shape
    filas = np.where((a.max(2) > 6).mean(1) > 0.9)[0]
    if not len(filas): return img
    arriba, abajo = filas.min() + int(H * 3 / 180), filas.max() - int(H * 3 / 180)   # 3° de margen
    el_arr, el_ab = (0.5 - arriba / H) * math.pi, (0.5 - abajo / H) * math.pi
    th, el = direcciones(H, W)
    salida = a.copy()

    # qué píxeles son piso según la profundidad (para no copiar paredes ni muebles al piso)
    es_piso = None
    if d is not None:
        Hd, Wd = d.shape; thd, eld = direcciones(Hd, Wd)
        yd = altura + d * np.sin(eld); pd = ((~lejos) & (np.abs(yd) < 0.2)).astype(np.uint8) * 255
        es_piso = np.asarray(Image.fromarray(pd).resize((W, H), Image.NEAREST)) > 127

    def limpio(f0, f1, zona):   # columna con el color más parecido al típico y con poca textura
        f0, f1 = min(f0, f1), max(f0, f1)
        f = a[f0:f1]
        if zona == "piso" and es_piso is not None:   # color típico del piso = mediana de lo que la profundidad marca como piso
            m = es_piso[f0:f1]; tipico = np.median(f[m], 0)
        else:
            m = np.ones(f.shape[:2], bool); tipico = np.median(f.reshape(-1, 3), 0)
        # cada píxel cuenta como "parecido al piso" si su color está cerca del típico; se busca la columna con más
        parecido = (np.linalg.norm(f - tipico, axis=2) < 45) & m
        costo = 1 - parecido.mean(0)
        k = W // 30; c2 = np.convolve(np.r_[costo[-k:], costo, costo[:k]], np.ones(2 * k + 1) / (2 * k + 1), "valid")
        return (np.argmin(c2) / W - 0.5) * 2 * math.pi

    for zona, mascara, h, el_borde in (("piso", np.arange(H)[:, None] > abajo, altura, -el_ab),
                                        ("techo", np.arange(H)[:, None] < arriba, techo - altura, el_arr)):
        if el_borde >= math.radians(88): continue
        mascara = np.broadcast_to(mascara, (H, W))
        r0 = h / math.tan(el_borde)
        # se copia un disco de 0.6× tamaño centrado a 1.65·r0: cae entre 1.05·r0 y 2.25·r0 (cerca del borde, menos muebles)
        el_lejos = math.atan(h / (2.3 * r0)); fila = lambda e: int((0.5 - e / math.pi) * H)
        banda = (fila(-el_lejos), abajo) if zona == "piso" else (arriba, fila(el_lejos))
        t = limpio(*banda, zona); print(zona, "dirección del parche", round(math.degrees(t), 1), "banda filas", banda, "r0", round(r0, 2))
        e, tt = el[mascara], th[mascara]
        r = h / np.tan(np.abs(e))                                         # punto en el plano del piso/techo
        px, pz = 0.6 * r * np.sin(tt) + 1.65 * r0 * math.sin(t), -0.6 * r * np.cos(tt) - 1.65 * r0 * math.cos(t)
        r2 = np.hypot(px, pz); th2 = np.arctan2(px, -pz); el2 = np.arctan2(h, r2) * (1 if zona == "techo" else -1)
        fy = np.clip(((0.5 - el2 / math.pi) * H).astype(int), 0, H - 1); fx = (((th2 / (2 * math.pi)) + 0.5) * W).astype(int) % W
        copia = a[fy, fx]
        # igualar color y brillo con el anillo de foto real que rodea el hueco
        g = int(H * 4 / 180); anillo = a[abajo - g:abajo] if zona == "piso" else a[arriba:arriba + g]
        copia = copia * (anillo.reshape(-1, 3).mean(0) + 1) / (copia.mean(0) + 1)
        salida[mascara] = np.clip(copia, 0, 255)
    return Image.fromarray(salida.astype(np.uint8))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("foto"); ap.add_argument("profundidad"); ap.add_argument("salida")
    ap.add_argument("--altura", type=float, default=1.6); ap.add_argument("--techo", type=float, default=2.6)
    ap.add_argument("--celda", type=float, default=0.5); ap.add_argument("--foto-salida")
    a = ap.parse_args()
    d, lejos = leer_profundidad(a.profundidad)
    c = ajustar_caja(d, lejos, a.altura, a.techo)
    guardar_glb(a.salida, caja(c, a.celda))
    print(json.dumps({k: round(v, 2) if isinstance(v, float) else v for k, v in c.items()}))
    if a.foto_salida:
        rellenar_foto(Image.open(a.foto), a.altura, c["techo"], d, lejos).save(a.foto_salida, quality=90)
        print("foto:", a.foto_salida)


if __name__ == "__main__":
    main()
