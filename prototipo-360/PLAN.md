# Plan nocturno · Recorrido 360 (2026-12-02)

Estado: `[ ]` pendiente · `[~]` en curso · `[x]` hecho · `[-]` descartado (con motivo)

## Decisiones tomadas
- Mapas 2 (AirPano, Pit Cenote) y 3 (hotel de digital-editorial) usan fotos con derechos de terceros:
  se trabajan **solo en local** (carpeta `local/`, fuera de git). No se publican.
- Se mantiene el modelo Small (comercial) como predeterminado. **No descartar Large**: en cada mapa nuevo generar ambos (pedido del usuario).
- No verificar visual en Chrome headless (decodificación aleatoria); validar con diagnóstico ?depurar.

## Tareas (en orden de prioridad)
1. [x] Física de Toh: gravedad, salto con barra espaciadora (y botón en celular), caer por bordes,
       escalones, no atravesar caras (radio de colisión), anti-atasco.
2. [x] Botón "Regresar a Toh" al punto seguro + regreso automático si sale del mapa o cae al vacío.
3. [x] Toh 3D low poly (procedural, colores de la ilustración) + Toh 2D con caras según ángulo de cámara;
       selector para comparar.
4. [x] Mapa 1 inventado: cenote procedural 100% 3D, colisiones exactas.
5. [x] Mapa 3 hotel (local): descargar panorama, profundidad, malla gris con polígonos visibles (wireframe).
6. [x] Mapa 2 Pit Cenote (local): foto 360, modo nado/snorkel (flotar, sumergirse, tinte bajo el agua).
7. [x] Editor de mapas: pintar zonas caminables / no caminables / borrar (cielo), pincel de profundidad
       (acercar/alejar), vista previa 3D en vivo y exportar.
8. [x] Sprites 2D de Toh con ComfyUI (vistas lateral/espalda) si los modelos instalados lo permiten.
9. [-] Inpainting de zonas no vistas con ComfyUI: evaluado y pospuesto. Plan: renderizar vistas desde posiciones desplazadas, máscara de huecos, rellenar con Flux Fill y reproyectar a la textura. Mientras tanto, el editor permite tapar/borrar a mano.
10. [x] Selector de mapas en el visor, publicar lo publicable, resumen para el usuario.

