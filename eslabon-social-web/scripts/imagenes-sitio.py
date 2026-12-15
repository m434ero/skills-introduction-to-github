#!/usr/bin/env python3
"""Genera las imágenes para compartir (una por idioma) y los iconos de la aplicación web.

    python3 scripts/imagenes-sitio.py

Parte de public/img/compartir.png (fondo y logotipo) y de public/img/logo.png, y escribe
public/img/compartir-<es|en|nl>.png, icono-192.png e icono-512.png. Los textos salen de
content/*.json y locales/*.json. Requiere Pillow y las tipografías Liberation.
"""
import json
import os

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
IMG = os.path.join(RAIZ, 'public', 'img')
FUENTES = '/usr/share/fonts/truetype/liberation/'
CREMA = (255, 248, 236)
NARANJA = (242, 138, 30)


def leer(*ruta):
    with open(os.path.join(RAIZ, *ruta), encoding='utf-8') as f:
        return json.load(f)


def compartir():
    base = Image.open(os.path.join(IMG, 'compartir.png')).convert('RGB')
    ancho, alto = base.size
    negrita = ImageFont.truetype(FUENTES + 'LiberationSerif-Bold.ttf', 64)
    normal = ImageFont.truetype(FUENTES + 'LiberationSerif-Regular.ttf', 30)
    for idioma in ('es', 'en', 'nl'):
        meta = leer('content', f'{idioma}.json')['meta']
        sufijo = leer('locales', f'{idioma}.json')['comun']['sufijoTitulo']
        img = base.copy()
        # Se repinta el fondo degradado a la derecha del logotipo, fila a fila, para quitar el texto anterior.
        px = img.load()
        for y in range(alto):
            a, b = px[470, y], px[ancho - 5, y]
            for x in range(470, ancho - 5):
                t = (x - 470) / (ancho - 475)
                px[x, y] = tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
        d = ImageDraw.Draw(img)
        palabras = meta['nombre'].split(' ')
        corte = (len(palabras) + 1) // 2
        d.text((500, 222), ' '.join(palabras[:corte]), font=negrita, fill='white')
        d.text((500, 292), ' '.join(palabras[corte:]), font=negrita, fill='white')
        d.text((500, 378), f"{meta['sigla']} · {sufijo}", font=normal, fill=NARANJA)
        img.save(os.path.join(IMG, f'compartir-{idioma}.png'), optimize=True)


def iconos():
    logo = Image.open(os.path.join(IMG, 'logo.png')).convert('RGBA')
    lienzo = Image.new('RGBA', (512, 512), CREMA + (255,))
    # El logotipo queda dentro de la zona segura de los iconos adaptables (80 % central).
    logo.thumbnail((380, 380), Image.LANCZOS)
    lienzo.alpha_composite(logo, ((512 - logo.width) // 2, (512 - logo.height) // 2))
    lienzo = lienzo.convert('RGB')
    lienzo.save(os.path.join(IMG, 'icono-512.png'), optimize=True)
    lienzo.resize((192, 192), Image.LANCZOS).save(os.path.join(IMG, 'icono-192.png'), optimize=True)


if __name__ == '__main__':
    compartir()
    iconos()
