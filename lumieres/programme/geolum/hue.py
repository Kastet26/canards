"""Le pont Philips Hue, par son API locale (CLIP v2) : https://<pont>/clip/v2/resource/…

Le pont présente un certificat que les navigateurs refusent (signé par Philips, sans nom d'hôte). À la première rencontre, on
retient son empreinte ; ensuite, on ne parle plus qu'à un pont qui présente la même.
Philips conseille de ne pas dépasser dix ordres par seconde vers les lampes : c'est le moteur qui compte (geolum/moteur.py).
"""
import hashlib
import http.client
import json
import queue
import socket
import ssl
import threading
import time
import urllib.request

from . import couleur as C
from . import journal

NOM_APPLI = 'geogame#lumieres'


class Bouton(Exception):
    """Le bouton du pont n'a pas encore été pressé."""


class PontChange(Exception):
    """Ce n'est plus le même pont (ou quelqu'un se fait passer pour lui)."""


def _adresse(ip):
    if ':' in ip:
        h, p = ip.rsplit(':', 1)
        return h, int(p)
    return ip, 443


class Liaison:
    """Une connexion HTTPS gardée ouverte, épinglée sur l'empreinte du pont."""

    def __init__(self, ip, empreinte='', delai=5):
        self.hote, self.port = _adresse(ip)
        self.empreinte, self.delai = empreinte, delai
        self.c = None
        self.vue = ''
        self.verrou = threading.Lock()

    def _ouvre(self):
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
        c = http.client.HTTPSConnection(self.hote, self.port, timeout=self.delai, context=ctx)
        c.connect()
        self.vue = hashlib.sha256(c.sock.getpeercert(True)).hexdigest()
        if self.empreinte and self.vue != self.empreinte:
            c.close()
            raise PontChange('le certificat du pont a changé')
        self.c = c

    def ferme(self):
        with self.verrou:
            if self.c:
                try:
                    self.c.close()
                except OSError:
                    pass
            self.c = None

    def demande(self, methode, chemin, corps=None, cle=''):
        """Rend (code HTTP, JSON). Une connexion tombée est rouverte une fois."""
        with self.verrou:
            for essai in (0, 1):
                try:
                    if not self.c:
                        self._ouvre()
                    ent = {'Accept': 'application/json'}
                    if cle:
                        ent['hue-application-key'] = cle
                    data = None
                    if corps is not None:
                        data = json.dumps(corps).encode()
                        ent['Content-Type'] = 'application/json'
                    self.c.request(methode, chemin, body=data, headers=ent)
                    r = self.c.getresponse()
                    brut = r.read()
                    try:
                        return r.status, json.loads(brut) if brut else None
                    except ValueError:
                        return r.status, None
                except PontChange:
                    raise
                except (OSError, http.client.HTTPException):
                    try:
                        if self.c:
                            self.c.close()
                    except OSError:
                        pass
                    self.c = None
                    if essai:
                        raise


def infos(ip, delai=4):
    """Qui répond à cette adresse ? {ip, id, nom, modele, v2} ou None si ce n'est pas un pont Hue."""
    try:
        l = Liaison(ip, delai=delai)
        code, j = l.demande('GET', '/api/0/config')
        l.ferme()
    except (OSError, http.client.HTTPException, PontChange):
        return None
    if code != 200 or not isinstance(j, dict) or 'bridgeid' not in j:
        return None
    modele = str(j.get('modelid') or '')
    return {'ip': ip, 'id': str(j['bridgeid']).lower(), 'nom': str(j.get('name') or 'Pont Hue'), 'modele': modele,
            'v2': modele != 'BSB001', 'empreinte': l.vue}


def cherche(delai=4.0, connus=()):
    """Les ponts de la maison : par l'annonce mDNS du pont, par l'annuaire de Philips, puis par les adresses déjà connues."""
    ips = [ip for ip in connus if ip]
    try:
        from zeroconf import ServiceBrowser, Zeroconf

        class Ecoute:
            def add_service(self, zc, type_, name):
                i = zc.get_service_info(type_, name, timeout=1500)
                if i:
                    for a in i.parsed_addresses():
                        if ':' not in a and a not in ips:
                            ips.append(a)

            def update_service(self, *a):
                pass

            def remove_service(self, *a):
                pass
        zc = Zeroconf()
        ServiceBrowser(zc, '_hue._tcp.local.', Ecoute())
        time.sleep(min(delai, 3.0))
        zc.close()
    except Exception:
        pass
    if not ips:
        try:
            with urllib.request.urlopen('https://discovery.meethue.com/', timeout=delai) as r:
                for b in json.loads(r.read()):
                    ip = b.get('internalipaddress')
                    if ip and ip not in ips:
                        ips.append(ip + (':%d' % b['port'] if b.get('port') not in (None, 443) else ''))
        except Exception:
            pass
    vus, ponts = set(), []
    for ip in ips:
        p = infos(ip)
        if p and p['id'] not in vus:
            vus.add(p['id'])
            ponts.append(p)
    return ponts


