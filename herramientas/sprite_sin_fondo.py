"""
Quita el fondo blanco de una ilustración (relleno desde los bordes), recorta y guarda WebP con transparencia.
Uso: python sprite_sin_fondo.py ENTRADA.png SALIDA.webp [--alto 720] [--umbral 28]
"""
import argparse
from PIL import Image, ImageDraw, ImageFilter


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("entrada"); ap.add_argument("salida")
    ap.add_argument("--alto", type=int, default=720); ap.add_argument("--umbral", type=int, default=28)
    a = ap.parse_args()
    im = Image.open(a.entrada).convert("RGB"); w, h = im.size
    marca = (255, 0, 255); tmp = im.copy()
    for x in range(0, w, 4):
        for y in (0, h - 1):
            if sum(tmp.getpixel((x, y))) > 690: ImageDraw.floodfill(tmp, (x, y), marca, thresh=a.umbral)
    for y in range(0, h, 4):
        for x in (0, w - 1):
            if sum(tmp.getpixel((x, y))) > 690: ImageDraw.floodfill(tmp, (x, y), marca, thresh=a.umbral)
    alfa = Image.new("L", (w, h)); pa, pt = alfa.load(), tmp.load()
    for y in range(h):
        for x in range(w):
            pa[x, y] = 0 if pt[x, y] == marca else 255
    alfa = alfa.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    o = im.convert("RGBA"); o.putalpha(alfa); o = o.crop(o.getbbox())
    o.thumbnail((a.alto * 2, a.alto)); o.save(a.salida, quality=86)
    print(a.salida, o.size)


if __name__ == "__main__":
    main()
