"""Le vaisseau « Odyssée » vu de dessus, calculé avec Blender (Cycles).
  python3 vaisseau.py [essai]     essai = petite image rapide
Sorties dans ../img : vaisseau.webp (plein soleil), vaisseau_feux.webp (hublots seuls), vaisseau_alarme.webp (gyrophares rouges seuls),
antenne.webp (antenne du radar, que le jeu fait tourner) et vaisseau.json (repères : tuyères, tourelles, feux)."""
import sys, os, json, math, random
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI)
from kit import *
import bpy

ESSAI = 'essai' in sys.argv
SORTIE = os.path.join(ICI, '..', 'img'); TMP = '/tmp/vaisseau'; os.makedirs(TMP, exist_ok=True); os.makedirs(SORTIE, exist_ok=True)
LARG, HAUT = 14.4, 21.6           # champ de la caméra, en mètres du modèle
PX, PY = (512, 768) if ESSAI else (1024, 1536)
R = random.Random(11)
REP = {'champ': [LARG, HAUT]}


def lerp(a, b, t): return a + (b - a) * t


def vitre(nom, quad, mat, mu=.1, mv=.16, meneaux=0, mmat=None):
    """Vitre posée sur une face inclinée : quad = bas gauche, bas droit, haut droit, haut gauche."""
    a, b, c, d = [Vector(p) for p in quad]
    n = (b - a).cross(d - a).normalized()
    if n.z < 0: n = -n
    P = lambda u, v: lerp(lerp(a, b, u), lerp(d, c, u), v) + n * .012
    o = objet(nom, [P(mu, mv), P(1 - mu, mv), P(1 - mu, 1 - mv), P(mu, 1 - mv)], [(0, 1, 2, 3)], mat, 0)
    for i in range(meneaux):
        u = (i + 1) / (meneaux + 1); w = .012
        objet(nom + 'm', [P(u - w, mv) + n * .01, P(u + w, mv) + n * .01, P(u + w, 1 - mv) + n * .01, P(u - w, 1 - mv) + n * .01], [(0, 1, 2, 3)], mmat, 0)
    return o


