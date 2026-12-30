"""Le moteur : ce que chaque lampe doit montrer, instant après instant.

Les jeux n'envoient que des intentions : une AMBIANCE (des couleurs, une clarté, une façon de bouger) et des SIGNES (un court
moment : gagné, perdu, boum). Le moteur en fait des ordres « telle lampe, telle couleur, telle clarté, en tant de secondes ».

Rien ne sort d'ici sans passer par le GARDE-FOU, lampe par lampe : pas d'aller-retour de clarté rapproché, donc jamais de
clignotement rapide, quoi que demande un jeu (ou un message mal formé). Les règles d'accessibilité fixent la limite à trois éclairs
par seconde ; ici une lampe ne peut pas en faire plus d'un, et aucun en mode calme.

Le moteur compte aussi les ordres : un pont Hue n'en accepte qu'une dizaine par seconde. Un ordre sort donc d'ici au moment où il
peut partir pour de bon, et l'heure notée par le garde-fou est celle où la lampe change vraiment.
"""
import math
import random
from dataclasses import dataclass

from . import couleur as C

# ---- le garde-fou -------------------------------------------------------------------------------------------------------------
SEUIL = 0.10           # un changement de clarté compte à partir de 10 % de la pleine clarté (la définition d'un éclair)
DEMI_TOUR = 0.6        # secondes au moins entre une montée et une descente marquées : au plus un éclair par seconde
DEMI_TOUR_ROUGE = 1.0  # plus prudent encore quand un rouge vif est en jeu
DEMI_TOUR_CALME = 2.5
DEMI_TOUR_VIF = 0.35    # « mode vif » : au plus un éclair et demi par seconde, moitié moins que le seuil de trois (WCAG 2.3.1)
FONDU_VIF = 0.12       # et des transitions plus sèches ; le rouge vif garde sa seconde entière
FONDU_MIN = 0.25       # un changement marqué n'est jamais sec, sur une lampe qui sait fondre
FONDU_CALME = 1.5
ENTRE_SIGNES = 1.0     # secondes au moins entre deux signes
PLANCHER = 0.03        # « noir » garde une veilleuse, sauf si le noir complet est permis
DEBIT = {'hue': 8.0}   # ordres par seconde et par pont (Philips conseille de rester sous dix)

MOUVEMENTS = ('fixe', 'derive', 'respire', 'musique', 'feu', 'vague')
SOIREE = {'n': 'soiree', 'c': ['#ff9a3c', '#ff5f9e', '#8a5cff', '#3cc8ff'], 'l': 0.6, 'm': 'derive', 'p': 14}


def _borne(v, lo, hi, defaut):
    try:
        v = float(v)
    except (TypeError, ValueError):
        return defaut
    if v != v:
        return defaut
    return min(hi, max(lo, v))


def ambiance_propre(a):
    """Une ambiance venue d'un jeu, remise dans les clous. Tout ce qui manque ou dépasse prend une valeur sage."""
    if not isinstance(a, dict):
        a = {}
    cs = a.get('c')
    if isinstance(cs, str):
        cs = [cs]
    if not isinstance(cs, list) or not cs:
        cs = SOIREE['c']
    cs = [C.pleine(C.hexa(x)) for x in cs[:8]]
    m = a.get('m') if a.get('m') in MOUVEMENTS else 'derive'
    return {'n': str(a.get('n') or '')[:24], 'c': cs, 'l': _borne(a.get('l'), 0, 1, 0.6), 'm': m,
            'p': _borne(a.get('p'), 3 if m == 'respire' else 2, 120, 12),
            'amp': _borne(a.get('amp'), 0, 0.35, 0.18 if m in ('respire', 'feu', 'musique') else 0),
            'u': bool(a.get('u')),          # à l'unisson : toutes les lampes prennent la même couleur au même instant
            'tr': _borne(a.get('tr'), 0.3, 8, 0.8)}


