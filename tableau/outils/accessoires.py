# Les accessoires des changements du tableau vivant, rangés sur une planche (img/accessoires.webp) avec leur place (acc.js).
# Ceux en volume viennent d'objets.py (Blender) ; les autres sont dessinés ou tirés du tableau lui-même (béret rouge, collerette rose).
# Usage : python3 accessoires.py <original.jpg> <dossier des rendus d'objets.py> <dossier tableau/>
import sys, os, json, math, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rig import TETE

rng = np.random.default_rng(7)
SUR = 3                                     # dessin trois fois trop grand, puis réduit : bords nets

def toile(l, h): return Image.new('RGBA', (l * SUR, h * SUR), (0, 0, 0, 0))
def reduit(im): return im.resize((im.width // SUR, im.height // SUR), Image.LANCZOS)
def tab(im): return np.asarray(im).astype(np.float32)
def img(a): return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')

def ombre(im, dx=6, dy=8, flou=6, force=0.38, marge=None):
    """Ombre portée vers le bas à droite : la lumière du tableau vient d'en haut à gauche. Rend (image, décalage x, décalage y)."""
    m = marge if marge is not None else int(max(dx, dy) + flou * 2.5)
    g = Image.new('RGBA', (im.width + 2 * m, im.height + 2 * m), (0, 0, 0, 0))
    a = Image.new('L', g.size, 0); a.paste(im.getchannel('A'), (m + dx, m + dy))
    a = a.filter(ImageFilter.GaussianBlur(flou)).point(lambda v: int(v * force))
    g.putalpha(a); g.alpha_composite(im, (m, m))
    return g, m

def grain(a, force=7, taille=1.0):
    """Un peu de matière : un objet trop lisse a l'air collé sur la peinture."""
    n = rng.normal(0, 1, a.shape[:2]).astype(np.float32)
    n = cv2.GaussianBlur(n, (0, 0), taille) * force * (1 + taille)
    a[..., :3] += n[..., None]; return a

def rendu(dossier, nom, larg, boite=None):
    """Un rendu d'objets.py, rogné à l'objet puis ramené à la largeur voulue (en pixels du tableau)."""
    im = Image.open(os.path.join(dossier, nom + '.png')).convert('RGBA')
    b = boite or im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    im = im.crop(b); k = larg / im.width
    return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS), b, k

OBJ = {}
def pose(nom, im, x, y, tete=False, suit=0):
    OBJ[nom] = dict(im=im, p=[round(x, 1), round(y, 1), im.width, im.height], tete=tete, suit=suit)

# ---------------------------------------------------------------- objets en volume
def volumes(d):
    # nez rouge, sur le bout du nez
    im, _, _ = rendu(d, 'nez', 104); im, m = ombre(im, 7, 9, 7, .42); pose('nez', im, 1370 - 52 - m, 772 - 52 - m, True)
    # lunettes noires : les verres tombent sur les yeux (centres à 350 et 850 sur un rendu de 1200 de large)
    L = Image.open(os.path.join(d, 'lunettes.png')).convert('RGBA'); k = (1492 - 1260) / 500
    L = L.resize((round(L.width * k), round(L.height * k)), Image.LANCZOS); L, m = ombre(L, 5, 8, 6, .40)
    pose('lunettes', L, 1260 - 350 * k - m, 650 - 240 * k - m, True)
    # perle à l'oreille
    im, _, _ = rendu(d, 'perle', 50); im, m = ombre(im, 4, 5, 4, .35); pose('perle', im, 1697 - 25 - m, 776 - m, True)
    # chapeau pointu, posé de travers sur le béret (hors de la tête : il la suit)
    im, _, _ = rendu(d, 'chapeau', 190); im, m = ombre(im, 8, 10, 8, .35); pose('chapeau', im, 1452 - 95 - m, 292 - im.height + m, False, 1)
    # ballon, avec sa ficelle
    b, _, _ = rendu(d, 'ballon', 224); H = b.height + 400
    g = toile(b.width, H); dr = ImageDraw.Draw(g)
    pts = [((b.width / 2 + math.sin(t * 5.2) * 13 * t + math.sin(t * 2.1) * 9) * SUR, (b.height - 6 + t * 395) * SUR) for t in np.linspace(0, 1, 60)]
    dr.line(pts, fill=(226, 214, 190, 235), width=int(2.6 * SUR), joint='curve')
    g = reduit(g); g.alpha_composite(b, (0, 0)); pose('ballon', g, 870 - b.width / 2, 400 - b.height / 2)
    # montre au poignet : le bracelet s'arrête au bord de la main et s'assombrit en tournant
    M = Image.open(os.path.join(d, 'montre.png')).convert('RGBA'); bb = M.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); M = M.crop(bb); k = 0.56
    M = M.resize((round(M.width * k), round(M.height * k)), Image.LANCZOS); cyM = round(M.height * 0.5); M = M.crop((0, cyM - 128, M.width, cyM + 128)); a = tab(M); h = a.shape[0]
    yy = np.arange(h, dtype=np.float32)[:, None]; bord = np.minimum(yy, h - 1 - yy)
    a[..., :3] *= (0.12 + 0.88 * np.clip(bord / 70, 0, 1) ** 0.8)[..., None]; a[..., 3] *= np.clip(bord / 9, 0, 1)
    M = img(a); cy = h / 2; M, m = ombre(M, 5, 6, 5, .45); pose('montre', M, 1716 - (M.width - 2 * m) * 0.44 - m, 2826 - cy - m)

