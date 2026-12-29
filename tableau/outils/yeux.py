# Fabrique les calques des yeux : globe (blanc de l'œil), iris entier, reflet,
# et les paupières à plusieurs ouvertures (du regard écarquillé à l'œil fermé).
# Usage : python3 yeux.py <original.jpg> <dossier de sortie> [--essai planche.jpg]
import sys, os, json, cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rig import *

def lisse(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def globe(im, nom):
    """Blanc de l'œil peint à neuf, dans les tons du tableau, sans l'iris."""
    x0, y0, x1, y1 = PATCH[nom]; e = YEUX[nom]
    h, w = y1 - y0, x1 - x0
    X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
    # teinte relevée sur le vrai blanc de l'œil (côté éclairé)
    zone = dict(g=(1222, 649, 1237, 660), d=(1462, 642, 1486, 658))[nom]
    ech = im[zone[1]:zone[3], zone[0]:zone[2]].reshape(-1, 3).astype(np.float32)
    clair = np.percentile(ech, 70, axis=0)
    xa, xb = e['haut'][0][0], e['haut'][-1][0]
    cx, cy = (xa + xb) / 2, (courbe(e['haut'])((xa + xb) / 2) + courbe(e['bas'])((xa + xb) / 2)) / 2
    R = (xb - xa) / 2
    u = (X - cx) / R; v = (Y - cy) / R
    # la lumière vient de la gauche : le blanc est clair côté gauche et passe dans l'ombre,
    # chaude et brune, côté droit (relevée sur l'original, à droite de l'iris de l'œil gauche)
    zo = im[645:656, 1287:1298].reshape(-1, 3).astype(np.float32)
    ombre_c = np.percentile(zo, 50, axis=0) * 0.92
    m = lisse(-0.30, 0.62, u)
    g = clair[None, None, :] * (1 - m[..., None]) + ombre_c[None, None, :] * m[..., None]
    mod = 1.0 - 0.10 * np.clip(u * u, 0, 1.2) - 0.22 * np.clip(v * v * 4, 0, 1) + 0.05 * lisse(0.2, -0.8, u)
    g = g * mod[..., None]
    chaud = np.array([78, 104, 158], np.float32)
    k = (0.30 * lisse(0.55, 1.05, np.abs(u)))[..., None]
    g = g * (1 - k) + chaud * k
    rng = np.random.default_rng(7 if nom == 'g' else 11)
    grain = cv2.GaussianBlur(rng.normal(0, 1, (h, w)).astype(np.float32), (0, 0), 1.0) * 7.0
    gros = cv2.GaussianBlur(rng.normal(0, 1, (h, w)).astype(np.float32), (0, 0), 3.5) * 9.0
    g += (grain + gros)[..., None] * np.array([1.0, 0.9, 0.8], np.float32)
    return np.clip(g, 0, 255).astype(np.uint8)

def masque_ouverture(nom, c=0.0, sur=1):
    """Ouverture de l'œil (1 = on voit le globe), bords doux."""
    x0, y0, x1, y1 = PATCH[nom]; e = YEUX[nom]
    X, Y = np.meshgrid((np.arange((x1 - x0) * sur) + 0.5) / sur + x0, (np.arange((y1 - y0) * sur) + 0.5) / sur + y0)
    U, L = bords(nom, X, c)
    return lisse(-0.6, 0.6, Y - U) * lisse(-0.6, 0.6, L - Y)

def bords(nom, X, c):
    e = YEUX[nom]; xa, xb = e['haut'][0][0], e['haut'][-1][0]
    Xc = np.clip(X, xa, xb)
    U0 = courbe(e['haut'])(Xc); L0 = courbe(e['bas'])(Xc); Cr = courbe(e['pli'])(np.clip(X, e['pli'][0][0], e['pli'][-1][0]))
    cp, cm = max(c, 0), max(-c, 0)
    ouv = np.maximum(L0 - U0, 0)
    U = U0 + cp * 0.90 * ouv - cm * 0.62 * np.maximum(U0 - Cr - 3, 0) * lisse(0, 14, ouv)
    L = L0 - cp * 0.10 * ouv + cm * 0.10 * ouv
    return U, L

FONCE = {'g': 0.82, 'd': 0.79}

def iris(im, nom):
    """L'iris entier (la paupière en cache le haut sur le tableau) et son reflet à part."""
    e = YEUX[nom]; cx, cy, r = e['iris']
    T = 72; c0 = T / 2
    # passage en coordonnées polaires autour du centre
    na, nr = 360, 40
    ang = np.linspace(0, 2 * np.pi, na, endpoint=False); rad = (np.arange(nr) + 0.5) * (r + 4) / nr
    A, Rr = np.meshgrid(ang, rad)
    PX = (cx + Rr * np.cos(A)).astype(np.float32); PY = (cy + Rr * np.sin(A)).astype(np.float32)
    pol = cv2.remap(im, PX - 0.5, PY - 0.5, cv2.INTER_LINEAR).astype(np.float32)
    U, L = bords(nom, PX, 0.0)
    ok = (PY > U + 3.5) & (PY < L - 1.5) & (Rr < r - 1.0)
    rx, ry = e['reflet']
    ok &= ((PX - rx) ** 2 + (PY - ry) ** 2) > 7.5 ** 2
    lum = pol.mean(2)
    # le blanc de l'œil ne fait pas partie de l'iris
    ok &= lum < np.percentile(lum[ok], 97) + 6
    prof = np.zeros((nr, 3), np.float32)
    for i in range(nr):
        m = ok[i]
        prof[i] = pol[i][m].mean(0) if m.sum() > 12 else (prof[i - 1] if i else pol[i].mean(0))
    # au bord, le profil se termine par l'anneau sombre du limbe
    for i in range(nr):
        if rad[i] > r - 1.0: prof[i] = prof[i - 1] * 0.985
    # dans l'ombre de la paupière le vrai iris est plus sombre : on garde le détail, pas l'ombre
    detail = np.where(ok[..., None], pol - prof[:, None, :], 0)
    detail = np.concatenate([detail[:, -8:], detail, detail[:, :8]], 1)
    detail = cv2.blur(detail, (9, 3))[:, 8:-8] * 0.6
    plein = prof[:, None, :] + detail
    # retour en image
    yy, xx = np.mgrid[0:T, 0:T] + 0.5
    dx, dy = xx - c0, yy - c0; d = np.hypot(dx, dy); a = (np.arctan2(dy, dx) % (2 * np.pi))
    mx = (a / (2 * np.pi) * na).astype(np.float32); my = (d / (r + 4) * nr - 0.5).astype(np.float32)
    plein_w = np.concatenate([plein, plein[:, :2]], 1)
    spr = cv2.remap(plein_w, mx, np.clip(my, 0, nr - 1), cv2.INTER_LINEAR)
    # pupille : un rien plus sombre au centre, limbe fondu
    spr *= (1 - 0.22 * (1 - lisse(r * 0.28, r * 0.50, d)))[..., None]
    spr *= (1 - 0.12 * lisse(r * 0.80, r, d))[..., None]
    spr *= FONCE[nom]
    rng = np.random.default_rng(3); spr += cv2.GaussianBlur(rng.normal(0, 1, (T, T)).astype(np.float32), (0, 0), 0.9)[..., None] * 2.5
    alpha = 1 - lisse(r - 1.6, r + 1.2, d)
    out = np.dstack([np.clip(spr, 0, 255), alpha * 255]).astype(np.uint8)
    # reflet : la touche claire du peintre, relevée sur l'original
    q = 9; px, py = int(round(rx)), int(round(ry))
    bout = im[py - q:py + q, px - q:px + q].astype(np.float32)
    base = prof[min(nr - 1, int(np.hypot(rx - cx, ry - cy) / (r + 4) * nr))]
    ecart = (bout - base).mean(2)
    al = lisse(18, 70, ecart)
    yy2, xx2 = np.mgrid[0:2 * q, 0:2 * q] + 0.5
    al *= 1 - lisse(5.5, 8.5, np.hypot(xx2 - q, yy2 - q))
    ref = np.dstack([np.clip(bout * 1.03, 0, 255), al * 255]).astype(np.uint8)
    return out, ref

def paupiere(im, nom, c):
    """La peau autour de l'œil pour une ouverture c, avec le trou par où l'on voit le globe."""
    x0, y0, x1, y1 = PATCH[nom]; e = YEUX[nom]
    h, w = y1 - y0, x1 - x0
    X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
    xa, xb = e['haut'][0][0], e['haut'][-1][0]
    U0, L0 = bords(nom, X, 0.0); U, L = bords(nom, X, c)
    Cr = courbe(e['pli'])(np.clip(X, e['pli'][0][0], e['pli'][-1][0]))
    ouv = np.maximum(L0 - U0, 0)
    cp = max(c, 0)
    fin = lisse(0, 10, ouv)                       # rien ne bouge aux deux coins
    A = Cr - 9                                    # au-dessus, la peau ne bouge pas
    Crc = Cr + (0.10 * cp * ouv) * fin            # le pli descend un peu quand l'œil se ferme
    t = 4.5                                       # épaisseur de la ligne des cils, gardée telle quelle
    SY = Y.copy()
    # entre l'ancre et le pli
    m = (Y >= A) & (Y < Crc)
    SY[m] = (A + (Y - A) * (Cr - A) / np.maximum(Crc - A, 1e-3))[m]
    # la paupière elle-même, qui se déplie
    m = (Y >= Crc) & (Y < U - t)
    s = (Y - Crc) / np.maximum(U - t - Crc, 1e-3)
    s2 = np.clip(s, 0, 1) ** (1.0 + 0.35 * cp)                    # le haut de la paupière s'étire moins que le bas
    SY[m] = (Cr + s2 * (U0 - t - Cr))[m]
    m = (Y >= U - t) & (Y <= U + 1.5)
    SY[m] = (U0 + (Y - U))[m]
    # paupière du bas
    Bl = L0 + 16
    m = (Y >= L - 1.5) & (Y < Bl)
    SY[m] = np.where(Y < L, L0 + (Y - L), L0 + (Y - L) * (Bl - L0) / np.maximum(Bl - L, 1e-3))[m]
    mx, my = (X - 0.5).astype(np.float32), (SY - 0.5).astype(np.float32)
    out = cv2.remap(im, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT).astype(np.float32)
    if cp > 0:
        # une peau étirée trois fois montre des stries : on la reprend adoucie, puis on remet le grain du tableau
        doux = cv2.remap(cv2.GaussianBlur(im, (0, 0), 2.6), mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT).astype(np.float32)
        etire = ((Y >= Crc) & (Y < U - t)).astype(np.float32)
        etire = cv2.GaussianBlur(etire, (0, 0), 1.2) * lisse(0.0, 0.5, cp) * fin
        rng = np.random.default_rng(21)
        grain = cv2.GaussianBlur(rng.normal(0, 1, (h, w)).astype(np.float32), (0, 0), 0.9) * 6.0
        out = out * (1 - etire[..., None]) + (doux + grain[..., None]) * etire[..., None]
    # modelé de la paupière dépliée : bombée au milieu, plus sombre vers les cils
    if cp > 0:
        s = np.clip((Y - Crc) / np.maximum(U - t - Crc, 1e-3), 0, 1)
        dans = ((Y >= Crc) & (Y < U - t)).astype(np.float32)
        bombe = 1 + cp * fin * dans * (0.035 * np.sin(np.pi * np.clip(s, 0, 1)) ** 2 - 0.07 * s ** 3)
        out *= cv2.GaussianBlur(bombe.astype(np.float32), (0, 0), 1.5)[..., None]
    # le trou : on voit le globe entre les deux paupières
    trou = lisse(-0.7, 0.7, Y - U) * lisse(-0.7, 0.7, L - Y) * lisse(0.6, 2.6, L - U)
    if cp > 0.5:
        # l'œil se ferme : les cils du haut rejoignent ceux du bas en une ligne sombre
        trait = np.exp(-((Y - (U + 0.3)) / 1.7) ** 2) * lisse(0.5, 1.0, cp) * 0.62 * lisse(0, 8, ouv)
        out = out * (1 - trait[..., None]) + np.array([22, 30, 52], np.float32) * trait[..., None]
    # les coins gardent la peinture d'origine (caroncule, ombre du coin)
    if c <= 0:
        coin_nez = xb if e['nez'] > 0 else xa
        dn = np.abs(X - coin_nez)
        trou *= lisse(3.0, 11.0, dn)
        dz = np.abs(X - (xa if e['nez'] > 0 else xb))
        trou *= lisse(0.5, 4.0, dz)
    alpha = 1 - trou
    # ombre portée de la paupière sur le globe
    omb = lisse(7.0, 0.0, Y - U) * trou * (0.55 - 0.15 * cp)
    sombre = np.array([14, 20, 34], np.float32)
    rgb = out * alpha[..., None] + sombre * (omb * (1 - alpha))[..., None]
    a_tot = alpha + omb * (1 - alpha)
    rgb = np.where(a_tot[..., None] > 1e-3, rgb / np.maximum(a_tot[..., None], 1e-3), out)
    return np.dstack([np.clip(rgb, 0, 255), np.clip(a_tot, 0, 1) * 255]).astype(np.uint8)

def pose(fond, calque, x, y):
    """Pose un calque RGBA sur un fond RGB, au pixel près (x, y peuvent être fractionnaires)."""
    h, w = calque.shape[:2]
    M = np.float32([[1, 0, x], [0, 1, y]])
    c = cv2.warpAffine(calque, M, (fond.shape[1], fond.shape[0]), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0).astype(np.float32)
    a = c[..., 3:4] / 255
    return (fond * (1 - a) + c[..., :3] * a)

def compose(G, I, Rf, P, nom, gx=0.0, gy=0.0):
    x0, y0, x1, y1 = PATCH[nom]; e = YEUX[nom]; cx, cy, r = e['iris']
    f = G.astype(np.float32)
    T = I.shape[0]
    f = pose(f, I, cx + gx - x0 - T / 2, cy + gy - y0 - T / 2)
    q = Rf.shape[0] / 2
    f = pose(f, Rf, e['reflet'][0] + gx * 0.45 - x0 - q, e['reflet'][1] + gy * 0.45 - y0 - q)
    a = P[..., 3:4].astype(np.float32) / 255
    return np.clip(f * (1 - a) + P[..., :3] * a, 0, 255).astype(np.uint8)

if __name__ == '__main__':
    im = cv2.imread(sys.argv[1]); sortie = sys.argv[2]; os.makedirs(sortie, exist_ok=True)
    tout = {}
    for nom in 'gd':
        G = globe(im, nom); I, Rf = iris(im, nom)
        Ps = [paupiere(im, nom, c) for c in OUVERTURES]
        tout[nom] = (G, I, Rf, Ps)
    if '--essai' in sys.argv:
        f = 4; lignes = []
        for nom in 'gd':
            G, I, Rf, Ps = tout[nom]; x0, y0, x1, y1 = PATCH[nom]
            orig = im[y0:y1, x0:x1]
            l1 = [orig] + [compose(G, I, Rf, Ps[2], nom, gx, 0) for gx in (0, -8, 10, 22)]
            if nom == 'd': l1 = [orig] + [compose(G, I, Rf, Ps[2], nom, gx, 0) for gx in (0, -22, -10, 8)]
            l2 = [compose(G, I, Rf, P, nom, 0 if nom == 'g' else -16, 0) for P in (Ps[0], Ps[1], Ps[3], Ps[5], Ps[7])]
            wmax = max(a.shape[1] for a in l1)
            lignes += [np.hstack([cv2.copyMakeBorder(a, 0, 0, 0, wmax - a.shape[1], cv2.BORDER_CONSTANT) for a in l]) for l in (l1, l2)]
        W = max(l.shape[1] for l in lignes)
        pl = np.vstack([cv2.copyMakeBorder(l, 2, 2, 0, W - l.shape[1], cv2.BORDER_CONSTANT) for l in lignes])
        cv2.imwrite(sys.argv[sys.argv.index('--essai') + 1], cv2.resize(pl, None, fx=2.2, fy=2.2, interpolation=cv2.INTER_CUBIC))
    np.save(os.path.join(sortie, 'yeux.npy'), np.array([0]))
    import pickle; pickle.dump(tout, open(os.path.join(sortie, 'yeux.pkl'), 'wb'))
