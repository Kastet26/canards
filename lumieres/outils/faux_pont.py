"""Un faux pont Philips Hue pour les bancs : il répond en HTTPS comme le vrai (API CLIP v2), avec un certificat que les
navigateurs refuseraient (auto-signé, sans nom d'hôte), le bouton à presser, les limites de débit, et il note tout ce qu'il reçoit.

  python faux_pont.py --port 8443 [--pro]         puis, pour « appuyer sur le bouton » : GET https://127.0.0.1:8443/__bouton
  GET /__journal : les ordres reçus [{t, id, corps}]      GET /__etat : ce que montrent les lampes

Chaque ordre est contrôlé deux fois : contre la description OpenAPI publique de l'API (projet OpenHue, téléchargée si elle
n'est pas là), et contre les bornes de la documentation de Philips. Un ordre refusé est rendu en erreur, comme le ferait le pont.
"""
import argparse
import datetime
import json
import os
import ssl
import tempfile
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

SPEC = os.path.join(tempfile.gettempdir(), 'openhue-spec.yaml')
SPEC_URL = 'https://github.com/openhue/openhue-api/releases/latest/download/openhue.yaml'


def certificat(dossier, nom):
    from cryptography import x509
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import ec
    from cryptography.x509.oid import NameOID
    k = ec.generate_private_key(ec.SECP256R1())
    n = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, nom), x509.NameAttribute(NameOID.ORGANIZATION_NAME, 'Faux pont')])
    maintenant = datetime.datetime.now(datetime.timezone.utc)
    c = (x509.CertificateBuilder().subject_name(n).issuer_name(n).public_key(k.public_key()).serial_number(x509.random_serial_number())
         .not_valid_before(maintenant - datetime.timedelta(days=1)).not_valid_after(maintenant + datetime.timedelta(days=3650))
         .sign(k, hashes.SHA256()))                      # pas d'extension : ni nom d'hôte, ni adresse
    pc, pk = os.path.join(dossier, 'pont.crt'), os.path.join(dossier, 'pont.key')
    open(pc, 'wb').write(c.public_bytes(serialization.Encoding.PEM))
    open(pk, 'wb').write(k.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
    return pc, pk


def valideur():
    """Rend une fonction (corps) → liste d'erreurs d'après la description OpenAPI, ou None si elle n'est pas disponible."""
    try:
        import jsonschema
        import yaml
        if not os.path.exists(SPEC):
            import urllib.request
            urllib.request.urlretrieve(SPEC_URL, SPEC)
        spec = yaml.safe_load(open(SPEC, encoding='utf-8'))
        v = jsonschema.Draft4Validator({'$ref': '#/components/schemas/LightPut', 'components': spec['components']})
        return lambda corps: [e.message for e in v.iter_errors(corps)]
    except Exception as e:
        print('  (description OpenAPI indisponible : %s)' % e)
        return None


def bornes(corps, lampe):
    """Les bornes de la documentation de Philips, et ce que la lampe sait faire."""
    E = []
    permis = {'on', 'dimming', 'color', 'color_temperature', 'dynamics'}
    for k in corps:
        if k not in permis:
            E.append('champ inattendu : ' + k)
    if 'on' in corps and not isinstance(corps['on'].get('on'), bool):
        E.append('on.on doit être vrai ou faux')
    if 'dimming' in corps:
        b = corps['dimming'].get('brightness')
        if not isinstance(b, (int, float)) or not 0 < b <= 100:
            E.append('dimming.brightness hors de ]0, 100] : %r' % b)
    if 'color' in corps:
        if 'color' not in lampe:
            E.append('cette lampe ne fait pas de couleurs')
        xy = corps['color'].get('xy') or {}
        if not all(isinstance(xy.get(a), (int, float)) and 0 <= xy[a] <= 1 for a in 'xy'):
            E.append('color.xy hors de [0, 1] : %r' % xy)
    if 'color_temperature' in corps:
        m = corps['color_temperature'].get('mirek')
        if 'color_temperature' not in lampe:
            E.append('cette lampe ne règle pas son blanc')
        elif not isinstance(m, int) or not 153 <= m <= 500:
            E.append('color_temperature.mirek hors de [153, 500] : %r' % m)
    if 'dynamics' in corps:
        d = corps['dynamics'].get('duration')
        if not isinstance(d, int) or d < 0 or d > 6000000:
            E.append('dynamics.duration doit être un entier de millisecondes : %r' % d)
    return E


def lampe(n, nom, genre):
    i = str(uuid.uuid5(uuid.NAMESPACE_DNS, 'lampe%d' % n))
    d = str(uuid.uuid5(uuid.NAMESPACE_DNS, 'appareil%d' % n))
    L = {'id': i, 'id_v1': '/lights/%d' % n, 'owner': {'rid': d, 'rtype': 'device'}, 'metadata': {'name': nom, 'archetype': 'sultan_bulb'},
         'on': {'on': n % 3 != 0}, 'mode': 'normal', 'type': 'light',
         'dynamics': {'status': 'none', 'status_values': ['none', 'dynamic_palette'], 'speed': 0.0, 'speed_valid': False}}
    if genre != 'prise':
        L['dimming'] = {'brightness': 62.5, 'min_dim_level': 2.0 if genre != 'filament' else 5.0}
    if genre in ('couleur', 'blanc'):
        L['color_temperature'] = {'mirek': 366 if genre == 'blanc' or n % 2 else None, 'mirek_valid': genre == 'blanc' or bool(n % 2),
                                  'mirek_schema': {'mirek_minimum': 153, 'mirek_maximum': 454 if genre == 'blanc' else 500}}
    if genre == 'couleur':
        L['color'] = {'xy': {'x': 0.4573, 'y': 0.41}, 'gamut_type': 'C',
                      'gamut': {'red': {'x': 0.6915, 'y': 0.3083}, 'green': {'x': 0.17, 'y': 0.7}, 'blue': {'x': 0.1532, 'y': 0.0475}}}
    return L


class Pont:
    def __init__(self, pro=False, n_salon=6):
        self.pro = pro
        self.t_bouton = 0.0
        self.cles = set()
        self.journal = []
        self.refus = []
        self.puts = []
        self.verrou = threading.Lock()
        self.valide = valideur()
        genres = ['couleur', 'couleur', 'couleur', 'couleur', 'blanc', 'filament', 'couleur', 'couleur', 'couleur', 'couleur',
                  'couleur', 'couleur', 'couleur', 'couleur']
        noms = ['Lampadaire', 'Canapé gauche', 'Canapé droit', 'Ruban télé', 'Plafonnier', 'Guirlande', 'Buffet', 'Entrée',
                'Bibliothèque', 'Fenêtre', 'Table', 'Bar', 'Coin lecture', 'Escalier']
        self.lampes = [lampe(k + 1, noms[k], genres[k]) for k in range(n_salon)]
        self.lampes += [lampe(20, 'Chevet', 'couleur'), lampe(21, 'Plafond chambre', 'couleur'), lampe(22, 'Prise du sapin', 'prise')]
        salon = [l['owner'] for l in self.lampes[:n_salon]] + [self.lampes[-1]['owner']]
        self.pieces = [
            {'id': str(uuid.uuid5(uuid.NAMESPACE_DNS, 'salon')), 'type': 'room', 'metadata': {'name': 'Salon', 'archetype': 'living_room'},
             'children': salon, 'services': []},
            {'id': str(uuid.uuid5(uuid.NAMESPACE_DNS, 'chambre')), 'type': 'room', 'metadata': {'name': 'Chambre', 'archetype': 'bedroom'},
             'children': [l['owner'] for l in self.lampes[n_salon:n_salon + 2]], 'services': []}]
        self.reperes = []

    def reponse(self, methode, chemin, corps, cle):
        """Rend (code, JSON)."""
        t = time.time()
        if chemin == '/__bouton':
            self.t_bouton = t
            return 200, {'bouton': 'appuyé'}
        if chemin == '/__journal':
            return 200, {'ordres': self.journal, 'refus': self.refus, 'reperes': self.reperes}
        if chemin == '/__etat':
            return 200, {l['id']: {'nom': l['metadata']['name'], 'on': l['on']['on'], 'lum': l.get('dimming', {}).get('brightness'),
                                   'xy': l.get('color', {}).get('xy'), 'mirek': l.get('color_temperature', {}).get('mirek')} for l in self.lampes}
        if chemin == '/__vide':
            self.journal, self.refus = [], []
            return 200, {}
        if chemin == '/api/0/config' and methode == 'GET':
            return 200, {'name': 'Pont du salon', 'bridgeid': 'ECB5FAFFFE12AB34', 'modelid': 'BSB003' if self.pro else 'BSB002',
                         'swversion': '1968096020', 'apiversion': '1.68.0', 'mac': 'ec:b5:fa:12:ab:34', 'factorynew': False}
        if chemin == '/api' and methode == 'POST':
            if not isinstance(corps, dict) or 'devicetype' not in corps:
                return 200, [{'error': {'type': 6, 'address': '/', 'description': 'parameter, devicetype, not available'}}]
            if t - self.t_bouton > 30:
                return 200, [{'error': {'type': 101, 'address': '', 'description': 'link button not pressed'}}]
            k = uuid.uuid4().hex + uuid.uuid4().hex[:8]
            self.cles.add(k)
            return 200, [{'success': {'username': k, 'clientkey': uuid.uuid4().hex.upper()}}]
        if not chemin.startswith('/clip/v2/'):
            return 404, None
        if cle not in self.cles:
            return 403, {'errors': [{'description': 'unauthorized user'}], 'data': []}
        r = chemin[len('/clip/v2/resource/'):].split('/')
        if methode == 'GET' and r == ['light']:
            return 200, {'errors': [], 'data': self.lampes}
        if methode == 'GET' and r == ['room']:
            return 200, {'errors': [], 'data': self.pieces}
        if methode == 'PUT' and len(r) == 2 and r[0] == 'device':
            if isinstance(corps, dict) and corps.get('identify', {}).get('action') == 'identify':
                self.reperes.append(r[1])
                return 200, {'errors': [], 'data': [{'rid': r[1], 'rtype': 'device'}]}
            return 400, {'errors': [{'description': 'invalid body'}], 'data': []}
        if methode == 'PUT' and len(r) == 2 and r[0] == 'light':
            with self.verrou:
                self.puts = [x for x in self.puts if t - x < 1.0] + [t]
                if len(self.puts) > 10:                  # le vrai pont décroche au-delà d'une dizaine d'ordres par seconde
                    self.refus.append({'t': t, 'id': r[1], 'pourquoi': 'trop d\'ordres dans la seconde'})
                    return 429, {'errors': [{'description': 'too many requests'}], 'data': []}
                l = next((x for x in self.lampes if x['id'] == r[1]), None)
                if not l:
                    return 404, {'errors': [{'description': 'Not Found'}], 'data': []}
                E = bornes(corps, l) if isinstance(corps, dict) else ['corps illisible']
                if not E and self.valide:
                    E = self.valide(corps)
                if E:
                    self.refus.append({'t': t, 'id': r[1], 'pourquoi': E, 'corps': corps})
                    return 400, {'errors': [{'description': '; '.join(E)}], 'data': []}
                for k in ('on', 'dimming', 'color', 'color_temperature'):
                    if k in corps and k in l:
                        l[k].update(corps[k])
                if 'color' in corps and 'color_temperature' in l:
                    l['color_temperature'].update(mirek=None, mirek_valid=False)
                if 'color_temperature' in corps:
                    l['color_temperature']['mirek_valid'] = True
                self.journal.append({'t': t, 'id': r[1], 'nom': l['metadata']['name'], 'corps': corps})
            return 200, {'errors': [], 'data': [{'rid': r[1], 'rtype': 'light'}]}
        return 404, {'errors': [{'description': 'Not Found'}], 'data': []}


def serveur(port, pro=False, n_salon=6):
    pont = Pont(pro, n_salon)

    class H(BaseHTTPRequestHandler):
        protocol_version = 'HTTP/1.1'

        def _fait(self):
            n = int(self.headers.get('Content-Length') or 0)
            brut = self.rfile.read(n) if n else b''
            try:
                corps = json.loads(brut) if brut else None
            except ValueError:
                corps = None
            code, j = pont.reponse(self.command, self.path.split('?')[0], corps, self.headers.get('hue-application-key', ''))
            data = json.dumps(j).encode() if j is not None else b''
            self.send_response(code)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        do_GET = do_PUT = do_POST = _fait

        def log_message(self, *a):
            pass
    d = tempfile.mkdtemp(prefix='fauxpont')
    pc, pk = certificat(d, 'ecb5fafffe12ab34')
    s = ThreadingHTTPServer(('127.0.0.1', port), H)
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(pc, pk)
    s.socket = ctx.wrap_socket(s.socket, server_side=True)
    s.pont = pont
    return s


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--port', type=int, default=8443)
    p.add_argument('--pro', action='store_true')
    p.add_argument('--lampes', type=int, default=6)
    a = p.parse_args()
    s = serveur(a.port, a.pro, a.lampes)
    print('faux pont Hue sur https://127.0.0.1:%d' % a.port, flush=True)
    s.serve_forever()
