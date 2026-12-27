"""Banc du moteur des lumières : pas de matériel, le temps est simulé.

  python lumieres/outils/tmoteur.py

Le compteur d'éclairs est écrit à part du garde-fou : il relit la clarté de chaque lampe, échantillonnée cent fois par seconde
d'après les ordres sortis, et compte les allers-retours de plus de 10 % (la définition d'un éclair des règles d'accessibilité)."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'programme'))
from geolum import couleur as C            # noqa: E402
from geolum.moteur import Moteur            # noqa: E402

PAS = 0.05


def lampes(n, tuya=0):
    L = [{'id': 'hue:%d' % i, 'couleur': i % 5 != 4, 'fond': True, 'intervalle': 0.3, 'pont': 'hue:pont'} for i in range(n)]
    L += [{'id': 'tuya:%d' % i, 'couleur': True, 'fond': False, 'intervalle': 0.8} for i in range(tuya)]
    return L


def joue(m, duree, script, t0=0.0):
    """Fait tourner le moteur. script(t) est appelé à chaque pas. Rend les ordres [(t, ordre)]."""
    sorties, t = [], t0
    while t < t0 + duree:
        script(t)
        if m.veut_tenir(t) and not m.tenu:
            m.pris({v.id: {'rvb': (1, .8, .6), 'lum': .5} for v in m.voies})
        if not m.veut_tenir(t) and m.tenu:
            m.rendu()
        for o in m.pas(t):
            sorties.append((t, o))
        t = round(t + PAS, 6)
    return sorties


def courbes(sorties, voies, t_fin, depart=0.5 * C.clarte((1, .8, .6))):
    """La clarté perçue de chaque lampe, tous les centièmes de seconde."""
    R = {}
    for v in voies:
        o_v = [(t, o) for t, o in sorties if o.lampe == v['id']]
        pts, val, i = [], depart, 0
        seg = None                                   # (t0, de, vers, fondu)
        n = int(t_fin * 100)
        for k in range(n):
            t = k / 100
            while i < len(o_v) and o_v[i][0] <= t + 1e-9:
                tt, o = o_v[i]
                seg = (tt, val, 0.0 if o.eteint else o.lum * C.clarte(o.rvb), o.fondu if v['fond'] else 0.0)
                i += 1
            if seg:
                a, de, vers, f = seg
                val = vers if f <= 0 or t >= a + f else de + (vers - de) * (t - a) / f
            pts.append(val)
        R[v['id']] = pts
    return R


def eclairs(pts, seuil=0.10):
    """Les instants (en centièmes) où un changement marqué de clarté est accompli dans l'autre sens que le précédent : la clarté
    a quitté son dernier sommet (ou creux) de plus de 10 %. Un éclair, c'est deux de ces changements, l'un après l'autre."""
    tours, sens, hi, lo = [], 0, pts[0], pts[0]
    for k, x in enumerate(pts):
        if sens >= 0:
            hi = max(hi, x)
        if sens <= 0:
            lo = min(lo, x)
        if sens == 0:
            if x - lo >= seuil:
                sens, hi = 1, x
            elif hi - x >= seuil:
                sens, lo = -1, x
        elif sens > 0 and hi - x >= seuil:
            tours.append(k); sens, lo = -1, x
        elif sens < 0 and x - lo >= seuil:
            tours.append(k); sens, hi = 1, x
    return tours


def serre(tours, n):
    """La plus courte durée (en secondes) qui contient n changements marqués d'affilée."""
    return min(((tours[i + n - 1] - tours[i]) / 100 for i in range(len(tours) - n + 1)), default=9e9)


def pire_seconde(tours, fenetre=100):
    """Le plus grand nombre de changements marqués dans une fenêtre d'une seconde."""
    pire = 0
    for i, a in enumerate(tours):
        j = i
        while j < len(tours) and tours[j] - a <= fenetre:
            j += 1
        pire = max(pire, j - i)
    return pire


def debit(S, pont='hue'):
    """Le plus grand nombre d'ordres donnés au pont dans une seconde glissante."""
    T = sorted(t for t, o in S if o.lampe.startswith(pont))
    return max((sum(1 for u in T[i:i + 40] if u - t < 1 - 1e-9) for i, t in enumerate(T)), default=0)


def verifie(nom, cond, detail=''):
    print(('  ok   ' if cond else '  RATÉ ') + nom + (' : ' + detail if detail else ''))
    if not cond:
        verifie.rates += 1
verifie.rates = 0

COULEURS = ['#ff0000', '#00ff00', '#0000ff', '#ffffff', '#ffd23a', '#ff00ff', '#000000', '#00ffff', '#ff8800']


