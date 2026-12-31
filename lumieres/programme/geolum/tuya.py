"""Les ampoules et rubans Tuya / Smart Life, pilotés en local, sans passer par Internet (bibliothèque tinytuya).

Chaque appareil a une clé secrète, que seul le compte Tuya peut donner : on la demande une fois (demande_cles), avec les
identifiants d'un compte développeur Tuya que l'on ne garde pas. Ensuite tout se passe dans la maison.
Un appareil n'accepte qu'une connexion à la fois : l'appli Smart Life ouverte sur un téléphone peut lui barrer la route.
"""
import threading
import time

from . import couleur as C
from . import journal

LAMPES = {'dj': 'Ampoule', 'dd': 'Ruban', 'dc': 'Guirlande', 'fwd': 'Lampe d\'ambiance', 'xdd': 'Plafonnier', 'sxd': 'Spot',
          'tyndj': 'Lampe', 'gyd': 'Lampe', 'fsd': 'Plafonnier'}
REGIONS = {'eu': 'Europe centrale', 'eu-w': 'Europe de l\'Ouest', 'us': 'Amérique de l\'Ouest', 'us-e': 'Amérique de l\'Est',
           'cn': 'Chine', 'in': 'Inde', 'sg': 'Singapour'}


def demande_cles(region, identifiant, secret):
    """Demande au compte Tuya la liste des appareils et leurs clés. Rend [{id, nom, cle, genre, produit}] ou lève OSError."""
    import tinytuya
    if region not in REGIONS:
        region = 'eu'
    c = tinytuya.Cloud(apiRegion=region, apiKey=identifiant.strip(), apiSecret=secret.strip(), apiDeviceID=None, configFile='')
    err = getattr(c, 'error', None)
    if err:
        raise OSError(_clair(err))
    try:
        L = c.getdevices(verbose=False, include_map=True)       # avec la liste de ce que chaque appareil sait faire
    except Exception:
        L = c.getdevices(verbose=False)
    if isinstance(L, dict):
        raise OSError(_clair(L))
    res = []
    for d in L or []:
        genre = str(d.get('category') or '')
        if genre not in LAMPES and 'switch_led' in str(d.get('mapping') or ''):
            genre = 'dj'                                        # rangé ailleurs par son fabricant, mais il s'allume comme une lampe
        journal.note('compte Tuya : « %s » (%s, genre %s), %s' % (d.get('name'), d.get('product_name') or '?', d.get('category') or '?',
                     'sans clé' if not d.get('key') else 'lampe' if genre in LAMPES else 'pas une lampe'))
        if d.get('id') and d.get('key'):
            res.append({'id': d['id'], 'nom': str(d.get('name') or 'Appareil')[:40], 'cle': d['key'],
                        'genre': genre, 'produit': str(d.get('product_name') or '')[:40]})
    return res


def _clair(err):
    t = str(err.get('Payload') or err.get('Error') or err) if isinstance(err, dict) else str(err)
    if '1004' in t or 'sign invalid' in t:
        return 'Tuya refuse la signature : vérifie l\'Access ID et l\'Access Secret, et la région du projet.'
    if '1106' in t or 'permission deny' in t:
        return 'Tuya refuse l\'accès : le compte Smart Life est-il bien lié au projet, et le service « IoT Core » activé ?'
    if '28841' in t or 'subscription' in t.lower() or 'expired' in t.lower():
        return 'L\'essai gratuit « IoT Core » du projet Tuya est terminé : il se prolonge sur la plateforme Tuya, rubrique Cloud.'
    return 'Tuya a répondu : ' + t[:200]


