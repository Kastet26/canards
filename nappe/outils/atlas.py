"""Range tous les lutins calculés dans une seule image (img/lutins.webp) et écrit leur plan (lutins.js), et compresse les deux grands fonds.
   v/bin/python atlas.py dossier_lutins/ dossier_fonds/ ../"""
import sys, os, glob, json, math
import numpy as np
from PIL import Image, ImageFilter
src, fonds, dest = sys.argv[1:4]
CM = {'bateau': 17, 'pierre': 16, 'feuille': 15, 'touffe': 18, 'fougere': 26, 'galets': 14, 'lanterne': 12, 'erable': 8, 'petale': 4, 'petit': 7, 'libellule': 11, 'aile': 6, 'papillon-corps': 6, 'koi': 25, 'fleur-rose-': 10, 'fleur-blanc-': 10}
S = []
for f in sorted(glob.glob(src + '/*.png')):
    n = os.path.basename(f)[:-4]; k = max((c for c in CM if n.startswith(c)), key=len, default=None)
    if not k: continue
    i = Image.open(f).convert('RGBA'); cm = CM[k]; S.append((n.replace('fleur-rose-', 'fleurR').replace('fleur-blanc-', 'fleurB').replace('papillon-corps', 'papillon'), i, cm, cm * i.height / i.width))
# ce qui se calcule tout seul : halos, disque des assiettes, anneau, goutte, miette
def fait(n, px, cm, f):
    y, x = np.mgrid[0:px, 0:px]; r = np.hypot(x + .5 - px / 2, y + .5 - px / 2) / (px / 2); c, a = f(r, np.arctan2(y - px / 2, x - px / 2)); o = np.zeros((px, px, 4)); o[..., :3] = np.asarray(c)[..., None] if np.ndim(c) == 2 else c; o[..., 3] = a; S.append((n, Image.fromarray((np.clip(o, 0, 1) * 255).round().astype('uint8'), 'RGBA'), cm, cm))
st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
fait('halo', 128, 10, lambda r, a: ((1, 1, 1), np.clip(np.exp(-r * r * 4.2) - .015, 0, 1)))
fait('disque', 512, 20, lambda r, a: ((1, 1, 1), 1 - st(.955, .995, r)))
fait('anneau', 256, 10, lambda r, a: ((1, 1, 1), np.exp(-((r - .88) / .035) ** 2)))
fait('rondpluie', 128, 5, lambda r, a: ((1, 1, 1), np.clip(np.exp(-((r - .80) / .085) ** 2) + .5 * np.exp(-((r - .42) / .08) ** 2), 0, 1)))
fait('cercle', 512, 20, lambda r, a: ((1, 1, 1), 1 - st(.012, .022, abs(r - .965))))
fait('goutte', 32, 1, lambda r, a: (np.stack([.86 + .14 * (r < .4), .95 + .05 * (r < .4), np.ones_like(r)], -1), (1 - st(.6, .95, r)) * .85))
rg = np.random.default_rng(2)
def miette(r, a): b = .62 + .14 * np.sin(a * 3 + 1) + .10 * np.sin(a * 5 + 2); g = rg.random(r.shape) * .16; return np.stack([.93 - g, .74 - g, .44 - g], -1) * (1.08 - .3 * r)[..., None], 1 - st(b - .06, b + .04, r)
fait('miette', 32, 1, miette)
S.sort(key=lambda s: -s[1].height); W = 4096; x = y = h = 0; pad = 14; P = {}; pos = []
for n, i, w, hh in S:
    if x + i.width + pad > W: x = 0; y += h; h = 0
    pos.append((x + pad // 2, y + pad // 2)); x += i.width + pad; h = max(h, i.height + pad)
H = 4 * math.ceil((y + h) / 4); A = Image.new('RGBA', (W, H), (0, 0, 0, 0))
for (n, i, w, hh), (a, b) in zip(S, pos): A.paste(i, (a, b)); P[n] = [round(a / W, 6), round(b / H, 6), round((a + i.width) / W, 6), round((b + i.height) / H, 6), w, round(hh, 3)]
# les bords transparents gardent la couleur voisine (pas de liseré noir)
os.makedirs(dest + '/img', exist_ok=True); A.save(dest + '/img/lutins.webp', quality=88, alpha_quality=92, method=6)
open(dest + '/lutins.js', 'w').write('/* Fabriqué par outils/atlas.py : la place de chaque lutin dans img/lutins.webp et sa taille sur la table, en cm. */\n\'use strict\';\nconst LUTINS=Object.fromEntries(Object.entries(' + json.dumps(P, separators=(',', ':')) + ').map(([n,[u0,v0,u1,v1,w,h]])=>[n,{u0,v0,u1,v1,w,h}]));\n')
for n in ('fond', 'mousse'):
    if os.path.exists(f'{fonds}/{n}.png'): Image.open(f'{fonds}/{n}.png').convert('RGB').save(f'{dest}/img/{n}.webp', quality=82, method=6)
for n in ('eau', 'reflets'): Image.open(f'{fonds}/{n}.png').save(f'{dest}/img/{n}.png', optimize=True)
print(W, H, len(P)); os.system(f'ls -la {dest}/img')