def personnages(d):
    """Les accessoires des personnages (roles.js) : ils ne servent pas au jeu des changements."""
    # bicorne du capitaine : il recouvre tout le béret
    im, _, _ = rendu(d, 'tricorne', 884); im, m = ombre(im, 6, 10, 9, .45, 8); pose('tricorne', im, 1452 - 442 - m, 158 - m, True)
    # anneau d'or à l'oreille
    im, _, _ = rendu(d, 'anneau', 54); im, m = ombre(im, 3, 4, 3, .4); pose('anneau', im, 1714 - 27 - m, 770 - m, True)
    # toque du chef et couronne de la duchesse, posées sur le béret
    im, _, _ = rendu(d, 'toque', 250); im, m = ombre(im, 8, 10, 8, .35); pose('toque', im, 1440 - 125 - m, 338 - im.height + m, False, 1)
    im, _, _ = rendu(d, 'couronne', 330); im, m = ombre(im, 8, 10, 8, .4); pose('couronne', im, 1452 - 165 - m, 338 - im.height + m, False, 1)
    # monocle sur l'œil de droite, avec sa chaînette qui file vers le col
    mo, _, _ = rendu(d, 'monocle', 172); l, h = 330, 470; g = toile(l, h); dr = ImageDraw.Draw(g)
    x0, y0 = mo.width - 10, mo.height * .72
    for t in np.linspace(0, 1, 46):
        x = x0 + 150 * t + 30 * math.sin(t * math.pi); y = y0 + 380 * t ** 1.6
        dr.ellipse([(x - 2.6) * SUR, (y - 2.6) * SUR, (x + 2.6) * SUR, (y + 2.6) * SUR], fill=(214, 168, 78, 235), outline=(96, 64, 22, 230))
    g = reduit(g); v = toile(mo.width, mo.height); dv = ImageDraw.Draw(v); r = mo.height / 2
    dv.ellipse([r * .16 * SUR, r * .16 * SUR, r * 1.84 * SUR, r * 1.84 * SUR], fill=(205, 225, 240, 22))
    dv.line([(r * .55 * SUR, r * 1.25 * SUR), (r * 1.2 * SUR, r * .5 * SUR)], fill=(255, 255, 255, 70), width=int(7 * SUR))
    dv.line([(r * .8 * SUR, r * 1.4 * SUR), (r * 1.4 * SUR, r * .72 * SUR)], fill=(255, 255, 255, 40), width=int(3 * SUR))
    v = reduit(v).filter(ImageFilter.GaussianBlur(1.5)); g.alpha_composite(v, (0, 0)); g.alpha_composite(mo, (0, 0)); g, m = ombre(g, 4, 6, 4, .4)
    pose('monocle', g, 1492 - mo.height / 2 - m, 648 - mo.height / 2 - m, True)
    # pipe au coin de la bouche
    im, _, _ = rendu(d, 'pipe', 300); im = im.rotate(-13, Image.BICUBIC, expand=True); im, m = ombre(im, 6, 8, 6, .4)
    pose('pipe', im, 1428 - m, 884 - m, True)
    # tétine
    im, _, _ = rendu(d, 'tetine', 150); im, m = ombre(im, 5, 7, 6, .42); pose('tetine', im, 1368 - 75 - m, 893 - im.height * .37 - m, True)

