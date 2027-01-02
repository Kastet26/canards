# -*- coding: utf-8 -*-
"""Salle simulée pour essayer le capteur sans matériel : un projecteur au plafond, un sol en parquet,
une webcam à côté du projecteur et des joueurs qui marchent sur l'image.

La « webcam » simulée filme ce que l'écran affiche vraiment (lu par capture d'écran) une fois projeté au sol :
perspective, objectif courbe, retard, grain, lumière de la pièce, ombres portées, joueurs éclairés par l'image.
Lancement :  python capteur.py --simulation c960      (voir aussi banc.mjs)
Le fichier donnees/sim.json commande la simulation pendant qu'elle tourne : {"joueurs": 2, "bandes": 0.0, ...}
et donnees/sim_bilan.json reçoit la comparaison entre les pieds trouvés et les vrais.
"""
import json
import math
import threading
import time
from collections import deque
from pathlib import Path

import cv2
import numpy as np

DONNEES = Path(__file__).resolve().parent.parent / 'donnees'
LC, HC = 960, 540

MONTAGES = {
    # le montage de Geoffrey : projecteur sur un trépied à 2,30 m, à 1,90 m du bord d'une image de 2,50 m, webcam collée à l'objectif
    'trepied': dict(proj=(0.0, -3.15, 2.3), cam=(0.15, -3.15, 2.3), vise=(0.0, 0.0, 0), champ=82, k1=-0.07, tir=1.5),
    # la même, mais la webcam à 60 cm de l'objectif
    'trepied60': dict(proj=(0.0, -3.15, 2.3), cam=(0.6, -3.15, 2.3), vise=(0.0, 0.0, 0), champ=82, k1=-0.07, tir=1.5),
    # webcam grand angle à 2,3 m, 25 cm à côté du projecteur, inclinée vers l'image
    'c960': dict(proj=(0.0, -1.25, 2.3), cam=(0.25, -1.30, 2.3), vise=(0.0, 0.05, 0), champ=82, k1=-0.07, tir=0.95),
    # webcam plus étroite, plus en biais, à 40 cm du projecteur
    'c920': dict(proj=(0.0, -1.9, 2.2), cam=(-0.4, -2.1, 2.3), vise=(0.0, 0.1, 0), champ=70, k1=-0.04, tir=1.2),
    # mauvais montage : webcam en face du projecteur (les ombres viennent vers elle)
    'face': dict(proj=(0.0, -1.25, 2.3), cam=(0.0, 1.9, 2.3), vise=(0.0, 0.0, 0), champ=82, k1=-0.07, tir=0.95),
}


def repere(pos, vise):
    """axes droite, bas, avant d'un appareil placé en pos qui regarde le point vise"""
    f = np.array(vise, float) - np.array(pos, float)
    f /= np.linalg.norm(f)
    d = np.cross(f, [0, 0, 1.0])
    if np.linalg.norm(d) < 1e-6:
        d = np.array([1.0, 0, 0])
    d /= np.linalg.norm(d)
    return np.array([d, np.cross(f, d), f])


