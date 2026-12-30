# Les icônes de l'application, à partir des images finies : python icones.py <bouton/img> <bouton/icones>
import sys, os
from PIL import Image
I, S = sys.argv[1:3]; o = lambda n: Image.open(os.path.join(I, n + '.webp')).convert('RGBA'); os.makedirs(S, exist_ok=True)
def icone(t, nom, part):
    """part : la largeur de la plaque jaune dans l'image"""
    c = 1024; f = o('fond').resize((int(c * 1.3),) * 2, Image.LANCZOS).crop((0, 0, c, c)); p = int(c * part)
    for n in ('socle', 'b0'): k = o(n).resize((p, p), Image.LANCZOS); f.alpha_composite(k, ((c - p) // 2, (c - p) // 2))
    f.convert('RGB').resize((t, t), Image.LANCZOS).save(os.path.join(S, nom + '.png'), optimize=True); print(nom, os.path.getsize(os.path.join(S, nom + '.png')) // 1024, 'Ko')
icone(192, 'bouton-192', 1.04); icone(512, 'bouton-512', 1.04); icone(512, 'bouton-masque-512', .82)
