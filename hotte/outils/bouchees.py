"""Ce que les invités donnent à manger : 12 objets rendus avec Blender (module bpy), sur fond transparent, éclairés de face comme le reste de la scène.
   python bouchees.py rendus/ [piment glacon …]   puis   python bouchees.py rendus/ planche ../img/bouchees.webp   (4 x 3 cases de 256)
   kit.py vient de bazar/outils/."""
import sys, os, math, random
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(ICI, '../../bazar/outils'))
ORDRE = 'piment glacon gomme citron boule potion poivre cafe champagne gateau pile pneu'.split()
D = sys.argv[1]
if sys.argv[2:3] == ['planche']:
    from PIL import Image
    P = Image.new('RGBA', (1024, 768))
    for i, n in enumerate(ORDRE):
        m = Image.open(f'{D}/{n}.png').convert('RGBA'); m = m.crop(m.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()); k = 236 / max(m.size); m = m.resize((round(m.width * k), round(m.height * k)), 1); P.paste(m, (i % 4 * 256 + (256 - m.width) // 2, i // 4 * 256 + (256 - m.height) // 2))
    P.save(sys.argv[3], quality=90); sys.exit()
import bpy
from kit import *
def doux(P, n=5):   # un profil passé au tour, arrondi (Catmull-Rom)
    Q = [P[0]] + list(P) + [P[-1]]; R = []
    for i in range(1, len(Q) - 2):
        for k in range(n):
            t = k / n; R.append(tuple(max(0, .5 * (2 * Q[i][j] + (Q[i + 1][j] - Q[i - 1][j]) * t + (2 * Q[i - 1][j] - 5 * Q[i][j] + 4 * Q[i + 1][j] - Q[i + 2][j]) * t * t + (3 * Q[i][j] - Q[i - 1][j] - 3 * Q[i + 1][j] + Q[i + 2][j]) * t ** 3)) if j == 0 else .5 * (2 * Q[i][j] + (Q[i + 1][j] - Q[i - 1][j]) * t + (2 * Q[i - 1][j] - 5 * Q[i][j] + 4 * Q[i + 1][j] - Q[i + 2][j]) * t * t + (3 * Q[i][j] - Q[i - 1][j] - 3 * Q[i + 1][j] + Q[i + 2][j]) * t ** 3) for j in (0, 1)))
    return R + [tuple(P[-1])]
def piment():
    r = mat('p', '#d0100a', .16, coat=.9, bump=.05, bs=6); N = 26; P = [(math.sin(i / N * 2.0) * .5 - .28, 0, .85 - i / N * 1.75 + .0) for i in range(N + 1)]; tube(P, .25, r, rs=[max(.03, (1 - i / N) ** .62 * (1 if i > 1 else .75 + .2 * i)) for i in range(N + 1)]); v = mat('q', '#2f7a22', .4, bump=.2)
    tour([(0, .02), (.24, -.12), (.19, .0), (.08, .10), (.05, .16), (0, .16)], -.28, 0, .86, v); tube([(-.28, 0, .95), (-.32, 0, 1.12), (-.45, 0, 1.25)], .05, v)
def glacon(): v = mat('g', '#dff2ff', .06, trans=1, ior=1.31, bump=.35, bs=3); box(0, 0, -.6, 1.2, 1.2, 1.2, v, .16, rot=(0, 0, 32))
def gomme(): boule(0, 0, 0, .85, mat('r', '#ff4f9a', .22, coat=.8, sss=.2, bump=.05, bs=5)); 
def citron():
    j = mat('c', '#f6c80e', .34, coat=.4, bump=.35, bs=38); tour(doux([(0, -1.02), (.10, -1.0), (.17, -.9), (.42, -.70), (.66, -.35), (.72, 0), (.66, .35), (.42, .70), (.17, .9), (.13, 1.0), (0, 1.03)]), 0, 0, 0, j, rot=(0, 62, 0)); v = mat('v', '#3c8a2a', .4, coat=.3); forme([(0, 0), (.2, .16), (.5, .14), (.72, 0), (.5, -.14), (.2, -.16)], .02, v, .55, -.1, .62, rot=(70, -20, 0))
def boule_():
    m = [mat('m%d' % i, c, .06, me=1) for i, c in enumerate(['#f2f6ff', '#c8d8ff', '#ffffff', '#ffd9f2', '#d8fff4'])]; R = random.Random(2)
    boule(0, 0, 0, .86, mat('n', '#22252c', .5)); n = 15
    for a in range(n):
        ph = (a + .5) / n * math.pi; k = max(3, int(2 * n * math.sin(ph)))
        for b in range(k):
            t = b / k * 2 * math.pi
            if math.sin(t) > .35: continue
            s = .165; box(math.sin(ph) * math.cos(t) * .88, math.sin(ph) * math.sin(t) * .88, math.cos(ph) * .88 - s / 2, s, .02, s, R.choice(m), .008, rot=(math.degrees(math.pi / 2 - ph) * -1 + R.uniform(-4, 4), 0, math.degrees(t) + 90 + R.uniform(-4, 4)))
    cyl(0, 0, .86, .14, .12, mat('l', '#d8b050', .2, me=1))
def potion():
    tour(doux([(0, -.75), (.40, -.75), (.62, -.57), (.66, -.30), (.52, 0), (.21, .28), (.17, .60), (.23, .66), (.23, .72), (0, .72)]), 0, 0, 0, mat('vf', '#8a2be8', .05, coat=1, em=.55)); cyl(0, 0, .70, .16, .24, mat('b', '#a07040', .8, bump=.5, bs=20)); tore(0, 0, .30, .21, .035, mat('co', '#caa24a', .3, me=1)); [boule(math.cos(i) * .35, -.50, -.45 + i * .09, .05, mat('bu', '#e8b8ff', .1, em=1.2)) for i in range(7)]
def poivre():
    n = mat('bois', '#5a2c14', .28, coat=.8, bump=.08, bs=8); tour([(0, -1.), (.42, -1.), (.44, -.85), (.30, -.62), (.26, -.2), (.36, .12), (.36, .22), (.30, .30), (.30, .34), (.38, .42), (.40, .62), (.26, .80), (.12, .84), (0, .84)], 0, 0, 0, n); l = mat('la', '#d8b468', .2, me=1); boule(0, 0, .92, .10, l); cyl(0, 0, .30, .31, .04, l)
def cafe():
    b = mat('t', '#f2ede2', .18, coat=1); tour([(0, -.55), (.40, -.55), (.46, -.48), (.60, .45), (.62, .5), (.57, .5), (.52, .30), (0, .30)], 0, 0, 0, b); cyl(0, 0, .30, .54, .06, mat('k', '#2a1208', .1, coat=1), bev=0); tore(.66, 0, 0, .28, .07, b, rot=(90, 0, 0)); boule(-.1, 0, .36, .14, mat('mo', '#c89058', .6), ech=(1.7, 1, .15))
def champagne():
    v = mat('v', '#123d1c', .07, coat=1); o = mat('or', '#d9a83a', .3, me=1, bump=.5, bs=24); tour([(0, -1.2), (.36, -1.2), (.38, -1.12), (.38, -.2), (.30, .12), (.15, .45), (.13, .85), (0, .85)], 0, 0, 0, v, rot=(0, 14, 0)); tour([(.155, .36), (.165, .45), (.145, .9), (.15, 1.0), (.17, 1.03), (.17, 1.12), (.10, 1.2), (0, 1.21)], 0, 0, 0, o, rot=(0, 14, 0)); tour([(.388, -.95), (.39, -.94), (.39, -.42), (.388, -.41)], 0, 0, 0, mat('e', '#f0e6cc', .6), rot=(0, 14, 0)); tour([(.392, -.72), (.394, -.71), (.394, -.63), (.392, -.62)], 0, 0, 0, o, rot=(0, 14, 0))
def gateau():
    g = mat('gg', '#d89a4a', .8, bump=.6, bs=26); c = mat('cc', '#fff4e6', .45, sss=.3, bump=.06, bs=8); f = mat('ff', '#e01828', .2, coat=.9, bump=.2, bs=30); P = [(-.95, -.45), (.95, -.45), (.95, .12), (-.95, .42)]
    for z, h, m, e in ((-.62, .34, g, 0), (-.28, .10, c, .03), (-.18, .34, g, 0), (.16, .16, c, .04)): forme([(-1.0 - e, -.10 - e), (.85 + e, -.72 - e), (.95 + e, 0), (.85 + e, .72 + e), (-1.0 - e, .10 + e)], h, m, 0, 0, z, bev=.03, rot=(0, 0, 28))
    boule(.35, .1, .46, .24, f, ech=(1, 1, 1.1)); boule(-.12, -.06, .36, .10, c); boule(.70, .42, .38, .13, c)
def pile(): k = mat('noir', '#1f5fc8', .3, coat=.6); o = mat('cu', '#e08a20', .25, me=.8); cyl(0, 0, -.9, .42, 1.2, k, rot=(0, 0, 0), bev=.03); cyl(0, 0, .30, .424, .52, o, bev=.03); cyl(0, 0, .80, .17, .12, mat('ac', '#d8dce0', .2, me=1), bev=.02); b = mat('bl', '#ffffff', .5, em=.4); box(0, -.42, .50, .24, .02, .06, b, 0); box(0, -.42, .41, .06, .02, .24, b, 0)
def pneu():
    n = mat('pn', '#161618', .75, bump=.3, bs=30); tore(0, 0, 0, .68, .30, n, rot=(90, 0, 18)); a = mat('al', '#d0d6dc', .22, me=1); cyl(0, .12, 0, .46, .08, mat('fo', '#3a3e44', .4, me=1), rot=(90, 0, 18)); cyl(.03, -.10, 0, .40, .06, a, rot=(90, 0, 18), bev=.02); [cyl(.05 + math.cos(i * 1.2566) * .25 * .95, -.17 + math.cos(i * 1.2566) * .08, math.sin(i * 1.2566) * .25, .075, .03, mat('tr', '#0c0d10', .6), rot=(90, 0, 18), bev=0) for i in range(5)]; cyl(.05, -.17, 0, .09, .05, mat('rg', '#c01818', .3, coat=.6), rot=(90, 0, 18))
    for i in range(30): t = i / 30 * 6.283; q = math.radians(18); X, Z = math.cos(t) * .97, math.sin(t) * .97; box(X * math.cos(q), X * math.sin(q), Z - .05, .10, .34, .10, n, .02, rot=(0, -math.degrees(t), 18))
F = dict(piment=piment, glacon=glacon, gomme=gomme, citron=citron, boule=boule_, potion=potion, poivre=poivre, cafe=cafe, champagne=champagne, gateau=gateau, pile=pile, pneu=pneu)
for n in sys.argv[2:] or ORDRE:
    random.seed(4); vide(); F[n](); ciel('#5a6a86', .55); lampe(-3, -4.5, 5, 620, '#ffe2c0', 1.0, 'AREA', 2.2, cible=(0, 0, 0)); lampe(4, -2, 2.5, 260, '#8ab4ff', 1.0, 'AREA', 2, cible=(0, 0, 0)); lampe(0, 3.5, 4, 500, '#ffffff', 1.0, 'AREA', 2, cible=(0, 0, 0))
    camera((0, -7, 2.4 if n in ('cafe', 'gateau') else 1.0), (0, 0, 0), 50, ortho=2.9); rend(f'{D}/{n}.png', 384, 384, 48, alpha=True)
