# Assemble les images du tableau vivant à partir de l'original du Met.
# Usage : python3 fabrique.py <original.jpg> <dossier tableau/>
#   img/toile.webp  : le tableau entier (échelle 0,55)
#   img/tete.webp   : la tête, plus fine (échelle 0,8), recomposée à chaque image
#   img/yeux.webp   : planche des yeux (globes, iris, reflets, paupières)
#   rig.js          : tous les repères, pour le programme
import sys, os, json, cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rig import *
import yeux as Y

def webp(chemin, img, q=90, sans_perte=False):
    from PIL import Image
    im = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGRA2RGBA if img.shape[2] == 4 else cv2.COLOR_BGR2RGB))
    im.save(chemin, 'WEBP', quality=q, lossless=sans_perte, method=6, exact=True)

if __name__ == '__main__':
    im = cv2.imread(sys.argv[1]); dest = sys.argv[2]; os.makedirs(dest + '/img', exist_ok=True)
    rig = dict(src=SRC, ech_toile=ECH_TOILE, ech_tete=ECH_TETE, tete=TETE)
    toile = cv2.resize(im, (round(SRC[0] * ECH_TOILE), round(SRC[1] * ECH_TOILE)), interpolation=cv2.INTER_AREA)
    webp(dest + '/img/toile.webp', toile, 86)
    x0, y0, x1, y1 = TETE
    tete = cv2.resize(im[y0:y1, x0:x1], (round((x1 - x0) * ECH_TETE), round((y1 - y0) * ECH_TETE)), interpolation=cv2.INTER_AREA)
    webp(dest + '/img/tete.webp', tete, 92)
    # planche des yeux : une ligne par œil = globe, puis les paupières ; les iris et reflets à la fin
    e = ECH_TETE; cases = {}; lignes = []
    cw = max(round((PATCH[n][2] - PATCH[n][0]) * e) for n in 'gd') + 2; ch = max(round((PATCH[n][3] - PATCH[n][1]) * e) for n in 'gd') + 2
    ncol = 1 + len(OUVERTURES)
    planche = np.zeros((ch * 2 + 64, cw * ncol, 4), np.uint8)
    rig['yeux'] = {}
    for li, nom in enumerate('gd'):
        px0, py0, px1, py1 = PATCH[nom]; w, h = round((px1 - px0) * e), round((py1 - py0) * e)
        G = Y.globe(im, nom); I, Rf = Y.iris(im, nom)
        def red(a, taille): return cv2.resize(a, taille, interpolation=cv2.INTER_AREA)
        def prem(a):
            # alpha prémultiplié avant de réduire, pour des bords propres
            f = a.astype(np.float32); f[..., :3] *= f[..., 3:4] / 255; return f
        def depr(f):
            al = np.maximum(f[..., 3:4], 1e-3); o = f.copy(); o[..., :3] = np.where(f[..., 3:4] > 0.5, f[..., :3] * 255 / al, 0); return np.clip(o, 0, 255).astype(np.uint8)
        g = red(G, (w, h)); planche[li * ch + 1: li * ch + 1 + h, 1:1 + w, :3] = g; planche[li * ch + 1: li * ch + 1 + h, 1:1 + w, 3] = 255
        for k, c in enumerate(OUVERTURES):
            P = depr(red(prem(Y.paupiere(im, nom, c)), (w, h)))
            X = (k + 1) * cw + 1; planche[li * ch + 1: li * ch + 1 + h, X:X + w] = P
        ti = round(I.shape[0] * e); tr = round(Rf.shape[0] * e)
        Ir = depr(red(prem(I), (ti, ti))); Rr = depr(red(prem(Rf), (tr, tr)))
        yb = ch * 2 + 1; xi = 1 + li * (2 * ti + tr + 8)
        planche[yb:yb + ti, xi:xi + ti] = Ir; planche[yb:yb + tr, xi + ti + 2:xi + ti + 2 + tr] = Rr
        # le même iris en bleu, pour le changement « les yeux bleus » : pupille gardée, anneau clair strié, bord sombre
        fI = Ir.astype(np.float32); yy, xx = np.mgrid[0:ti, 0:ti].astype(np.float32) + 0.5
        dn = np.hypot(xx - ti / 2, yy - ti / 2) / (YEUX[nom]['iris'][2] * e); an = np.arctan2(yy - ti / 2, xx - ti / 2)
        lumI = fI[..., :3].mean(2); det = lumI - cv2.GaussianBlur(lumI, (0, 0), 3)
        stries = 0.5 + 0.5 * np.sin(an * 23 + np.sin(an * 7) * 2) * np.clip((dn - 0.4) * 3, 0, 1)
        bleu = np.array([196, 150, 98], np.float32) * (0.70 + 0.30 * stries[..., None]) + np.array([-30, 20, 60], np.float32) * np.clip(1 - abs(dn - 0.5) * 5, 0, 1)[..., None]
        pup = np.clip((0.46 - dn) / 0.07, 0, 1)[..., None]; limbe = np.clip((dn - 0.80) / 0.2, 0, 1)[..., None]
        ombreI = np.clip(0.62 + 0.38 * (yy / ti) * 1.4, 0, 1)[..., None]              # la paupière fait de l'ombre en haut
        B = (bleu * ombreI + det[..., None] * 1.6) * (1 - pup) * (1 - 0.72 * limbe) + fI[..., :3] * pup
        Ib = np.dstack([np.clip(B, 0, 255), fI[..., 3]]).astype(np.uint8)
        xb = xi + ti + tr + 4; planche[yb:yb + ti, xb:xb + ti] = Ib
        ey = YEUX[nom]
        rig['yeux'][nom] = dict(
            zone=[(px0 - x0) * e, (py0 - y0) * e, w, h],                # où poser l'œil dans la tête
            globe=[1, li * ch + 1, w, h],
            paup=[[(k + 1) * cw + 1, li * ch + 1, w, h] for k in range(len(OUVERTURES))],
            iris=[xi, yb, ti, ti], irisAlt=[xb, yb, ti, ti], reflet=[xi + ti + 2, yb, tr, tr],
            centre=[(ey['iris'][0] - x0) * e, (ey['iris'][1] - y0) * e], rayon=ey['iris'][2] * e,
            pos_reflet=[(ey['reflet'][0] - x0) * e, (ey['reflet'][1] - y0) * e],
            coins=[(ey['haut'][0][0] - x0) * e, (ey['haut'][-1][0] - x0) * e], nez=ey['nez'])
    rig['ouvertures'] = OUVERTURES
    rig['planche'] = [planche.shape[1], planche.shape[0]]
    webp(dest + '/img/yeux.webp', planche, 100, sans_perte=True)
    open(dest + '/rig.js', 'w').write('/* Fabriqué par outils/fabrique.py : ne pas retoucher à la main. */\nwindow.TABLEAU_RIG=' + json.dumps(rig, separators=(',', ':')) + ';\n')
    for f in ('toile', 'tete', 'yeux'): print(f, os.path.getsize(dest + '/img/%s.webp' % f) // 1024, 'Ko')