## Bitácora
_Nota: las horas de las primeras entradas eran estimaciones mías y no coinciden con el reloj; se quitan. El trabajo empezó cerca de las 00:50._
- Física lista: gravedad, salto (Espacio / botón), caída por bordes, resbalar en pendientes, empuje fuera de caras, punto seguro, regreso con R / botón y automático si sale del mapa. Simulación: salto 1.1 m y aterriza; caminata sigue la pendiente.
- ComfyUI arrancado (Flux Kontext Q4). Vista de lado de Toh generada (3.6 min, buena consistencia). Generando 3 vistas más en segundo plano.
- Toh 3D low poly procedural (toh3d.js) + selector 2D/3D + elección de vista 2D por ángulo cámara/rumbo con espejo.
- Mapa inventado listo (mapa-inventado.js, ?mapa=inventado): selva low poly, cenote con rampa en espiral, plataforma, agua, cascada con shader, raíces, rocas y árboles con colisión. Prueba: baja la rampa completa sin atorarse (y final -5.47). Bug corregido: un objeto de Three.js solo puede tener un padre (el terreno se "mudaba" al grupo de colisión).
- Letrero siempre de frente a la cámara; sin parpadeo en la plataforma. Selector de mapas en el panel (hotel y pit solo aparecen en localhost).
- El usuario dejó trabajos en ComfyUI: mis trabajos usan "front" (entran después del que corre, sin esperar los demás).
- Hotel (local, ?mapa=hotel): krpano/Panotour 2014 → 96 mosaicos → 6 caras → equirect (herramientas/cubo_a_equirect.py) → profundidad Small y Large → GLB. Piso extendido a la altura calibrada para completar lo que tapa la foto (lo oculto real no se puede inferir). Botón "Ver polígonos" (gris + aristas) para todos los mapas.
- Correcciones: aristas excluidas del raycast (rompían colisiones), alphaTest en el sprite de Toh, nadir forzado a piso en modelo360.py (quita el embudo del trípode/logo).
- Servidor de pruebas: cambiado a Node (HTTP/1.1); el "Failed to fetch" en headless sigue siendo aleatorio, se reintenta.
- Pit Cenote (local, ?mapa=pit): krpano de AirPano → caras _f/_r/_b/_l/_u/_d (3100 px) → equirect → Small y Large. Modo nado: sin gravedad, Espacio sube, Shift/C baja, flota suave, choca con piso/techo/paredes, burbujas; Toh 3D con visor y snorkel (arranca en 3D en este mapa).
- Letrero y diálogo con texto propio por mapa. Vistas 2D de Toh: espalda en cola detrás del video del usuario en ComfyUI.
- Editor de mapas (editor.html): foto 360 para pintar zonas (caminable / pared / cielo / borrador) y pinceles de profundidad (acercar / alejar / aplanar al piso / suavizar), deshacer (Ctrl+Z), vista previa 3D en vivo (gris con aristas o con textura), exportar GLB / profundidad / zonas, importar PNG editados y "Probar en el visor" (?glb=). El visor respeta las mallas "pared" (siempre bloquea) y "caminable" (siempre deja pasar).
- Verificación del editor: lógica probada en Node con la profundidad real (pintar pared → 184 triángulos de pared, caminable → 156, acercar 7.55 → 7.34 m, GLB válido con 3 mallas nombradas). La interfaz no se pudo ver en Chrome headless: con tiempo virtual se cuelgan las descargas grandes (también el CDN). Probar en navegador real.
- Sprites 2D: lado y tres_cuartos listos (herramientas/sprite_sin_fondo.py). Espalda y tres_cuartos_espalda en cola detrás del trabajo de video del usuario (lleva ~2.5 h); se procesan al terminar. Mientras, el visor usa la vista de frente para esos ángulos.
- 01:46 (reloj real) Revisión: el trabajo de video del usuario sigue corriendo en ComfyUI; las vistas de espalda esperan. Sin otras tareas pendientes.
- 02:16 Vista de espalda lista y procesada (assets/toh/espalda.webp). Tres cuartos de espalda generándose.
- 02:40 Vistas de Toh terminadas: tres_cuartos (3.4 min), espalda (28 min) y tres_cuartos_espalda (27 min; esperaron detrás del video del usuario). La de tres cuartos de espalda salió mal (Kontext devolvió una vista de frente): no se usa; en ese ángulo se muestra la de espalda. Pendiente reintentar con otra instrucción o semilla.
- Plan completo. ComfyUI se deja corriendo porque tiene trabajos del usuario en cola.

## Ronda 2 (2026-12-02, mañana)
- Toh 2D: solo frente, lado y espalda; el otro lado en espejo.
- Malla: en cada cuadro se elige la diagonal que sigue la forma (rombos en vez de escalones). Modelos regenerados.
- Toh v3 texturizado (crearTohHibrido): forma low poly con texturas proyectadas desde los 3 sprites (ojos y pico dibujados), pico más grande, alas de una pieza ovalada, patas con 3 garras al frente y 1 atrás. Selector: Toh 2D / Toh 3D / Toh 3D texturizado.
- Modelador (modelador.html), estilo MilkShape: modos vértices/aristas/caras, clic y Shift+clic, selección con caja, arrastrar para mover en el plano, rueda para empujar por la normal, Supr aplanar, Shift+Supr borrar con hueco, Ctrl+Z/Ctrl+Y, zonas caminable/pared/normal, textura opcional, exportar GLB y probar en el visor. Probado: empujar, aplanar, zona, borrar, deshacer, rehacer y exportar sobre el modelo real.
- Pendiente de autorización: publicar hotel y pit con contraseña en el droplet (no en GitHub Pages, que es público).
