"""Banc de bout en bout : le vrai service, un faux pont Hue, de fausses ampoules Tuya, et un relais local (ws://127.0.0.1:8899,
voir cachee/outils/broker.mjs). Le banc joue la page des lumières et un écran de jeu.   python lumieres/outils/tbout.py"""
import json
import os
import sys
import tempfile
import threading
import time
from urllib.parse import urlparse

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'programme'))
sys.path.insert(0, os.path.dirname(__file__))
import fausse_ampoule                              # noqa: E402
import faux_pont                                   # noqa: E402
from geolum.reglages import Reglages               # noqa: E402
from geolum.relais import Coffre                   # noqa: E402
from geolum.service import Service                 # noqa: E402

RELAIS = 'ws://127.0.0.1:8899'
rates = 0


def verifie(nom, cond, detail=''):
    global rates
    print(('  ok   ' if cond else '  RATÉ ') + nom + (' : ' + str(detail) if detail != '' else ''), flush=True)
    rates += not cond


class Site:
    """Ce que fait le site : il chiffre, publie sur c (écran) ou q (page), et écoute e."""

    def __init__(self, cle):
        import paho.mqtt.client as mqtt
        self.coffre = Coffre(cle)
        self.etat, self.reponses, self.n = None, {}, 0
        u = urlparse(RELAIS)
        self.c = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, transport='websockets')
        self.c.ws_set_options(path='/mqtt')
        self.c.on_connect = lambda c, *_: c.subscribe([(self.coffre.sujet + 'e', 0), (self.coffre.sujet + 'p', 0)])
        self.c.on_message = self._recu
        self.c.connect(u.hostname, u.port)
        self.c.loop_start()
        self.presence, self.regarde = None, False
        threading.Thread(target=self._regards, daemon=True).start()

    def _regards(self):
        while True:                      # comme la page des lumières : « je regarde », toutes les quelques secondes
            if self.regarde:
                self._publie('q', {'q': 'regard'})
            time.sleep(5)

    def _recu(self, c, _u, msg):
        m = self.coffre.ouvre(msg.payload)
        if not m:
            return
        if m.get('k') in ('p', 'x'):
            self.presence = m
        elif m.get('k') == 'e':
            self.etat = m
        elif m.get('k') == 'r':
            self.reponses[m['r']] = m

    def _publie(self, canal, o):
        o = dict(o, i=os.urandom(6).hex(), t=int(time.time() * 1000))
        self.c.publish(self.coffre.sujet + canal, self.coffre.ferme(o))

    def ecran(self, o):
        self._publie('c', o)

    def demande(self, q, attente=15, **plus):
        self.n += 1
        n = self.n
        self._publie('q', dict(plus, q=q, n=n))
        fin = time.time() + attente
        while time.time() < fin:
            if n in self.reponses:
                return self.reponses.pop(n)
            time.sleep(0.05)
        return None

    def attend(self, cond, attente=10):
        fin = time.time() + attente
        while time.time() < fin:
            if self.etat and cond(self.etat):
                return True
            time.sleep(0.05)
        return False


def debit(journal):
    """Le plus grand nombre d'ordres reçus par le pont dans une seconde glissante."""
    T = sorted(j['t'] for j in journal)
    return max([sum(1 for u in T if t <= u < t + 1.0) for t in T] or [0])


