"""Le magicien de poche : range toutes les images dans magicien/img/.
Usage : python3 magicien/outils/images.py <cartes de cartes.mjs> <rendus de objets.py> [magicien/img]
  - cartes.webp : planche des 52 cartes (13 colonnes par valeur, 4 lignes pique, cœur, carreau, trèfle) + le dos en 14e colonne
  - g/<numéro>.webp et g/dos.webp : les mêmes en grand, chargées une à une pour les révélations
  - tapis.webp : le feutre vert, qui se répète sans raccord ; parchemin-l.webp, parchemin-p.webp : la page du grimoire, couchée et debout
  - chapeau, cloche, enveloppe (avec leur ombre), baguette et baguette-ombre"""
import sys, os, numpy as np
from PIL import Image, ImageFilter, ImageDraw
CARTES, RENDUS = sys.argv[1], sys.argv[2]
IMG = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
os.makedirs(os.path.join(IMG, 'g'), exist_ok=True)
rng = np.random.default_rng(1905)

def webp(im, nom, q=86):
    chemin = os.path.join(IMG, nom); im.save(chemin, 'WEBP', quality=q, method=6, alpha_quality=92); print(f'{nom:24s} {im.size[0]}×{im.size[1]}  {os.path.getsize(chemin) // 1024} Ko')