def construit():
    s = vide()
    blanc = peinture('blanc', (.56, .58, .6), rug=.46, panneaux=.8)
    clair = peinture('clair', (.38, .4, .43), rug=.5, panneaux=1.1)
    gris = peinture('gris', (.17, .19, .22), rug=.5, panneaux=1.5)
    sombre = peinture('sombre', (.05, .055, .065), rug=.42, metal=.5, panneaux=2, usure=.5)
    orange = peinture('orange', (.72, .17, .02), rug=.5, panneaux=1.4, usure=.9)
    jaune = peinture('jaune', (.7, .43, .03), rug=.5, panneaux=1.6, usure=.9)
    marine = peinture('marine', (.04, .1, .24), rug=.45, panneaux=1.4)
    cotes = peinture('cotes', (.33, .35, .38), rug=.5, panneaux=5, larg=.12, haut=3, lignes=4, bosse=.9, tons=.9)   # tôle nervurée des conteneurs
    acier = metal('acier', (.5, .52, .55), rug=.35)
    noir = metal('noir', (.035, .035, .04), rug=.5, met=.75)
    cuivre = metal('cuivre', (.75, .38, .2), rug=.35)
    orf = feuille_or(); sol = panneau_solaire(); vit = verre()
    fen = lumiere('fenetre', (1, .78, .48), 7, 'B'); cyan = lumiere('cyan', (.3, .85, 1), 9, 'B'); pare = lumiere('parebrise', (.45, .85, 1), 2.2, 'B')
    alarme = lumiere('alarme', (1, .04, .015), 900, 'C')
    marque = peinture('marque', (.12, .13, .15), rug=.6, panneaux=9, usure=.3)

    # ----- fuselage -----
    ST = [(9.75, .78, .42), (9.3, 1.08, .58), (7.6, 1.46, .8), (5.2, 1.8, 1.0), (2.8, 1.95, 1.05), (-2.8, 1.95, 1.05), (-5.2, 1.75, 1.0), (-7.4, 1.4, .9), (-8.5, 1.15, .8)]
    coque('coque', ST, blanc, .06)
    coque('radome', [(10.12, .5, .22), (9.75, .78, .42)], sombre, .03)
    # plaques de blindage rapportées sur le dos, bras de capteurs à l'avant
    for x, y, lx, ly, mt in [(-.86, 4.3, .5, 1.5, clair), (.86, 4.3, .5, 1.5, clair), (.84, -1.2, .56, 2.4, clair), (-.86, -3.9, .5, 1.7, gris), (.86, -3.9, .5, 1.7, gris), (0, 8.5, 1.3, .9, clair)]:
        boite('plaque', (lx, ly, .05), (x, y, 1.05 if y < 6 else .72), mt, .012)
    for sx in (-1, 1):
        prisme('bras_av', [(sx * 1.3, 5.3), (sx * 2.02, 5.75), (sx * 1.86, 8.9), (sx * 1.6, 8.9)], .05, .42, clair, .04)
        boite('capteur', (.2, .7, .16), (sx * 1.73, 8.95, .28), sombre, .03); boite('bras_b', (.3, .1, .012), (sx * 1.74, 8.3, .425), orange, 0)
    # parabole de communication
    boule('parabole', .44, (0, 5.85, 1.12), blanc, (1, 1, .28), 32); cyl('par_c', .035, .34, (0, 5.85, 1.36), noir, 'Z', n=8, biseau=0); boule('par_t', .07, (0, 5.85, 1.52), acier, seg=12)
    def w_h(y):
        for (y0, w0, h0), (y1, w1, h1) in zip(ST, ST[1:]):
            if y1 <= y <= y0:
                t = (y - y0) / (y1 - y0); return lerp(w0, w1, t), lerp(h0, h1, t)
        return ST[-1][1:]
    # tranchée technique sur le dos, bourrée de tuyauterie
    boite('tranchee', (.95, 9.9, .07), (0, -.35, 1.045), sombre, .015)
    for sx in (-1, 1): boite('rive', (.07, 9.9, .13), (sx * .51, -.35, 1.07), gris, .015)
    semis('tr', [(-.44, .44, -5.2, 4.5, 1.08, 120)], [gris, noir, cuivre], 3)
    for x, y0, y1, r, m in [(-.3, -4.6, 1.2, .05, acier), (-.18, -2.0, 4.2, .035, cuivre), (.22, -5.0, -.5, .06, acier), (.34, .2, 4.3, .04, orange), (.08, -3.2, 2.5, .03, acier)]:
        cyl('tuyau', r, y1 - y0, (x, (y0 + y1) / 2, 1.2), m, 'Y', n=12, biseau=0)
    # petits équipements sur le dos, de part et d'autre
    Z = []
    for sx in (-1, 1):
        for y0, y1 in [(-5.0, -3.1), (-2.6, -1.9) if sx < 0 else (-2.6, .2), (2.0, 2.6) if sx < 0 else (.9, 2.6), (3.9, 4.8)]:
            a, b = sorted((sx * .62, sx * 1.14)); Z.append((a, b, y0, y1, 1.05, int(12 * (y1 - y0))))
    semis('dos', Z, [blanc, gris, noir], 5)
    # bandes de couleur et immatriculation
    boite('bande1', (2.23, .34, .012), (0, 5.05, 1.003), orange, 0)
    boite('bande2', (2.42, .16, .012), (0, -2.95, 1.055), orange, 0); boite('bande3', (2.42, .07, .012), (0, -2.75, 1.055), orange, 0)
    texte('nom', 'GEOGAME 07', (-.86, -.05, 1.052), .42, marque, PI / 2)
    texte('nom2', 'O-07', (.86, 3.25, 1.05), .34, marque, -PI / 2)
    # hublots sur les épaules de la coque
    for sx in (-1, 1):
        y = 6.6
        while y > -5.0:
            w, h = w_h(y)
            if R.random() < .82 and not (5.9 < y < 8):
                boite('hublot', (.3, .2, .03), (sx * .81 * w, y, .69 * h + .01), fen if R.random() < .72 else vit, .004, (0, sx * math.atan2(.62 * h, .38 * w), 0))
            y -= R.choice([.34, .34, .34, .7])
    # sas d'amarrage
    cyl('sas', .5, .09, (0, 3.2, 1.12), acier, 'Z', biseau=.015); cyl('sas2', .37, .12, (0, 3.2, 1.13), sombre, 'Z', biseau=.015)
    for k in range(4): boule('sasl', .04, (.44 * math.cos(k * PI / 2 + .78), 3.2 + .44 * math.sin(k * PI / 2 + .78), 1.17), cyan)
    boite('sasc', (.5, .05, .02), (0, 3.2, 1.2), jaune, 0); boite('sasc', (.05, .5, .02), (0, 3.2, 1.2), jaune, 0)

    # ----- passerelle -----
    tronc('pont', (1.9, 2.3), (1.15, 1.25), .5, 1.55, (0, 7.0, 0), blanc, .04, (0, -.12))
    f = lambda sx, sy, haut_: (sx * (.575 if haut_ else .95), 7.0 + (-.12 if haut_ else 0) + sy * (.625 if haut_ else 1.15), 1.55 if haut_ else .5)
    vitre('pb', [f(-1, 1, 0), f(1, 1, 0), f(1, 1, 1), f(-1, 1, 1)], pare, .08, .3, 4, noir)
    for sx in (-1, 1):
        q = [f(sx, 1, 0), f(sx, -1, 0), f(sx, -1, 1), f(sx, 1, 1)]
        vitre('pl', q if sx > 0 else [q[1], q[0], q[3], q[2]], pare, .12, .38, 3, noir)
    boite('toit', (.8, .7, .06), (0, 6.85, 1.58), gris, .015); cyl('mat1', .018, 1.5, (.42, 6.4, 2.3), acier, 'Z', n=8, biseau=0); cyl('mat2', .014, 1.0, (-.45, 6.5, 2.05), acier, 'Z', n=8, biseau=0)
    boule('dome', .2, (-.32, 7.05, 1.6), blanc, (1, 1, .7))
    # ----- radar (l'antenne est calculée à part : elle tourne dans le jeu) -----
    cyl('radar_pied', .3, .3, (0, 4.3, 1.2), acier, 'Z', biseau=.02); cyl('radar_axe', .1, .5, (0, 4.3, 1.45), noir, 'Z', biseau=.01)
    REP['radar'] = [0, 4.3]
    # ----- tourelles laser -----
    REP['tourelles'] = []
    def tourelle(x, y, z, a):
        cyl('t_pied', .34, .14, (x, y, z + .07), sombre, 'Z', biseau=.02); boule('t_dome', .26, (x, y, z + .14), clair, (1, 1, .72))
        for d in (-.09, .09):
            o = cyl('t_canon', .035, .62, (x + math.cos(a) * .36 - math.sin(a) * d, y + math.sin(a) * .36 + math.cos(a) * d, z + .2), noir, 'Y', n=10, biseau=0); o.rotation_euler = (-PI / 2, 0, a - PI / 2)
        REP['tourelles'].append([x, y])
    tourelle(-1.02, 5.75, .93, PI * .72); tourelle(1.02, 5.75, .93, PI * .28)

    # ----- modules latéraux -----
    teintes = {(-1, 0): clair, (-1, 1): orange, (-1, 2): clair, (1, 0): marine, (1, 1): clair, (1, 2): clair}
    for sx in (-1, 1):
        for i, yc in enumerate((2.05, 0, -2.05)):
            x = sx * 2.78
            tronc('module', (1.55, 1.82), (1.22, 1.5), -.55, .74, (x, yc, 0), teintes[(sx, i)], .04)
            boite('attache', (.6, .5, .3), (sx * 1.98, yc, .3), gris, .03)
            tronc('capot', (1.0, 1.26), (.86, 1.1), .74, .83, (x, yc, 0), cotes, .015)
            if i == 2: tourelle(x, yc, .83, PI * (1.12 if sx < 0 else -.12))
            elif i == 0: cyl('trappe', .3, .06, (x, yc, .86), sombre, 'Z', biseau=.015); cyl('trappe2', .2, .08, (x, yc, .87), jaune, 'Z', biseau=.01)
            else: semis('mod', [(x - .36, x + .36, yc - .46, yc + .46, .83, 9)], [gris, noir], 20 + sx)
            for dx, dy in ((-.52, -.66), (.52, -.66), (-.52, .66), (.52, .66)): boule('plot', .035, (x + dx, yc + dy, .78), cyan)
    # ----- panneaux solaires -----
    REP['ailes'] = [[-6.78, 0], [6.78, 0]]
    for sx in (-1, 1):
        cyl('bras', .1, 3.4, (sx * 5.05, 0, .3), acier, 'X', n=16, biseau=0)
        for sy in (-1, 1):
            for k in range(2):
                x0 = 3.72 + k * 1.52
                c = [(sx * x0, sy * .2), (sx * (x0 + 1.44), sy * .2), (sx * (x0 + 1.44), sy * (2.15 - k * .12)), (sx * x0, sy * (2.3 - k * .12))]
                prisme('aile', c, .27, .31, sol, .008)
                prisme('cadre', [(sx * (x0 - .03), sy * .16), (sx * (x0 + 1.47), sy * .16), (sx * (x0 + 1.47), sy * .2), (sx * (x0 - .03), sy * .2)], .25, .34, acier, .008)
        boite('bout', (.2, .5, .22), (sx * 6.72, 0, .3), gris, .03)
    # ----- réservoirs dorés, moteurs -----
    for sx in (-1, 1):
        boule('reservoir', .74, (sx * 2.42, -3.95, .2), orf); boule('reservoir', .66, (sx * 2.3, -5.3, .2), orf)
        cyl('sangle', .76, .1, (sx * 2.42, -3.95, .2), acier, 'Y', biseau=.01); cyl('sangle', .68, .1, (sx * 2.3, -5.3, .2), acier, 'Y', biseau=.01)
        x = sx * 3.95
        cyl('nacelle', .86, 3.5, (x, -7.5, .3), blanc, 'Y', n=48, biseau=.03)
        cyl('nez', .86, 1.0, (x, -5.25, .3), clair, 'Y', r2=.58, n=48, biseau=.03); cyl('entree', .6, .16, (x, -4.72, .3), noir, 'Y', r2=.5, n=48, biseau=.02)
        for a in (-.9, -.45, 0, .45, .9): boite('nervure', (.05, 2.6, .05), (x + math.sin(a) * .87, -7.55, .3 + math.cos(a) * .87), gris, .01, (0, a, 0))
        cyl('jonc', 1.05, .12, (x, -9.55, .3), acier, 'Y', n=48, biseau=.01)
        cyl('bague', .885, .34, (x, -6.5, .3), orange, 'Y', n=48, biseau=.01); cyl('bague', .885, .1, (x, -6.85, .3), sombre, 'Y', n=48, biseau=.01); cyl('bague', .9, .5, (x, -8.9, .3), sombre, 'Y', n=48, biseau=.02)
        cyl('tuyere', 1.02, .95, (x, -9.7, .3), noir, 'Y', r2=.72, n=48, biseau=.02)
        boite('carene', (.4, 2.3, .16), (x, -7.6, 1.16), gris, .03); semis('nac', [(x - .16, x + .16, -8.6, -6.6, 1.24, 10)], [noir, clair], 30 + sx)
        prisme('pylone', [(sx * 1.45, -5.7), (sx * 3.3, -6.35), (sx * 3.3, -8.5), (sx * 1.2, -7.75)], .05, .42, clair, .04)
        prisme('pylone_b', [(sx * 1.6, -6.3), (sx * 3.2, -6.85), (sx * 3.2, -7.1), (sx * 1.6, -6.55)], .42, .45, orange, 0)
    tronc('bloc', (2.5, 2.9), (1.8, 2.1), .55, 1.3, (0, -6.5, 0), clair, .04)
    for k in range(7): boite('ouie', (1.3, .09, .05), (0, -7.25 + k * .2, 1.32), noir, .01)
    semis('bl', [(-.8, .8, -6.6, -5.6, 1.3, 16)], [gris, noir, cuivre], 8)
    cyl('col', 1.0, .5, (0, -8.6, .2), acier, 'Y', n=48, biseau=.02)
    cyl('tuyere', 1.2, 1.25, (0, -9.4, .2), noir, 'Y', r2=.62, n=48, biseau=.02); cyl('jonc', 1.02, .12, (0, -9.45, .2), acier, 'Y', n=48, biseau=.01)
    for sx in (-1, 1): cyl('tuyere', .5, .7, (sx * 1.25, -8.75, .15), noir, 'Y', r2=.3, n=32, biseau=.02)
    REP['tuyeres'] = [[-3.95, -10.15, 1.0], [3.95, -10.15, 1.0], [0, -10.0, 1.25], [-1.25, -9.1, .5], [1.25, -9.1, .5]]
    # ----- gyrophares d'alarme -----
    REP['gyros'] = [[0, 6.85, 1.66], [-2.78, 2.05, .95], [2.78, 0, .95], [0, -1.2, 1.3], [0, -5.35, 1.4], [-3.95, -7.6, 1.3], [3.95, -7.6, 1.3], [0, 8.6, .75]]
    for x, y, z in REP['gyros']:
        cyl('gyro_pied', .07, .05, (x, y, z - .05), noir, 'Z', n=12, biseau=0); boule('gyro', .055, (x, y, z), alarme, seg=12)
    REP['gyros'] = [g[:2] for g in REP['gyros']]
    # ----- antenne du radar, dans sa collection -----
    col = bpy.data.collections.new('antenne'); s.collection.children.link(col)
    A = [boite('ant', (1.9, .16, .34), (0, 4.3, 1.86), blanc, .03), boite('ant2', (1.7, .06, .2), (0, 4.3 + .13, 1.86), sombre, .01), boite('ant3', (.16, .5, .1), (0, 4.3 - .2, 1.74), gris, .02),
         cyl('ant4', .03, .7, (.5, 4.3 + .1, 1.75), acier, 'Y', n=8, biseau=0), cyl('ant4', .03, .7, (-.5, 4.3 + .1, 1.75), acier, 'Y', n=8, biseau=0)]
    for o in A:
        for c in list(o.users_collection): c.objects.unlink(o)
        col.objects.link(o)
    return s, col


