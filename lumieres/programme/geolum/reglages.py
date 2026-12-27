"""Ce que le programme retient d'une fois sur l'autre : la clé qui le relie au site, le pont Hue, les lampes choisies.

Tout reste sur ce PC, dans le dossier de l'utilisateur. Rien de tout cela n'est dans le dépôt du site."""
import json
import os
import secrets
import sys
import threading

ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'


def dossier():
    d = os.environ.get('GEOLUM_DOSSIER')
    if not d:
        if sys.platform == 'win32':
            d = os.path.join(os.environ.get('APPDATA') or os.path.expanduser('~'), 'GeogameLumieres')
        else:
            d = os.path.join(os.path.expanduser('~'), '.config', 'geogame-lumieres')
    os.makedirs(d, exist_ok=True)
    return d


def cle_neuve():
    return ''.join(secrets.choice(ALPHABET) for _ in range(20))


class Reglages:
    """Un petit fichier JSON, relu au lancement et réécrit à chaque changement."""
    DEFAUT = {'cle': '', 'hue': {}, 'tuya': [], 'choix': {}, 'ordre': [],
              'confort': {'actif': True, 'intensite': 0.8, 'calme': False, 'noir': False, 'musique': True},
              'son': {'source': 'pc'}}

    def __init__(self, chemin=None):
        self.chemin = chemin or os.path.join(dossier(), 'reglages.json')
        self.verrou = threading.RLock()
        self.d = json.loads(json.dumps(self.DEFAUT))
        try:
            with open(self.chemin, encoding='utf-8') as f:
                lu = json.load(f)
            if isinstance(lu, dict):
                for k, v in lu.items():
                    if k in self.d and isinstance(v, type(self.d[k])):
                        if isinstance(v, dict) and k in ('confort', 'son'):
                            self.d[k].update(v)
                        else:
                            self.d[k] = v
        except (OSError, ValueError):
            pass
        if len(self.d['cle']) != 20:
            self.d['cle'] = cle_neuve()
            self.neuf = True
            self.garde()
        else:
            self.neuf = False

    def garde(self):
        with self.verrou:
            tmp = self.chemin + '.tmp'
            with open(tmp, 'w', encoding='utf-8') as f:
                json.dump(self.d, f, ensure_ascii=False, indent=1)
            os.replace(tmp, self.chemin)

    def __getitem__(self, k):
        return self.d[k]

    def __setitem__(self, k, v):
        with self.verrou:
            self.d[k] = v
            self.garde()