def essai_ambiance():
    print('Une ambiance qui dérive, six lampes')
    m = Moteur(graine=1); L = lampes(6); m.pose_lampes(L); m.regle(vif=False, intensite=0.8)
    amb = {'n': 'essai', 'c': ['#ff0000', '#0000ff', '#00ff00'], 'l': 0.7, 'm': 'derive', 'p': 6}

    def s(t):
        if abs(t % 5) < 1e-6:
            m.signal({'k': 'a', 's': 'ecran1', 'g': 2, 'j': 'essai/', 'a': amb}, t)
    S = joue(m, 30, s)
    vus = {o.lampe for _, o in S}
    verifie('chaque lampe reçoit des ordres', vus == {l['id'] for l in L}, '%d ordres' % len(S))
    prem = {}
    for t, o in S:
        prem.setdefault(o.lampe, o)
    verifie('les lampes voisines prennent des couleurs différentes', len({o.rvb for o in prem.values() if o.lampe != 'hue:4'}) == 3)
    verifie('la lampe blanche ne reçoit que du blanc', all(abs(o.rvb[0] - 1) < 1e-6 and o.rvb[1] > .5 for _, o in S if o.lampe == 'hue:4'))
    verifie('la clarté suit le réglage (0,7 × 0,8)', all(abs(o.lum - 0.56) < 1e-6 for _, o in S))
    par_s = debit(S)
    verifie('le pont n\'est pas noyé (8 ordres par seconde au plus)', par_s <= 8, 'pire seconde : %d' % par_s)
    ecarts = [b[0] - a[0] for a, b in zip([x for x in S if x[1].lampe == 'hue:0'], [x for x in S if x[1].lampe == 'hue:0'][1:])]
    verifie('une lampe n\'est pas dérangée plus de trois fois par seconde', min(ecarts) >= 0.3 - 1e-6, 'plus court : %.2f s' % min(ecarts))
    m2 = Moteur(graine=1); m2.pose_lampes(L); m2.regle(vif=False)
    S2 = joue(m2, 50, lambda t: m2.signal({'k': 'a', 's': 'e', 'g': 2, 'a': amb}, t) if t < 10 else None)
    m3 = Moteur(graine=1); m3.pose_lampes(L); m3.regle(vif=False)
    m3.signal({'k': 'a', 's': 'e', 'g': 3, 'o': 5, 'a': dict(amb, n='neuve')}, 1.0)
    m3.signal({'k': 'a', 's': 'e', 'g': 3, 'o': 4, 'a': dict(amb, n='ancienne')}, 1.1)
    verifie('une ambiance arrivée en retard ne remplace pas la plus récente', m3.sources['e']['a']['n'] == 'neuve')
    verifie('sans nouvelle de l\'écran, plus d\'ordre après 16 s, et les lampes sont rendues 20 s plus tard', not m2.tenu and max(t for t, _ in S2) < 27, 'dernier ordre à %.1f s' % max(t for t, _ in S2))


