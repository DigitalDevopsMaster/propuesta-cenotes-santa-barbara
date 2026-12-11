"""
Genera el mapa de profundidad de una foto 360 (por defecto con Depth Anything V2 Small, licencia Apache 2.0) (equirectangular) para el recorrido.

Uso (con el Python de ComfyUI, que ya tiene PyTorch + CUDA):
  ~/ComfyUI/.venv/bin/python herramientas/profundidad360.py ENTRADA.jpg SALIDA.png [--altura 1.6] [--lejos 35]

Pasos:
 1. Depth Anything V2 Large estima la profundidad inversa relativa (más alto = más cerca).
    Los bordes izquierdo y derecho se envuelven para que no haya costura en la unión del 360.
 2. Se calibra a metros con la altura de la cámara: los píxeles del piso (entre 25° y 70° bajo
    el horizonte) deben estar a  altura / sen(ángulo).  Se ajusta  inversa = s * (1/d) + t.
 3. Lo que queda más lejos que --lejos metros se marca como lejano (va al skybox).
 4. Se guarda en PNG: R = byte alto, G = byte bajo de la profundidad en escala logarítmica,
    B = 255 si es lejano.  También guarda una vista previa en gris.
"""
import argparse, math, sys
import numpy as np
from PIL import Image
import torch
from transformers import AutoImageProcessor, AutoModelForDepthEstimation

D_MIN, D_MAX = 0.3, 200.0
MODELOS = {
    # Small: licencia Apache 2.0 (uso comercial permitido). Large: CC-BY-NC-4.0 (solo no comercial).
    "small": "depth-anything/Depth-Anything-V2-Small-hf",
    "large": "depth-anything/Depth-Anything-V2-Large-hf",
}


def estimar(img: Image.Image, dispositivo: str, nombre: str) -> np.ndarray:
    proc = AutoImageProcessor.from_pretrained(MODELOS[nombre])
    modelo = AutoModelForDepthEstimation.from_pretrained(MODELOS[nombre]).to(dispositivo).eval()
    w, h = img.size
    pad = w // 8
    arr = np.asarray(img.convert("RGB"))
    envuelta = np.concatenate([arr[:, -pad:], arr, arr[:, :pad]], axis=1)  # envolver bordes
    entrada = Image.fromarray(envuelta)
    # Procesar a una resolución mayor que la de fábrica para conservar detalle
    datos = proc(images=entrada, return_tensors="pt", size={"height": 770, "width": 770 * envuelta.shape[1] // envuelta.shape[0] // 14 * 14})
    datos = {k: v.to(dispositivo) for k, v in datos.items()}
    with torch.no_grad():
        pred = modelo(**datos).predicted_depth  # (1, H', W')
    pred = torch.nn.functional.interpolate(pred[:, None], size=(h, w + 2 * pad), mode="bicubic", align_corners=False)[0, 0]
    return pred.cpu().numpy()[:, pad:pad + w].astype(np.float64)


def calibrar(inv: np.ndarray, altura: float, interior: bool = False, piso=(25, 70), validos=None) -> np.ndarray:
    h, w = inv.shape
    filas = np.arange(h)
    elev = (0.5 - (filas + 0.5) / h) * math.pi  # +90° arriba, -90° abajo
    sel = (elev < -math.radians(piso[0])) & (elev > -math.radians(piso[1]))
    if validos is not None:
        sel = sel & validos.all(axis=1)
    d_real = altura / np.sin(-elev[sel])  # distancia al piso por fila
    x = np.repeat((1.0 / d_real)[:, None], w, axis=1).ravel()
    y = inv[sel].ravel()
    if interior:
        # Interiores: no hay cielo. Se ajustan escala y desplazamiento solo con el piso visible.
        s, t = np.polyfit(x, y, 1)
        for _ in range(2):
            res = y - (s * x + t); ok = np.abs(res) < 2.5 * np.median(np.abs(res)) + 1e-9
            s, t = np.polyfit(x[ok], y[ok], 1)
        print(f"calibración (interior): inversa = {s:.4f} * (1/d) + {t:.4f}  · {sel.sum()} filas de piso")
    else:
        # Dos referencias: el cielo está en el infinito (1/d = 0 -> inversa = t) y el piso fija la escala.
        franja_sup = inv[: int(h * 0.12)]
        t = float(np.percentile(franja_sup, 20))
        s_cand = (y - t) / x
        s = float(np.median(s_cand[np.isfinite(s_cand) & (s_cand > 0)]))
        print(f"calibración: inversa = {s:.4f} * (1/d) + {t:.4f}  (t tomado del cielo)")
    with np.errstate(divide="ignore", invalid="ignore"):
        d = s / (inv - t)
    d[~np.isfinite(d) | (d <= 0)] = D_MAX
    return np.clip(d, D_MIN, D_MAX)


def guardar(d: np.ndarray, lejos: float, salida: str):
    q = (np.log(d) - math.log(D_MIN)) / (math.log(D_MAX) - math.log(D_MIN))
    q16 = np.clip(np.round(q * 65535), 0, 65535).astype(np.uint16)
    rgb = np.zeros(d.shape + (3,), np.uint8)
    rgb[..., 0] = q16 >> 8
    rgb[..., 1] = q16 & 255
    rgb[..., 2] = np.where(d >= lejos, 255, 0)
    Image.fromarray(rgb, "RGB").save(salida, optimize=True)
    vista = (255 * (1 - np.clip(q, 0, 1))).astype(np.uint8)
    Image.fromarray(vista).save(salida.replace(".png", "-vista.png"))
    cerca = d[d < lejos]
    print(f"guardado {salida} · lejano: {100 * np.mean(d >= lejos):.1f}% · "
          f"profundidad cercana: mediana {np.median(cerca):.1f} m, p95 {np.percentile(cerca, 95):.1f} m")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("entrada"); ap.add_argument("salida")
    ap.add_argument("--altura", type=float, default=1.6, help="altura de la cámara 360 en metros")
    ap.add_argument("--lejos", type=float, default=35.0, help="a partir de esta distancia va al skybox")
    ap.add_argument("--ancho", type=int, default=2048, help="ancho del mapa de salida")
    ap.add_argument("--modelo", choices=list(MODELOS), default="small", help="small = uso comercial (Apache 2.0); large = solo no comercial")
    ap.add_argument("--interior", action="store_true", help="sin cielo: calibra solo con el piso; las franjas negras quedan sin datos")
    ap.add_argument("--piso", default="25,70", help="rango en grados bajo el horizonte que se considera piso para calibrar")
    a = ap.parse_args()
    disp = "cuda" if torch.cuda.is_available() else "cpu"
    print("dispositivo:", disp, torch.cuda.get_device_name(0) if disp == "cuda" else "")
    img = Image.open(a.entrada).convert("RGB")
    img = img.resize((a.ancho, a.ancho // 2), Image.LANCZOS)
    inv = estimar(img, disp, a.modelo)
    if disp == "cuda":
        print(f"VRAM máxima usada: {torch.cuda.max_memory_allocated() / 1e9:.2f} GB")
    validos = np.asarray(img.convert("L")) > 4 if a.interior else None   # franjas negras = sin imagen
    d = calibrar(inv, a.altura, a.interior, tuple(float(x) for x in a.piso.split(",")), validos)
    if validos is not None: d[~validos] = D_MAX                            # sin datos → se trata como lejano
    guardar(d, a.lejos, a.salida)


if __name__ == "__main__":
    sys.exit(main())
