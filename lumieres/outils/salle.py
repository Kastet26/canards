"""Une salle d'essai complète pour les bancs des pages : le vrai programme, un faux pont Hue, trois fausses lampes Tuya.

  1. le relais local :   node cachee/outils/broker.mjs          (ws://127.0.0.1:8899)
  2. le site :           npx http-server -p 8800 -c-1 .
  3. la salle :          python lumieres/outils/salle.py [--relie]      (--relie : pont déjà relié, lampes déjà choisies)
  4. la page :           http://127.0.0.1:8800/lumieres/?relais=ws://127.0.0.1:8899#l=<la clé affichée>

Pour le banc, la salle répond sur http://127.0.0.1:8450 : /cle, /bouton (appuie sur le bouton du pont), /vu (ce que montrent les lampes,
les ordres reçus par le pont, ses refus), /heure?decalage=secondes n'existe pas : l'horloge se teste dans tbout.py."""
import argparse
import json
import os
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'programme'))
sys.path.insert(0, os.path.dirname(__file__))
import fausse_ampoule                              # noqa: E402
import faux_pont                                   # noqa: E402
from geolum.reglages import Reglages               # noqa: E402
from geolum.service import Service                 # noqa: E402

if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--relie', action='store_true')
    p.add_argument('--relais', default='ws://127.0.0.1:8899')
    a = p.parse_args()
    pont = faux_pont.serveur(8443)
    threading.Thread(target=pont.serve_forever, daemon=True).start()
    P = pont.pont
    A = [fausse_ampoule.Ampoule('bf00000000000000ruban1', '0123456789abcdef', 'couleur'),
         fausse_ampoule.Ampoule('bf000000000000ampoule2', 'abcdef0123456789', 'couleur'),
         fausse_ampoule.Ampoule('bf0000000000000blanche', 'fedcba9876543210', 'blanc')]
    R = Reglages(os.path.join(tempfile.mkdtemp(prefix='geolum'), 'reglages.json'))
    R['tuya'] = [A[0].conf('Ruban du bar', 'dd'), A[1].conf('Lampe du couloir', 'dj'), A[2].conf('Liseuse', 'dj')]
    R['son'] = {'source': 'aucun'}
    if a.relie:
        from geolum import hue
        P.t_bouton = time.time()
        cle, emp = hue.relie('127.0.0.1:8443')
        R['hue'] = {'ip': '127.0.0.1:8443', 'id': 'ecb5fafffe12ab34', 'nom': 'Pont du salon', 'modele': 'BSB002', 'cle': cle, 'empreinte': emp}
        L = hue.Pont('127.0.0.1:8443', cle, emp).lampes()
        R['choix'] = dict({l['id']: True for l in L if l['piece'] == 'Salon'}, **{'tuya:' + x.id: True for x in A})
    S = Service(R, [a.relais], discret=True)
    threading.Thread(target=S.lance, daemon=True).start()

    class H(BaseHTTPRequestHandler):
        def do_GET(self):
            c = self.path.split('?')[0]
            if c == '/cle':
                j = {'cle': R['cle']}
            elif c == '/bouton':
                P.t_bouton = time.time()
                j = {'ok': True}
            elif c == '/vu':
                j = {'pont': P.reponse('GET', '/__etat', None, '')[1], 'ordres': len(P.journal), 'refus': P.refus, 'reperes': len(P.reperes),
                     'derniers': P.journal[-12:], 'tuya': [list(x.montre()) for x in A], 'tenu': S.moteur.tenu,
                     'sources': {k: {'j': v['j'], 'g': v['g'], 'n': v['a']['n'], 'm': v['a']['m']} for k, v in S.moteur.sources.items()},
                     'scene': (S.moteur.scene or {}).get('n', ''), 'reglages': S.moteur.reglages, 'choix': R['choix']}
            elif c == '/arret':
                S.arrete()
                j = {'ok': True}
            else:
                j = {}
            b = json.dumps(j).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Content-Length', str(len(b)))
            self.end_headers()
            self.wfile.write(b)

        def log_message(self, *x):
            pass
    print('clé des lumières : ' + R['cle'], flush=True)
    print('page : http://127.0.0.1:8800/lumieres/?relais=%s#l=%s' % (a.relais, R['cle']), flush=True)
    ThreadingHTTPServer(('127.0.0.1', 8450), H).serve_forever()
