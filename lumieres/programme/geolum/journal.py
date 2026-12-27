"""Le journal : ce que le programme a vu passer, pour comprendre une panne sans rien deviner.

Chaque ligne s'affiche dans la fenêtre noire et reste en mémoire (les 400 dernières). La page des lumières les demande avec son
bouton « Diagnostic ». On n'y écrit jamais de clé : ni celle du pont, ni celles des ampoules, ni celle des lumières."""
import collections
import threading
import time

_lignes = collections.deque(maxlen=400)
_verrou = threading.Lock()
_sortes = {}           # {sorte: [heure de la dernière ligne, lignes tues depuis]}
MUET = False           # les bancs d'essai ne remplissent pas leur sortie


def note(texte, sorte=None, ecart=0.0):
    """Écrit une ligne. Avec sorte et ecart : au plus une ligne de cette sorte toutes les `ecart` secondes, les autres sont comptées."""
    t = time.time()
    texte = ' '.join(str(texte).split())[:300]
    with _verrou:
        if sorte:
            s = _sortes.setdefault(sorte, [0.0, 0])
            if t - s[0] < ecart:
                s[1] += 1
                return
            if s[1]:
                texte += ' (et %d fois de plus depuis)' % s[1]
            s[0], s[1] = t, 0
        ligne = time.strftime('%H:%M:%S', time.localtime(t)) + ' ' + texte
        _lignes.append(ligne)
    if not MUET:
        try:
            print('  ' + ligne, flush=True)
        except (OSError, ValueError, UnicodeError):
            pass


def lignes(n=150):
    with _verrou:
        return list(_lignes)[-n:]