# ───────── les cartes ─────────
def cartes():
    l, h = Image.open(f'{CARTES}/p-0.png').size
    planche = Image.new('RGBA', (14 * l, 4 * h), (0, 0, 0, 0))
    for c in range(52): planche.paste(Image.open(f'{CARTES}/p-{c}.png').convert('RGBA'), ((c % 13) * l, (c // 13) * h))
    planche.paste(Image.open(f'{CARTES}/p-dos.png').convert('RGBA'), (13 * l, 0))
    webp(planche, 'cartes.webp', 88)
    for c in list(range(52)) + ['dos']: webp(Image.open(f'{CARTES}/g-{c}.png').convert('RGBA'), f'g/{c}.webp', 84)

# ───────── un bruit qui se répète sans raccord (filtré dans le domaine des fréquences) ─────────
def bruit(n, m, bas, haut, etire=(1, 1)):
    b = rng.standard_normal((n, m)); F = np.fft.fft2(b)
    fy = np.fft.fftfreq(n)[:, None] * n * etire[0]; fx = np.fft.fftfreq(m)[None, :] * m * etire[1]; r = np.hypot(fx, fy)
    F *= np.exp(-(r / haut) ** 2) * (1 - np.exp(-(r / bas) ** 2)); x = np.real(np.fft.ifft2(F)); return x / (np.abs(x).std() + 1e-9)

def tapis():
    n = 512
    grain = bruit(n, n, 70, 220) * 0.050 + bruit(n, n, 14, 60) * 0.012 + bruit(n, n, 2, 9) * 0.012
    fibres = bruit(n, n, 30, 160, (1, 0.25)) * 0.016 + bruit(n, n, 30, 160, (0.25, 1)) * 0.016
    v = 1 + grain + fibres
    base = np.array([0.086, 0.300, 0.180])            # vert de table de jeu, déjà en couleur d'écran
    im = np.clip(base[None, None, :] * v[:, :, None], 0, 1)
    webp(Image.fromarray((im * 255).astype(np.uint8), 'RGB'), 'tapis.webp', 90)

def parchemin(nom, l, h):
    M = 26                                             # marge pour le bord irrégulier et l'ombre
    y, x = np.mgrid[0:h, 0:l].astype(np.float32)
    d = np.minimum(np.minimum(x - M, l - M - x), np.minimum(y - M, h - M - y))      # distance au bord droit
    ondule = bruit(h, l, 2, 9) * 3.2 + bruit(h, l, 9, 40) * 1.1 + bruit(h, l, 40, 200) * 0.5
    d2 = d + ondule
    alpha = np.clip(d2 / 1.6 + 0.5, 0, 1)
    taches = bruit(h, l, 1.5, 6) * 0.020 + bruit(h, l, 6, 30) * 0.012 + bruit(h, l, 60, 400) * 0.010
    fibres = bruit(h, l, 60, 400, (1, 0.08)) * 0.010
    bord = np.exp(-np.clip(d2, 0, None) / 38.0)        # le pourtour bruni
    coul = np.array([0.945, 0.885, 0.725])[None, None, :] * (1 + (taches + fibres)[:, :, None] * np.array([0.7, 1.0, 1.7])[None, None, :])
    brun = np.array([0.55, 0.36, 0.17])[None, None, :]
    coul = coul * (1 - 0.55 * bord[:, :, None]) + brun * (0.55 * bord[:, :, None])
    for _ in range(3):                                 # quelques auréoles
        cx, cy, r = rng.uniform(0.1, 0.9) * l, rng.uniform(0.1, 0.9) * h, rng.uniform(0.04, 0.10) * max(l, h)
        dd = np.hypot(x - cx, y - cy) / r; coul *= (1 - 0.035 * np.exp(-((dd - 1) / 0.10) ** 2) - 0.018 * np.clip(1.2 - dd, 0, 1))[:, :, None]
    rgb = (np.clip(coul, 0, 1) * 255).astype(np.uint8)
    feuille = Image.fromarray(np.dstack([rgb, (alpha * 255).astype(np.uint8)]), 'RGBA')
    ombre = Image.new('L', (l, h), 0); ombre.paste(Image.fromarray((alpha * 150).astype(np.uint8)), (7, 10)); ombre = ombre.filter(ImageFilter.GaussianBlur(9))
    fond = Image.merge('RGBA', [Image.new('L', (l, h), 0)] * 3 + [ombre]); fond.alpha_composite(feuille)
    webp(fond, nom, 82)

# ───────── les objets de Blender ─────────
def recadre(im, marge=4):
    a = np.array(im)[:, :, 3]; ys, xs = np.where(a > 6)
    return im.crop((max(xs.min() - marge, 0), max(ys.min() - marge, 0), min(xs.max() + marge + 1, im.width), min(ys.max() + marge + 1, im.height)))

def objet(nom, largeur, q=88):
    im = Image.open(f'{RENDUS}/{nom}.png').convert('RGBA'); a = np.array(im).astype(np.float32)
    # l'ombre portée ne doit pas être coupée par le bord du cadre : on l'efface en douceur près des bords
    h, l = a.shape[:2]; y, x = np.mgrid[0:h, 0:l]; b = np.minimum(np.minimum(x, l - 1 - x), np.minimum(y, h - 1 - y)) / (0.06 * min(l, h))
    opaque = a[:, :, :3].max(axis=2) > 40             # l'objet lui-même (l'ombre est noire)
    a[:, :, 3] = np.where(opaque, a[:, :, 3], np.clip(a[:, :, 3] - 5, 0, 255) * np.clip(b, 0, 1))
    im = recadre(Image.fromarray(a.astype(np.uint8), 'RGBA'))
    im = im.resize((largeur, round(im.height * largeur / im.width)), Image.LANCZOS); webp(im, nom + '.webp', q); return im

def baguette():
    im = recadre(Image.open(f'{RENDUS}/baguette.png').convert('RGBA'), 0)
    im = im.resize((1100, max(8, round(im.height * 1100 / im.width))), Image.LANCZOS)
    toile = Image.new('RGBA', (im.width + 8, im.height + 8), (0, 0, 0, 0)); toile.alpha_composite(im, (4, 4)); webp(toile, 'baguette.webp', 90)
    m = 40; o = Image.new('L', (im.width + 2 * m, im.height + 2 * m), 0); o.paste(im.split()[3].point(lambda v: int(v * 0.62)), (m, m)); o = o.filter(ImageFilter.GaussianBlur(7))
    webp(Image.merge('RGBA', [Image.new('L', o.size, 0)] * 3 + [o]), 'baguette-ombre.webp', 80)

if __name__ == '__main__':
    quoi = os.environ.get('QUOI', 'cartes tapis parchemin objets').split()
    if 'cartes' in quoi: cartes()
    if 'tapis' in quoi: tapis()
    if 'parchemin' in quoi: parchemin('parchemin-l.webp', 1680, 820); parchemin('parchemin-p.webp', 1040, 1330)
    if 'objets' in quoi: objet('chapeau', 560); objet('cloche', 420); objet('enveloppe', 520); baguette()
