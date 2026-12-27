"""Banc de l'écoute de la musique, sans carte son : des morceaux de synthèse au tempo connu, et l'on regarde si le programme
retrouve le tempo et tombe sur les battements.   python lumieres/outils/tson.py"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'programme'))
from geolum.son import FE, Battements                # noqa: E402


def morceau(bpm, duree, genre='danse', bruit=0.02, graine=1, depart=0.37):
    """Grosse caisse sur chaque temps, caisse claire sur 2 et 4, charleston à contretemps, basse, un peu de bruit."""
    rnd = np.random.default_rng(graine)
    n = int(duree * FE)
    x = np.zeros(n, dtype=np.float32)
    t = np.arange(int(0.25 * FE)) / FE
    caisse = (np.sin(2 * np.pi * (55 + 90 * np.exp(-t * 30)) * t) * np.exp(-t * 14)).astype(np.float32)
    claire = (rnd.standard_normal(len(t)) * np.exp(-t * 22) * 0.5).astype(np.float32)
    charl = (rnd.standard_normal(len(t)) * np.exp(-t * 90) * 0.18).astype(np.float32)
    b = 60 / bpm
    temps = []
    k = 0
    while depart + k * b < duree - 0.3:
        i = int((depart + k * b) * FE)
        temps.append(depart + k * b)
        if genre == 'danse' or k % 2 == 0:
            x[i:i + len(caisse)] += caisse[:n - i]
        if k % 2 == 1:
            x[i:i + len(claire)] += claire[:n - i]
        j = int((depart + (k + 0.5) * b) * FE)
        if j + len(charl) < n:
            x[j:j + len(charl)] += charl
        if genre == 'rock' and k % 4 == 3:
            j = int((depart + (k + 0.75) * b) * FE)
            if j + len(caisse) < n:
                x[j:j + len(caisse)] += caisse * 0.7
        k += 1
    tt = np.arange(n) / FE
    x += (0.15 * np.sin(2 * np.pi * 82 * tt) * (0.6 + 0.4 * np.sin(2 * np.pi * tt / (4 * b)))).astype(np.float32)
    x += (bruit * rnd.standard_normal(n)).astype(np.float32)
    return x * 0.5, np.array(temps)


def essai(nom, x, temps, bpm, t_fin):
    bt = Battements()
    for i in range(0, len(x), 1024):
        bt.donne(x[i:i + 1024])
    attendu = bpm
    while attendu and attendu < 80:
        attendu *= 2
    while attendu >= 160:
        attendu /= 2
    ok_tempo = bpm and min(abs(bt.bpm - a) / a for a in (attendu, attendu * 2, attendu / 2)) < 0.02     # 80 ou 160 : le même pas
    if bpm:
        b = 60 / bpm
        ecart = abs((bt.dernier - temps[-1] + b / 2) % b - b / 2)            # un vrai temps, pas un contretemps
        ok = ok_tempo and ecart < 0.06
        print(('  ok   ' if ok else '  RATÉ ') + '%-44s trouvé %6.1f bpm pour %5.1f (sûreté %.2f), battement à %3.0f ms d\'un temps, force %.2f'
              % (nom, bt.bpm, attendu, bt.surete, ecart * 1000, bt.force))
    else:
        ok = bt.bpm == 0
        print(('  ok   ' if ok else '  RATÉ ') + '%-44s aucun tempo attendu, trouvé %.1f (sûreté %.2f), force %.2f' % (nom, bt.bpm, bt.surete, bt.force))
    return ok


if __name__ == '__main__':
    rates = 0
    for bpm in (72, 90, 100, 112, 120, 128, 140, 160, 174):
        for genre in ('danse', 'rock'):
            x, T = morceau(bpm, 20, genre, graine=bpm)
            rates += not essai('%s à %d bpm' % (genre, bpm), x, T, bpm, 20)
    x, T = morceau(124, 20, 'danse', bruit=0.25, graine=5)
    rates += not essai('danse à 124 bpm dans le brouhaha', x, T, 124, 20)
    x, T = morceau(124, 20, 'danse', graine=5)
    rates += not essai('la même, très bas (volume à 1 %)', x * 0.01, T, 124, 20)
    rnd = np.random.default_rng(3)
    rates += not essai('du bruit sans musique', (0.1 * rnd.standard_normal(20 * FE)).astype(np.float32), np.array([]), 0, 20)
    rates += not essai('le silence', np.zeros(20 * FE, dtype=np.float32), np.array([]), 0, 20)
    tt = np.arange(20 * FE) / FE
    rates += not essai('une note tenue', (0.3 * np.sin(2 * np.pi * 220 * tt)).astype(np.float32), np.array([]), 0, 20)
    a, Ta = morceau(100, 16, 'danse', graine=8)
    b, Tb = morceau(132, 16, 'danse', graine=9)
    rates += not essai('un morceau à 100 puis un autre à 132 bpm', np.concatenate([a, b]), Tb + 16, 132, 32)
    print('\n%s' % ('TOUT EST BON' if not rates else '%d ESSAI(S) RATÉ(S)' % rates))
    sys.exit(1 if rates else 0)