def signe_propre(e):
    """Un signe : au plus dix étapes {c : couleur ou rien, l : clarté ou rien, f : fondu, d : tenue}, trente secondes en tout."""
    if not isinstance(e, list):
        return []
    pas, total = [], 0.0
    for k in e[:10]:
        if not isinstance(k, dict):
            continue
        f = _borne(k.get('f'), FONDU_MIN, 10, 0.4)
        d = _borne(k.get('d'), 0, 15, 0)
        if total + f + d > 30:
            break
        total += f + d
        c = k.get('c')
        pas.append({'c': C.pleine(C.hexa(c)) if isinstance(c, (str, list, tuple)) and c else None,
                    'l': None if k.get('l') is None else _borne(k.get('l'), 0, 1, 0.6), 'f': f, 'd': d})
    return pas


@dataclass
class Ordre:
    lampe: str
    rvb: tuple            # la teinte, au plus clair
    lum: float            # la clarté, de 0 à 1
    fondu: float          # secondes
    eteint: bool = False


@dataclass
class Voie:
    """Une lampe, vue du moteur."""
    id: str
    rang: int = 0
    couleur: bool = True      # sait faire des couleurs
    fond: bool = True         # sait fondre d'une couleur à l'autre
    intervalle: float = 0.3   # secondes au moins entre deux ordres
    pont: str = ''            # les lampes d'un même pont se partagent son débit
    # l'ambiance
    suiv: float = 0.0         # prochaine étape
    pas: int = 0
    neuve: bool = True        # première étape d'une ambiance, ou retour d'un signe : fondu d'entrée
    decal: float = 0.0
    base: tuple = ((1.0, 0.8, 0.6), 0.5)   # (teinte, clarté) que l'ambiance lui donne
    # ce que la lampe montre (d'après nos ordres)
    rvb: tuple = (1.0, 0.8, 0.6)
    lum: float = 0.5
    eteint: bool = False
    de: float = 0.5           # clarté perçue au départ du fondu en cours
    t0: float = -1e9
    fondu: float = 0.0
    connue: bool = False
    # garde-fou
    sens: int = 0
    pic: float = 0.0          # dernier sommet (ou creux) de clarté
    t_sens: float = -1e9
    t_envoi: float = -1e9
    attente: object = None


def _percue(rvb, lum):
    return lum * C.clarte(rvb)