# ---------------------------------------------------------------- objets dessinés
def moustache():
    l, h = 264, 104; g = toile(l, h); dr = ImageDraw.Draw(g); cx, cy = l / 2, 64
    dos = np.array([(0, 0), (26, 9), (58, 15), (88, 11), (108, -6), (112, -28), (99, -40), (86, -34)], np.float32)
    t = np.linspace(0, 1, len(dos)); tt = np.linspace(0, 1, 140)
    from scipy.interpolate import PchipInterpolator as P
    xs, ys = P(t, dos[:, 0])(tt), P(t, dos[:, 1])(tt)
    ep = np.interp(tt, [0, .12, .5, .8, 1], [15, 19, 15, 7, 2.2])
    for s in (-1, 1):
        for x, y, e in zip(xs, ys, ep):
            X, Y = (cx + s * x) * SUR, (cy + y) * SUR; dr.ellipse([X - e * SUR, Y - e * SUR, X + e * SUR, Y + e * SUR], fill=(58, 36, 20, 255))
    a = tab(reduit(g))
    # des poils : stries qui suivent la moustache, claires en haut à gauche
    n = rng.normal(0, 1, (h, l)).astype(np.float32); n = cv2.GaussianBlur(n, (0, 0), sigmaX=5, sigmaY=0.7) * 60
    yy, xx = np.mgrid[0:h, 0:l].astype(np.float32); lum = 1.0 + 0.35 * np.clip((cy + 4 - yy) / 26, -1, 1) - 0.15 * (xx - cx) / l
    a[..., :3] = a[..., :3] * lum[..., None] + n[..., None] * np.array([1, .8, .6], np.float32)
    a[..., 3] = cv2.GaussianBlur(a[..., 3], (0, 0), 0.6)
    im, m = ombre(img(a), 3, 6, 4, .40); pose('moustache', im, 1372 - cx - m, 845 - cy - m, True)

def baiser():
    l, h = 110, 84; g = toile(l, h); dr = ImageDraw.Draw(g); S = SUR
    def poly(p, c): dr.polygon([(x * S, y * S) for x, y in p], fill=c)
    R = (196, 22, 52, 255)
    haut = [(8, 40), (22, 24), (40, 14), (50, 16), (55, 22), (60, 16), (70, 14), (88, 24), (102, 40), (78, 37), (55, 40), (32, 37)]
    bas = [(10, 45), (32, 43), (55, 46), (78, 43), (100, 45), (86, 62), (68, 71), (55, 73), (42, 71), (24, 62)]
    poly(haut, R); poly(bas, R)
    g = reduit(g).filter(ImageFilter.GaussianBlur(1.3)); a = tab(g)
    # trace de rouge à lèvres : pleine de manques et de plis
    n = cv2.GaussianBlur(rng.normal(0, 1, (h, l)).astype(np.float32), (0, 0), 1.6) * 4.2
    plis = 0.5 + 0.5 * np.cos(np.mgrid[0:h, 0:l][1] * 0.95 + rng.normal(0, .5, (h, l)))
    a[..., 3] *= np.clip(0.62 + n * 0.5, 0, 1) * (0.72 + 0.28 * plis) * 0.88
    im = img(a).rotate(24, resample=Image.BICUBIC, expand=True); pose('baiser', im, 1262 - im.width / 2, 792 - im.height / 2, True)

