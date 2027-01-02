#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Capteur de pieds pour les jeux au sol (vidéoprojecteur + webcam).

Une webcam fixée en hauteur, à côté du vidéoprojecteur, regarde l'image projetée au sol.
Ce programme trouve où sont les pieds des joueurs et l'envoie aux pages de jeu du même PC
par WebSocket (ws://127.0.0.1:8765/ws). La page de réglage est servie à http://127.0.0.1:8765/.

Principe. Le projecteur change sans arrêt ce que voit la webcam : un simple détecteur de
mouvement prend donc les animations du jeu pour des joueurs. Ici, le programme lit aussi
ce que l'écran affiche (capture d'écran) et calcule l'image que la webcam DEVRAIT voir si
le sol était vide. Tout ce qui s'en écarte est un joueur, même immobile.
Le calage apprend tout seul : où tombe chaque point de l'écran dans la webcam (mire de
repères), le retard entre l'écran et la webcam, et les couleurs (noir, blanc, damier).

Lancement : lancer.bat sous Windows, ou  python capteur.py
"""
import argparse
import asyncio
import io
import json
import math
import sys
import threading
import time
import traceback
import webbrowser
import zipfile
from collections import deque
from pathlib import Path

import cv2
import numpy as np

VERSION = '1.0'
PORT = 8765
ICI = Path(__file__).resolve().parent
DONNEES = ICI / 'donnees'
CW = 480                 # largeur de l'image de travail de la webcam
SWL = 384                # largeur de la copie réduite de l'écran
GAMMA = 2.2
NIVEAUX = (0, 85, 170, 255)                       # niveaux du damier de couleurs
MIRE = dict(cols=4, rangs=3, cote=0.2, marge=0.05)  # repères, en fractions de la hauteur de la fenêtre
COINS_MAIN = (0, 3, 11, 8)                        # repères à cliquer pour le calage à la main
ORIGINES = ['http://127.0.0.1:%d' % PORT, 'http://localhost:%d' % PORT, 'https://kastet26.github.io']
REGLAGES = dict(cam=0, moniteur=0, sens=5, taille=5, pieds='bas', methode='auto', expo=None, gain=None,
                port=PORT, origines=ORIGINES, garde_bord=False)
K3 = np.ones((3, 3), np.uint8)
K5 = np.ones((5, 5), np.uint8)
ROND7 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
DICO = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50)


def journal(*a):
    """une ligne dans la fenêtre noire et dans donnees/journal.txt"""
    ligne = time.strftime('%H:%M:%S ') + ' '.join(str(x) for x in a)
    try:
        print(ligne, flush=True)
    except Exception:
        pass
    try:
        DONNEES.mkdir(exist_ok=True)
        with open(DONNEES / 'journal.txt', 'a', encoding='utf-8') as f:
            f.write(ligne + '\n')
    except Exception:
        pass


class Echec(Exception):
    """calage impossible : raison courte + phrase pour la page"""
    def __init__(self, raison, texte):
        super().__init__(texte)
        self.raison, self.texte = raison, texte


# ---------------------------------------------------------------- repères de la mire

def detecte_marques(gris):
    """repères ArUco 0 à 11 d'une image grise : {numéro: 4 coins (haut gauche, haut droit, bas droit, bas gauche)}"""
    trouve = {}
    for essai in range(3):
        p = cv2.aruco.DetectorParameters()
        p.adaptiveThreshWinSizeMin, p.adaptiveThreshWinSizeMax, p.adaptiveThreshWinSizeStep = 5, 61, 8
        p.minMarkerPerimeterRate = 0.02
        p.cornerRefinementMethod = cv2.aruco.CORNER_REFINE_SUBPIX
        img = gris
        if essai == 1:                       # image pâle ou sombre : on renforce le contraste
            img = cv2.createCLAHE(3.0, (8, 8)).apply(gris)
        elif essai == 2:                     # image petite : on l'agrandit
            img = cv2.resize(gris, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
        coins, ids, _ = cv2.aruco.ArucoDetector(DICO, p).detectMarkers(img)
        if ids is not None:
            for c, i in zip(coins, ids.ravel()):
                if 0 <= int(i) < MIRE['cols'] * MIRE['rangs'] and int(i) not in trouve:
                    trouve[int(i)] = c.reshape(4, 2).astype(np.float64) / (2 if essai == 2 else 1)
        if len(trouve) >= 10:
            break
    return trouve


def fenetre_depuis_marques(marques):
    """place de la fenêtre du navigateur dans l'écran (ox, oy, largeur, hauteur) d'après les repères vus dans la capture"""
    a, b, C, R = MIRE['marge'], MIRE['cote'], MIRE['cols'] - 1, MIRE['rangs'] - 1
    A, y = [], []
    for i, c in marques.items():
        k, r = i % MIRE['cols'], i // MIRE['cols']
        fx, fy = a - k / C * (2 * a + b), a + r / R * (1 - 2 * a - b)
        for (X, Y), plus in ((c[0], 0.0), (c[2], b)):
            A.append([1, 0, k / C, fx + plus]); y.append(X)
            A.append([0, 1, 0, fy + plus]); y.append(Y)
    s, *_ = np.linalg.lstsq(np.array(A, float), np.array(y, float), rcond=None)
    return [float(v) for v in s]


# ---------------------------------------------------------------- géométrie écran <-> webcam

class Geometrie:
    """écran (fractions 0..1 du moniteur) <-> pixels de la webcam : homographie + courbure de l'objectif"""

    def __init__(self, H, k1, lc, hc):
        self.H = np.asarray(H, np.float64).reshape(3, 3)
        self.Hi = np.linalg.inv(self.H)
        self.k1, self.lc, self.hc = float(k1), int(lc), int(hc)
        self.c = np.array([lc / 2, hc / 2])
        self.d = math.hypot(lc, hc) / 2

    def _courbe(self, p):
        q = (p - self.c) / self.d
        return q * (1 + self.k1 * (q ** 2).sum(-1, keepdims=True)) * self.d + self.c

    def _droit(self, p):
        q = (p - self.c) / self.d
        u = q.copy()
        for _ in range(8):
            u = q / (1 + self.k1 * (u ** 2).sum(-1, keepdims=True))
        return u * self.d + self.c

    def vers_cam(self, uv):
        uv = np.asarray(uv, np.float64).reshape(-1, 2)
        h = np.c_[uv, np.ones(len(uv))] @ self.H.T
        return self._courbe(h[:, :2] / h[:, 2:3])

    def vers_ecran(self, p):
        p = self._droit(np.asarray(p, np.float64).reshape(-1, 2))
        h = np.c_[p, np.ones(len(p))] @ self.Hi.T
        return h[:, :2] / h[:, 2:3]

    @staticmethod
    def ajuste(uv, cam, lc, hc):
        """meilleure géométrie pour des points vus à la fois dans l'écran (uv) et dans la webcam ; renvoie (géométrie, écart en pixels)"""
        uv = np.asarray(uv, np.float64).reshape(-1, 2)
        cam = np.asarray(cam, np.float64).reshape(-1, 2)

        def essai(k1):
            g = Geometrie(np.eye(3), k1, lc, hc)
            H, _ = cv2.findHomography(uv, g._droit(cam), 0)
            if H is None:
                return None, 1e9
            g = Geometrie(H, k1, lc, hc)
            return g, float(np.sqrt(((g.vers_cam(uv) - cam) ** 2).sum(1).mean()))

        if len(uv) < 16:
            return essai(0.0)
        meilleur = min((essai(k) for k in np.linspace(-0.4, 0.4, 17)), key=lambda r: r[1])
        pas = 0.05
        for _ in range(6):                   # recherche plus fine autour du meilleur
            for k in (meilleur[0].k1 - pas, meilleur[0].k1 + pas):
                r = essai(k)
                if r[1] < meilleur[1]:
                    meilleur = r
            pas /= 2
        return meilleur


# ---------------------------------------------------------------- modèle : ce que la webcam doit voir

def lin8(img):
    """image 8 bits -> lumière linéaire 0..1"""
    return np.power(img.astype(np.float32) / 255, GAMMA)


class Modele:
    """Tout ce que le calage a appris. Sert à prévoir l'image de la webcam et à en tirer le masque des joueurs."""

    def __init__(self, d):
        self.d = d
        self.geo = Geometrie(d['H'], d['k1'], d['lc'], d['hc'])
        # on ne travaille que sur le morceau de la webcam qui contient l'image projetée, ramené à 480 pixels de large
        coins = self.geo.vers_cam([[0, 0], [1, 0], [1, 1], [0, 1]])
        lc, hc = self.geo.lc, self.geo.hc
        mg = 8 + .04 * float(np.ptp(coins[:, 0]))
        x0, x1 = int(max(0, coins[:, 0].min() - mg)), int(min(lc, coins[:, 0].max() + mg))
        y0, y1 = int(max(0, coins[:, 1].min() - mg)), int(min(hc, coins[:, 1].max() + mg))
        if x1 - x0 < 40 or y1 - y0 < 30:
            x0, y0, x1, y1 = 0, 0, lc, hc
        self.zone = (x0, y0, x1, y1)
        self.e = max((x1 - x0) / CW, (y1 - y0) / 400)          # pixels de webcam par pixel de travail
        self.cw, self.ch = max(16, int(round((x1 - x0) / self.e))), max(16, int(round((y1 - y0) / self.e)))
        self.latence = float(d.get('latence', 0.12))
        self.tol = float(d.get('tol', 1.0))
        # écart toléré entre la webcam et l'image attendue : sa + sb × lumière attendue (mesurés au calage sur ce matériel)
        self.sa, self.sb = float(d.get('sa', .045)), float(d.get('sb', .10))
        self.bandes = bool(d.get('bandes', False))
        self.couleurs = 'Bk' in d and d['Bk'] is not None
        # pour chaque pixel de l'image de travail : sa place dans l'écran
        xs, ys = np.meshgrid((np.arange(self.cw) + .5) * self.e + x0, (np.arange(self.ch) + .5) * self.e + y0)
        uv = self.geo.vers_ecran(np.c_[xs.ravel(), ys.ravel()]).reshape(self.ch, self.cw, 2)
        self.u, self.v = uv[..., 0].astype(np.float32), uv[..., 1].astype(np.float32)
        dedans = (self.u > .004) & (self.u < .996) & (self.v > .004) & (self.v < .996)
        self.dedans = dedans
        if self.couleurs:
            self.Bk = np.asarray(d['Bk'], np.float32)
            self.Rg = np.asarray(d['Rg'], np.float32)
            self.phi = np.asarray(d['phi'], np.float32).reshape(1, 1, 3)
            self.table = self._table(np.asarray(d['lut'], np.float32))
            self.valide = cv2.erode((dedans & np.asarray(d['valide'], bool)).astype(np.uint8), K3) > 0
        else:
            self.valide = cv2.erode(dedans.astype(np.uint8), K3) > 0
        self.aire = int(self.valide.sum())
        self.quad_cam = coins
        self.quad = (coins - (x0, y0)) / self.e
        self.cote = float(np.mean([np.linalg.norm(self.quad[i] - self.quad[(i + 1) % 4]) for i in range(4)]))
        k = 2 * max(2, int(round(.008 * self.cote))) + 1       # marge d'alignement : 0,8 % de l'image de chaque côté
        self.K_env = np.ones((k, k), np.uint8)
        k = 2 * max(3, int(round(.014 * self.cote))) + 1
        self.K_colle = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
        self._cartes = {}
        self.gain = np.ones(3, np.float32)

    @staticmethod
    def _table(lut):
        """damier 4×4×4 (réponse en gamma) -> table fine 33×33×33 en lumière linéaire"""
        t = lut
        for axe in range(3):
            p = np.linspace(0, len(NIVEAUX) - 1, 33)
            i0 = np.clip(np.floor(p).astype(int), 0, len(NIVEAUX) - 2)
            f = (p - i0).reshape([-1 if a == axe else 1 for a in range(4)]).astype(np.float32)
            t = np.take(t, i0, axis=axe) * (1 - f) + np.take(t, i0 + 1, axis=axe) * f
        return np.power(np.maximum(t, 0), GAMMA).astype(np.float32)

    def travail(self, img):
        """image de la webcam -> image de travail (la zone utile, réduite)"""
        x0, y0, x1, y1 = self.zone
        return cv2.resize(img[y0:y1, x0:x1], (self.cw, self.ch), interpolation=cv2.INTER_AREA)

    def vers_plein(self, p):
        """pixels de travail -> pixels de la webcam"""
        return (np.asarray(p, float) + .5) * self.e + self.zone[:2]

    def cartes(self, hs, ws):
        if (hs, ws) not in self._cartes:
            self._cartes[(hs, ws)] = (self.u * ws - .5, self.v * hs - .5)
        return self._cartes[(hs, ws)]

    def prevoit(self, S):
        """image réduite de l'écran (BGR 8 bits) -> image attendue dans la webcam (travail, gamma 0..1)"""
        q = (S.astype(np.uint16) * 32 + 127) // 255
        n = self.table[q[..., 0], q[..., 1], q[..., 2]]
        n = n + self.phi * n.reshape(-1, 3).mean(0)
        mx, my = self.cartes(*S.shape[:2])
        nc = cv2.remap(n, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
        R = self.Bk + self.Rg * nc
        np.clip(R, 0, 1, out=R)
        return cv2.GaussianBlur(cv2.pow(R, 1 / GAMMA), (0, 0), 1.0)

    def ecart(self, O8, Ps, hors=None, brut=False):
        """image de la webcam (travail, 8 bits) contre les images attendues : écart en nombre de tolérances (>1 = suspect).
        brut=True : renvoie à la place l'écart tel quel et la lumière attendue, par couleur (pour mesurer la tolérance)."""
        O = cv2.GaussianBlur(O8, (0, 0), 1.0).astype(np.float32) * np.float32(1 / 255)
        Pm = Ps[len(Ps) // 2]
        # la webcam n'a pas toujours exactement le réglage du calage : on recale le gain sur le sol libre
        sat = max3(O) > .97
        libre = self.valide & (min3(Pm) > .12) & ~sat
        if hors is not None:
            libre &= ~hors
        pl = libre[::3, ::3]
        if int(pl.sum()) > 200:
            g = np.clip(np.median(Pm[::3, ::3][pl] / np.maximum(O[::3, ::3][pl], .02), axis=0), .6, 1.6)
            self.gain = .7 * self.gain + .3 * g.astype(np.float32)
        G = self.gain.reshape(1, 1, 3)
        if self.bandes and int(pl.sum()) > 200:   # projecteur à roue de couleurs : le gain change d'une ligne à l'autre
            l2 = libre[:, ::4]
            r = np.where(l2[..., None], Pm[:, ::4] / np.maximum(O[:, ::4], .02), np.nan)
            nb = l2.sum(axis=1)
            bon = nb > 12
            gl = np.tile(self.gain, (len(nb), 1))
            if bon.any():
                gl[bon] = np.nanmedian(r[bon], axis=1)
            gl = cv2.blur(gl.astype(np.float32).reshape(-1, 1, 3), (1, 7)).reshape(-1, 3)
            G = np.clip(gl, self.gain * .85, self.gain * 1.15).reshape(-1, 1, 3)
        Og = O * G
        Pmin, Pmax = Ps[0], Ps[0]
        for P in Ps[1:]:
            Pmin, Pmax = cv2.min(Pmin, P), cv2.max(Pmax, P)
        Pmin, Pmax = cv2.erode(Pmin, self.K_env), cv2.dilate(Pmax, self.K_env)
        if brut:
            bon = self.valide & ~(sat & (max3(Pmax) > .85))
            return cv2.max(Og - Pmax, Pmin - Og)[bon], Pmax[bon]
        haut = (Og - Pmax) / (self.sa + self.sb * Pmax)
        bas = (Pmin - Og) / (self.sa + self.sb * Pmin)
        z = max3(cv2.max(haut, bas))
        z[~self.valide | (sat & (max3(Pmax) > .85))] = 0
        return z, Og, Pm


def max3(a):
    """le plus grand des trois canaux (bien plus rapide que a.max(axis=2))"""
    return cv2.max(cv2.max(a[..., 0], a[..., 1]), a[..., 2])


def min3(a):
    return cv2.min(cv2.min(a[..., 0], a[..., 1]), a[..., 2])


# ---------------------------------------------------------------- du masque aux pieds

def pieds_du_masque(masque, V, aire_min, sep, prom, rayon, saut, maxi=4):
    """Chaque joueur vu d'en haut ou de biais est une tache qui s'étire en s'éloignant du point V (le point du sol
    sous la webcam). Ses pieds sont donc le bout de la tache le plus proche de V. Une tache coupée en morceaux
    (ceinture, rayures, pantalon de la couleur du sol) est recollée quand ses morceaux sont alignés sur V.
    Renvoie [(x, y, aire)] en pixels de l'image de travail ; deux pieds écartés donnent deux points."""
    n, lab, stats, _ = cv2.connectedComponentsWithStats(masque, connectivity=8)
    M = []
    for i in range(1, n):
        aire = int(stats[i, cv2.CC_STAT_AREA])
        if aire < 5:
            continue
        x0, y0, w, h = (int(v) for v in stats[i, :4])
        ys, xs = np.nonzero(lab[y0:y0 + h, x0:x0 + w] == i)
        xs, ys = xs + x0, ys + y0
        dx, dy = xs - V[0], ys - V[1]
        r = np.hypot(dx, dy)
        a0 = math.atan2(dy.mean(), dx.mean())
        a = np.angle(np.exp(1j * (np.arctan2(dy, dx) - a0)))
        M.append(dict(xs=xs, ys=ys, r=r, a0=a0, w=float(np.abs(a).max()) + 1.0 / max(float(r.mean()), 4.0), r0=float(r.min()), r1=float(r.max()), aire=aire))
    chef = list(range(len(M)))

    def racine(i):
        while chef[i] != i:
            chef[i] = chef[chef[i]]
            i = chef[i]
        return i
    for i in range(len(M)):
        for j in range(i):
            A, B = M[i], M[j]
            ecart = abs(math.atan2(math.sin(A['a0'] - B['a0']), math.cos(A['a0'] - B['a0'])))
            if A['w'] + B['w'] - ecart >= min(A['w'], B['w']) and max(A['r0'], B['r0']) - min(A['r1'], B['r1']) < saut:
                chef[racine(i)] = racine(j)
    res = []
    for g in set(racine(i) for i in range(len(M))):
        membres = [M[i] for i in range(len(M)) if racine(i) == g]
        aire = sum(m['aire'] for m in membres)
        if aire < aire_min:
            continue
        xs, ys = np.concatenate([m['xs'] for m in membres]), np.concatenate([m['ys'] for m in membres])
        r = np.concatenate([m['r'] for m in membres])
        if r.min() < 4:                                   # la webcam est juste au-dessus du joueur
            res.append((float(xs.mean()), float(ys.mean()), aire))
            continue
        dx, dy = xs - V[0], ys - V[1]
        a = np.angle(np.exp(1j * (np.arctan2(dy, dx) - math.atan2(dy.mean(), dx.mean()))))
        pas = 2.0 / max(float(np.median(r)), 8.0)         # environ 2 pixels d'arc
        k = np.floor((a - a.min()) / pas).astype(int)
        profil = np.full(k.max() + 1, np.inf)
        np.minimum.at(profil, k, r)
        pris = []
        for j in np.argsort(profil):
            if not np.isfinite(profil[j]) or len(pris) >= maxi:
                break
            ok = True
            for q in pris:
                lo, hi = min(j, q), max(j, q)
                if (hi - lo) * pas * profil[j] < sep or profil[lo:hi + 1].max() - profil[j] < prom:
                    ok = False
                    break
            if ok:
                pris.append(int(j))
        for j in pris:
            m = np.argmin(np.where(k == j, r, np.inf))
            pres = (xs - xs[m]) ** 2 + (ys - ys[m]) ** 2 <= rayon * rayon
            res.append((float(xs[pres].mean()), float(ys[pres].mean()), aire))
    return res


class Suivi:
    """garde le même numéro à chaque pied d'une image à l'autre et lisse sa position"""

    def __init__(self):
        self.pistes, self.prochain = [], 1

    @staticmethod
    def _lisse(p, x, t):
        """filtre « 1 euro » : très stable à l'arrêt, vif quand ça bouge"""
        dt = max(t - p['t'], 1e-3)
        for c in ('u', 'v'):
            brut = x[c]
            dv = (brut - p['b' + c]) / dt
            a = 1 / (1 + 1 / (2 * math.pi * 1.0 * dt))
            p['d' + c] += a * (dv - p['d' + c])
            coupe = 1.2 + 9.0 * abs(p['d' + c])
            a = 1 / (1 + 1 / (2 * math.pi * coupe * dt))
            p[c] += a * (brut - p[c])
            p['b' + c] = brut

    def maj(self, dets, t, aspect):
        libres = list(range(len(dets)))
        paires = []
        for i, p in enumerate(self.pistes):
            for j, d in enumerate(dets):
                dist = math.hypot((d[0] - p['bu']) * aspect, d[1] - p['bv'])
                if dist < .16:
                    paires.append((dist, i, j))
        vus = set()
        for dist, i, j in sorted(paires):
            if i in vus or j not in libres:
                continue
            vus.add(i)
            libres.remove(j)
            p, d = self.pistes[i], dets[j]
            self._lisse(p, {'u': d[0], 'v': d[1]}, t)
            p.update(t=t, vu=p['vu'] + 1, taille=d[2])
        for j in libres:
            d = dets[j]
            self.pistes.append(dict(id=0, u=d[0], v=d[1], bu=d[0], bv=d[1], du=0., dv=0., t=t, t0=t, vu=1, taille=d[2]))
        garde = []
        for p in self.pistes:
            if t - p['t'] > (.4 if p['id'] else .12):
                continue
            if not p['id'] and p['vu'] >= 3:
                p['id'] = self.prochain
                self.prochain += 1
            garde.append(p)
        self.pistes = garde
        return [(p['id'], p['u'], p['v'], p['taille']) for p in self.pistes if p['id']]


# ---------------------------------------------------------------- webcam

class Camera:
    """lit la webcam dans un fil à part ; on ne garde que la dernière image"""

    def __init__(self, index):
        self.index = index
        self.cap = None
        self.cond = threading.Condition()
        self.image, self.t, self.n = None, 0.0, 0
        self.ordres = deque()
        self.infos = dict(ok=False, ips=0, l=0, h=0, expo=None, gain=None, pilote='', index=index)
        self.vivant = True
        threading.Thread(target=self._boucle, daemon=True, name='webcam').start()

    def regle(self, nom, v=None):
        self.ordres.append((nom, v))

    def attend(self, n_prec, delai=1.0):
        with self.cond:
            if self.n <= n_prec:
                self.cond.wait(delai)
            return (self.t, self.image, self.n) if self.n > n_prec else (0, None, n_prec)

    def _ouvre(self):
        pilotes = [(cv2.CAP_DSHOW, 'DirectShow'), (cv2.CAP_MSMF, 'Media Foundation'), (cv2.CAP_ANY, 'défaut')] \
            if sys.platform == 'win32' else [(cv2.CAP_ANY, 'défaut')]
        for api, nom in pilotes:
            try:
                cap = cv2.VideoCapture(self.index, api)
                if not cap.isOpened():
                    cap.release()
                    continue
                cap.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc(*'MJPG'))
                cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
                cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
                cap.set(cv2.CAP_PROP_FPS, 30)
                cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
                for _ in range(8):
                    ok, img = cap.read()
                    if ok and img is not None and img.size:
                        self.infos.update(pilote=nom, l=img.shape[1], h=img.shape[0])
                        journal('Webcam n°%d ouverte (%s, %d × %d)' % (self.index, nom, img.shape[1], img.shape[0]))
                        return cap
                cap.release()
            except Exception as e:
                journal('Webcam n°%d, pilote %s : %s' % (self.index, nom, e))
        return None

    def _applique(self, nom, v):
        c = self.cap
        if nom == 'cam':
            if v != self.index:
                self.index = int(v)
                self.infos.update(index=self.index, ok=False)
                c.release()
                self.cap = None
            return
        if nom == 'pilote':                       # la fenêtre de réglages du fabricant
            c.set(cv2.CAP_PROP_SETTINGS, 1)
        elif nom == 'fige':                       # plus rien d'automatique : mise au point et couleurs fixes
            c.set(cv2.CAP_PROP_AUTOFOCUS, 0)
            c.set(cv2.CAP_PROP_FOCUS, 0)
            t = c.get(cv2.CAP_PROP_WB_TEMPERATURE)
            c.set(cv2.CAP_PROP_AUTO_WB, 0)
            if t and t > 0:
                c.set(cv2.CAP_PROP_WB_TEMPERATURE, t)
            c.set(cv2.CAP_PROP_BACKLIGHT, 0)
        elif nom == 'expo':
            if v is None:
                c.set(cv2.CAP_PROP_AUTO_EXPOSURE, 1)
            else:
                c.set(cv2.CAP_PROP_AUTO_EXPOSURE, 0)
                c.set(cv2.CAP_PROP_EXPOSURE, float(v))
        elif nom == 'gain' and v is not None:
            c.set(cv2.CAP_PROP_GAIN, float(v))
        lu = lambda prop: (lambda x: round(float(x), 2) if x is not None and math.isfinite(x) else None)(c.get(prop))
        self.infos.update(expo=lu(cv2.CAP_PROP_EXPOSURE), gain=lu(cv2.CAP_PROP_GAIN))

    def _boucle(self):
        temps = deque(maxlen=30)
        while self.vivant:
            if self.cap is None:
                self.cap = self._ouvre()
                if self.cap is None:
                    self.infos.update(ok=False, ips=0)
                    for nom, v in [o for o in self.ordres if o[0] == 'cam']:      # on peut changer de webcam même sans image
                        self.ordres.remove((nom, v))
                        self.index = int(v)
                        self.infos['index'] = self.index
                    time.sleep(1.0)
                    continue
            while self.ordres and self.cap is not None:
                nom, v = self.ordres.popleft()
                try:
                    self._applique(nom, v)
                except Exception as e:
                    journal('Réglage webcam', nom, ':', e)
            if self.cap is None:
                continue
            ok, img = self.cap.read()
            t = time.perf_counter()
            if not ok or img is None:
                journal('La webcam ne répond plus, nouvel essai…')
                self.cap.release()
                self.cap = None
                self.infos.update(ok=False, ips=0)
                time.sleep(.5)
                continue
            temps.append(t)
            if len(temps) > 5:
                self.infos['ips'] = round((len(temps) - 1) / (temps[-1] - temps[0] + 1e-6), 1)
            self.infos.update(ok=True, l=img.shape[1], h=img.shape[0])
            with self.cond:
                self.image, self.t, self.n = img, t, self.n + 1
                self.cond.notify_all()


# ---------------------------------------------------------------- capture de l'écran

def ouvre_mss():
    """la capture d'écran (le nom de la classe a changé selon les versions de mss)"""
    import mss
    return (getattr(mss, 'MSS', None) or mss.mss)()


class Ecran:
    """copie réduite de ce que l'écran affiche, 30 fois par seconde, avec l'heure de chaque copie"""

    def __init__(self, moniteur=0):
        self.moniteur = moniteur            # 0 = pas encore choisi : on prend le premier
        self.tampon = deque(maxlen=45)      # (heure, numéro, image réduite BGR)
        self.infos = dict(ok=False, ips=0, l=0, h=0, moniteurs=0, periode=.033)
        self.verrou = threading.Lock()
        self.vivant = True
        self.n = 0
        threading.Thread(target=self._boucle, daemon=True, name='ecran').start()

    @staticmethod
    def _reduit(brut):
        img = np.asarray(brut)[:, :, :3]
        h, w = img.shape[:2]
        return cv2.resize(img, (SWL, max(8, int(round(SWL * h / w)))), interpolation=cv2.INTER_AREA)

    def _boucle(self):
        try:
            ouvre_mss().close()
        except Exception as e:
            journal('Capture d\'écran indisponible :', e)
            return
        temps = deque(maxlen=30)
        while self.vivant:
            try:
                with ouvre_mss() as sct:
                    self.infos['moniteurs'] = len(sct.monitors) - 1
                    while self.vivant:
                        m = self.moniteur if 1 <= self.moniteur < len(sct.monitors) else 1
                        t0 = time.perf_counter()
                        brut = sct.grab(sct.monitors[m])
                        t1 = time.perf_counter()
                        img = self._reduit(brut)
                        self.n += 1
                        with self.verrou:
                            self.tampon.append(((t0 + t1) / 2, self.n, img))
                        temps.append(t1)
                        if len(temps) > 5:
                            per = (temps[-1] - temps[0]) / (len(temps) - 1)
                            self.infos.update(ips=round(1 / per, 1), periode=per)
                        self.infos.update(ok=True, l=brut.width, h=brut.height)
                        time.sleep(max(.002, .0333 - (time.perf_counter() - t0)))
            except Exception as e:
                if self.infos['ok']:
                    journal('Capture d\'écran interrompue :', e)
                self.infos.update(ok=False, ips=0)
                time.sleep(1.0)

    def entiere(self, moniteur):
        """une capture en pleine définition d'un moniteur (BGR), pour lire la mire"""
        with ouvre_mss() as sct:
            if not 1 <= moniteur < len(sct.monitors):
                return None
            return np.ascontiguousarray(np.asarray(sct.grab(sct.monitors[moniteur]))[:, :, :3])

    def nb_moniteurs(self):
        with ouvre_mss() as sct:
            return len(sct.monitors) - 1

    def derniere(self):
        with self.verrou:
            return self.tampon[-1] if self.tampon else (0, 0, None)

    def autour(self, t, marge):
        """les copies d'écran prises autour de l'heure t (au moins les deux qui l'encadrent)"""
        with self.verrou:
            L = list(self.tampon)
        if not L:
            return []
        dedans = [e for e in L if abs(e[0] - t) <= marge]
        avant = [e for e in L if e[0] <= t]
        apres = [e for e in L if e[0] > t]
        for e in ((avant[-1],) if avant else ()) + ((apres[0],) if apres else ()):
            if e not in dedans and abs(e[0] - t) < 1.5:
                dedans.append(e)
        if not dedans:
            dedans = [L[-1]]
        return sorted(dedans, key=lambda e: e[0])


# ---------------------------------------------------------------- le calage

class Calage(threading.Thread):
    """Apprend la géométrie, le retard et les couleurs. La page de réglage affiche ce qu'on lui demande
    (mire, noir, blanc, damier, animation) ; la capture d'écran sert de preuve de ce qui est vraiment affiché."""

    def __init__(self, app, pts_main=None):
        super().__init__(daemon=True, name='calage')
        self.app, self.pts_main = app, pts_main
        self.seq = 0

    # --- petits outils
    def dit(self, texte, part):
        self.app.diffuse(dict(k='cal', texte=texte, part=part))
        journal('Calage :', texte)

    def aff(self, type_, **kw):
        if self.app.annule:
            raise Echec('annule', 'Calage arrêté.')
        self.seq += 1
        self.app.diffuse(dict(k='aff', n=self.seq, type=type_, mire=MIRE, niveaux=NIVEAUX, **kw))

    def attend_ecran(self, test, delai=3.0):
        """attend que la copie d'écran montre ce qu'on a demandé ; renvoie l'heure où c'est apparu"""
        fin = time.perf_counter() + delai
        prec = None
        while time.perf_counter() < fin:
            t, n, img = self.app.ecran.derniere()
            if img is not None and (prec is None or n != prec[1]):
                if test(img):
                    return (t + prec[0]) / 2 if prec else t
                prec = (t, n)
            time.sleep(.004)
        return None

    def cam_lin(self, mod, nb=5):
        """moyenne de nb images de travail de la webcam, en lumière linéaire, + la dernière en 8 bits"""
        acc, n, img8 = None, self.app.camera.n, None
        for _ in range(nb):
            t, img, n = self.app.camera.attend(n, 1.5)
            if img is None:
                raise Echec('webcam', 'La webcam ne donne plus d\'image.')
            img8 = mod.travail(img)
            acc = lin8(img8) if acc is None else acc + lin8(img8)
        return acc / nb, img8

    @staticmethod
    def tolerance(r, L):
        """Sol vide, image animée : de combien la webcam s'écarte-t-elle de l'image attendue, selon la lumière attendue ?
        Renvoie (sa, sb) tels que sa + sb × lumière couvre 99,7 % des écarts mesurés, avec un quart de marge.
        Les zones sombres et les zones claires ont ainsi chacune leur tolérance."""
        pts = []
        bords = (0, .08, .16, .28, .42, .6, .8, 1.01)
        for lo, hi in zip(bords, bords[1:]):
            m = (L >= lo) & (L < hi)
            if int(m.sum()) >= 400:
                pts.append((float(L[m].mean()), 1.25 * max(0.0, float(np.percentile(r[m], 99.7)))))
        if not pts:
            return .045, .10
        x, y = np.array(pts).T
        sb = .06
        if len(pts) >= 3 and np.ptp(x) > .25:                  # pente : droite passant par les zones sombres et les zones claires
            sb = float(np.clip(np.polyfit(x, y, 1)[0], .06, .40))
        sa = float(np.clip((y - sb * x).max(), .022, .15))     # puis on la remonte au-dessus de tous les points
        return sa, sb

    def mesure_bandes(self, mod, zone):
        """sur un blanc fixe : la lumière de chaque ligne change-t-elle d'une image à l'autre ? (projecteur à roue de couleurs)"""
        profils, n = [], self.app.camera.n
        for _ in range(8):
            t, img, n = self.app.camera.attend(n, 1.5)
            if img is None:
                return False
            O = mod.travail(img).astype(np.float32)
            nb = zone.sum(axis=1)
            lignes = nb > 30
            p = (O * zone[..., None]).sum(axis=1)[lignes] / nb[lignes, None]
            profils.append(p / max(float(p.mean()), 1.0))
        P = np.array(profils)                                  # image, ligne, couleur
        return bool(np.median(P.std(axis=0) / np.maximum(P.mean(axis=0), .05)) > .012)

    def pause(self, s):
        fin = time.perf_counter() + s
        while time.perf_counter() < fin:
            if self.app.annule:
                raise Echec('annule', 'Calage arrêté.')
            time.sleep(.01)

    # --- étapes
    def run(self):
        app = self.app
        try:
            res = self.cale()
            app.diffuse(dict(k='cal', fin=True, ok=True, res=res))
            journal('Calage réussi :', json.dumps(res, ensure_ascii=False))
        except Echec as e:
            journal('Calage arrêté :', e.texte)
            app.diffuse(dict(k='cal', fin=True, ok=False, raison=e.raison, texte=e.texte))
        except Exception:
            journal('Calage : erreur imprévue\n' + traceback.format_exc())
            app.diffuse(dict(k='cal', fin=True, ok=False, raison='erreur',
                             texte='Erreur imprévue pendant le calage. Le détail est dans donnees/journal.txt.'))
        finally:
            app.calage = None
            app.diffuse(app.etat())

    def lit_mire_ecran(self):
        """cherche la mire dans la capture de chaque moniteur ; renvoie (moniteur, repères, taille de l'écran)"""
        ec = self.app.ecran
        fin = time.perf_counter() + 4.0
        while time.perf_counter() < fin:
            try:
                nb = ec.nb_moniteurs()
                ordre = sorted(range(1, nb + 1), key=lambda m: m != (ec.moniteur or 1))
                for m in ordre:
                    img = ec.entiere(m)
                    if img is None:
                        continue
                    mq = detecte_marques(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY))
                    if len(mq) >= 8:
                        return m, mq, (img.shape[1], img.shape[0])
            except Exception as e:
                journal('Capture d\'écran :', e)
                return None
            self.pause(.15)
        return None

    def regle_expo(self, zone=None):
        """exposition fixe, la plus longue possible sans brûler le blanc (moins de scintillement du projecteur).
        zone : masque de l'image projetée dans la webcam, quand on la connaît déjà"""
        cam = self.app.camera

        def clair():
            self.pause(.45)
            _, img, _ = cam.attend(cam.n, 1.5)
            if img is None:
                raise Echec('webcam', 'La webcam ne donne plus d\'image.')
            m = img.max(axis=2)
            return float(np.percentile(m[zone] if zone is not None and zone.shape == m.shape else m[::4, ::4], 97 if zone is not None else 99.5))

        cam.regle('fige')
        cam.regle('expo', -5)
        v = clair()
        e = cam.infos.get('expo')
        if e is None or abs(e - (-5)) > .6:          # cette webcam ne se laisse pas régler par ce chemin
            cam.regle('expo', None)
            journal('Exposition : la webcam refuse le réglage manuel, elle reste en automatique (blanc vu à %.0f)' % v)
            return dict(expo=None, manuel=False, clair=round(v))
        expo = -5
        gain = cam.infos.get('gain')
        gain_ok = gain is not None and gain >= 0
        if v >= 235:
            if gain_ok and gain > 0:                 # d'abord baisser le gain : moins de grain
                cam.regle('gain', 0)
                v = clair()
            while v >= 235 and expo > -11:
                expo -= 1
                cam.regle('expo', expo)
                v = clair()
        elif v < 110 and gain_ok:                    # image sombre : monter le gain plutôt que ralentir la webcam
            for g in (64, 128, 192, 255):
                if g > gain:
                    cam.regle('gain', g)
                    v = clair()
                    if v >= 110:
                        break
        self.app.regl.update(expo=expo, gain=cam.infos.get('gain'))
        journal('Exposition fixée à %d, gain %s (blanc vu à %.0f sur 255)' % (expo, cam.infos.get('gain'), v))
        return dict(expo=expo, manuel=True, clair=round(v))

    def lit_mire_cam(self, mq_ecran, nb=14):
        """cherche les repères dans la webcam, sur une dizaine d'images"""
        cam = self.app.camera
        vus, n = {}, cam.n
        for _ in range(nb):
            t, img, n = cam.attend(n, 1.5)
            if img is None:
                raise Echec('webcam', 'La webcam ne donne plus d\'image.')
            for i, c in detecte_marques(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)).items():
                if i in mq_ecran:
                    vus.setdefault(i, []).append(c)
            self.app.marques_vues = {i: np.median(np.array(c), axis=0) for i, c in vus.items()}
            if len(vus) >= len(mq_ecran) and min(len(c) for c in vus.values()) >= 3:
                break
        return {i: np.median(np.array(c), axis=0) for i, c in vus.items()}, img.shape[1], img.shape[0]

    def cale(self):
        app, ec, cam = self.app, self.app.ecran, self.app.camera
        if not cam.infos['ok']:
            raise Echec('webcam', 'Aucune image de la webcam. Vérifie qu\'elle est branchée et choisis-la dans la liste.')
        res = {}
        # 1. la mire : où est la fenêtre dans l'écran, et où tombe l'écran dans la webcam
        self.dit('Recherche des repères…', .05)
        self.aff('mire')
        self.pause(.35)
        lu = self.lit_mire_ecran()
        if lu is None:
            raise Echec('ecran', 'Le capteur ne retrouve pas la mire dans la capture de l\'écran. '
                                 'Mets cette page en plein écran sur l\'écran du projecteur, puis recommence.')
        mon, mq_e, (le, he) = lu
        ec.moniteur = mon
        app.regl['moniteur'] = mon
        fen = fenetre_depuis_marques(mq_e)
        if self.pts_main is None:
            self.dit('Lecture des repères par la webcam…', .12)
            mq_c, lc, hc = self.lit_mire_cam(mq_e, 6)
            if len(mq_c) < 8:                       # mire mal vue : on règle d'abord l'exposition sur toute l'image
                self.regle_expo()
                mq_c, lc, hc = self.lit_mire_cam(mq_e)
            if len(mq_c) < 4:
                raise Echec('mire', 'La webcam ne voit que %d repère(s) sur %d. Cette page doit être affichée par le projecteur, '
                                    'et la webcam doit voir toute l\'image projetée, bien nette. Tu peux aussi caler à la main.'
                            % (len(mq_c), len(mq_e)))
            uv = np.concatenate([mq_e[i] / (le, he) for i in mq_c])
            pc = np.concatenate([mq_c[i] for i in mq_c])
            res['reperes'] = len(mq_c)
        else:
            _, img, _ = cam.attend(cam.n, 1.5)
            if img is None:
                raise Echec('webcam', 'La webcam ne donne plus d\'image.')
            lc, hc = img.shape[1], img.shape[0]
            uv = np.array([mq_e[i].mean(axis=0) / (le, he) for i in COINS_MAIN if i in mq_e])
            pc = np.array(self.pts_main, float)[:len(uv)] * (lc, hc)
            if len(uv) < 4:
                raise Echec('ecran', 'La mire n\'est pas entière à l\'écran.')
            res['reperes'] = 0
        geo, ecart = Geometrie.ajuste(uv, pc, lc, hc)
        if geo is None or ecart > 12:
            raise Echec('mire', 'Les repères ne s\'alignent pas (écart de %.0f pixels). La webcam a peut-être bougé '
                                'ou le sol n\'est pas plat. Recommence.' % ecart)
        coins = geo.vers_cam([[0, 0], [1, 0], [1, 1], [0, 1]])
        self.dit('Réglage de la webcam…', .25)
        dans = np.zeros((hc, lc), np.uint8)
        cv2.fillConvexPoly(dans, np.int32(coins), 1)
        res['expo'] = self.regle_expo(dans > 0)
        cote = float(np.mean([np.linalg.norm(coins[i] - coins[(i + 1) % 4]) for i in range(4)]))
        hors = int(((coins[:, 0] < 0) | (coins[:, 0] > lc) | (coins[:, 1] < 0) | (coins[:, 1] > hc)).sum())
        res.update(precision=round(100 * ecart / cote, 2), coins_hors=hors, moniteur=mon,
                   part_image=round(cote / lc, 2), plein=bool(fen[2] > .97 * le and fen[3] > .97 * he))
        d = dict(H=geo.H.tolist(), k1=geo.k1, lc=lc, hc=hc, fen=[fen[0] / le, fen[1] / he, fen[2] / le, fen[3] / he],
                 date=time.strftime('%Y-%m-%d %H:%M'))
        mod = Modele(dict(d))
        app.marques_vues = {}
        if not ec.infos['ok']:
            raise Echec('ecran', 'La capture de l\'écran ne marche pas sur ce PC.')

        # 2. noir et blanc : le retard écran -> webcam, puis l'image du sol éteint et du sol tout blanc
        self.dit('Mesure du retard et de la lumière…', .35)
        zone = mod.dedans
        if zone.sum() < 500:
            raise Echec('mire', 'L\'image projetée est trop petite dans la webcam.')

        def niveau(img):
            return float(mod.travail(img)[zone].mean())

        def bascule(vers_blanc):
            """affiche noir ou blanc ; renvoie le retard mesuré entre l'écran et la webcam"""
            n0 = cam.n
            self.aff('uni', c=[255, 255, 255] if vers_blanc else [0, 0, 0])
            te = self.attend_ecran(lambda s: (s.mean() > 150) if vers_blanc else (s.mean() < 60), 3.0)
            if te is None:
                raise Echec('ecran', 'La page de réglage n\'affiche pas ce que le capteur demande. '
                                     'Garde-la au premier plan, en plein écran.')
            serie, n, fin = [], n0, time.perf_counter() + .75
            while time.perf_counter() < fin:
                t, img, n = cam.attend(n, .5)
                if img is not None:
                    serie.append((t, niveau(img)))
            if len(serie) < 6:
                raise Echec('webcam', 'La webcam est trop lente (moins de 8 images par seconde).')
            v = np.array([s[1] for s in serie])
            lo, hi = v.min(), v.max()
            if hi - lo < 12:
                return None, serie
            mi = (lo + hi) / 2
            for a in range(1, len(serie)):
                (ta, va), (tb, vb) = serie[a - 1], serie[a]
                if (va - mi) * (vb - mi) <= 0 and va != vb:
                    tc = ta + (tb - ta) * (mi - va) / (vb - va)
                    return tc - te, serie
            return None, serie

        retards, Bk, Wh, Wh8 = [], None, None, None
        self.aff('uni', c=[0, 0, 0])
        self.attend_ecran(lambda s: s.mean() < 60, 3.0)
        self.pause(.5)
        for tour in range(2):
            r, _ = bascule(True)
            retards.append(r)
            self.pause(.15)
            if tour == 0:
                bandes = self.mesure_bandes(mod, zone)
            w, w8 = self.cam_lin(mod, 5)
            Wh = w if Wh is None else (Wh + w) / 2
            Wh8 = w8 if Wh8 is None else np.maximum(Wh8, w8)
            r, _ = bascule(False)
            retards.append(r)
            self.pause(.15)
            b, _ = self.cam_lin(mod, 5)
            Bk = b if Bk is None else (Bk + b) / 2
            self.dit('Mesure du retard et de la lumière…', .4 + .1 * tour)
        retards = [r for r in retards if r is not None and -.05 < r < .6]
        if not retards:
            raise Echec('lumiere', 'La webcam ne voit pas la différence entre le noir et le blanc projetés. '
                                   'Vérifie qu\'elle regarde bien l\'image au sol.')
        latence = float(np.clip(np.median(retards), .0, .5))
        Rg = Wh - Bk
        rl = Rg.mean(axis=2)
        seuil = max(.008, .1 * float(np.median(rl[zone])))
        valide = zone & (rl > seuil) & (Rg.min(axis=2) > seuil / 3) & (Wh8.max(axis=2) < 250)
        brule = float((zone & (Wh8.max(axis=2) >= 250)).sum()) / zone.sum()
        couvert = float(valide.sum()) / zone.sum()
        if couvert < .35:
            raise Echec('lumiere', 'La webcam ne voit bien que %d %% de l\'image projetée (le reste est trop sombre, '
                                   'brûlé ou caché).' % round(100 * couvert))
        Rg = np.maximum(Rg, 1e-4)
        res.update(retard_ms=round(latence * 1000), couvert=round(100 * couvert), brule=round(100 * brule),
                   contraste=round(float(np.median((Wh / np.maximum(Bk, 1e-3))[valide])), 1))

        # 3. le damier : comment chaque couleur de l'écran arrive dans la webcam
        self.dit('Apprentissage des couleurs…', .6)
        ox, oy, lf, hf = d['fen']
        fu, fv = (mod.u - ox) / lf * 8, (mod.v - oy) / hf * 8
        ci, cj = np.floor(fu).astype(int), np.floor(fv).astype(int)
        coeur = valide & (np.abs(fu - ci - .5) < .27) & (np.abs(fv - cj - .5) < .27) & (ci >= 0) & (ci < 8) & (cj >= 0) & (cj < 8)
        case = np.where(coeur, cj * 8 + ci, -1)
        mesures = {}
        niv = np.array(NIVEAUX)
        prec = None
        for perm in range(3):
            self.aff('damier', perm=perm)

            def lit(s):
                hs, ws = s.shape[:2]
                cols = []
                for j in range(8):
                    for i in range(8):
                        x = int((ox + (i + .5) / 8 * lf) * ws)
                        y = int((oy + (j + .5) / 8 * hf) * hs)
                        cols.append(s[max(0, y - 1):y + 2, max(0, x - 1):x + 2].reshape(-1, 3).mean(0))
                cols = np.array(cols)
                idx = np.abs(cols[:, :, None] - niv[None, None, :]).argmin(axis=2)
                net = np.abs(cols - niv[idx]).max(axis=1) <= 14      # une case cachée (bulle du navigateur…) est écartée
                idx[~net] = -1
                if net.sum() < 54 or len({tuple(c) for c in idx[net]}) < 50:
                    return None
                return idx

            trouve = [None]

            def test(s):
                idx = lit(s)
                if idx is None or (prec is not None and (idx == prec).all()):
                    return False
                trouve[0] = idx
                return True

            if self.attend_ecran(test, 3.0) is None:
                raise Echec('ecran', 'Le damier de couleurs n\'apparaît pas dans la capture de l\'écran.')
            prec = trouve[0]
            self.pause(latence + .3)
            Ol, _ = self.cam_lin(mod, 4)
            n = (Ol - Bk) / Rg
            for c in range(64):
                px = n[case == c]
                if len(px) >= 10 and prec[c][0] >= 0:
                    mesures.setdefault(tuple(int(x) for x in prec[c]), []).append(np.median(px, axis=0))
            self.dit('Apprentissage des couleurs…', .65 + .06 * perm)
        lut = np.zeros((4, 4, 4, 3), np.float32)
        manque = 0
        for b in range(4):
            for g in range(4):
                for r in range(4):
                    m = mesures.get((b, g, r))
                    if m:
                        lut[b, g, r] = np.median(np.array(m), axis=0)
                    else:
                        manque += 1
                        lut[b, g, r] = np.power(np.array([b, g, r]) / 3, GAMMA)
        if manque > 16:
            raise Echec('lumiere', 'La webcam ne voit pas assez bien le damier de couleurs (%d cases sur 64 illisibles).' % manque)
        noir = lut[0, 0, 0].copy()
        moy = lut.reshape(-1, 3).mean(0)
        phi = np.clip(noir / np.maximum(moy - noir, .05), 0, .25)
        lut = np.power(np.maximum(lut - noir, 0), 1 / GAMMA)
        d.update(Bk=Bk, Rg=Rg, valide=valide, lut=lut, phi=phi, latence=latence, tol=1.0, bandes=bandes)
        mod = Modele(dict(d))

        # 4. vérification sur une animation, sol vide : on en tire la tolérance qui convient à ce matériel
        self.dit('Vérification…', .85)
        self.aff('anime')
        self.pause(.6 + latence)
        ecarts, niveaux, n = [], [], cam.n
        fin = time.perf_counter() + 3.0
        while time.perf_counter() < fin:
            t, img, n = cam.attend(n, 1.0)
            if img is None:
                continue
            Ps = app.attendues(mod, t)
            if not Ps:
                continue
            r, L = mod.ecart(mod.travail(img), Ps, brut=True)
            ecarts.append(r[::5].ravel())
            niveaux.append(L[::5].ravel())
        if len(ecarts) < 8:
            raise Echec('webcam', 'Pas assez d\'images pendant la vérification.')
        sa, sb = self.tolerance(np.concatenate(ecarts), np.concatenate(niveaux))
        d.update(tol=1.0, sa=sa, sb=sb, bandes=bandes)
        moyen = sa + sb * .5                                   # l'écart toléré sur un gris moyen
        res.update(tolerance=[round(sa, 3), round(sb, 3)], bandes=bandes,
                   qualite='bonne' if moyen <= .125 else ('moyenne' if moyen <= .21 else 'faible'))
        app.pose_modele(d)
        self.aff('rien')
        return res