class Salle:
    def __init__(self, montage='c960'):
        m = MONTAGES.get(montage, MONTAGES['c960'])
        self.Pp, self.Pc = np.array(m['proj'], float), np.array(m['cam'], float)
        self.Rc = repere(self.Pc, m['vise'])
        self.fc = (LC / 2) / math.tan(math.radians(m['champ']) / 2)
        self.k1 = m['k1']
        self.dc = math.hypot(LC, HC) / 2
        # projecteur : chaque coin de l'écran part en ligne droite jusqu'au sol
        Rp = repere(self.Pp, m['vise'])
        coins = []
        for u, v in ((0, 0), (1, 0), (1, 1), (0, 1)):
            d = Rp.T @ np.array([(u - .5) / m['tir'], (v - .5) * 9 / 16 / m['tir'], 1.0])
            coins.append((self.Pp + d * (-self.Pp[2] / d[2]))[:2])
        self.coins_sol = np.array(coins, np.float32)
        self.Hp = cv2.getPerspectiveTransform(np.float32([[0, 0], [1, 0], [1, 1], [0, 1]]), self.coins_sol)   # écran -> sol
        self.Hpi = np.linalg.inv(self.Hp)
        # pour chaque pixel de la webcam : le point du sol qu'il regarde, puis le point de l'écran qui l'éclaire
        xs, ys = np.meshgrid(np.arange(LC) + .5, np.arange(HC) + .5)
        q = np.stack([(xs - LC / 2) / self.dc, (ys - HC / 2) / self.dc], -1)
        u = q.copy()
        for _ in range(8):
            u = q / (1 + self.k1 * (u ** 2).sum(-1, keepdims=True))
        ray = np.stack([u[..., 0] * self.dc / self.fc, u[..., 1] * self.dc / self.fc, np.ones_like(xs)], -1) @ self.Rc
        s = np.where(ray[..., 2] < -1e-3, -self.Pc[2] / np.minimum(ray[..., 2], -1e-3), 1e6)
        sol = self.Pc[:2] + ray[..., :2] * s[..., None]
        h = np.concatenate([sol, np.ones_like(xs)[..., None]], -1) @ self.Hpi.T
        self.ecr_u = (h[..., 0] / h[..., 2]).astype(np.float32)
        self.ecr_v = (h[..., 1] / h[..., 2]).astype(np.float32)
        dp = np.linalg.norm(np.concatenate([sol, np.zeros_like(xs)[..., None]], -1) - self.Pp, axis=-1)
        chute = (np.linalg.norm(self.Pp) / dp) ** 2 * (self.Pp[2] / dp) / (self.Pp[2] / np.linalg.norm(self.Pp))
        self.chute = np.clip(chute, 0, 3).astype(np.float32)[..., None]
        # parquet : lames de 12 cm, teinte qui change d'une lame à l'autre, joints sombres
        lame = np.floor(sol[..., 0] / .12).astype(int)
        bout = np.floor((sol[..., 1] + lame * .37) / .9).astype(int)
        rng = np.random.default_rng(3)
        teinte = rng.uniform(.82, 1.12, 4096)[(lame * 31 + bout * 17) % 4096]
        joint = (np.abs(sol[..., 0] / .12 - np.round(sol[..., 0] / .12)) < .03) | (np.abs((sol[..., 1] + lame * .37) / .9 - np.round((sol[..., 1] + lame * .37) / .9)) < .006)
        alb = np.stack([.30 * teinte, .40 * teinte, .50 * teinte], -1)          # bleu, vert, rouge : bois clair
        alb[joint] *= .55
        alb[s >= 1e5] = .05
        self.albedo = alb.astype(np.float32)
        self.ambiante = np.array([.020, .022, .026], np.float32)               # pièce presque dans le noir
        self.melange = np.array([[.94, .04, .02], [.05, .9, .05], [.02, .06, .92]], np.float32)   # couleurs du projecteur vues par la webcam
        self.puissance = 1.0
        self.gain = 1.9
        self.bandes = 0.0
        self.grain = 2.2
        self.rng = np.random.default_rng(7)

    def vers_cam(self, X):
        """point de la salle (mètres) -> pixel de la webcam et distance"""
        c = self.Rc @ (np.asarray(X, float) - self.Pc)
        x, y = c[0] / c[2] * self.fc / self.dc, c[1] / c[2] * self.fc / self.dc
        k = 1 + self.k1 * (x * x + y * y)
        return x * k * self.dc + LC / 2, y * k * self.dc + HC / 2, c[2]

    def sol_vers_ecran(self, X, Y):
        h = self.Hpi @ np.array([X, Y, 1.0])
        return h[0] / h[2], h[1] / h[2]

    def ecran_vers_sol(self, u, v):
        h = self.Hp @ np.array([u, v, 1.0])
        return h[0] / h[2], h[1] / h[2]

    def rend(self, S, joueurs):
        """S : ce que l'écran affiche (BGR 8 bits). joueurs : listes de disques (x, y, z, rayon, couleur). Renvoie l'image de la webcam."""
        hs, ws = S.shape[:2]
        Sl = np.power(S.astype(np.float32) / 255, 2.2) @ self.melange.T + .004
        Sl = cv2.GaussianBlur(Sl, (0, 0), .6)
        proj = cv2.remap(Sl, self.ecr_u * ws - .5, self.ecr_v * hs - .5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
        proj *= self.chute * self.puissance
        disques = sorted((d for j in joueurs for d in j), key=lambda d: -np.linalg.norm(np.array(d[:3]) - self.Pc))
        if disques:                                   # ombres portées sur le sol
            ombre = np.full((HC, LC), 255, np.uint8)
            for x, y, z, r, _ in disques:
                k = self.Pp[2] / (self.Pp[2] - z)
                q = self.Pp + (np.array([x, y, z]) - self.Pp) * k
                px, py, dist = self.vers_cam([q[0], q[1], 0])
                if dist > .1:
                    cv2.circle(ombre, (int(px), int(py)), max(1, int(r * k * self.fc / dist)), 0, -1, cv2.LINE_AA)
            proj *= (cv2.GaussianBlur(ombre, (0, 0), 2.0).astype(np.float32) / 255)[..., None]
        img = self.albedo * (self.ambiante + proj)
        for x, y, z, r, coul in disques:              # les joueurs, éclairés par la pièce et par l'image projetée
            px, py, dist = self.vers_cam([x, y, z])
            if dist < .1:
                continue
            k = self.Pp[2] / (self.Pp[2] - z)
            q = self.Pp + (np.array([x, y, z]) - self.Pp) * k
            u, v = self.sol_vers_ecran(q[0], q[1])
            lum = np.zeros(3, np.float32)
            if 0 <= u < 1 and 0 <= v < 1:
                dq = np.linalg.norm(q - self.Pp)
                lum = Sl[int(v * hs), int(u * ws)] * self.puissance * (np.linalg.norm(self.Pp) / dq) ** 2 * k * k * .8
            c = np.array(coul, np.float32) * (self.ambiante * 1.2 + lum)
            cv2.circle(img, (int(px), int(py)), max(1, int(r * self.fc / dist)), [float(v) for v in c], -1, cv2.LINE_AA)
        img *= self.gain
        if self.bandes:                               # projecteur à roue de couleurs : bandes qui changent à chaque image
            y = np.arange(HC, dtype=np.float32)[:, None, None]
            ph = self.rng.uniform(0, 6.28, 3).astype(np.float32)
            img *= 1 + self.bandes * np.sin(y / 23.0 + ph[None, None, :])
        np.clip(img, 0, 1, out=img)
        img = cv2.GaussianBlur(cv2.pow(img, 1 / 2.2), (0, 0), .9) * 255
        img += self.rng.normal(0, self.grain, img.shape).astype(np.float32)
        return np.clip(img, 0, 255).astype(np.uint8)


def joueur(x, y, cap, pas, taille=1.7, tenue=0):
    """un joueur debout en (x, y), tourné vers cap : pile de disques (x, y, hauteur, rayon, couleur bleu-vert-rouge)"""
    e = taille / 1.7
    tenues = [dict(chaussure=(.05, .05, .06), jambe=(.30, .17, .10), haut=(.12, .12, .62), peau=(.38, .45, .62), cheveux=(.04, .05, .07)),
              dict(chaussure=(.75, .75, .75), jambe=(.035, .035, .04), haut=(.40, .42, .40), peau=(.36, .44, .60), cheveux=(.25, .45, .60)),
              dict(chaussure=(.10, .25, .50), jambe=(.45, .40, .36), haut=(.20, .55, .25), peau=(.30, .38, .52), cheveux=(.03, .03, .03))]
    T = tenues[tenue % 3]
    ax, ay = math.cos(cap), math.sin(cap)
    d = []
    for cote in (-1, 1):
        dec = cote * pas * .16 * e                      # une jambe avance, l'autre recule
        px, py = x - ay * cote * .1 * e + ax * dec, y + ax * cote * .1 * e + ay * dec
        d.append((px + ax * .05 * e, py + ay * .05 * e, .03, .075 * e, T['chaussure']))
        d.append((px - ax * .04 * e, py - ay * .04 * e, .04, .06 * e, T['chaussure']))
        for i in range(10):
            z = (.08 + i * .08) * e
            f = i / 9
            d.append((px * (1 - f * .5) + x * f * .5, py * (1 - f * .5) + y * f * .5, z, (.06 + .02 * f) * e, T['jambe']))
    for i in range(9):
        d.append((x, y, (.86 + i * .07) * e, (.15 + .03 * math.sin(i / 8 * math.pi)) * e, T['haut']))
    for cote in (-1, 1):
        for i in range(6):
            d.append((x - ay * cote * .21 * e, y + ax * cote * .21 * e, (.85 + i * .1) * e, .045 * e, T['haut'] if i > 1 else T['peau']))
    d.append((x, y, 1.50 * e, .085 * e, T['peau']))
    d.append((x, y, 1.60 * e, .10 * e, T['cheveux']))
    return d


def trajet(i, t):
    """où est le joueur i à l'instant t : (x, y, cap, pas, taille, tenue)"""
    if i == 0:      # fait le tour de l'image
        a = t * .55
        return .75 * math.cos(a), .6 * math.sin(a) + .05, a + math.pi / 2, math.sin(t * 5), 1.75, 0
    if i == 1:      # un enfant qui traverse en diagonale, s'arrête, repart
        ph = (t * .22) % 2
        k = ph if ph < 1 else 2 - ph
        k = min(1, max(0, (k - .15) / .7))
        marche = 0 < k < 1
        return -.9 + 1.8 * k, .55 - 1.0 * k, (-.5 if ph < 1 else 2.6), math.sin(t * 6) if marche else 0, 1.25, 2
    return -.55, .5, 1.2, 0, 1.7, 1     # un adulte immobile, pantalon noir, haut gris comme le sol


class CameraSimulee:
    """même usage que la classe Camera du capteur, mais les images viennent de la salle simulée"""

    def __init__(self, ecran, montage='c960'):
        self.ecran = ecran
        self.salle = Salle(montage)
        self.cond = threading.Condition()
        self.image, self.t, self.n = None, 0.0, 0
        self.infos = dict(ok=False, ips=0, l=LC, h=HC, expo=None, gain=None, pilote='simulation', index=0)
        self.capteur = None
        self.ctl = dict(joueurs=0, bandes=0.0, expo_fixe=True, retard=.11, vitesse=1.0)
        self.verite = deque(maxlen=200)
        self.expo = -5
        self.raz = None
        self.ambiante0 = self.salle.ambiante.copy()
        self.bilan = dict(images=0, vrais=0, trouves=0, faux=0, err=[], par_joueur={})
        threading.Thread(target=self._boucle, daemon=True, name='webcam simulée').start()

    def regle(self, nom, v=None):
        if nom == 'expo' and self.ctl.get('expo_fixe'):
            self.expo = -5 if v is None else int(v)
            self.infos['expo'] = self.expo
            self.salle.gain = 1.9 * 2.0 ** (self.expo + 6)      # à -5 le blanc est brûlé, à -6 il est juste

    def attend(self, n_prec, delai=1.0):
        with self.cond:
            if self.n <= n_prec:
                self.cond.wait(delai)
            return (self.t, self.image, self.n) if self.n > n_prec else (0, None, n_prec)

    def _lit_ctl(self):
        try:
            self.ctl.update(json.loads((DONNEES / 'sim.json').read_text()))
        except Exception:
            pass
        self.salle.bandes = float(self.ctl.get('bandes', 0))
        self.salle.ambiante = self.ambiante0 * float(self.ctl.get('ambiante', 1))
        self.salle.grain = float(self.ctl.get('grain', 2.2))
        if self.ctl.get('raz') != self.raz:           # nouveau compte demandé par le banc
            self.raz = self.ctl.get('raz')
            self.remet_bilan()

    def _boucle(self):
        temps, t_ctl, t0 = deque(maxlen=30), 0, time.perf_counter()
        horloge = 0.0
        der = t0
        while True:
            debut = time.perf_counter()
            if debut - t_ctl > .5:
                t_ctl = debut
                self._lit_ctl()
                self._ecrit_bilan()
            horloge += (debut - der) * float(self.ctl.get('vitesse', 1))
            der = debut
            img_e = None
            if self.ecran is not None:
                vus = self.ecran.autour(debut - self.ctl['retard'], .02)
                if vus:
                    img_e = vus[len(vus) // 2][2] if len(vus) == 1 else cv2.addWeighted(vus[0][2], .5, vus[-1][2], .5, 0)
            if img_e is None:
                time.sleep(.05)
                continue
            J, vrais = [], []
            for i in range(int(self.ctl.get('joueurs', 0))):
                if self.ctl.get('seul') is not None and i != self.ctl['seul']:      # {"seul": 2} : ce joueur-là, sans les autres
                    continue
                x, y, cap, pas, taille, tenue = trajet(i, horloge)
                J.append(joueur(x, y, cap, pas, taille, tenue))
                e = taille / 1.7
                ax, ay = math.cos(cap), math.sin(cap)
                deux = [(x - ay * c * .1 * e + ax * c * pas * .16 * e, y + ax * c * .1 * e + ay * c * pas * .16 * e) for c in (-1, 1)]
                vrais.append((i,) + tuple(self.salle.sol_vers_ecran(x, y)) + (x, y, deux))
            img = self.salle.rend(img_e, J)
            t = time.perf_counter()
            temps.append(t)
            if len(temps) > 5:
                self.infos['ips'] = round((len(temps) - 1) / (temps[-1] - temps[0]), 1)
            self.infos['ok'] = True
            self.verite.append((t, vrais))
            with self.cond:
                self.image, self.t, self.n = img, t, self.n + 1
                self.cond.notify_all()
            self._compare(t, vrais)
            time.sleep(max(.001, .0333 - (time.perf_counter() - debut)))

    def _compare(self, t, vrais):
        """compare les pieds annoncés par le capteur (à l'image précédente) aux vrais"""
        c = self.capteur
        if c is None or c.modele is None or c.calage is not None or len(self.verite) < 3:
            return
        tv, vr = self.verite[-2]
        pts = list(c.points)
        b = self.bilan
        b['images'] += 1
        b['vrais'] += len(vr)
        libres = list(range(len(pts)))
        sol = [self.salle.ecran_vers_sol(p[1], p[2]) for p in pts]
        for i, u, v, x, y, deux in vr:
            pj = b['par_joueur'].setdefault(str(i), dict(vus=0, total=0, err=[], nb=0))
            pj['total'] += 1
            a_lui = [k for k in libres if math.hypot(sol[k][0] - x, sol[k][1] - y) < .4]
            if a_lui:                                  # erreur : distance au vrai pied le plus proche
                err = min(min(math.hypot(sol[k][0] - fx, sol[k][1] - fy) for fx, fy in deux) for k in a_lui)
                pj['vus'] += 1
                pj['nb'] += len(a_lui)
                pj['err'].append(err)
                b['trouves'] += 1
                b['err'].append(err)
                for k in a_lui:
                    libres.remove(k)
        b['faux'] += len(libres)

    def _ecrit_bilan(self):
        b = self.bilan
        if not b['images']:
            return
        e = np.array(b['err']) if b['err'] else np.array([0.0])
        res = dict(images=b['images'], joueurs_vus=round(b['trouves'] / max(1, b['vrais']), 3), faux_par_image=round(b['faux'] / b['images'], 3),
                   erreur_mediane_cm=round(float(np.median(e)) * 100, 1), erreur_90_cm=round(float(np.percentile(e, 90)) * 100, 1),
                   par_joueur={k: dict(vu=round(v['vus'] / max(1, v['total']), 3), erreur_cm=round(float(np.median(v['err'])) * 100, 1) if v['err'] else None,
                                       points=round(v['nb'] / max(1, v['vus']), 2))
                               for k, v in b['par_joueur'].items()})
        try:
            (DONNEES / 'sim_bilan.json').write_text(json.dumps(res))
        except Exception:
            pass

    def remet_bilan(self):
        self.bilan = dict(images=0, vrais=0, trouves=0, faux=0, err=[], par_joueur={})