def pirate():
    x0, y0, l, h = 1196, 452, 520, 290; g = toile(l, h); dr = ImageDraw.Draw(g); S = SUR
    P = lambda x, y: ((x - x0) * S, (y - y0) * S)
    noir = (24, 20, 18, 255)
    dr.line([P(1222, 470), P(1440, 606)], fill=noir, width=9 * S); dr.line([P(1552, 612), P(1700, 566)], fill=noir, width=9 * S)
    c = [(1428, 596), (1500, 584), (1566, 600), (1574, 650), (1548, 700), (1500, 716), (1452, 702), (1424, 652)]
    dr.polygon([P(*p) for p in c], fill=noir)
    a = tab(reduit(g).filter(ImageFilter.GaussianBlur(2.2)))
    a[..., 3] = np.clip((a[..., 3] - 60) * 2.2, 0, 255)
    yy, xx = np.mgrid[0:h, 0:l].astype(np.float32)
    lum = np.exp(-(((xx - (1478 - x0)) / 46) ** 2 + ((yy - (626 - y0)) / 30) ** 2)) * 46      # un reflet de cuir
    a[..., :3] += lum[..., None] * np.array([1, .9, .8], np.float32); a = grain(a, 5, .8)
    im, m = ombre(img(a), 4, 7, 5, .42); pose('pirate', im, x0 - m, y0 - m, True)

def langue():
    l, h = 112, 112; g = toile(l, h); dr = ImageDraw.Draw(g); S = SUR
    dr.rounded_rectangle([19 * S, -30 * S, 93 * S, 92 * S], radius=36 * S, fill=(208, 92, 98, 255))
    a = tab(reduit(g)); yy, xx = np.mgrid[0:h, 0:l].astype(np.float32)
    u = (xx - 56) / 37
    a[..., :3] *= (1.08 - 0.34 * u * u - 0.14 * u)[..., None]                       # arrondie, éclairée à gauche
    a[..., :3] *= (1 - 0.30 * np.exp(-(u / 0.07) ** 2) * np.clip((80 - yy) / 55, 0, 1))[..., None]   # le sillon
    a[..., :3] *= (0.52 + 0.48 * np.clip(yy / 20, 0, 1))[..., None]                 # l'ombre de la lèvre du haut
    a[..., :3] += (np.exp(-(((xx - 40) / 11) ** 2 + ((yy - 56) / 15) ** 2)) * 40)[..., None]
    a = grain(a, 4, .7); a[..., 3] *= np.clip(yy / 3, 0, 1)
    im = img(a).rotate(-4, resample=Image.BICUBIC); im, m = ombre(im, 2, 5, 4, .35); pose('langue', im, 1373 - 56 - m, 902 - m, True)

def rouge():
    x0, y0, l, h = 1170, 700, 470, 190; yy, xx = np.mgrid[0:h, 0:l].astype(np.float32); a = np.zeros((h, l, 4), np.float32)
    for cx, cy, rx, ry in ((1258, 792, 66, 54), (1546, 798, 62, 56)):
        d = ((xx + x0 - cx) / rx) ** 2 + ((yy + y0 - cy) / ry) ** 2
        a[..., 3] = np.maximum(a[..., 3], np.exp(-d * 1.15) * 178)
    a[..., :3] = (214, 40, 54)
    pose('rouge', img(a), x0, y0, True)

def craie():
    l, h = 290, 310; g = toile(l, h); dr = ImageDraw.Draw(g); S = SUR
    def trait(p, w=6.5):
        for _ in range(2):
            q = [((x + rng.normal(0, 1.1)) * S, (y + rng.normal(0, 1.1)) * S) for x, y in p]
            dr.line(q, fill=(238, 234, 222, 255), width=int(w * S), joint='curve')
    def arc(cx, cy, rx, ry, a0, a1, n=40): return [(cx + rx * math.cos(t), cy + ry * math.sin(t)) for t in np.linspace(math.radians(a0), math.radians(a1), n)]
    trait(arc(145, 100, 56, 58, -100, 265))                                   # la tête
    trait(arc(143, 66, 70, 40, 176, 364), 6); trait([(73, 66), (214, 66)], 6); trait([(143, 26), (150, 12)], 5)   # le béret
    trait(arc(124, 88, 5, 6, 0, 360), 5); trait(arc(168, 88, 5, 6, 0, 360), 5)  # les yeux
    trait(arc(146, 108, 30, 22, 15, 165))                                     # le sourire
    trait([(145, 158), (144, 240)]); trait([(84, 206), (144, 182), (206, 206)])   # le corps et les bras
    trait([(104, 296), (144, 240), (184, 296)])                               # les jambes
    a = tab(reduit(g)); n = rng.random((h, l)).astype(np.float32); n2 = cv2.GaussianBlur(rng.normal(0, 1, (h, l)).astype(np.float32), (0, 0), 2.2) * 2.6
    a[..., 3] *= np.clip(0.38 + n * 0.72 + n2 * 0.25, 0, 1) * 0.86              # la craie accroche le mur par endroits
    pose('craie', img(a), 1876, 560)