def cherche_reseau(duree=8):
    """Écoute les annonces des appareils Tuya sur le réseau de la maison. Rend {id: {ip, version}}."""
    from tinytuya import scanner
    try:
        r = scanner.devices(verbose=False, scantime=duree, color=False, poll=False, byID=True, show_timer=False,
                            discover=True, assume_yes=True, tuyadevices=[])
    except Exception as e:
        journal.note('Tuya : écoute des annonces impossible (%s : %s)' % (type(e).__name__, e))
        return {}
    res = {}
    for i, d in (r or {}).items():
        if d.get('ip'):
            res[i] = {'ip': d['ip'], 'version': str(d.get('version') or d.get('ver') or '3.3')}
    journal.note('Tuya : %d appareil(s) entendu(s) sur le réseau' % len(res))
    return res


VERSIONS = ('3.3', '3.4', '3.5', '3.1')
PORT = 6668


def _appareil(ip, ident, cle, version, port=PORT, delai=3):
    import tinytuya
    d = tinytuya.BulbDevice(ident, address=ip, local_key=cle, version=float(version), port=int(port),
                            connection_timeout=delai, connection_retry_limit=1, connection_retry_delay=1)
    d.set_socketPersistent(True)
    return d


def _ferme(d):
    try:
        d.close()
    except Exception:
        pass


def _voisins():
    """Les adresses de la maison : les 254 voisines de chaque carte réseau du PC."""
    import ipaddress
    import ifaddr
    res = []
    for carte in ifaddr.get_adapters():
        for a in carte.ips:
            if not a.is_IPv4:
                continue
            ip = ipaddress.ip_address(a.ip)
            if ip.is_private and not ip.is_loopback and not ip.is_link_local:
                res += [str(h) for h in ipaddress.ip_network(a.ip + '/24', strict=False).hosts() if h != ip]
    return list(dict.fromkeys(res))[:254 * 4]


def cherche_par_porte(L, connus=(), cibles=None):
    """Quand le pare-feu de Windows retient les annonces : on frappe nous-mêmes à la porte des lampes (TCP 6668) sur toutes les
    adresses de la maison, puis on essaie les clés. L : les lampes à trouver ; connus : les adresses déjà attribuées.
    Rend {id: {ip, version}}."""
    import socket
    from concurrent.futures import ThreadPoolExecutor

    def ouverte(c):
        try:
            socket.create_connection(c, timeout=1.0).close()
            return c
        except OSError:
            return None
    if cibles is None:
        cibles = [(ip, PORT) for ip in _voisins() if ip not in connus]
    with ThreadPoolExecutor(100) as x:
        portes = [c for c in x.map(ouverte, cibles) if c]
    journal.note('Tuya : %d adresse(s) essayée(s), %d appareil(s) Tuya sans nom' % (len(cibles), len(portes)))
    trouves = {}
    time.sleep(0.5)

    def identifie(c):
        for v in VERSIONS:
            for l in L:
                if l['id'] in trouves:
                    continue
                d = _appareil(c[0], l['id'], l['cle'], v, c[1], 2)
                try:
                    st = d.status()
                except Exception:
                    st = None
                finally:
                    _ferme(d)
                if isinstance(st, dict) and isinstance(st.get('dps'), dict):
                    trouves[l['id']] = {'ip': c[0], 'version': v}
                    journal.note('Tuya : « %s » trouvée (protocole %s)' % (l.get('nom', ''), v))
                    return
    if portes and L:
        with ThreadPoolExecutor(12) as x:
            list(x.map(identifie, portes))
    return trouves