# ---------------------------------------------------------------- le capteur

class Capteur:
    def __init__(self, args):
        self.args = args
        DONNEES.mkdir(exist_ok=True)
        self.regl = dict(REGLAGES)
        try:
            self.regl.update(json.loads((DONNEES / 'reglages.json').read_text(encoding='utf-8')))
        except Exception:
            pass
        self.modele = None
        self.charge_modele()
        self.clients = {}                 # websocket -> rôle
        self.boucle = None
        self.calage = None
        self.annule = False
        self.marques_vues = {}
        self.vues = {'camera': None, 'analyse': None}
        self.spectateurs = 0
        self.suivi = Suivi()
        self.mog = None
        self.masques = deque(maxlen=3)
        self.cache_P = {}
        self.cache_mod = None
        self.der_S = None
        self.points = []
        self.stats = dict(ips=0, ms=0, part=0.0, alerte='')
        self.dernier_cal = None
        self.enr = None
        self.ecran = Ecran(self.regl.get('moniteur', 0)) if not args.sans_ecran else None
        if args.simulation:
            sys.path.insert(0, str(ICI / 'outils'))
            from salle import CameraSimulee
            self.camera = CameraSimulee(self.ecran, args.simulation)
            self.camera.capteur = self
        else:
            self.camera = Camera(int(self.regl.get('cam', 0)))
            if self.regl.get('expo') is not None:
                self.camera.regle('fige')
                self.camera.regle('gain', self.regl.get('gain'))
                self.camera.regle('expo', self.regl['expo'])
        threading.Thread(target=self._traite, daemon=True, name='traitement').start()

    # --- réglages et modèle gardés d'une fois sur l'autre
    def garde_reglages(self):
        try:
            (DONNEES / 'reglages.json').write_text(json.dumps(self.regl, indent=1, ensure_ascii=False), encoding='utf-8')
        except Exception as e:
            journal('Réglages non enregistrés :', e)

    def charge_modele(self):
        try:
            z = np.load(DONNEES / 'modele.npz', allow_pickle=False)
            d = json.loads(str(z['json']))
            for k in ('Bk', 'Rg', 'valide', 'lut', 'phi'):
                if k in z:
                    d[k] = z[k]
            self.modele = Modele(d)
            journal('Calage du %s rechargé.' % d.get('date', '?'))
        except FileNotFoundError:
            pass
        except Exception as e:
            journal('Ancien calage illisible :', e)

    def pose_modele(self, d):
        self.modele = Modele(dict(d))
        self.cache_P.clear()
        self.masques.clear()
        self.mog = None
        tab = {k: np.asarray(d[k]) for k in ('Bk', 'Rg', 'valide', 'lut', 'phi') if d.get(k) is not None}
        if 'Bk' in tab:
            tab['Bk'], tab['Rg'] = tab['Bk'].astype(np.float32), tab['Rg'].astype(np.float32)
        js = {k: v for k, v in d.items() if k not in tab}
        try:
            np.savez_compressed(DONNEES / 'modele.npz', json=json.dumps(js), **tab)
        except Exception as e:
            journal('Calage non enregistré :', e)
        self.garde_reglages()

    # --- outils d'image
    def attendues(self, mod, t):
        """les images que la webcam devrait montrer à l'heure t, d'après les copies d'écran d'il y a « retard » secondes"""
        if self.ecran is None:
            return []
        marge = .05 + 1.2 * self.ecran.infos.get('periode', .033)
        if self.cache_mod is not mod:                 # les images attendues dépendent du calage en cours
            self.cache_mod = mod
            self.cache_P.clear()
            self.der_S = None
        Ps = []
        for te, n, S in self.ecran.autour(t - mod.latence, marge):
            P = self.cache_P.get(n)
            if P is None:
                if self.der_S is not None and S.shape == self.der_S[0].shape and np.array_equal(S, self.der_S[0]):
                    P = self.der_S[1]                 # écran inchangé : rien à recalculer
                else:
                    P = mod.prevoit(S)
                    self.der_S = (S, P)
                self.cache_P[n] = P
            if not any(P is x for x in Ps):
                Ps.append(P)
        if len(self.cache_P) > 40:
            for n in sorted(self.cache_P)[:-24]:
                del self.cache_P[n]
        return Ps

    def point_V(self, mod):
        """le point vers lequel « tombent » les pieds (le sol juste sous la webcam), en pixels de l'image de travail.
        Webcam sur un trépied à côté du projecteur : ce point est sous le bas de son image, à 1,4 hauteur d'image du centre."""
        l, h = mod.geo.lc, mod.geo.hc
        V = {'bas': (l / 2, h / 2 + 1.4 * h), 'pres': (l / 2, h / 2 + .65 * h), 'loin': (l / 2, h / 2 + 2.8 * h),
             'haut': (l / 2, h / 2 - 1.4 * h), 'gauche': (l / 2 - 1.4 * h, h / 2), 'droite': (l / 2 + 1.4 * h, h / 2),
             'vertical': (l / 2, h / 2)}.get(self.regl.get('pieds', 'bas'), (l / 2, h / 2 + 1.4 * h))
        return ((V[0] - mod.zone[0]) / mod.e, (V[1] - mod.zone[1]) / mod.e)

    # --- la boucle de détection
    def _traite(self):
        n, temps, t_etat, t_vue = 0, deque(maxlen=30), 0, 0
        while True:
            try:
                t, img, n = self.camera.attend(n, 1.0)
                maintenant = time.perf_counter()
                if maintenant - t_etat > .5:
                    t_etat = maintenant
                    self.diffuse(self.etat())
                if img is None:
                    continue
                if self.calage is not None:
                    if self.spectateurs and maintenant - t_vue > .12:
                        t_vue = maintenant
                        self._vue_calage(img)
                    continue
                mod = self.modele
                if mod is None or (mod.geo.lc, mod.geo.hc) != (img.shape[1], img.shape[0]):
                    if self.spectateurs and maintenant - t_vue > .12:
                        t_vue = maintenant
                        self.vues['camera'] = self.vues['analyse'] = self._jpeg(self.apercu(img)[0])
                    if self.points:
                        self.points = []
                        self.diffuse(dict(k='p', t=int(t * 1000), p=[]))
                    continue
                t0 = time.perf_counter()
                O8 = mod.travail(img)
                m, diag = self._masque(mod, O8, t)
                self.masques.append(m)
                if len(self.masques) == 3:
                    m = ((self.masques[0] > 0).astype(np.uint8) + (self.masques[1] > 0) + (self.masques[2] > 0) >= 2).astype(np.uint8)
                m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, K3), cv2.MORPH_CLOSE, mod.K_colle)
                part = float(m.sum()) / max(mod.aire, 1)
                taille = float(self.regl.get('taille', 5))
                aire_min = max(12, mod.aire * .0005 * 1.45 ** (taille - 1))
                c = mod.cote
                pieds = pieds_du_masque(m, self.point_V(mod), aire_min, .075 * c, .045 * c, .022 * c, .2 * c) if part < .6 else []
                dets = []
                if pieds:
                    uv = mod.geo.vers_ecran(mod.vers_plein([[p[0], p[1]] for p in pieds]))
                    for (u, v), p in zip(uv, pieds):
                        bord = not (.012 < u < .988 and .012 < v < .988)
                        if -.02 < u < 1.02 and -.02 < v < 1.02 and (self.regl.get('garde_bord') or not bord):
                            dets.append((float(u), float(v), round(p[2] / max(mod.aire, 1), 4)))
                le, he = (self.ecran.infos['l'] or 16, self.ecran.infos['h'] or 9) if self.ecran else (16, 9)
                pts = self.suivi.maj(dets, t, le / he)
                self.points = pts
                self.diffuse(dict(k='p', t=int(t * 1000), p=[[i, round(u, 4), round(v, 4), s] for i, u, v, s in pts]))
                temps.append(t)
                self.stats.update(ips=round((len(temps) - 1) / (temps[-1] - temps[0] + 1e-6), 1) if len(temps) > 3 else 0,
                                  ms=round(.9 * self.stats['ms'] + .1 * (time.perf_counter() - t0) * 1000, 1), part=round(part, 3))
                self.stats['alerte'] = 'trop' if part > .45 else ''
                if self.enr is not None:
                    self._enregistre(t, img)
                if self.spectateurs and maintenant - t_vue > .1:
                    t_vue = maintenant
                    self._vues(mod, img, O8, m, diag, pieds)
            except Exception:
                journal('Erreur dans la détection\n' + traceback.format_exc())
                time.sleep(.5)

    def _masque(self, mod, O8, t):
        methode = self.regl.get('methode', 'auto')
        if mod.couleurs and methode != 'mouvement' and self.ecran is not None and self.ecran.infos['ok']:
            Ps = self.attendues(mod, t)
            if Ps:
                hors = cv2.dilate(self.masques[-1], K5) > 0 if self.masques else None
                z, Og, Pm = mod.ecart(O8, Ps, hors)
                seuil = mod.tol * 1.22 ** (5 - float(self.regl.get('sens', 5)))
                fort = z > seuil
                n, lab = cv2.connectedComponents((z > .55 * seuil).astype(np.uint8), connectivity=8)
                garde = np.bincount(lab[fort], minlength=n) >= 4      # un écart faible compte s'il touche un écart franc
                garde[0] = False
                return garde[lab].astype(np.uint8), (Og, Pm, z / seuil)
        # secours : mouvement seul (les animations du jeu peuvent alors déclencher de faux pieds)
        if self.mog is None:
            self.mog = cv2.createBackgroundSubtractorMOG2(history=400, varThreshold=28, detectShadows=False)
        f = self.mog.apply(cv2.GaussianBlur(O8, (5, 5), 0), learningRate=.004)
        return ((f > 0) & mod.valide).astype(np.uint8), None

    # --- images de contrôle pour la page
    @staticmethod
    def _jpeg(img, q=72):
        ok, b = cv2.imencode('.jpg', img, [cv2.IMWRITE_JPEG_QUALITY, q])
        return b.tobytes() if ok else None

    @staticmethod
    def apercu(img):
        """image entière de la webcam ramenée à 960 pixels de large, et son échelle"""
        k = 960 / img.shape[1]
        return cv2.resize(img, (960, int(round(img.shape[0] * k))), interpolation=cv2.INTER_AREA), k

    def _vue_calage(self, img):
        v, k = self.apercu(img)
        for c in list(self.marques_vues.values()):
            cv2.polylines(v, [np.int32(c * k)], True, (0, 255, 0), 3)
        self.vues['camera'] = self.vues['analyse'] = self._jpeg(v)

    def _vues(self, mod, img, O8, m, diag, pieds):
        v, k = self.apercu(img)
        cv2.polylines(v, [np.int32(mod.quad_cam * k)], True, (0, 220, 255), 2)
        cont, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        cv2.drawContours(v, [np.int32(mod.vers_plein(c.reshape(-1, 2)) * k).reshape(-1, 1, 2) for c in cont], -1, (255, 160, 0), 2)
        for x, y, _ in pieds:
            c = tuple(int(q) for q in mod.vers_plein([x, y]) * k)
            cv2.circle(v, c, 11, (0, 0, 0), 5)
            cv2.circle(v, c, 11, (80, 255, 80), 3)
        self.vues['camera'] = self._jpeg(v)
        if diag is not None:
            Og, Pm, z = diag
            a = np.clip(Og * 255, 0, 255).astype(np.uint8)
            b = np.clip(Pm * 255, 0, 255).astype(np.uint8)
            c = cv2.applyColorMap(np.clip(z * 110, 0, 255).astype(np.uint8), cv2.COLORMAP_INFERNO)
            c[~mod.valide] = (60, 60, 60)
        else:
            a, b, c = O8, np.zeros_like(O8), np.zeros_like(O8)
        dm = cv2.cvtColor(m * 255, cv2.COLOR_GRAY2BGR)
        for x, y, _ in pieds:
            cv2.circle(dm, (int(x), int(y)), 7, (80, 255, 80), 2)
        self.vues['analyse'] = self._jpeg(np.vstack([np.hstack([a, b]), np.hstack([c, dm])]))

    # --- enregistrement d'un essai (pour l'envoyer à Claude)
    def _enregistre(self, t, img):
        e = self.enr
        if t >= e['fin']:
            self.enr = None
            threading.Thread(target=self._ecrit_enr, args=(e,), daemon=True).start()
            return
        if t - e['dernier'] < .066:
            return
        e['dernier'] = t
        x0, y0, x1, y1 = self.modele.zone                    # la zone utile de la webcam, en pleine définition
        e['cam'].append((t, self._jpeg(img[y0:y1, x0:x1], 85)))
        if not e['entiere']:
            e['entiere'] = self._jpeg(img, 85)
        if self.ecran:
            with self.ecran.verrou:
                L = [x for x in self.ecran.tampon if x[1] > e['n_ecran']]
            for te, n, S in L:
                e['ecran'].append((te, self._jpeg(S, 85)))
                e['n_ecran'] = n
        e['pts'].append((t, list(self.points)))

    def _ecrit_enr(self, e):
        try:
            dos = DONNEES / 'enregistrements'
            dos.mkdir(exist_ok=True)
            nom = dos / ('essai-' + time.strftime('%Y%m%d-%H%M%S') + '.zip')
            with zipfile.ZipFile(nom, 'w', zipfile.ZIP_STORED) as z:
                for i, (t, b) in enumerate(e['cam']):
                    z.writestr('cam/%04d_%.3f.jpg' % (i, t), b)
                for i, (t, b) in enumerate(e['ecran']):
                    z.writestr('ecran/%04d_%.3f.jpg' % (i, t), b)
                z.writestr('points.json', json.dumps(e['pts']))
                if e['entiere']:
                    z.writestr('webcam-entiere.jpg', e['entiere'])
                z.writestr('reglages.json', json.dumps(self.regl))
                if (DONNEES / 'modele.npz').exists():
                    z.write(DONNEES / 'modele.npz', 'modele.npz')
            journal('Essai enregistré :', nom)
            self.diffuse(dict(k='enr', fin=True, fichier=str(nom)))
        except Exception as ex:
            journal('Enregistrement raté :', ex)
            self.diffuse(dict(k='enr', fin=True, fichier='', erreur=str(ex)))

    # --- état et messages
    def etat(self):
        mod = self.modele
        return dict(k='etat', v=VERSION, cam=self.camera.infos, ecran=self.ecran.infos if self.ecran else dict(ok=False),
                    cale=mod is not None, couleurs=bool(mod and mod.couleurs), date=mod.d.get('date') if mod else None,
                    retard=round(mod.latence * 1000) if mod else None, tol=round(mod.tol, 2) if mod else None,
                    calage=self.calage is not None, regl=self.regl, stats=self.stats, n=len(self.points),
                    enr=self.enr is not None)

    def diffuse(self, msg, role=None):
        if self.boucle is None:
            return
        txt = json.dumps(msg, separators=(',', ':'))
        self.boucle.call_soon_threadsafe(self._envoie, txt, role)

    def _envoie(self, txt, role):
        for ws, r in list(self.clients.items()):
            if role is None or r == role:
                try:
                    if ws._writer is None or ws._writer.transport is None or ws._writer.transport.get_write_buffer_size() < 200000:
                        asyncio.ensure_future(ws.send_str(txt))
                except Exception:
                    pass

    def recoit(self, ws, m):
        k = m.get('k')
        if k == 'role':
            self.clients[ws] = m.get('r', 'jeu')
        elif k == 'cmd':
            a = m.get('a')
            if a in ('caler', 'caler_main') and self.calage is None:
                self.annule = False
                self.calage = Calage(self, m.get('pts') if a == 'caler_main' else None)
                self.calage.start()
            elif a == 'annuler':
                self.annule = True
            elif a == 'enregistrer' and self.enr is None:
                self.enr = dict(fin=time.perf_counter() + float(m.get('s', 15)), dernier=0, cam=[], ecran=[], pts=[], n_ecran=0, entiere=None)
            elif a == 'oublier':
                self.modele = None
                try:
                    (DONNEES / 'modele.npz').unlink()
                except Exception:
                    pass
        elif k == 'regl':
            n, v = m.get('n'), m.get('v')
            if n == 'cam':
                self.regl['cam'] = int(v)
                self.camera.regle('cam', int(v))
            elif n == 'pilote':
                self.camera.regle('pilote')
            elif n == 'expo':
                self.regl['expo'] = None if v is None else int(v)
                self.camera.regle('expo', self.regl['expo'])
            elif n in ('sens', 'taille'):
                self.regl[n] = float(np.clip(float(v), 1, 10))
            elif n == 'pieds' and v in ('bas', 'pres', 'loin', 'haut', 'gauche', 'droite', 'vertical'):
                self.regl['pieds'] = v
            elif n == 'methode' and v in ('auto', 'mouvement'):
                self.regl['methode'] = v
            elif n == 'garde_bord':
                self.regl['garde_bord'] = bool(v)
            self.garde_reglages()
            self.diffuse(self.etat())

    # --- serveur local : page de réglage + WebSocket
    def origine_ok(self, req):
        o = req.headers.get('Origin')
        return o is None or o in self.regl.get('origines', ORIGINES)

    async def http_ws(self, req):
        from aiohttp import web, WSMsgType
        if not self.origine_ok(req):
            return web.Response(status=403, text='origine refusée')
        ws = web.WebSocketResponse(heartbeat=20)
        await ws.prepare(req)
        self.clients[ws] = 'jeu'
        await ws.send_str(json.dumps(self.etat()))
        try:
            async for msg in ws:
                if msg.type == WSMsgType.TEXT:
                    try:
                        self.recoit(ws, json.loads(msg.data))
                    except Exception:
                        journal('Message illisible\n' + traceback.format_exc())
        finally:
            self.clients.pop(ws, None)
        return ws

    def _local(self, req):
        """les images de la webcam ne sortent que vers la page de réglage de ce PC"""
        return req.headers.get('Sec-Fetch-Site', 'same-origin') in ('same-origin', 'none')

    async def http_flux(self, req):
        from aiohttp import web
        if not self._local(req):
            return web.Response(status=403)
        vue = req.query.get('vue', 'camera')
        rep = web.StreamResponse(headers={'Content-Type': 'multipart/x-mixed-replace; boundary=image', 'Cache-Control': 'no-store'})
        await rep.prepare(req)
        self.spectateurs += 1
        try:
            der = None
            while True:
                b = self.vues.get(vue)
                if b is not None and b is not der:
                    der = b
                    await rep.write(b'--image\r\nContent-Type: image/jpeg\r\nContent-Length: %d\r\n\r\n' % len(b) + b + b'\r\n')
                await asyncio.sleep(.08)
        except (ConnectionResetError, asyncio.CancelledError, RuntimeError):
            pass
        finally:
            self.spectateurs -= 1
        return rep

    async def http_photo(self, req):
        from aiohttp import web
        if not self._local(req):
            return web.Response(status=403)
        img = self.camera.image
        if img is None:
            return web.Response(status=503)
        return web.Response(body=self._jpeg(img, 85), content_type='image/jpeg', headers={'Cache-Control': 'no-store'})

    async def sert(self):
        from aiohttp import web
        self.boucle = asyncio.get_running_loop()
        app = web.Application()

        async def racine(req):
            return web.FileResponse(ICI / 'page' / 'index.html', headers={'Cache-Control': 'no-store'})

        async def lib(req):
            return web.FileResponse(ICI / 'pieds.js', headers={'Cache-Control': 'no-store'})
        app.router.add_get('/', racine)
        app.router.add_get('/ws', self.http_ws)
        app.router.add_get('/flux.mjpg', self.http_flux)
        app.router.add_get('/photo.jpg', self.http_photo)
        app.router.add_get('/pieds.js', lib)
        app.router.add_static('/', ICI / 'page')
        runner = web.AppRunner(app, access_log=None)
        await runner.setup()
        port = int(self.regl.get('port', PORT))
        try:
            await web.TCPSite(runner, '127.0.0.1', port).start()
        except OSError:
            journal('Le capteur tourne déjà (le port %d est pris). Ferme l\'autre fenêtre noire, puis relance.' % port)
            return
        adr = 'http://127.0.0.1:%d/' % port
        journal('Capteur de pieds %s prêt. Page de réglage : %s' % (VERSION, adr))
        journal('Laisse cette fenêtre ouverte pendant les jeux. Pour arrêter : ferme-la.')
        if not self.args.sans_page:
            try:
                webbrowser.open(adr)
            except Exception:
                pass
        while True:
            await asyncio.sleep(3600)


def main():
    ap = argparse.ArgumentParser(description='Capteur de pieds pour les jeux au sol')
    ap.add_argument('--sans-page', action='store_true', help="ne pas ouvrir la page de réglage dans le navigateur")
    ap.add_argument('--sans-ecran', action='store_true', help="ne pas lire l'écran (détection de mouvement seule)")
    ap.add_argument('--simulation', default='', help="banc d'essai : webcam et salle simulées (voir outils/salle.py)")
    args = ap.parse_args()
    cv2.setNumThreads(2)
    try:
        asyncio.run(Capteur(args).sert())
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