def araignee():
    l, h = 130, 420; g = toile(l, h); dr = ImageDraw.Draw(g); S = SUR; cx = l / 2
    dr.line([(cx * S, 0), (cx * S, 322 * S)], fill=(214, 214, 206, 200), width=int(1.8 * S))
    noir = (20, 16, 14, 255)
    for s in (-1, 1):
        for gx, gy, px, py in ((34, 300, 52, 316), (44, 322, 58, 352), (42, 356, 54, 392), (30, 372, 36, 410)):
            dr.line([(cx * S, 334 * S), ((cx + s * gx) * S, gy * S), ((cx + s * px) * S, py * S)], fill=noir, width=int(4.2 * S), joint='curve')
    dr.ellipse([(cx - 14) * S, 316 * S, (cx + 14) * S, 344 * S], fill=noir)
    dr.ellipse([(cx - 25) * S, 336 * S, (cx + 25) * S, 394 * S], fill=noir)
    for s in (-1, 1): dr.ellipse([(cx + s * 6 - 3.4) * S, 322 * S, (cx + s * 6 + 3.4) * S, 329 * S], fill=(240, 240, 235, 255))
    a = tab(reduit(g)); yy, xx = np.mgrid[0:h, 0:l].astype(np.float32)
    corps = (a[..., 3] > 0) & (a[..., :3].sum(2) < 200)
    a[..., :3] += (np.exp(-(((xx - cx + 9) / 9) ** 2 + ((yy - 352) / 13) ** 2)) * 62 * corps)[..., None] * np.array([1, .85, .7], np.float32)
    pose('araignee', img(a), 2075 - cx, -14)

COULEURS = [(226, 52, 58), (244, 190, 44), (46, 150, 214), (74, 180, 92), (236, 112, 170), (245, 240, 230), (150, 92, 200), (240, 130, 40)]
def confetti(dr, x, y, S):
    c = COULEURS[rng.integers(len(COULEURS))]; t = rng.uniform(7, 11.5); a = rng.uniform(0, math.pi)
    k = rng.uniform(.82, 1.08); c = tuple(int(min(255, v * k)) for v in c)
    if rng.random() < .55: dr.ellipse([(x - t) * S, (y - t * rng.uniform(.55, 1)) * S, (x + t) * S, (y + t * .8) * S], fill=c + (255,))
    else:
        w, hh = t * 1.3, t * .7; ca, sa = math.cos(a), math.sin(a)
        dr.polygon([((x + ca * i * w - sa * j * hh) * S, (y + sa * i * w + ca * j * hh) * S) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], fill=c + (255,))

def confettis(im, masque_beret):
    # sur le béret (ils suivent la tête)
    x0, y0, l, h = 1030, 190, 860, 470; g = toile(l, h); dr = ImageDraw.Draw(g); n = 0
    while n < 46:
        x, y = rng.uniform(20, l - 20), rng.uniform(15, h - 15)
        if masque_beret[int(y), int(x)] > .9 and masque_beret[min(h - 1, int(y) + 14), int(x)] > .9: confetti(dr, x, y, SUR); n += 1
    c, m = ombre(reduit(g), 2, 3, 2, .5); pose('confettis', c, x0 - m, y0 - m, True)
    # sur les épaules (ils ne bougent pas)
    x0, y0, l, h = 930, 1120, 1260, 620; g = toile(l, h); dr = ImageDraw.Draw(g)
    lum = cv2.cvtColor(im[y0:y0 + h, x0:x0 + l], cv2.COLOR_BGR2GRAY); lum = cv2.blur(lum, (9, 9)); n = 0
    while n < 58:
        x = rng.uniform(30, l - 30); col = lum[:, int(x)] < 42
        if not col.any(): continue
        haut = int(np.argmax(col)); y = haut + 14 + abs(rng.normal(0, 85))
        gx, gy = x + x0, y + y0
        if y > h - 14 or lum[int(y), int(x)] > 46 or (1180 < gx < 1760 and gy < 1320): continue
        confetti(dr, x, y, SUR); n += 1
    c, m = ombre(reduit(g), 2, 3, 2, .5); pose('confettis2', c, x0 - m, y0 - m, False, 0)