def relie(ip):
    """Demande une clé au pont. Lève Bouton tant que son bouton n'a pas été pressé (on a trente secondes après l'appui).
    Rend (clé, empreinte du certificat)."""
    l = Liaison(ip)
    code, j = l.demande('POST', '/api', {'devicetype': NOM_APPLI, 'generateclientkey': True})
    l.ferme()
    r = j[0] if isinstance(j, list) and j else {}
    if 'success' in r:
        return r['success']['username'], l.vue
    if r.get('error', {}).get('type') == 101:
        raise Bouton()
    raise OSError('le pont a répondu : %s' % (r.get('error', {}).get('description') or code))


class Pont:
    def __init__(self, ip, cle, empreinte=''):
        self.ip, self.cle = ip, cle
        self.l = Liaison(ip, empreinte)
        self.meta = {}                 # {id de lampe: ce qu'elle sait faire}
        self.file = queue.Queue()
        self.dernier = {}              # le dernier ordre en attente par lampe
        self.ok, self.erreur = 0.0, ''
        self.envois = self.acceptes = self.refus = 0
        self.noms = {}                 # {id de lampe: son nom}, pour le journal
        self.vivant = True
        threading.Thread(target=self._boucle, daemon=True).start()

    def _lit(self, chemin):
        code, j = self.l.demande('GET', '/clip/v2/resource/' + chemin, cle=self.cle)
        if code in (401, 403):
            raise PermissionError('le pont ne reconnaît plus la clé')
        if code != 200 or not isinstance(j, dict):
            raise OSError('le pont a répondu %s' % code)
        return j.get('data') or []

    def lampes(self):
        """Toutes les lampes à variateur du pont : [{id, nom, piece, couleur, blanc}] et, en passant, ce qu'elles montrent."""
        L, pieces = self._lit('light'), {}
        for r in self._lit('room'):
            for e in r.get('children') or []:
                pieces[e.get('rid')] = (r.get('metadata') or {}).get('name') or ''
        res, meta = [], {}
        for l in L:
            if 'dimming' not in l:
                continue                               # une prise : on n'y touche pas
            app = (l.get('owner') or {}).get('rid')
            ct = l.get('color_temperature') or {}
            sch = ct.get('mirek_schema') or {}
            m = {'id': l['id'], 'couleur': 'color' in l, 'blanc': 'color_temperature' in l, 'appareil': app,
                 'mini': float((l.get('dimming') or {}).get('min_dim_level') or 1),
                 'mirek': (int(sch.get('mirek_minimum') or 153), int(sch.get('mirek_maximum') or 500))}
            xy = ((l.get('color') or {}).get('xy') or {})
            lum = float((l.get('dimming') or {}).get('brightness') or 0) / 100
            if ct.get('mirek') and (ct.get('mirek_valid') or 'color' not in l):
                rvb, sauve = C.depuis_mirek(ct['mirek']), {'color_temperature': {'mirek': ct['mirek']}}
            elif xy:
                rvb, sauve = C.pleine(C.depuis_xy(xy.get('x', .32), xy.get('y', .33))), {'color': {'xy': {'x': xy.get('x'), 'y': xy.get('y')}}}
            else:
                rvb, sauve = (1.0, 0.85, 0.7), {}
            allume = bool((l.get('on') or {}).get('on'))
            m['etat'] = {'rvb': rvb, 'lum': lum, 'eteint': not allume}
            m['sauve'] = dict(sauve, on={'on': allume}, dimming={'brightness': max(m['mini'], lum * 100)})
            meta['hue:' + l['id']] = m
            self.noms['hue:' + l['id']] = (l.get('metadata') or {}).get('name') or 'Lampe'
            res.append({'id': 'hue:' + l['id'], 'nom': (l.get('metadata') or {}).get('name') or 'Lampe', 'piece': pieces.get(app, ''),
                        'genre': 'couleur' if m['couleur'] else 'blanc' if m['blanc'] else 'variateur', 'marque': 'hue'})
        self.meta = meta
        self.ok, self.erreur = time.time(), ''
        return res

    # ---- les ordres -----------------------------------------------------------------------------------------------------------
    def corps(self, o):
        """Le corps de la requête pour un ordre du moteur."""
        m = self.meta.get(o.lampe) or {'couleur': True, 'blanc': True, 'mini': 1, 'mirek': (153, 500)}
        b = {'on': {'on': not o.eteint}, 'dynamics': {'duration': int(round(o.fondu * 1000))}}
        if not o.eteint:
            b['dimming'] = {'brightness': round(min(100.0, max(m['mini'], o.lum * 100)), 1)}
            if m['couleur']:
                x, y = C.vers_xy(o.rvb)
                b['color'] = {'xy': {'x': x, 'y': y}}
            elif m['blanc']:
                b['color_temperature'] = {'mirek': min(m['mirek'][1], max(m['mirek'][0], C.vers_mirek(o.rvb)))}
        return b

    def ordre(self, o):
        self.dernier[o.lampe] = o
        self.file.put(o.lampe)

    def _boucle(self):
        while self.vivant:
            try:
                lid = self.file.get(timeout=0.5)
            except queue.Empty:
                continue
            o = self.dernier.pop(lid, None)
            if not o:
                continue                               # déjà parti avec un ordre plus récent
            try:
                self._pose(lid, self.corps(o))
            except Exception as e:                     # rien ne doit arrêter ce fil : sans lui, plus aucun ordre ne part
                self.erreur = 'ordre impossible (%s : %s)' % (type(e).__name__, e)
                journal.note('pont Hue : %s pour « %s »' % (self.erreur, self.noms.get(lid, lid[-6:])), 'hue-ordre', 10)

    def _pose(self, lid, corps):
        try:
            code, j = self.l.demande('PUT', '/clip/v2/resource/light/' + lid.split(':', 1)[1], corps, self.cle)
            self.envois += 1
            e = ''
            if isinstance(j, dict) and j.get('errors'):
                e = '; '.join(str(x.get('description') if isinstance(x, dict) else x) for x in j['errors'][:3])
            nom = self.noms.get(lid, lid[-6:])
            if code in (200, 207):
                self.ok, self.erreur = time.time(), ''
                self.acceptes += 1
                if e:                                  # accepté, mais le pont prévient (lampe hors d'atteinte, par exemple)
                    journal.note('pont Hue : %s pour « %s » : %s' % (code, nom, e), 'hue-avis-' + e[:40], 30)
                elif self.acceptes == 1:
                    journal.note('pont Hue : premier ordre accepté (« %s », %s)' % (nom, json.dumps(corps)))
                return True
            self.refus += 1
            if code == 429:
                self.erreur = 'le pont est débordé'
                time.sleep(1.0)
            elif code in (401, 403):
                self.erreur = 'le pont ne reconnaît plus la clé'
            else:
                self.erreur = 'le pont a répondu %s %s' % (code, e or '')
            journal.note('pont Hue : %s pour « %s », ordre %s' % (self.erreur, nom, json.dumps(corps)), 'hue-refus-%s' % code, 10)
        except PontChange as e:
            self.erreur = str(e)
            journal.note('pont Hue : %s' % self.erreur, 'hue-change', 30)
            time.sleep(2)
        except (OSError, http.client.HTTPException, socket.timeout) as e:
            self.erreur = 'le pont ne répond pas (%s)' % type(e).__name__
            journal.note('pont Hue : %s %s' % (self.erreur, e), 'hue-muet', 15)
            time.sleep(1)
        return False

    def etats(self, ids):
        """Ce que montrent les lampes maintenant (relu sur le pont), pour partir de là et pouvoir le rendre."""
        self.lampes()
        return {i: self.meta[i]['etat'] for i in ids if i in self.meta}, {i: self.meta[i]['sauve'] for i in ids if i in self.meta}

    def rend(self, sauves, tout=True):
        """Remet les lampes comme on les a trouvées, en une seconde. tout=False : seulement celles-ci, la fête continue pour les autres."""
        if tout:
            self.dernier.clear()             # plus aucun ordre de la fête ne doit partir
        time.sleep(0.3)                      # celui qui était en route arrive, le pont souffle
        for lid, s in sauves.items():
            self.dernier.pop(lid, None)
            for _ in range(3):               # un pont débordé refuse : on attend (dans _pose) et on redemande
                if self._pose(lid, dict(s, dynamics={'duration': 1000})):
                    break
            time.sleep(0.12)

    def repere(self, lid):
        """Fait respirer une lampe une fois, pour savoir laquelle c'est."""
        m = self.meta.get(lid)
        if not m or not m.get('appareil'):
            return False
        code, _ = self.l.demande('PUT', '/clip/v2/resource/device/' + m['appareil'], {'identify': {'action': 'identify'}}, self.cle)
        journal.note('pont Hue : « %s » fait signe (%s)' % (self.noms.get(lid, ''), code))
        return code in (200, 207)

    def ferme(self):
        self.vivant = False
        self.l.ferme()
