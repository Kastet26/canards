"""Les icônes de l'appli « Mur de photos » : un polaroïd pendu à sa guirlande. Lancer depuis outils/ : python icones.py"""
from PIL import Image, ImageDraw, ImageFilter
import math

def icone(taille, marge):
    K = 4; S = 512 * K
    im = Image.new('RGB', (S, S), '#16343b')
    d = ImageDraw.Draw(im)
    # le mur : un halo chaud en haut
    halo = Image.new('L', (S, S), 0); ImageDraw.Draw(halo).ellipse((-S * .2, -S * .75, S * 1.2, S * .45), fill=120)
    im = Image.composite(Image.new('RGB', (S, S), '#3a6a64'), im, halo.filter(ImageFilter.GaussianBlur(S * .12)))
    d = ImageDraw.Draw(im)
    e = 1 - marge  # tout le dessin tient dans la zone sûre
    c = S / 2
    def P(x, y): return (c + (x - .5) * S * e, c + (y - .5) * S * e)
    # le fil et ses lampes
    pts = [P(t / 40, .2 + .05 * (1 - (2 * t / 40 - 1) ** 2)) for t in range(-8, 49)]
    d.line(pts, fill='#0c1d21', width=int(S * .008))
    lampes = Image.new('RGBA', (S, S), (0, 0, 0, 0)); dl = ImageDraw.Draw(lampes)
    for i, t in enumerate((.06, .3, .7, .94)):
        x, y = P(t, .2 + .05 * (1 - (2 * t - 1) ** 2) + .035); r = S * .028 * e
        dl.ellipse((x - r * 3, y - r * 3, x + r * 3, y + r * 3), fill=(255, 214, 150, 60))
        dl.ellipse((x - r, y - r, x + r, y + r), fill=('#ffd9a0', '#ffb7a0', '#bfe6dc', '#ffc978')[i])
    im.paste(lampes.filter(ImageFilter.GaussianBlur(S * .004)), (0, 0), lampes.filter(ImageFilter.GaussianBlur(S * .004)))
    # le polaroïd, un peu de travers
    w, h = int(S * .5 * e), int(S * .6 * e)
    p = Image.new('RGBA', (w, h), '#fbf8f1'); dp = ImageDraw.Draw(p)
    m = int(w * .08); ph = (m, m, w - m, int(h * .74))
    ciel = Image.new('RGB', (ph[2] - ph[0], ph[3] - ph[1])); dc = ImageDraw.Draw(ciel)
    for y in range(ciel.height):
        t = y / ciel.height
        dc.line((0, y, ciel.width, y), fill=(int(255 - 40 * t), int(150 + 60 * t - 110 * t * t), int(60 + 90 * t)))
    # deux silhouettes qui trinquent sous un soleil
    dc.ellipse((ciel.width * .55, ciel.height * .12, ciel.width * .9, ciel.height * .12 + ciel.width * .35), fill='#ffe9a8')
    for cx, r in ((.3, .17), (.66, .15)):
        x = ciel.width * cx; rr = ciel.width * r; y = ciel.height * .62
        dc.ellipse((x - rr * .62, y - rr * 1.5, x + rr * .62, y - rr * .26), fill='#1d2a3a')
        dc.rounded_rectangle((x - rr, y - rr * .2, x + rr, ciel.height + 20), radius=int(rr * .7), fill='#1d2a3a')
    p.paste(ciel, ph[:2])
    dp.rounded_rectangle((w * .3, h * .82, w * .7, h * .86), radius=int(h * .02), fill='#c62f3f')
    p = p.rotate(-7, resample=Image.BICUBIC, expand=True)
    ombre = Image.new('RGBA', (S, S), (0, 0, 0, 0)); x0, y0 = int(c - p.width / 2), int(P(0, .27)[1])
    ombre.paste((0, 0, 0, 150), (x0 + int(S * .012), y0 + int(S * .02)), p.split()[3]); ombre = ombre.filter(ImageFilter.GaussianBlur(S * .014))
    im.paste(ombre, (0, 0), ombre); im.paste(p, (x0, y0), p)
    # la pince à linge
    d = ImageDraw.Draw(im); x, y = P(.5, .245); pw, phh = S * .04 * e, S * .13 * e
    d.rounded_rectangle((x - pw / 2 - S * .018 * e, y - phh * .45, x + pw / 2 - S * .018 * e, y + phh * .55), radius=int(pw * .25), fill='#d8a868')
    d.line((x - pw / 2 - S * .018 * e, y - phh * .05, x + pw / 2 - S * .018 * e, y - phh * .05), fill='#8b949c', width=int(S * .008))
    return im.resize((taille, taille), Image.LANCZOS)

icone(192, 0).save('../icones/photos-192.png')
icone(512, 0).save('../icones/photos-512.png')
icone(512, .2).save('../icones/photos-masque-512.png')