class Moteur:
    def __init__(self, graine=None):
        self.voies = []
        self.sources = {}
        self.scene = None          # l'ambiance en cours (propre)
        self.cle_scene = None
        self.signe = None          # {pas, i, t} pendant un signe
        self.t_signe = -1e9
        self.signe_attente = None
        self.reglages = {'actif': True, 'intensite': 1.0, 'calme': False, 'noir': False, 'musique': True, 'vif': True}
        self.tempo_jeu = None      # {bpm, t0, t} : une horloge de battements donnée par un jeu
        self.tempo_son = None      # la même, entendue dans la musique
        self.energie = 1.0
        self.tenu = False          # les lampes sont-elles à nous ?
        self.t_vide = None
        self.jetons = {}           # {pont: [instants des ordres de la dernière seconde]}
        self.alea = random.Random(graine)

    # ---- les lampes -----------------------------------------------------------------------------------------------------------
    def pose_lampes(self, infos):
        """infos : [{id, couleur, fond, intervalle, pont}], dans l'ordre de la pièce."""
        anciennes = {v.id: v for v in self.voies}
        self.voies = []
        for i, d in enumerate(infos):
            v = anciennes.get(d['id']) or Voie(d['id'])
            v.rang, v.couleur, v.fond = i, bool(d.get('couleur', True)), bool(d.get('fond', True))
            v.intervalle, v.pont = float(d.get('intervalle', 0.3)), str(d.get('pont') or '')
            self.voies.append(v)
        self.cle_scene = None      # tout le monde reprend l'ambiance

    # ---- ce qui arrive des jeux -----------------------------------------------------------------------------------------------
    def signal(self, m, t):
        """Un message d'un écran. Rend True s'il a été compris."""
        if not isinstance(m, dict):
            return False
        s = str(m.get('s') or '')[:16]
        k = m.get('k')
        if not s:
            return False
        if k == 'a':
            a = ambiance_propre(m.get('a'))
            anc = self.sources.get(s)
            rang = int(_borne(m.get('g'), 0, 4 if m.get('main') else 3, 0))   # 0 accueil, 1 appli de soirée, 2 musique, 3 jeu, 4 choisie à la main (le service seul)
            o = _borne(m.get('o'), 0, 1e12, 0)             # le numéro de l'ambiance sur cet écran
            if anc and o and anc['o'] > o:                 # arrivée en retard par un autre relais : elle ne remplace pas la plus récente
                anc['vu'] = t
                return True
            neuf = not anc or anc['a'] != a or anc['g'] != rang
            self.sources[s] = {'s': s, 'a': a, 'g': rang, 'j': str(m.get('j') or '')[:40], 'vu': t, 'o': o,
                               'debut': t if neuf else anc['debut']}
            return True
        if k == 'f':
            self.sources.pop(s, None)
            return True
        if k == 's':
            if s in self.sources:
                self.sources[s]['vu'] = t
            pas = signe_propre(m.get('e'))
            if pas:
                self.signe_attente = {'pas': pas, 't': t}
            return bool(pas)
        if k == 't':
            bpm = _borne(m.get('bpm'), 0, 300, 0)
            self.tempo_jeu = {'bpm': bpm, 't0': t - _borne(m.get('age'), 0, 10, 0), 't': t} if 40 <= bpm <= 220 else None
            return True
        return False

    def entend(self, bpm, t_battement, energie, t):
        """Ce que dit l'écoute de la musique : un tempo sûr (ou 0), l'instant d'un battement, la force du son de 0 à 1."""
        self.energie = _borne(energie, 0, 1, 1)
        self.tempo_son = {'bpm': bpm, 't0': t_battement, 't': t} if 60 <= bpm <= 200 else None

    def regle(self, **r):
        for k, v in r.items():
            if k == 'intensite':
                self.reglages[k] = _borne(v, 0.1, 1, 0.8)
            elif k in self.reglages:
                self.reglages[k] = bool(v)
        self.cle_scene = None

    # ---- la boucle ------------------------------------------------------------------------------------------------------------
    def _source(self, t):
        for s in [s for s, d in self.sources.items() if t - d['vu'] > 16]:      # un écran redit son ambiance toutes les 5 secondes
            del self.sources[s]
        if not self.sources:
            return None
        return max(self.sources.values(), key=lambda d: (d['g'], d['debut']))

    def _battement(self, t):
        """(durée d'un battement, instant d'un battement), ou None si personne ne donne le tempo."""
        if not self.reglages['musique']:
            return None
        for h in (self.tempo_jeu, self.tempo_son):
            if h and t - h['t'] < 6:
                return 60.0 / h['bpm'], h['t0']
        return None

    def pas(self, t):
        """À appeler une vingtaine de fois par seconde. Rend les ordres à donner tout de suite."""
        src = self._source(t) if self.reglages['actif'] else None
        if not src:
            if self.tenu and self.t_vide is None:
                self.t_vide = t
            self.scene = self.cle_scene = self.signe = self.signe_attente = None
            return []
        self.t_vide = None
        if not self.tenu:
            return []                       # le service prend d'abord les lampes (et note leur état), puis nous prévient
        a = src['a']
        cle = (src['s'], repr(a))
        if cle != self.cle_scene:
            self.cle_scene, self.scene = cle, a
            n = max(1, len(self.voies))
            for v in self.voies:
                v.pas, v.suiv, v.neuve = 0, t, True
                v.decal = (v.rang / n) * a['p'] if a['m'] == 'derive' else 0.0
        # un signe demandé part s'il laisse une seconde au précédent ; sinon il attend son tour, une seconde et demie au plus
        if self.signe_attente:
            sa = self.signe_attente
            if t - sa['t'] > 1.5:
                self.signe_attente = None
            elif not self.signe and t - self.t_signe >= ENTRE_SIGNES:
                self.signe, self.signe_attente, self.t_signe = {'pas': sa['pas'], 'i': -1, 't': t}, None, t
        if self.signe:
            sg = self.signe
            if t >= sg['t']:
                sg['i'] += 1
                if sg['i'] >= len(sg['pas']):
                    self.signe = None
                    for v in self.voies:
                        v.suiv, v.neuve = t, True
                else:
                    k = sg['pas'][sg['i']]
                    sg['t'] = t + k['f'] + k['d']
                    for v in self.voies:
                        self._veut(v, k['c'] or v.base[0], v.base[1] if k['l'] is None else k['l'], k['f'], t)
        if not self.signe:
            for v in self.voies:
                if t >= v.suiv:
                    self._etape(v, a, t)
        ordres = []
        for v in sorted((v for v in self.voies if v.attente), key=lambda v: v.attente['t']):
            o = self._garde(v, t)
            if o:
                ordres.append(o)
        return ordres

    def _etape(self, v, a, t):
        """La prochaine étape de l'ambiance pour cette lampe."""
        m, p, calme = a['m'], a['p'], self.reglages['calme']
        vif = self.reglages.get('vif') and not calme
        if vif and m in ('derive', 'feu'):
            p = max(2.0, p * 0.6)
        amp = 0 if calme else a['amp']
        neuve, v.neuve = v.neuve, False
        pal = a['c']
        bt = self._battement(t) if m in ('musique', 'vague') else None
        if m == 'musique' and not bt:
            m, p = 'derive', 6
        if m == 'vague':
            # une crête de lumière court d'une lampe à l'autre, sur un fond sombre ; sur le rythme si on l'entend
            n = max(1, len(self.voies))
            d, t0 = max(1.2 if calme else 0.4, p / n), 0.0
            if bt:
                d, t0 = bt[0], bt[1]
                while d < (1.2 if calme else 0.4):
                    d *= 2
            k = math.floor((t - t0) / d + 1e-6)
            tour = k // n
            crete = n == 1 and k % 2 == 0 or n > 1 and k % n == v.rang
            # le fond garde sa couleur : seules deux lampes changent à chaque pas, le pont suit sans peine
            c = pal[(tour + v.rang) % len(pal)] if crete else pal[(v.rang + 1) % len(pal)]
            self._pose(v, c, a['l'] if crete else a['l'] * 0.22, a['tr'] if neuve else min(0.3, d * 0.5) if crete else min(0.8, d), t)
            v.suiv = t0 + (k + 1) * d
            if v.suiv - t < 0.05:
                v.suiv += d
            return
        if m == 'fixe':
            self._pose(v, pal[v.rang % len(pal)], a['l'], a['tr'], t)
            v.suiv = math.inf
        elif m == 'derive':
            if not neuve:
                v.pas += 1
            self._pose(v, pal[(v.rang + v.pas) % len(pal)], a['l'], a['tr'] if neuve else max(1.0, p * 0.8), t)
            v.suiv = t + (max(a['tr'], v.decal or p) if neuve and v.pas == 0 else p)
        elif m == 'respire':
            v.pas += 1
            d = a['tr'] if neuve else p / 2
            self._pose(v, pal[v.rang % len(pal)], a['l'] * (1 + amp if v.pas % 2 else 1 - amp), d, t)
            v.suiv = t + d
        elif m == 'feu':
            v.pas += 1
            d = a['tr'] if neuve else self.alea.uniform(0.9, 1.8) * max(1.0, p / 4)
            c = C.melange(pal[(v.rang + v.pas) % len(pal)], pal[(v.rang + v.pas + 1) % len(pal)], self.alea.random())
            self._pose(v, C.pleine(c), a['l'] * (1 + self.alea.uniform(-amp, amp)), d, t)
            v.suiv = t + d
        else:                                   # la musique : un pas de couleur sur le battement
            b, t0 = bt
            k = 1
            while k * b < (3.0 if calme else 0.45 if vif else 0.9):
                k *= 2
            long = k * b
            n = math.floor((t - t0) / long + 1e-6)
            # trop de lampes pour que le pont suive : elles changent à tour de rôle
            memes = [x for x in self.voies if x.pont == v.pont] if v.pont else [v]
            debit = DEBIT.get(v.pont.split(':')[0], 1.0 / max(0.05, v.intervalle)) * 0.85
            tours = max(1, math.ceil(len(memes) / (debit * long)), math.ceil(v.intervalle / long))
            if neuve or (n + v.rang) % tours == 0:
                if not neuve:
                    v.pas += 1
                f = a['tr'] if neuve else long if calme else max(FONDU_VIF, min(0.3 * long, 0.25)) if vif else max(FONDU_MIN, min(0.45 * long, 0.6))
                self._pose(v, pal[(n // tours if a.get('u') else v.rang + v.pas) % len(pal)],
                           a['l'] * (0.8 + 0.2 * self.energie) * (1 + amp if n % 2 == 0 else 1 - amp * 0.6), f, t)
            v.suiv = t0 + (n + 1) * long
            if v.suiv - t < 0.05:
                v.suiv += long

    def _pose(self, v, rvb, lum, fondu, t):
        v.base = (tuple(rvb), lum)
        self._veut(v, rvb, lum, fondu, t)

    # ---- la sortie, et son garde-fou ------------------------------------------------------------------------------------------
    def _veut(self, v, rvb, lum, fondu, t):
        r = self.reglages
        lum = min(1.0, max(0.0, lum)) * r['intensite']
        eteint = lum <= 0.001 and r['noir']
        if lum < PLANCHER and not eteint:
            lum = PLANCHER
        if r['calme']:
            fondu = max(fondu, FONDU_CALME)
        if not v.couleur:
            rvb = C.depuis_mirek(C.vers_mirek(rvb))
        ancien = v.attente
        v.attente = {'rvb': tuple(rvb), 'lum': lum, 'fondu': max(0.0, fondu), 'eteint': eteint,
                     't': ancien['t'] if ancien else t}          # qui attend depuis le plus longtemps passe d'abord

    def percue(self, v, t):
        """La clarté que la lampe montre à l'instant t, d'après nos ordres."""
        fin = 0.0 if v.eteint else _percue(v.rvb, v.lum)
        if v.fondu <= 0 or t >= v.t0 + v.fondu:
            return fin
        return v.de + (fin - v.de) * max(0.0, (t - v.t0) / v.fondu)

    def _jeton(self, pont, t):
        """Le pont peut-il recevoir un ordre de plus ? Jamais plus de DEBIT ordres dans une seconde, quelle qu'elle soit."""
        debit = DEBIT.get(pont.split(':')[0])
        if not debit:
            return True
        j = self.jetons.setdefault(pont, [])
        while j and t - j[0] >= 1.0:
            j.pop(0)
        if len(j) >= debit:
            return False
        j.append(t)
        return True

    def _garde(self, v, t):
        """Laisse passer l'ordre en attente, ou le retient. Une lampe ne repart pas dans l'autre sens avant le délai : on suit son
        dernier sommet (ou son dernier creux), et un écart de plus de SEUIL depuis ce point compte pour un demi-tour."""
        w = v.attente
        if not w or t - v.t_envoi < v.intervalle:
            return None
        ici = self.percue(v, t)
        vers = 0.0 if w['eteint'] else _percue(w['rvb'], w['lum'])
        fondu = w['fondu']
        calme = self.reglages['calme']
        vif = self.reglages.get('vif') and not calme
        tour, pic = None, v.pic
        if v.connue:
            if w['rvb'] == v.rvb and abs(w['lum'] - v.lum) < 0.01 and w['eteint'] == v.eteint:
                v.attente = None                    # rien de neuf
                return None
            pic = max(v.pic, ici) if v.sens > 0 else min(v.pic, ici) if v.sens < 0 else v.pic
            ecart = vers - pic
            if v.sens == 0:
                if abs(ecart) >= SEUIL:
                    tour = (1 if ecart > 0 else -1, vers)
            elif ecart * v.sens <= -SEUIL:          # demi-tour
                rouge = C.rouge_vif(w['rvb']) or C.rouge_vif(v.rvb)
                if t - v.t_sens < (DEMI_TOUR_CALME if calme else DEMI_TOUR_ROUGE if rouge else DEMI_TOUR_VIF if vif else DEMI_TOUR):
                    return None                     # trop tôt : l'ordre attend, et le dernier demandé gagne
                tour = (-v.sens, vers)
            elif ecart * v.sens > 0:
                pic = vers
            if abs(vers - ici) >= SEUIL and v.fond:
                fondu = max(fondu, FONDU_CALME if calme else FONDU_VIF if vif else FONDU_MIN)
        if not self._jeton(v.pont, t):
            return None                             # le pont a son compte pour l'instant
        if not v.connue:
            v.sens, v.pic = 0, vers
        elif tour:
            v.sens, v.pic, v.t_sens = tour[0], tour[1], t
        else:
            v.pic = pic
        v.de, v.t0, v.fondu = ici, t, fondu if v.fond else 0.0
        v.rvb, v.lum, v.eteint, v.connue = w['rvb'], w['lum'], w['eteint'], True
        v.t_envoi, v.attente = t, None
        return Ordre(v.id, w['rvb'], w['lum'], fondu if v.fond else 0.0, w['eteint'])

    # ---- prendre et rendre les lampes -----------------------------------------------------------------------------------------
    def veut_tenir(self, t):
        """Faut-il tenir les lampes ? Oui dès qu'un écran demande une ambiance ; on les rend vingt secondes après le dernier."""
        if not self.reglages['actif']:
            return False
        if self._source(t):
            self.t_vide = None
            return True
        if not self.tenu:
            return False
        if self.t_vide is None:            # le dernier écran vient de se taire : on garde l'ambiance le temps de changer de jeu
            self.t_vide = t
        return t - self.t_vide < 20

    def pris(self, etats=None):
        """Le service a pris les lampes. etats : {id: {rvb, lum, eteint}}, ce qu'elles montraient, pour partir de là sans à-coup."""
        self.tenu, self.cle_scene, self.t_vide = True, None, None
        for v in self.voies:
            e = (etats or {}).get(v.id)
            v.sens, v.attente, v.fondu = 0, None, 0.0
            if e:
                v.rvb, v.lum, v.eteint, v.connue = tuple(e.get('rvb', v.rvb)), float(e.get('lum', v.lum)), bool(e.get('eteint')), True
                v.pic = 0.0 if v.eteint else _percue(v.rvb, v.lum)
            else:
                v.connue = False

    def rendu(self):
        self.tenu, self.t_vide, self.cle_scene, self.scene = False, None, None, None

    def etat(self, t):
        src = self._source(t) if self.reglages['actif'] else None
        bt = self._battement(t)
        return {'amb': (self.scene or {}).get('n', ''), 'j': src['j'] if src else '', 'tenu': self.tenu,
                'bpm': round(60 / bt[0]) if bt else 0,
                'lampes': {v.id: [C.en_hexa(v.rvb), 0 if v.eteint else round(v.lum, 2)] for v in self.voies}}