# ---------------------------------------------------------------- tirés du tableau
def beret(im):
    """Le béret noir devient rouge : on garde ses plis (la clarté), on change la couleur. Les ferrets d'or restent."""
    x0, y0, l, h = 1030, 190, 860, 520; c = im[y0:y0 + h, x0:x0 + l].astype(np.float32)
    lum = c.mean(2); rb = c[..., 2] - c[..., 0]
    m = ((lum < 40) & (rb < 13)).astype(np.uint8)
    # les cheveux, presque aussi sombres, restent bruns
    cheveux = np.array([(1486, 450), (1560, 446), (1640, 460), (1704, 520), (1744, 590), (1774, 664), (1740, 730), (1590, 730), (1600, 560), (1500, 482)], np.int32) - (x0, y0)
    cv2.fillPoly(m, [cheveux], 0)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    nb, lab, st, _ = cv2.connectedComponentsWithStats(m, 8); m = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((13, 13), np.uint8)); cv2.fillPoly(m, [cheveux], 0)
    doux = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2.0)
    sombre = np.clip((74 - lum) / 24, 0, 1)                       # les ferrets, clairs, ne rougissent pas
    al = doux * sombre
    ls = cv2.GaussianBlur(lum, (0, 0), 1.0); dans = ls[m > 0]
    lo, hi = np.percentile(dans, 3), np.percentile(dans, 97)
    t = np.clip((ls - lo) / max(1, hi - lo), 0, 1)
    # le volume du béret : plus clair en haut à gauche, comme le reste du tableau
    yy, xx = np.mgrid[0:h, 0:l].astype(np.float32); vol = np.clip(0.80 - (xx - 300) / 1500 - (yy - 120) / 900, 0.25, 1.1)
    t = np.clip(t * 0.55 + vol * 0.5, 0, 1) ** 1.1
    bas, haut = np.array([10, 4, 54], np.float32), np.array([44, 30, 196], np.float32)      # BGR : velours rouge
    coul = bas + (haut - bas) * t[..., None]
    a = np.dstack([coul[..., ::-1], al * 255]); a = grain(a, 3, .7)
    pose('beretRouge', img(a), x0, y0, True)
    return doux

