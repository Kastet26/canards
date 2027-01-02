"""Geogame, les lumières : à lancer sur le PC fixe (double-clic sur lancer.bat).

Ce programme fait suivre aux lampes Philips Hue et Tuya / Smart Life de la maison l'ambiance des jeux et de la musique de Geogame.
Il n'a pas de fenêtre à lui : tout se règle sur la page « Lumières » du site, qu'il ouvre au premier lancement.

  python lumieres.py              le lancement normal
  python lumieres.py --discret    sans ouvrir la page (au démarrage de Windows, par exemple)
"""
import argparse
import os
import signal
import sys
import webbrowser

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geolum import VERSION                     # noqa: E402
from geolum.reglages import Reglages           # noqa: E402
from geolum.service import Service             # noqa: E402

SITE = 'https://kastet26.github.io/canards/'


def main():
    p = argparse.ArgumentParser(description='GeoBoum perso, les lumières')
    p.add_argument('--discret', action='store_true', help='ne pas ouvrir la page des lumières')
    p.add_argument('--site', default=SITE, help=argparse.SUPPRESS)
    p.add_argument('--relais', action='append', help=argparse.SUPPRESS)      # pour les essais : ws://127.0.0.1:8899
    p.add_argument('--reglages', help=argparse.SUPPRESS)
    a = p.parse_args()
    r = Reglages(a.reglages)
    lien = a.site + 'lumieres/' + ('?relais=' + a.relais[0] if a.relais else '') + '#l=' + r['cle']
    print('GeoBoum perso, les lumières (version %s)' % VERSION)
    print('  Réglages gardés dans : %s' % r.chemin)
    print('  Pont Hue : %s' % (r['hue'].get('nom') or 'pas encore relié'))
    print('  Ampoules Tuya : %d' % len(r['tuya']))
    print()
    print('Laisse cette fenêtre ouverte pendant la soirée. Pour arrêter : ferme-la, les lampes reprennent leur état.')
    print('Tout se règle sur la page des lumières :')
    print('  ' + a.site + 'lumieres/')
    print()
    print('Ce qui suit est le journal du programme (la page le montre aussi, bouton « Diagnostic ») :')
    s = Service(r, a.relais, a.discret)
    if not a.discret:
        try:
            webbrowser.open(lien)
        except Exception:
            pass

    def stop(*_):
        s.vivant = False
    for nom in ('SIGINT', 'SIGTERM', 'SIGBREAK'):
        if hasattr(signal, nom):
            try:
                signal.signal(getattr(signal, nom), stop)
            except (ValueError, OSError):
                pass
    if sys.platform == 'win32':
        # un clic dans la fenêtre noire la met en « sélection », et Windows fige alors le programme à sa prochaine ligne : on l'empêche
        try:
            import ctypes
            k = ctypes.windll.kernel32
            entree, mode = k.GetStdHandle(-10), ctypes.c_uint(0)
            if k.GetConsoleMode(entree, ctypes.byref(mode)):
                k.SetConsoleMode(entree, (mode.value & ~0x0040) | 0x0080)
        except Exception:
            pass
        # la croix de la fenêtre noire ne prévient pas Python : on demande à Windows de nous laisser rendre les lampes
        try:
            import ctypes

            def fermeture(evenement):
                if evenement in (2, 5, 6):          # fenêtre fermée, session fermée, arrêt du PC
                    s.arrete()
                return False
            s.garde_fermeture = ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.c_uint)(fermeture)
            ctypes.windll.kernel32.SetConsoleCtrlHandler(s.garde_fermeture, True)
        except Exception:
            pass
    s.lance()


if __name__ == '__main__':
    main()