def essai_tempete(calme=False, graine=7, duree=180, vif=False):
    print('Tempête de demandes' + (' en mode calme' if calme else ' en mode vif' if vif else '') + ' (graine %d)' % graine)
    rnd = random.Random(graine)
    m = Moteur(graine=graine); L = lampes(5, tuya=3); m.pose_lampes(L)
    m.regle(calme=calme, noir=True, intensite=1.0, vif=vif)
    etat = {'suiv': 0.0}

    def s(t):
        if t >= etat['suiv']:
            etat['suiv'] = t + rnd.choice([0.05, 0.05, 0.1, 0.2, 0.3, 0.7, 2.0])
            quoi = rnd.random()
            if quoi < 0.55:
                m.signal({'k': 'a', 's': 'e%d' % rnd.randrange(3), 'g': rnd.randrange(3), 'a': {
                    'c': rnd.sample(COULEURS, rnd.randint(1, 4)), 'l': rnd.choice([0, 0.05, 0.3, 1, 1]),
                    'm': rnd.choice(['fixe', 'derive', 'respire', 'musique', 'feu', 'vague', 'vague', 'n\'importe quoi']), 'u': rnd.random() < .3,
                    'p': rnd.choice([0.01, 2, 3, 10]), 'amp': rnd.choice([0, 0.35, 5]), 'tr': rnd.choice([0, 0.3, 1])}}, t)
            elif quoi < 0.9:
                m.signal({'k': 's', 's': 'e0', 'e': [{'c': rnd.choice(COULEURS), 'l': rnd.choice([0, 1]), 'f': rnd.choice([0, 0.1, 0.25]),
                                                    'd': rnd.choice([0, 0.05, 0.3])} for _ in range(rnd.randint(1, 12))]}, t)
            else:
                m.signal({'k': 't', 's': 'e0', 'bpm': rnd.choice([60, 128, 180, 220])}, t)
            if rnd.random() < 0.2:
                m.entend(rnd.choice([0, 96, 128, 174]), t - rnd.random(), rnd.random(), t)
    S = joue(m, duree, s)
    Cb = courbes(S, L, duree)
    pire, total, deux, trois = 0, 0, 9e9, 9e9
    for l in L:
        T = eclairs(Cb[l['id']])
        pire = max(pire, pire_seconde(T)); total += len(T)
        deux, trois = min(deux, serre(T, 4)), min(trois, serre(T, 3))
    verifie('des ordres sortent quand même', len(S) > 200, '%d ordres, %d changements marqués en %d s sur 8 lampes' % (len(S), total, duree))
    verifie('le pont reçoit 8 ordres par seconde au plus', debit(S) <= 8, 'pire seconde : %d' % debit(S))
    if vif:
        verifie('mode vif : jamais plus de deux éclairs dans une seconde (5 changements marqués au plus, la limite admise est 6)', pire <= 5, 'pire seconde : %d' % pire)
        verifie('mode vif : deux éclairs complets prennent toujours plus de 0,7 s', deux > 0.7, 'plus serrés : %.2f s' % deux)
    elif not calme:
        verifie('jamais plus d\'un éclair dans une seconde (3 changements marqués au plus, la limite admise est 6)', pire <= 3, 'pire seconde : %d' % pire)
        verifie('deux éclairs complets prennent toujours plus de 1,2 s', deux > 1.2, 'plus serrés : %.2f s' % deux)
        verifie('en moyenne, moins d\'un éclair par seconde et par lampe', total / 2 / 8 / duree < 1, '%.2f' % (total / 2 / 8 / duree))
    else:
        verifie('mode calme : un aller-retour de clarté prend toujours plus de 2,5 s', trois > 2.5, 'plus serré : %.2f s' % trois)
    rapides = [o for _, o in S if o.fondu < 0.25 and not o.lampe.startswith('tuya')]
    brusques = 0
    for l in L[:5]:
        pts = Cb[l['id']]
        brusques = max(brusques, max(abs(pts[k + 10] - pts[k]) for k in range(len(pts) - 10)))
    verifie('aucun saut de clarté sec sur une lampe qui sait fondre', brusques <= (0.9 if vif else 0.42 if not calme else 0.08),
            'plus grand écart en un dixième de seconde : %.2f, %d ordres courts sans changement marqué' % (brusques, len(rapides)))
    ints = [b[0] - a[0] for l in L for a, b in zip([x for x in S if x[1].lampe == l['id']], [x for x in S if x[1].lampe == l['id']][1:])
            if l['id'].startswith('tuya')]
    verifie('une ampoule Tuya reçoit au plus un ordre toutes les 0,8 s', min(ints) >= 0.8 - 1e-6, 'plus court : %.2f s' % min(ints))


def essai_musique():
    print('La musique donne le tempo')
    for bpm, n_l in ((128, 6), (174, 6), (90, 3), (128, 14)):
        m = Moteur(graine=3); L = lampes(n_l); m.pose_lampes(L); m.regle(vif=False)
        amb = {'n': 'musique', 'c': ['#ff2d6f', '#3a7bff', '#ffd23a', '#39e08a'], 'l': 0.8, 'm': 'musique', 'p': 8}

        def s(t):
            if abs(t % 4) < 1e-6:
                m.signal({'k': 'a', 's': 'jb', 'g': 1, 'j': 'jukebox/', 'a': amb}, t)
            m.entend(bpm, 0.0, 0.9, t)
        S = [x for x in joue(m, 40, s) if x[0] > 5]
        b = 60 / bpm
        k = 1
        while k * b < 0.9:
            k *= 2
        hors = [t for t, o in S if abs((t / (k * b)) - round(t / (k * b))) * k * b > 0.36]   # le temps que le pont prenne tout le monde
        par_s = debit(S)
        Cb = courbes(S, L, 40)
        pire = max(pire_seconde(eclairs(Cb[l['id']])) for l in L)
        verifie('%d bpm, %d lampes : les couleurs changent sur le temps (tous les %d battements)' % (bpm, n_l, k),
                len(S) > 20 and len(hors) <= len(S) * 0.05, '%d ordres, %d à contretemps, %d par seconde au plus' % (len(S), len(hors), par_s))
        verifie('  le pont suit (8 ordres par seconde au plus) et pas d\'éclair rapide', par_s <= 8 and pire <= 3, 'pire seconde : %d ordres, %d changements marqués' % (par_s, pire))
    m = Moteur(graine=3); L = lampes(4); m.pose_lampes(L); m.regle(vif=False)
    S = joue(m, 30, lambda t: m.signal({'k': 'a', 's': 'jb', 'g': 1, 'a': {'c': ['#f00', '#00f'], 'm': 'musique'}}, t) if abs(t % 4) < 1e-6 else None)
    verifie('sans tempo, les couleurs dérivent doucement', 8 <= len(S) <= 40, '%d ordres en 30 s' % len(S))


