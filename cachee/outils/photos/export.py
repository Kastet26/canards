"""L'image cachée : fabrique cachee/photos/*.webp, la table des photos (JSON) et la liste des auteurs.
usage : python3 -I export.py <dossier brut> <cadres.json> <cadres2.json> <dossier cachee>"""
import os;OI=os.environ.get('OI','oi')   # dossier de travail (métadonnées d'Open Images, photos brutes, planches)
import sys, json, hashlib, html, io, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from choix import CHOIX
from PIL import Image, ImageCms, ImageOps

BRUT, C1, C2, DEST = sys.argv[1:5]
# écartées à la relecture en grand (marque ou filigrane visible, sujet mal identifié, dessin, titre déplacé)
RETIRE = set('40c 68c 80b 71a 105a 120d 144b 152e 322b 313a 170f 182d 184c 199a 219a 314d 334e 356d 226e 228a 209b 250c 127a 128d 177b 185a 337a 80a 282a 341g'.split())
RENOMME = {'137d': ('un café', 1), '181c': ('un diadème', 3), '320f': ('des moulins à vent', 1)}
L, H = 960, 640

cad = json.load(open(C1)); cad.update(json.load(open(C2)))
srgb = ImageCms.createProfile('sRGB')
os.makedirs(os.path.join(DEST, 'photos'), exist_ok=True)

def nom(i):
    return 'p' + hashlib.sha1(('cachee' + i).encode()).hexdigest()[:6]

table, auteurs, vus = [], [], set()
for k, rep, cat, niv in CHOIX:
    if k in RETIRE: continue
    if k in RENOMME: rep, niv = RENOMME[k]
    d = cad[k]
    im = Image.open(os.path.join(BRUT, d['id'] + '.jpg'))
    im = ImageOps.exif_transpose(im)
    icc = im.info.get('icc_profile')
    if icc:
        try: im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), srgb, outputMode='RGB')
        except Exception: im = im.convert('RGB')
    else: im = im.convert('RGB')
    W, Hh = im.size
    x, y, cw, ch = d['q']
    im = im.crop((x, y, x + cw, y + ch)).resize((L, H), Image.LANCZOS)
    f = nom(d['id']); assert f not in vus; vus.add(f)
    im.save(os.path.join(DEST, 'photos', f + '.webp'), 'WEBP', quality=76, method=6)
    b = d.get('b')
    if b:   # boîte du sujet (x0,x1,y0,y1 en fractions de l'image d'origine) -> fractions du cadre
        x0 = (b[0] * W - x) / cw; x1 = (b[1] * W - x) / cw; y0 = (b[2] * Hh - y) / ch; y1 = (b[3] * Hh - y) / ch
        z = [max(0, min(1, v)) for v in (x0, y0, x1, y1)]
    else: z = [0.3, 0.25, 0.7, 0.75]
    z = [round(v, 3) for v in z]
    a = html.unescape(d['a']).strip(); t = html.unescape(d['t']).strip()
    table.append({'f': f, 'r': rep, 'c': cat, 'n': niv, 'z': z, 'a': a})
    auteurs.append((f, rep, t, a, d['u'], d.get('ap', '')))

table.sort(key=lambda e: e['f']); auteurs.sort()
with open(os.path.join(DEST, 'photos.js'), 'w') as o:
    o.write("/* L'image cachée : les photos à deviner. Fichier fabriqué par outils/photos/export.py, ne pas le retoucher à la main.\n   f : fichier de photos/ ; r : la réponse ; c : rayon ; n : niveau (1 facile, 2 moyen, 3 corsé) ; z : boîte du sujet (x0, y0, x1, y1) ; a : auteur de la photo (CC BY 2.0, voir photos/AUTEURS.md). */\nconst PHOTOS=[\n")
    o.write(',\n'.join(json.dumps(e, ensure_ascii=False, separators=(',', ':')) for e in table))
    o.write('];\n')
with open(os.path.join(DEST, 'photos', 'AUTEURS.md'), 'w') as o:
    o.write("# Photos de « L'image cachée »\n\n")
    o.write("Les %d photos de ce dossier viennent de Flickr, par l'intermédiaire du jeu de données Open Images de Google (parties « validation » et « test »).\n" % len(auteurs))
    o.write("Chacune est publiée par son auteur sous la licence Creative Commons Attribution 2.0 (CC BY 2.0, https://creativecommons.org/licenses/by/2.0/).\n")
    o.write("Elles ont été recadrées au format 3:2 et réduites à 960 × 640 points ; rien d'autre n'a été retouché.\n")
    o.write("Les auteurs ne sont pas associés à ce jeu et ne le cautionnent pas. Pendant la partie, le nom de l'auteur s'affiche sous chaque photo dévoilée.\n\n")
    o.write("| Fichier | Titre d'origine | Auteur | Source |\n|---|---|---|---|\n")
    for f, rep, t, a, u, ap in auteurs:
        t = t.replace('|', '/').replace('\n', ' ') or 'Sans titre'
        o.write('| %s.webp | %s | %s | %s |\n' % (f, t, a.replace('|', '/'), u))
import collections
print(len(table), collections.Counter(e['c'] for e in table), collections.Counter(e['n'] for e in table))
print('poids', sum(os.path.getsize(os.path.join(DEST, 'photos', e['f'] + '.webp')) for e in table) // 1024, 'Ko')
