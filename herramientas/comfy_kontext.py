"""
Edita una imagen con Flux Kontext (ComfyUI por API) para generar vistas de un personaje.

Uso (ComfyUI corriendo en 127.0.0.1:8188):
  python3 herramientas/comfy_kontext.py ENTRADA.png CARPETA_SALIDA nombre:"instrucción" [nombre:"instrucción" ...]

Cada instrucción genera NOMBRE.png en la carpeta de salida (fondo blanco).
"""
import json, sys, time, uuid, urllib.request, urllib.parse, os, io
from PIL import Image

SERVIDOR = "http://127.0.0.1:8188"


def subir(ruta):
    img = Image.open(ruta).convert("RGBA")
    fondo = Image.new("RGBA", img.size, (255, 255, 255, 255)); fondo.alpha_composite(img)
    lado = max(img.size); lienzo = Image.new("RGB", (lado, lado), (255, 255, 255))
    lienzo.paste(fondo.convert("RGB"), ((lado - img.width) // 2, (lado - img.height) // 2))
    lienzo = lienzo.resize((1024, 1024), Image.LANCZOS)
    buf = io.BytesIO(); lienzo.save(buf, "PNG")
    limite = uuid.uuid4().hex; nombre = f"kontext_{uuid.uuid4().hex[:8]}.png"
    cuerpo = (f"--{limite}\r\nContent-Disposition: form-data; name=\"image\"; filename=\"{nombre}\"\r\nContent-Type: image/png\r\n\r\n").encode() + buf.getvalue() + f"\r\n--{limite}--\r\n".encode()
    req = urllib.request.Request(SERVIDOR + "/upload/image", data=cuerpo, headers={"Content-Type": f"multipart/form-data; boundary={limite}"})
    return json.loads(urllib.request.urlopen(req).read())["name"]


def flujo(imagen, texto, semilla, prefijo):
    return {
        "1": {"class_type": "UnetLoaderGGUF", "inputs": {"unet_name": "flux1-kontext-dev-Q4_K_S.gguf"}},
        "2": {"class_type": "DualCLIPLoader", "inputs": {"clip_name1": "clip_l.safetensors", "clip_name2": "t5xxl_fp8_e4m3fn.safetensors", "type": "flux"}},
        "3": {"class_type": "VAELoader", "inputs": {"vae_name": "ae.safetensors"}},
        "4": {"class_type": "LoadImage", "inputs": {"image": imagen}},
        "5": {"class_type": "FluxKontextImageScale", "inputs": {"image": ["4", 0]}},
        "6": {"class_type": "VAEEncode", "inputs": {"pixels": ["5", 0], "vae": ["3", 0]}},
        "7": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["2", 0], "text": texto}},
        "8": {"class_type": "ReferenceLatent", "inputs": {"conditioning": ["7", 0], "latent": ["6", 0]}},
        "9": {"class_type": "FluxGuidance", "inputs": {"conditioning": ["8", 0], "guidance": 2.5}},
        "10": {"class_type": "ConditioningZeroOut", "inputs": {"conditioning": ["7", 0]}},
        "11": {"class_type": "KSampler", "inputs": {"model": ["1", 0], "positive": ["9", 0], "negative": ["10", 0], "latent_image": ["6", 0],
                                                    "seed": semilla, "steps": 20, "cfg": 1.0, "sampler_name": "euler", "scheduler": "simple", "denoise": 1.0}},
        "12": {"class_type": "VAEDecode", "inputs": {"samples": ["11", 0], "vae": ["3", 0]}},
        "13": {"class_type": "SaveImage", "inputs": {"images": ["12", 0], "filename_prefix": prefijo}},
    }


def ejecutar(grafo):
    req = urllib.request.Request(SERVIDOR + "/prompt", data=json.dumps({"prompt": grafo, "client_id": "kontext", "front": True}).encode(), headers={"Content-Type": "application/json"})
    pid = json.loads(urllib.request.urlopen(req).read())["prompt_id"]
    while True:
        time.sleep(3)
        h = json.loads(urllib.request.urlopen(f"{SERVIDOR}/history/{pid}").read())
        if pid in h:
            st = h[pid].get("status", {})
            if st.get("status_str") == "error": raise RuntimeError(json.dumps(st)[:800])
            for salida in h[pid]["outputs"].values():
                for im in salida.get("images", []):
                    q = urllib.parse.urlencode({"filename": im["filename"], "subfolder": im["subfolder"], "type": im["type"]})
                    return urllib.request.urlopen(f"{SERVIDOR}/view?{q}").read()


def main():
    entrada, carpeta, pedidos = sys.argv[1], sys.argv[2], sys.argv[3:]
    os.makedirs(carpeta, exist_ok=True)
    nombre_img = subir(entrada)
    for i, pedido in enumerate(pedidos):
        nombre, texto = pedido.split(":", 1)
        t0 = time.time()
        datos = ejecutar(flujo(nombre_img, texto, 1000 + i, "toh_" + nombre))
        open(os.path.join(carpeta, nombre + ".png"), "wb").write(datos)
        print(f"{nombre}: {time.time() - t0:.0f} s", flush=True)


if __name__ == "__main__":
    main()