if __name__ == '__main__':
    d = tempfile.mkdtemp(prefix='geolum')
    pont = faux_pont.serveur(8443)
    threading.Thread(target=pont.serve_forever, daemon=True).start()
    P = pont.pont
    A = [fausse_ampoule.Ampoule('bf00000000000000ruban1', '0123456789abcdef', 'couleur'),
         fausse_ampoule.Ampoule('bf000000000000ampoule2', 'abcdef0123456789', 'couleur'),
         fausse_ampoule.Ampoule('bf0000000000000blanche', 'fedcba9876543210', 'blanc')]
    R = Reglages(os.path.join(d, 'reglages.json'))
    R['tuya'] = [A[0].conf('Ruban du bar', 'dd'), A[1].conf('Lampe du couloir', 'dj'), A[2].conf('Liseuse', 'dj'),
                 {'id': 'bf00prise', 'nom': 'Prise du sapin', 'cle': 'x' * 16, 'genre': 'cz', 'ip': '127.0.0.1', 'version': '3.3'}]
    S = Service(R, [RELAIS], discret=True)
    threading.Thread(target=S.lance, daemon=True).start()
    site = Site(R['cle'])
    time.sleep(1.0)

    print('La page des lumières rencontre le programme')
    time.sleep(5.5)
    verifie('le programme dit « je suis là », et rien de plus tant que personne ne regarde', site.presence and site.presence['k'] == 'p' and site.etat is None, site.presence)
    site.regarde = True
    site.demande('regard', attente=0.1)
    verifie('le programme donne de ses nouvelles', site.attend(lambda e: e['hue']['etat'] == 'absent'), site.etat and site.etat['hue'])
    verifie('les trois lampes Tuya sont là, pas la prise', [l['nom'] for l in site.etat['lampes']] == ['Ruban du bar', 'Lampe du couloir', 'Liseuse'],
            [l['nom'] for l in site.etat['lampes']])
    r = site.demande('hue-cherche', ip='127.0.0.1:8443', attente=20)
    verifie('recherche du pont', r and r['ok'] and [p['nom'] for p in r['ponts']] == ['Pont du salon'], r)
    r = site.demande('hue-relie', ip='127.0.0.1:8443')
    verifie('sans le bouton : le programme demande d\'appuyer', r and not r['ok'] and r.get('bouton'), r)
    P.t_bouton = time.time()
    r = site.demande('hue-relie', ip='127.0.0.1:8443')
    verifie('bouton pressé : le pont est relié', r and r['ok'] and r['nom'] == 'Pont du salon', r)
    verifie('les lampes du pont arrivent, par pièce', site.attend(lambda e: len(e['lampes']) == 11 and e['hue']['etat'] == 'ok'),
            site.etat and [(l['nom'], l['piece']) for l in site.etat['lampes']])
    verifie('aucune lampe n\'est choisie d\'office', not any(l['actif'] for l in site.etat['lampes']))
    garde = json.load(open(R.chemin, encoding='utf-8'))
    verifie('la clé du pont est gardée sur le PC', len(garde['hue'].get('cle', '')) >= 32 and len(garde['hue'].get('empreinte', '')) == 64)
    salon = [l['id'] for l in site.etat['lampes'] if l['piece'] == 'Salon'] + [l['id'] for l in site.etat['lampes'] if l['marque'] == 'tuya']
    r = site.demande('choix', c={i: True for i in salon})
    verifie('on choisit le salon et les Tuya', r and r['ok'] and site.attend(lambda e: sum(l['actif'] for l in e['lampes']) == 9))
    r = site.demande('repere', id=salon[0])
    verifie('repérer une lampe Hue', r and r['ok'] and len(P.reperes) == 1, r)

    print('Un écran joue une ambiance')
    P.journal.clear()
    amb = {'k': 'a', 's': 'ecran1', 'g': 2, 'j': 'soleil', 'a': {'n': 'Prairie', 'c': ['#3fae49', '#ffd23f', '#7ad1ff'], 'l': 0.8, 'm': 'derive', 'p': 4, 'tr': 1.5}}
    t0 = time.time()
    site.ecran(amb)
    verifie('les lampes sont prises', site.attend(lambda e: e['m']['tenu'] and e['m']['amb'] == 'Prairie' and len(e['m']['lampes']) == 9, 8), site.etat and site.etat['m'])
    for k in range(4):
        time.sleep(4)
        site.ecran(amb)
    noms = {j['nom'] for j in P.journal}
    verifie('les six lampes du salon reçoivent des ordres, pas la chambre', noms == {'Lampadaire', 'Canapé gauche', 'Canapé droit', 'Ruban télé', 'Plafonnier', 'Guirlande'}, noms)
    verifie('le pont n\'en refuse aucun', not P.refus, P.refus[:3])
    verifie('jamais plus de 10 ordres par seconde au pont', debit(P.journal) <= 10, debit(P.journal))
    verifie('chaque ordre a un fondu', all(j['corps'].get('dynamics', {}).get('duration', 0) >= 250 for j in P.journal))
    verifie('le ruban et l\'ampoule Tuya ont pris une couleur', A[0].montre()[1] == 'music' and A[1].montre()[1] == 'music', (A[0].montre(), A[1].montre()))
    verifie('la lampe blanche suit en clarté', A[2].montre()[1] == 'white' and len(A[2].journal) >= 1, A[2].montre())
    e = site.etat['m']
    verifie('la page voit les couleurs en direct', all(len(v) == 2 and v[0].startswith('#') for v in e['lampes'].values()), list(e['lampes'].items())[:2])

    print('Un signe (gagné !), puis retour')
    n = len(P.journal)
    site.ecran({'k': 's', 's': 'ecran1', 'e': [{'c': '#ffffff', 'l': 1.0, 'f': 0.3, 'd': 0.8}, {'c': '#ffcf50', 'l': 0.9, 'f': 0.6, 'd': 1.2}]})
    time.sleep(1.2)
    blancs = [j for j in P.journal[n:] if abs(j['corps'].get('color', {}).get('xy', {}).get('x', 0) - 0.3127) < 0.02]
    verifie('le signe arrive sur les lampes de couleur', len(blancs) >= 4, len(blancs))
    time.sleep(3)

    print('On éteint tout depuis la page')
    r = site.demande('confort', actif=False)
    verifie('réglage accepté', r and r['ok'])
    verifie('les lampes sont rendues', site.attend(lambda e: not e['m']['tenu'], 8))
    time.sleep(1.5)
    E = P.reponse('GET', '/__etat', None, '')[1]
    l0 = E[salon[0].split(':')[1]]
    verifie('le lampadaire a retrouvé sa clarté d\'avant', l0['lum'] == 62.5 and l0['on'] is True, l0)
    verifie('le ruban Tuya aussi', A[0].montre() == (True, 'white', 0.6, 0.3), A[0].montre())
    n = len(P.journal)
    site.ecran(amb)
    time.sleep(2)
    verifie('lumières coupées : plus aucun ordre', len(P.journal) == n)
    r = site.demande('confort', actif=True, calme=True, intensite=0.5)
    verifie('on rallume, en mode calme', r and r['ok'] and site.attend(lambda e: e['m']['tenu'] and e['confort']['calme'], 8))
    garde = json.load(open(R.chemin, encoding='utf-8'))
    verifie('les réglages sont gardés', garde['confort']['calme'] is True and garde['confort']['intensite'] == 0.5 and len(garde['choix']) == 9)

    print('L\'écran se tait : les lampes sont rendues toutes seules')
    t0 = time.time()
    site.ecran({'k': 'f', 's': 'ecran1'})
    ok = site.attend(lambda e: not e['m']['tenu'], 30)
    verifie('gardées vingt secondes (le temps de changer de jeu), puis rendues', ok and 17 < time.time() - t0 < 24, round(time.time() - t0, 1))
    time.sleep(2.5)
    E = P.reponse('GET', '/__etat', None, '')[1]
    verifie('toutes ont retrouvé leur clarté, le pont n\'a rien refusé', all(E[i.split(':')[1]]['lum'] == 62.5 for i in salon if i.startswith('hue:')) and not P.refus, P.refus)

    print('Un inconnu sur le relais')
    n = len(P.journal)
    faux = Site('A' * 20)
    faux.coffre.sujet = site.coffre.sujet
    faux.ecran(amb)
    site.c.publish(site.coffre.sujet + 'c', b'nimportequoi')
    vieux = dict(amb, i='abcdef', t=int((time.time() - 3600) * 1000))
    site.c.publish(site.coffre.sujet + 'c', site.coffre.ferme(vieux))
    time.sleep(2)
    verifie('sans la clé, ou avec un vieux message rejoué : rien ne bouge', len(P.journal) == n and not site.etat['m']['tenu'], (len(P.journal) - n, P.refus, [(round(j['t'] % 100, 2), j['nom']) for j in P.journal[-8:]], S.pont.erreur))

    print('On arrête le programme pendant une ambiance')
    site.ecran(amb)
    site.attend(lambda e: e['m']['tenu'], 8)
    time.sleep(2)
    S.arrete()
    time.sleep(1.5)
    verifie('il dit au revoir aux écrans', site.presence and site.presence['k'] == 'x', site.presence)
    E = P.reponse('GET', '/__etat', None, '')[1]
    verifie('les lampes sont rendues en partant', E[salon[1].split(':')[1]]['lum'] == 62.5 and A[1].montre()[1] == 'white', (E[salon[1].split(':')[1]], A[1].montre()))
    print('\n%s' % ('TOUT EST BON' if not rates else '%d VÉRIFICATION(S) RATÉE(S)' % rates))
    os._exit(1 if rates else 0)