class Ampoule:
    """Une ampoule ou un ruban. Son fil d'exécution envoie le dernier ordre demandé, et garde la connexion ouverte.

    Les ordres partent sans attendre de réponse : une ampoule ne répond pas toujours (rien, par exemple, quand on lui donne une
    couleur en mode « musique »), et l'attendre bloquerait plusieurs secondes. Ce qu'elle renvoie est lu et jeté au passage."""

    def __init__(self, conf):
        self.conf = conf
        self.id = 'tuya:' + conf['id']
        self.d = None
        self.attente = None
        self.reveil = threading.Event()
        self.ok, self.erreur = 0.0, ''
        self.t_versions = 0.0         # la dernière fois qu'on a essayé tous les protocoles, en vain
        self.couleur = True
        self.fondu = False            # mode « musique » de l'ampoule : elle fond d'une couleur à l'autre
        self.mode, self.allume = None, None          # ce qu'on lui a dit en dernier
        self.vivant = True
        self.sauve = None
        self.verrou = threading.Lock()
        threading.Thread(target=self._boucle, daemon=True).start()

    def _ouvre(self):
        c = self.conf
        V = [str(c.get('version') or '3.3')]
        if time.time() - self.t_versions > 60:               # elle est là mais ne comprend pas : peut-être un autre protocole
            V += [v for v in VERSIONS if v != V[0]]
        souci = ''
        for v in V:
            d = _appareil(c['ip'], c['id'], c['cle'], v, c.get('port') or PORT)
            try:
                st = d.status()
            except Exception as e:
                st = {'Error': str(e) or type(e).__name__}
            if isinstance(st, dict) and isinstance(st.get('dps'), dict):
                c['version'] = v
                break
            _ferme(d)
            souci = souci or str((st or {}).get('Error') or 'pas de réponse')
            if str((st or {}).get('Err')) in ('901', '905'):      # personne à cette adresse : inutile d'insister
                raise OSError(souci)
        else:
            if len(V) > 1:
                self.t_versions = time.time()
            raise OSError(souci)
        d.detect_bulb(st)
        if not d.dpset.get('switch'):
            d.close()
            raise OSError('ce n\'est pas une lampe')
        self.d = d
        self.couleur = bool(d.dpset.get('colour'))
        self.fondu = self.couleur and d.bulb_type == 'B' and bool(d.dpset.get('music')) and not c.get('direct', True)     # le fondu se demande : beaucoup de rubans l'ignorent
        self.mode, self.allume = None, None
        journal.note('Tuya « %s » : reliée (protocole %s, type %s, %s, %s)' % (
            c.get('nom', ''), c.get('version') or 3.3, d.bulb_type, 'couleurs' if self.couleur else 'blancs',
            'fondu du mode musique' if self.fondu else 'pilotage simple'), 'tuya-ok-' + self.id, 60)
        return st['dps']

    def _vide(self):
        """Lit et jette ce que l'ampoule a renvoyé. Si elle a raccroché, on le sait ici."""
        s = getattr(self.d, 'socket', None)
        if not s:
            return
        try:
            s.setblocking(False)
            while True:
                if not s.recv(4096):
                    raise ConnectionError('elle a raccroché')
        except (BlockingIOError, InterruptedError):
            pass
        finally:
            try:
                s.settimeout(self.d.connection_timeout)
            except OSError:
                pass

    def _envoie(self, dps):
        self._vide()
        r = self.d.set_multiple_values(dps, nowait=True)
        if isinstance(r, dict) and r.get('Error'):
            raise OSError(r['Error'])

    def etat(self):
        """Ce que montre l'ampoule, et de quoi le lui rendre. Rend (état pour le moteur, sauvegarde) ou (None, None)."""
        with self.verrou:
            try:
                if self.d:
                    time.sleep(0.15)
                    self._vide()
                    dps = (self.d.status() or {}).get('dps')
                    if not isinstance(dps, dict):
                        raise OSError('pas de réponse')
                else:
                    dps = self._ouvre()
                d = self.d
                p = d.dpset
                garde = {p[n]: dps[p[n]] for n in ('mode', 'brightness', 'colourtemp', 'colour', 'switch') if p.get(n) and p[n] in dps}
                allume = bool(dps.get(p.get('switch'), True))
                rvb, lum = (1.0, 0.85, 0.7), 0.6
                try:
                    if dps.get(p.get('mode')) == 'colour' and p.get('colour'):
                        import colorsys
                        h, s, v = d.hexvalue_to_hsv(dps[p['colour']], p['value_hexformat'])
                        rvb, lum = C.pleine(colorsys.hsv_to_rgb(h, s, 1.0)), v
                    elif p.get('brightness'):
                        lum = float(dps[p['brightness']]) / float(p['value_max'])
                except Exception:
                    pass
                self.sauve = garde
                self.ok, self.erreur = time.time(), ''
                return {'rvb': rvb, 'lum': min(1.0, max(0.0, lum)), 'eteint': not allume}, garde
            except Exception as e:
                self._tombe(e)
                return None, None

    def _tombe(self, e):
        t = str(e)[:60] or type(e).__name__
        self.erreur = 'ne répond pas (%s) : est-elle allumée, et l\'appli Smart Life fermée ?' % t
        journal.note('Tuya « %s » : %s (%s)' % (self.conf.get('nom', ''), t, type(e).__name__), 'tuya-souci-' + self.id, 20)
        try:
            if self.d:
                self.d.close()
        except Exception:
            pass
        self.d = None

    def ordre(self, o):
        self.attente = o
        self.reveil.set()

    def _boucle(self):
        dernier = time.time()
        while self.vivant:
            self.reveil.wait(timeout=4.0)
            self.reveil.clear()
            o, self.attente = self.attente, None
            if not self.vivant:
                break
            with self.verrou:
                try:
                    if o:
                        if not self.d:
                            self._ouvre()
                        self._applique(o)
                        dernier = time.time()
                        self.ok, self.erreur = dernier, ''
                    elif self.d and time.time() - dernier > 8:
                        self._vide()
                        self.d.heartbeat(nowait=True)      # sans nouvelles, l'ampoule raccroche au bout de quelques secondes
                        dernier = time.time()
                except Exception as e:
                    self._tombe(e)
                    self.reveil.wait(timeout=1.5)

    def _applique(self, o):
        import colorsys
        d = self.d
        p = d.dpset
        if o.eteint:
            self._envoie({p['switch']: False})
            self.allume = False
            return
        dps = {}
        if self.allume is not True:
            dps[p['switch']] = True
        vmin, vmax = p['value_min'], p['value_max']
        lum = min(1.0, max(0.0, o.lum))
        if not self.couleur:                               # ampoule blanche : la clarté, et un blanc plus ou moins chaud
            if p.get('mode') and self.mode != 'white':
                dps[p['mode']] = 'white'
            if p.get('brightness'):
                dps[p['brightness']] = int(round(vmin + (vmax - vmin) * lum))
            if p.get('colourtemp'):
                dps[p['colourtemp']] = int(round(vmax * min(1.0, max(0.0, (500 - C.vers_mirek(o.rvb)) / 347.0))))
            self._envoie(dps)
            self.mode, self.allume = 'white', True
            return
        h, s, _ = colorsys.rgb_to_hsv(*o.rvb)
        v = max(0.012, lum)
        if self.fondu:
            if self.mode != 'music':
                dps[p['mode']] = 'music'
            if dps:
                self._envoie(dps)
                time.sleep(0.12)
            self.mode, self.allume = 'music', True
            self._vide()
            rr, vv, bb = colorsys.hsv_to_rgb(h, s, v)
            r = d.set_music_colour(d.MUSIC_TRANSITION_FADE, rr * 255, vv * 255, bb * 255, nowait=True)   # l'ampoule fond vers la couleur
            if isinstance(r, dict) and r.get('Error'):
                raise OSError(r['Error'])
        else:
            if self.mode != 'colour' and p.get('mode'):
                dps[p['mode']] = 'colour'
            dps[p['colour']] = d.hsv_to_hexvalue(h, s, v, p['value_hexformat'])
            self._envoie(dps)
            self.mode, self.allume = 'colour', True

    def rend(self):
        with self.verrou:
            if not self.sauve:
                return
            try:
                if not self.d:
                    self._ouvre()
                self._envoie(dict(self.sauve))
                self.mode, self.allume = None, None
            except Exception as e:
                self._tombe(e)

    def ferme(self):
        self.vivant = False
        self.reveil.set()
        try:
            if self.d:
                self.d.close()
        except Exception:
            pass
