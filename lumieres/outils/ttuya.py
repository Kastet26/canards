"""Banc de la liaison avec les ampoules Tuya, sur de fausses ampoules (fausse_ampoule.py).   python lumieres/outils/ttuya.py"""
import os
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'programme'))
sys.path.insert(0, os.path.dirname(__file__))
import fausse_ampoule                              # noqa: E402
from geolum import couleur as C, tuya              # noqa: E402
from geolum.moteur import Ordre                    # noqa: E402

rates = 0


def verifie(nom, cond, detail=''):
    global rates
    print(('  ok   ' if cond else '  RATÉ ') + nom + (' : ' + str(detail) if detail != '' else ''))
    rates += not cond


if __name__ == '__main__':
    F = fausse_ampoule.Ampoule('bf0123456789abcdefghij', '0123456789abcdef', 'couleur', silence=12)
    print('Une ampoule de couleur')
    a = tuya.Ampoule(F.conf())
    e, garde = a.etat()
    verifie('elle dit ce qu\'elle montre', e and abs(e['lum'] - 0.6) < 0.01 and e['eteint'] is False and a.couleur and a.fondu, e)
    verifie('on garde de quoi la lui rendre', garde == {'20': True, '21': 'white', '22': 600, '23': 300, '24': '00f003e803e8'}, garde)
    t0 = time.time()
    a.ordre(Ordre(a.id, C.hexa('#ff0000'), 0.8, 0.5))
    time.sleep(0.6)
    verifie('rouge à 80 %, en fondu (mode musique)', F.montre() == (True, 'music', 0, 1.0, 0.8), F.montre())
    a.ordre(Ordre(a.id, C.hexa('#00ff00'), 0.005, 0.5))
    time.sleep(0.4)
    m = F.montre()
    verifie('vert presque au noir : jamais sous le minimum de l\'ampoule', m[:3] == (True, 'music', 120) and 0.01 <= m[4] <= 0.02, m)
    n = len(F.journal)
    t0 = time.time()
    for k in range(10):
        a.ordre(Ordre(a.id, C.hexa('#0000ff'), 0.3 + k * 0.05, 0.5))
        time.sleep(0.1)
    time.sleep(0.3)
    verifie('dix ordres en une seconde : aucune attente, tous partis', len(F.journal) - n == 10 and time.time() - t0 < 1.6,
            '%d ordres en %.1f s' % (len(F.journal) - n, time.time() - t0))
    verifie('le mode n\'est dit qu\'une fois', sum(1 for j in F.journal if '21' in j['dps']) == 1)
    a.ordre(Ordre(a.id, C.hexa('#0000ff'), 0.0, 1.0, eteint=True))
    time.sleep(0.4)
    verifie('éteindre', F.dps['20'] is False)
    a.ordre(Ordre(a.id, C.hexa('#ffffff'), 0.5, 1.0))
    time.sleep(0.5)
    verifie('rallumer en blanc', F.montre()[:2] == (True, 'music') and F.montre()[3] == 0.0, F.montre())
    print('  (on attend 13 s : l\'ampoule raccroche au bout de 12 s si on ne lui dit rien)')
    time.sleep(13)
    verifie('la connexion reste ouverte sans ordre', F.connexions == 1 and F.client is not None, '%d connexion(s)' % F.connexions)
    a.rend()
    time.sleep(0.4)
    verifie('on lui rend ce qu\'elle montrait', F.montre() == (True, 'white', 0.6, 0.3), F.montre())

    print('Une panne, puis le retour')
    F.sourde = True
    F.client.close()
    time.sleep(0.3)
    a.ordre(Ordre(a.id, C.hexa('#ff00ff'), 0.6, 0.5))
    time.sleep(1.0)
    verifie('ampoule éteinte au mur : le souci est dit', 'ne répond pas' in a.erreur, a.erreur)
    F.sourde = False
    time.sleep(1.2)
    a.ordre(Ordre(a.id, C.hexa('#ff00ff'), 0.6, 0.5))
    time.sleep(1.0)
    verifie('elle revient : l\'ordre suivant passe', F.montre()[:3] == (True, 'music', 300) and not a.erreur, (F.montre(), a.erreur))
    a.ferme()

    print('Retrouver une ampoule sans ses annonces, et avec un mauvais protocole')
    G = fausse_ampoule.Ampoule('bf9999999999zzzzzzzzzz', 'fedcba9876543210', 'couleur')
    t0 = time.time()
    T = tuya.cherche_par_porte([dict(F.conf(), nom='A'), dict(G.conf(), nom='B')], cibles=[('127.0.0.1', G.port), ('127.0.0.1', F.port), ('127.0.0.1', 9)])
    verifie('les deux lampes sont reconnues à leur clé', T == {x.id: {'ip': '127.0.0.1', 'version': '3.3'} for x in (F, G)}, '%s en %.0f s' % (T, time.time() - t0))
    k = {x: y for x, y in G.conf().items() if x != 'direct'}
    b = tuya.Ampoule(dict(k, version='3.4'))
    b.etat()
    verifie('protocole annoncé faux : le bon est trouvé, en pilotage simple', b.conf['version'] == '3.3' and not b.fondu and not b.erreur, (b.conf['version'], b.erreur))
    b.ferme()

    print('Sans le mode musique (réglage « direct »)')
    time.sleep(0.3)
    a = tuya.Ampoule(dict(F.conf(), direct=True))
    a.etat()
    a.ordre(Ordre(a.id, C.hexa('#ffaa00'), 0.5, 0.5))
    time.sleep(0.5)
    verifie('la couleur part par le réglage ordinaire', F.montre() == (True, 'colour', 40, 1.0, 0.5), F.montre())
    a.ferme()

    print('Une ampoule blanche')
    B = fausse_ampoule.Ampoule('bf0000000000blanche000', 'fedcba9876543210', 'blanc')
    b = tuya.Ampoule(B.conf())
    e, _ = b.etat()
    verifie('reconnue sans couleurs', e and not b.couleur and not b.fondu)
    b.ordre(Ordre(b.id, C.hexa('#ff9933'), 0.5, 0.5))
    time.sleep(0.5)
    m = B.montre()
    verifie('clarté à 50 %, blanc chaud', m[:2] == (True, 'white') and abs(m[2] - 0.505) < 0.01 and m[3] < 0.35, m)
    b.ordre(Ordre(b.id, C.hexa('#ff9933'), 0.0, 0.5))
    time.sleep(0.4)
    verifie('au plus bas, elle reste dans ses bornes', B.dps['22'] == 10 and B.client is not None, B.dps)
    b.ferme()

    print('Une vieille ampoule (autre codage)')
    V = fausse_ampoule.Ampoule('0120015260091453a970', 'aaaabbbbccccdddd', 'ancien')
    v = tuya.Ampoule(V.conf())
    e, _ = v.etat()
    verifie('reconnue', bool(e) and v.couleur, e)
    v.ordre(Ordre(v.id, C.hexa('#00ffff'), 0.5, 0.5))
    time.sleep(0.6)
    verifie('elle reçoit sa couleur sans erreur', V.client is not None and V.dps['2'] in ('music', 'colour'), V.dps)
    v.ferme()

    print('Mauvaise clé')
    M = fausse_ampoule.Ampoule('bf0000000000mauvaise00', '0123456789abcdef', 'couleur')
    m = tuya.Ampoule(dict(M.conf(), cle='ffffffffffffffff'))
    e, _ = m.etat()
    verifie('pas d\'état, et le souci est dit', e is None and m.erreur, m.erreur)
    m.ferme()
    print('\n%s' % ('TOUT EST BON' if not rates else '%d VÉRIFICATION(S) RATÉE(S)' % rates))
    sys.exit(1 if rates else 0)
