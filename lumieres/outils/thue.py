"""Banc de la liaison avec le pont Hue, sur le faux pont (faux_pont.py).   python lumieres/outils/thue.py"""
import os
import sys
import threading
import time

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'programme'))
sys.path.insert(0, os.path.dirname(__file__))
import faux_pont                                   # noqa: E402
from geolum import couleur as C, hue               # noqa: E402
from geolum.moteur import Ordre                    # noqa: E402

rates = 0


def verifie(nom, cond, detail=''):
    global rates
    print(('  ok   ' if cond else '  RATÉ ') + nom + (' : ' + str(detail) if detail != '' else ''))
    rates += not cond


if __name__ == '__main__':
    s = faux_pont.serveur(8443)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    P = s.pont
    ip = '127.0.0.1:8443'
    print('La rencontre')
    i = hue.infos(ip)
    verifie('le pont se présente', bool(i) and i['id'] == 'ecb5fafffe12ab34' and i['v2'], i and (i['nom'], i['modele']))
    verifie('une autre adresse ne répond pas', hue.infos('127.0.0.1:8444', delai=1) is None)
    verifie('on le retrouve par son adresse connue', [p['id'] for p in hue.cherche(delai=1, connus=[ip])] == ['ecb5fafffe12ab34'])
    try:
        hue.relie(ip)
        verifie('sans appui sur le bouton, pas de clé', False)
    except hue.Bouton:
        verifie('sans appui sur le bouton, pas de clé', True)
    P.t_bouton = time.time()
    cle, emp = hue.relie(ip)
    verifie('après l\'appui, le pont donne une clé', len(cle) >= 32 and len(emp) == 64)

    print('Les lampes')
    pont = hue.Pont(ip, cle, emp)
    L = pont.lampes()
    verifie('les lampes à variateur sont listées, pas la prise', len(L) == 8 and all(l['nom'] != 'Prise du sapin' for l in L), [l['nom'] for l in L])
    verifie('chaque lampe a sa pièce', {l['piece'] for l in L} == {'Salon', 'Chambre'})
    verifie('couleur, blanc ou simple variateur', [l['genre'] for l in L[:6]] == ['couleur'] * 4 + ['blanc', 'variateur'])
    ids = [l['id'] for l in L]
    etats, sauves = pont.etats(ids)
    e0 = etats[ids[2]]
    verifie('on sait ce que montrait chaque lampe', len(etats) == 8 and e0['eteint'] is True and abs(e0['lum'] - 0.625) < 1e-6, e0)

    print('Les ordres')
    P.journal.clear()
    pont.ordre(Ordre(ids[0], C.hexa('#ff0000'), 0.8, 0.5))
    pont.ordre(Ordre(ids[4], C.hexa('#ff8800'), 0.004, 2.0))        # la lampe blanche, presque au noir
    pont.ordre(Ordre(ids[5], C.hexa('#0000ff'), 0.5, 0.25))         # le filament : variateur seul
    pont.ordre(Ordre(ids[1], C.hexa('#00ff00'), 0.0, 1.0, eteint=True))
    time.sleep(1.0)
    J = {j['nom']: j['corps'] for j in P.journal}
    verifie('aucun ordre refusé par le pont', not P.refus, P.refus)
    r = J.get('Lampadaire', {})
    verifie('rouge à 80 % en une demi-seconde', r.get('dimming') == {'brightness': 80.0} and r.get('dynamics') == {'duration': 500}
            and abs(r['color']['xy']['x'] - 0.7006) < 0.002 and abs(r['color']['xy']['y'] - 0.2993) < 0.002, r)
    b = J.get('Plafonnier', {})
    verifie('la lampe blanche reçoit un blanc chaud, jamais sous son minimum', 'color' not in b and 300 <= b.get('color_temperature', {}).get('mirek', 0) <= 454
            and b.get('dimming') == {'brightness': 2.0}, b)
    f = J.get('Guirlande', {})
    verifie('le filament ne reçoit que de la clarté', set(f) == {'on', 'dimming', 'dynamics'} and f['dimming'] == {'brightness': 50.0}, f)
    verifie('éteindre : pas de couleur, un fondu', J.get('Canapé gauche') == {'on': {'on': False}, 'dynamics': {'duration': 1000}}, J.get('Canapé gauche'))
    verifie('le violet de la documentation de Philips', C.vers_xy(C.depuis_xy(0.4605, 0.2255))[0] - 0.4605 < 0.01 and
            abs(C.vers_xy(C.depuis_xy(0.4605, 0.2255))[1] - 0.2255) < 0.01, C.vers_xy(C.depuis_xy(0.4605, 0.2255)))

    print('Le dernier ordre gagne, et le débit')
    P.journal.clear()
    for k in range(30):
        pont.ordre(Ordre(ids[0], C.hexa('#00ff00'), 0.1 + k * 0.03, 0.3))
    time.sleep(1.0)
    verifie('trente ordres d\'un coup pour une lampe : le dernier arrive', P.journal and P.journal[-1]['corps']['dimming']['brightness'] == 97.0,
            '%d envoyés' % len(P.journal))
    verifie('repérer une lampe', pont.repere(ids[3]) and len(P.reperes) == 1)

    print('Rendre les lampes')
    pont.rend(sauves)
    E = P.reponse('GET', '/__etat', None, '')[1]
    l0 = E[ids[0].split(':')[1]]
    l1 = E[ids[2].split(':')[1]]
    verifie('chacune retrouve sa clarté et son état', l0['lum'] == 62.5 and l0['on'] is True and l1['on'] is False, (l0, l1))
    verifie('toujours aucun ordre refusé', not P.refus, P.refus)

    print('La méfiance')
    autre = hue.Pont(ip, cle, 'ab' * 32)
    try:
        autre.lampes()
        verifie('un pont au certificat différent est refusé', False)
    except hue.PontChange:
        verifie('un pont au certificat différent est refusé', True)
    faux = hue.Pont(ip, 'mauvaise-cle', emp)
    try:
        faux.lampes()
        verifie('une mauvaise clé est signalée', False)
    except PermissionError:
        verifie('une mauvaise clé est signalée', True)
    print('\n%s' % ('TOUT EST BON' if not rates else '%d VÉRIFICATION(S) RATÉE(S)' % rates))
    sys.exit(1 if rates else 0)
