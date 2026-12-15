#!/usr/bin/env python3
"""Prepara las fotos de la galería: python3 scripts/optimizar-fotos.py <carpeta-de-originales>

De cada .jpg/.jpeg/.png de la carpeta genera en public/img/galeria/ versiones WebP y JPEG
de 480 y 960 px de ancho (nunca se amplía: si el original es más pequeño, se usa su ancho),
sin metadatos EXIF. Al final imprime, por foto, los datos que van en content/galeria.json.
Requiere Pillow (pip install Pillow).
"""
import json
import os
import sys

from PIL import Image, ImageOps

ANCHOS = (480, 960)
DESTINO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'img', 'galeria')


def anchos_para(ancho_original):
    anchos = sorted({min(a, ancho_original) for a in ANCHOS})
    # Si el original apenas supera el ancho pequeño, basta con una sola versión.
    if len(anchos) == 2 and anchos[1] < anchos[0] * 1.25:
        anchos = [anchos[1]]
    return anchos


def main():
    if len(sys.argv) != 2 or not os.path.isdir(sys.argv[1]):
        sys.exit(__doc__)
    os.makedirs(DESTINO, exist_ok=True)
    resumen = []
    for nombre in sorted(os.listdir(sys.argv[1])):
        base, ext = os.path.splitext(nombre)
        if ext.lower() not in ('.jpg', '.jpeg', '.png'):
            continue
        with Image.open(os.path.join(sys.argv[1], nombre)) as original:
            # Aplica la orientación EXIF y descarta el resto de metadatos.
            imagen = ImageOps.exif_transpose(original).convert('RGB')
        anchos = anchos_para(imagen.width)
        for ancho in anchos:
            alto = round(imagen.height * ancho / imagen.width)
            copia = imagen if ancho == imagen.width else imagen.resize((ancho, alto), Image.LANCZOS)
            salida = os.path.join(DESTINO, f'{base}-{ancho}')
            copia.save(salida + '.jpg', 'JPEG', quality=80, optimize=True, progressive=True)
            copia.save(salida + '.webp', 'WEBP', quality=78, method=6)
        mayor = anchos[-1]
        resumen.append({'id': base, 'anchos': anchos, 'ancho': mayor, 'alto': round(imagen.height * mayor / imagen.width)})
    print(json.dumps(resumen, indent=2))


if __name__ == '__main__':
    main()
