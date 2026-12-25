# Convertit les rendus de entree.py en images du jeu (webp) et écrit img/reperes.js.
# Usage : python3 conv.py <dossier des rendus> <dossier repondeur/img>
import sys, json, os
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
for n in ('large', 'pres'):
    Image.open(os.path.join(src, n + '.png')).convert('RGB').save(os.path.join(dst, n + '.webp'), quality=88, method=6)
for i in range(6):
    Image.open(os.path.join(src, 'bobine%d.png' % i)).convert('RGB').save(os.path.join(dst, 'bobine%d.webp' % i), quality=90, method=6)
r = json.load(open(os.path.join(src, 'reperes.json')))
def arr(v):
    if isinstance(v, list): return [arr(x) for x in v]
    if isinstance(v, dict): return {k: arr(x) for k, x in v.items()}
    return round(v, 1) if isinstance(v, float) else v
open(os.path.join(dst, 'reperes.js'), 'w').write(
    "/* Repères des images du décor, en pixels d'une image 1920 x 1080 (écrit par outils/conv.py). */\n"
    "const REPERES=" + json.dumps(arr(r), separators=(',', ':')) + ";\n")
print('ok', sorted(os.listdir(dst)))