def essai_signes():
    print('Les signes, et le retour à l\'ambiance')
    m = Moteur(graine=5); L = lampes(4); m.pose_lampes(L); m.regle(vif=False)
    amb = {'n': 'studio', 'c': ['#3a7bff', '#ff2d6f'], 'l': 0.5, 'm': 'fixe'}
    gagne = [{'c': '#ffc94d', 'l': 0.9, 'f': 0.4, 'd': 1.2}]

    def s(t):
        if abs(t % 5) < 1e-6:
            m.signal({'k': 'a', 's': 'tv', 'g': 2, 'a': amb}, t)
        if abs(t - 4) < 1e-6:
            m.signal({'k': 's', 's': 'tv', 'e': gagne}, t)
        if 10 <= t < 12:                                      # un jeu qui s'emballe : vingt signes en deux secondes
            m.signal({'k': 's', 's': 'tv', 'e': gagne}, t)
    S = joue(m, 20, s)
    or_ = [(t, o) for t, o in S if o.rvb == C.pleine(C.hexa('#ffc94d'))]
    verifie('le signe touche toutes les lampes ensemble', len({o.lampe for t, o in or_ if t < 4.5}) == 4, 'à %s' % sorted({t for t, o in or_ if t < 4.5}))
    retour = [(t, o) for t, o in S if 5 < t < 7.5 and o.lampe == 'hue:0']
    verifie('puis l\'ambiance revient', bool(retour) and retour[-1][1].rvb == C.pleine(C.hexa('#3a7bff')), 'à %.2f s' % (retour[-1][0] if retour else -1))
    departs = sorted({round(t, 1) for t, o in or_ if t >= 10 and o.lampe == 'hue:0'})
    verifie('vingt signes en deux secondes n\'en donnent que deux ou trois', 1 <= len(departs) <= 3, 'départs : %s' % departs)
    Cb = courbes(S, L, 20)
    verifie('et toujours pas d\'éclair rapide', max(pire_seconde(eclairs(Cb[l['id']])) for l in L) <= 3)


def essai_priorites():
    print('Plusieurs écrans : le jeu passe devant le juke-box')
    m = Moteur(graine=2); L = lampes(2); m.pose_lampes(L); m.regle(vif=False)

    def s(t):
        if abs(t % 4) < 1e-6:
            m.signal({'k': 'a', 's': 'pc', 'g': 1, 'j': 'jukebox/', 'a': {'n': 'musique', 'c': ['#00ff00'], 'm': 'fixe'}}, t)
            if 8 <= t < 20:
                m.signal({'k': 'a', 's': 'tele', 'g': 2, 'j': 'bombe/', 'a': {'n': 'bombe', 'c': ['#ff0000'], 'm': 'fixe', 'l': 0.3}}, t)
        if abs(t - 20) < 1e-6:
            m.signal({'k': 'f', 's': 'tele'}, t)
    S = joue(m, 30, s)
    def coul(t0): return [o.rvb for t, o in S if t <= t0][-1]
    verifie('le juke-box d\'abord', coul(7) == (0.0, 1.0, 0.0))
    verifie('le jeu prend la main dès qu\'il s\'ouvre', coul(10) == (1.0, 0.0, 0.0))
    verifie('et la rend quand il se ferme', coul(22) == (0.0, 1.0, 0.0))
    m.regle(actif=False)
    S2 = joue(m, 30, s, t0=30)
    verifie('lumières coupées depuis la régie : plus aucun ordre, lampes rendues', not S2 and not m.tenu)


if __name__ == '__main__':
    essai_ambiance()
    essai_priorites()
    essai_signes()
    essai_musique()
    for g in (7, 8, 9):
        essai_tempete(graine=g)
    essai_tempete(calme=True, graine=11)
    for g in (21, 22, 23):
        essai_tempete(graine=g, vif=True)
    print('\n%s' % ('TOUT EST BON' if not verifie.rates else '%d VÉRIFICATION(S) RATÉE(S)' % verifie.rates))
    sys.exit(1 if verifie.rates else 0)