def webp(src, dst, q=90, taille=None):
    from PIL import Image
    im = Image.open(src)
    if taille: im = im.resize(taille, Image.LANCZOS)
    im.save(dst, 'WEBP', quality=q, method=6)
    print(dst, os.path.getsize(dst) // 1024, 'Ko')


if __name__ == '__main__':
    s, col = construit()
    camera(LARG, HAUT); so = soleil(4.6, 128, 40); mo = monde(.14)
    quoi = [a for a in sys.argv[1:] if a != 'essai'] or ['soleil', 'feux', 'alarme', 'antenne']
    if 'soleil' in quoi:
        allume([]); col.hide_render = True
        rendu(TMP + '/a.png', PX, PY, 48 if ESSAI else 160)
        webp(TMP + '/a.png', SORTIE + '/vaisseau.webp', 92)
    if 'feux' in quoi or 'alarme' in quoi:
        so.data.energy = 0; mo.node_tree.nodes['Background'].inputs['Strength'].default_value = 0; col.hide_render = True
        for g, nom in (('B', 'feux'), ('C', 'alarme')):
            if nom in quoi:
                allume([g]); rendu(TMP + '/' + nom + '.png', PX, PY, 64 if ESSAI else 256, 'Standard')
                webp(TMP + '/' + nom + '.png', SORTIE + '/vaisseau_' + nom + '.webp', 88, None if nom == 'feux' or ESSAI else (PX // 2, PY // 2))
    if 'antenne' in quoi:
        so.data.energy = 4.6; mo.node_tree.nodes['Background'].inputs['Strength'].default_value = .14; allume([])
        for o in s.collection.objects:
            if o.type == 'MESH' or o.type == 'FONT': o.hide_render = True
        col.hide_render = False
        c = s.camera; c.data.ortho_scale = 2.4; c.location = (0, 4.3, 40)
        rendu(TMP + '/ant.png', 170 if not ESSAI else 96, 170 if not ESSAI else 96, 96)
        webp(TMP + '/ant.png', SORTIE + '/antenne.webp', 92)
        REP['antenne'] = 2.4
    json.dump(REP, open(SORTIE + '/vaisseau.json', 'w'))
