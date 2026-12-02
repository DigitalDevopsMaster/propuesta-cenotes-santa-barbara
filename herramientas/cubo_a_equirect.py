"""
Convierte 6 caras de cubo (convención krpano: front, right, back, left, up, down; vistas desde dentro)
en una imagen equirectangular.

Uso: python cubo_a_equirect.py FRENTE DERECHA ATRAS IZQUIERDA ARRIBA ABAJO SALIDA.jpg [--ancho 4096]
"""
import sys, argparse
import numpy as np
from PIL import Image


def muestrear(img, u, v):
    """Bilineal. u, v en [-1, 1] sobre la cara."""
    h, w = img.shape[:2]
    x = np.clip((u + 1) * 0.5 * (w - 1), 0, w - 1); y = np.clip((v + 1) * 0.5 * (h - 1), 0, h - 1)
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int)
    x1 = np.minimum(x0 + 1, w - 1); y1 = np.minimum(y0 + 1, h - 1)
    fx = (x - x0)[..., None]; fy = (y - y0)[..., None]
    a = img[y0, x0] * (1 - fx) + img[y0, x1] * fx
    b = img[y1, x0] * (1 - fx) + img[y1, x1] * fx
    return a * (1 - fy) + b * fy


def convertir(caras, ancho):
    alto = ancho // 2
    lon = (np.arange(ancho) + 0.5) / ancho * 2 * np.pi - np.pi        # 0 = frente, +90° = derecha
    lat = np.pi / 2 - (np.arange(alto) + 0.5) / alto * np.pi           # +90° arriba
    lon, lat = np.meshgrid(lon, lat)
    x = np.cos(lat) * np.sin(lon); y = np.sin(lat); z = np.cos(lat) * np.cos(lon)
    ax, ay, az = np.abs(x), np.abs(y), np.abs(z)
    salida = np.zeros((alto, ancho, 3))
    reglas = [   # (máscara, cara, u, v)
        ((az >= ax) & (az >= ay) & (z > 0), 0, lambda: x / az, lambda: -y / az),
        ((ax >= ay) & (ax >= az) & (x > 0), 1, lambda: -z / ax, lambda: -y / ax),
        ((az >= ax) & (az >= ay) & (z < 0), 2, lambda: -x / az, lambda: -y / az),
        ((ax >= ay) & (ax >= az) & (x < 0), 3, lambda: z / ax, lambda: -y / ax),
        ((ay >= ax) & (ay >= az) & (y > 0), 4, lambda: x / ay, lambda: z / ay),
        ((ay >= ax) & (ay >= az) & (y < 0), 5, lambda: x / ay, lambda: -z / ay),
    ]
    for mascara, i, fu, fv in reglas:
        u, v = fu(), fv()
        salida[mascara] = muestrear(caras[i], u[mascara], v[mascara])
    return Image.fromarray(np.clip(salida, 0, 255).astype(np.uint8))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("caras", nargs=6); ap.add_argument("salida"); ap.add_argument("--ancho", type=int, default=4096)
    a = ap.parse_args()
    caras = [np.asarray(Image.open(c).convert("RGB")).astype(np.float64) for c in a.caras]
    convertir(caras, a.ancho).save(a.salida, quality=88)
    print("guardado", a.salida)


if __name__ == "__main__":
    sys.exit(main())