def col(im):
    """La collerette blanche devient rose."""
    x0, y0, l, h = 1196, 912, 560, 400; c = im[y0:y0 + h, x0:x0 + l].astype(np.float32)
    b, g, r = c[..., 0], c[..., 1], c[..., 2]; lum = c.mean(2)
    m = ((b > r * 0.95) & (lum > 50) & (b - r > -4)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    nb, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    garde = np.zeros_like(m)
    for i in range(1, nb):
        if st[i, cv2.CC_STAT_AREA] > 500: garde[lab == i] = 1
    al = cv2.GaussianBlur(garde.astype(np.float32), (0, 0), 1.6)
    t = np.clip(lum / 215, 0, 1)
    t = np.clip(lum / 200, 0, 1) ** 0.8
    coul = np.dstack([t * 160 + 18, t * 100 + 8, t * 244 + 8])     # BGR : rose vif, plis gardés
    a = np.dstack([coul[..., ::-1], al * 255 * 0.94])
    pose('colRose', img(a), x0, y0, True)

def mouche(dest):
    T = 72; S = 4; g = Image.new('RGBA', (T * S, T * S), (0, 0, 0, 0)); dr = ImageDraw.Draw(g); c = T * S / 2
    E = lambda x0, y0, x1, y1, f: dr.ellipse([c + x0 * S, c + y0 * S, c + x1 * S, c + y1 * S], fill=f)
    for s in (-1, 1):
        for a, b_ in ((-8, -14), (-1, -17), (9, -15)):
            dr.line([(c + s * 5 * S, c + a * S), (c + s * 12 * S, c + (a + b_ * .15) * S), (c + s * 17 * S, c + (a + (4 if a > 0 else -4)) * S)], fill=(16, 14, 12, 255), width=int(1.3 * S))
    E(-7, -6, 7, 16, (30, 30, 34, 255)); E(-6.5, -15, 6.5, -2, (44, 46, 52, 255)); E(-5.5, -21, 5.5, -12, (26, 24, 24, 255))
    E(-6.2, -20, -1.4, -13.5, (124, 36, 28, 255)); E(1.4, -20, 6.2, -13.5, (124, 36, 28, 255))
    ai = Image.new('RGBA', g.size, (0, 0, 0, 0)); da = ImageDraw.Draw(ai)
    for s in (-1, 1): da.polygon([(c + s * 3 * S, c - 9 * S), (c + s * 17 * S, c + 6 * S), (c + s * 16 * S, c + 19 * S), (c + s * 7 * S, c + 22 * S), (c + s * 2 * S, c + 2 * S)], fill=(196, 208, 220, 120))
    g.alpha_composite(ai); g = g.resize((T, T), Image.LANCZOS); g.save(dest + '/img/mouche.webp', 'WEBP', quality=92, method=6)

# ---------------------------------------------------------------- la planche
def planche(dest):
    """Range les images par étagères. Celles de la tête à l'échelle de la tête (0,8), les autres à 0,62."""
    L = 1024; x = y = 2; hl = 0; cases = {}; ordre = sorted(OBJ, key=lambda n: -OBJ[n]['im'].height * (0.8 if OBJ[n]['tete'] else 0.62))
    petits = {}
    for n in ordre:
        o = OBJ[n]; e = 0.8 if o['tete'] else 0.62; im = o['im']
        a = tab(im); a[..., :3] *= a[..., 3:4] / 255                       # prémultiplié avant de réduire
        w, h = max(1, round(im.width * e)), max(1, round(im.height * e)); r = cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
        al = np.maximum(r[..., 3:4], 1e-3); r[..., :3] = np.where(r[..., 3:4] > .5, r[..., :3] * 255 / al, 0); petits[n] = np.clip(r, 0, 255).astype(np.uint8)
        if x + w + 2 > L: x = 2; y += hl + 2; hl = 0
        cases[n] = [x, y, w, h]; x += w + 2; hl = max(hl, h)
    H = y + hl + 2; P = np.zeros((H, L, 4), np.uint8)
    for n, (cx, cy, w, h) in cases.items(): P[cy:cy + h, cx:cx + w] = petits[n]
    Image.fromarray(P, 'RGBA').save(dest + '/img/accessoires.webp', 'WEBP', quality=90, method=6, exact=False)
    acc = {n: dict(t=cases[n], p=OBJ[n]['p'], **({'tete': 1} if OBJ[n]['tete'] else {}), **({'suit': OBJ[n]['suit']} if OBJ[n]['suit'] else {})) for n in OBJ}
    open(dest + '/acc.js', 'w').write('/* Fabriqué par outils/accessoires.py : ne pas retoucher à la main. t : case dans img/accessoires.webp ; p : place sur le tableau. */\nwindow.TABLEAU_ACC=' + json.dumps(acc, separators=(',', ':')) + ';\nwindow.TABLEAU_ACC_TAILLE=' + json.dumps([L, H]) + ';\n')
    print('planche', L, 'x', H, os.path.getsize(dest + '/img/accessoires.webp') // 1024, 'Ko')

if __name__ == '__main__':
    im = cv2.imread(sys.argv[1]); d = sys.argv[2]; dest = sys.argv[3]
    volumes(d); personnages(d); moustache(); baiser(); pirate(); langue(); rouge(); craie(); araignee()
    mb = beret(im); col(im); confettis(im, mb); mouche(dest); planche(dest)
    if len(sys.argv) > 4:
        # contrôle : tout posé d'un coup sur le tableau
        base = Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGR2RGB)).convert('RGBA')
        for n in (sys.argv[5].split(',') if len(sys.argv) > 5 else OBJ):
            o = OBJ[n]; base.alpha_composite(o['im'], (max(0, int(o['p'][0])), max(0, int(o['p'][1]))), (0, max(0, -int(o['p'][1])) if o['p'][1] < 0 else 0))
        base.convert('RGB').save(sys.argv[4], quality=88)
