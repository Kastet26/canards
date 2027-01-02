"""Le défi Geopix : les cartes des téléphones, tirées des cartes de La France géante et de L'Europe géante.
   Pour chaque carte : une image de jour (le carré entier, réduit) et une image de nuit calculée comme le fait l'écran
   (lib/carte-geante/carte.js) : relief bleuté, lumières des villes, liseré des frontières.
   Usage : python3 cartes_tel.py <dépôt>"""
import sys, os
import numpy as np
from PIL import Image
depot = sys.argv[1]
def lis(chemin, cote):
    return np.asarray(Image.open(chemin).convert('RGB').resize((cote, cote), Image.LANCZOS), dtype=np.float32) / 255
def pas(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
for nom in ('france', 'europe'):
    src = os.path.join(depot, nom, 'carte'); dst = os.path.join(depot, 'punaise', 'cartes')
    Image.open(os.path.join(src, 'base.webp')).convert('RGB').resize((1280, 1280), Image.LANCZOS).save(os.path.join(dst, nom + '.webp'), quality=80, method=6)
    c = 1024; jour = lis(os.path.join(src, 'base.webp'), c); mas = lis(os.path.join(src, 'masques.png'), c); lum = lis(os.path.join(src, 'lumieres.webp'), c)[..., 0]
    pays = pas(.46, .54, mas[..., 2]); L = lum * (.30 + .70 * pays)
    nuit = jour * np.array([.085, .125, .25]) + np.array([.004, .008, .022]) + (L * L)[..., None] * np.array([1.6, 1.02, .46]) * 1.25 + L[..., None] * np.array([.34, .19, .06])
    nuit += (1 - pas(.02, .2, np.abs(mas[..., 2] * 2 - 1)))[..., None] * np.array([.09, .20, .40])
    # un téléphone est moins sombre qu'une pièce dans le noir : on remonte un peu le relief pour que les côtes se lisent
    nuit = nuit * 1.0 + jour * np.array([.03, .04, .07])
    Image.fromarray((np.clip(nuit, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(dst, nom + '-nuit.webp'), quality=78, method=6)
    # pour l'écran : où est la mer, où est le pays (une petite image lue dans la page). Rouge : mer. Vert : dans le pays.
    m = np.asarray(Image.open(os.path.join(src, 'masques.png')).convert('RGB').resize((256, 256), Image.BILINEAR))
    b = np.asarray(Image.open(os.path.join(src, 'base.webp')).convert('RGB').resize((256, 256), Image.BILINEAR)).astype(int)
    mer = ((m[..., 0] > 131) & (b[..., 2] - b[..., 0] > 25)).astype(np.uint8) * 255
    out = np.stack([mer, (m[..., 2] > 128).astype(np.uint8) * 255, np.zeros_like(mer)], -1)
    Image.fromarray(out).save(os.path.join(dst, nom + '-lieux.png'), optimize=True)
    for f in (nom + '.webp', nom + '-nuit.webp', nom + '-lieux.png'):
        print(f, os.path.getsize(os.path.join(dst, f)) // 1024, 'Ko')
