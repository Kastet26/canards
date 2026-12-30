"""La liaison avec le site : les mêmes relais MQTT publics que les jeux à téléphones, et un chiffrement de bout en bout.

Les relais sont publics : quiconque s'y branche lit tout ce qui passe. Tout message est donc chiffré (AES-GCM) avec une clé tirée de
la clé des lumières, que seuls ce PC et les écrans reliés connaissent. Le sujet lui-même n'est qu'un condensé de cette clé.

  jeuxausol-lumieres-v1/<condensé>/c   les écrans : ambiances et signes
  jeuxausol-lumieres-v1/<condensé>/q   la page des lumières : questions et réglages
  jeuxausol-lumieres-v1/<condensé>/e   ce programme : son état détaillé (quand une page des lumières regarde), ses réponses
  jeuxausol-lumieres-v1/<condensé>/p   ce programme : « je suis là », toutes les cinq secondes
"""
import base64
import hashlib
import json
import os
import threading
import time
from urllib.parse import urlparse

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

from . import journal

RELAIS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt']
FRAICHEUR = 600          # secondes : un message plus vieux (ou trop en avance) est ignoré


class Coffre:
    def __init__(self, cle):
        k = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=b'geogame lumieres v1', iterations=60000).derive(cle.encode())
        self.aes = AESGCM(k)
        self.sujet = 'jeuxausol-lumieres-v1/' + hashlib.sha256(b'geogame lumieres ' + cle.encode()).hexdigest()[:24] + '/'

    def ferme(self, objet):
        iv = os.urandom(12)
        return base64.b64encode(iv + self.aes.encrypt(iv, json.dumps(objet, ensure_ascii=False, separators=(',', ':')).encode(), None))

    def ouvre(self, texte):
        try:
            o = base64.b64decode(texte, validate=True)
            if len(o) < 28:
                return None
            m = json.loads(self.aes.decrypt(o[:12], o[12:], None))
            return m if isinstance(m, dict) else None
        except Exception:
            return None


class Relais:
    """sur_message(canal, objet) est appelé depuis les fils de MQTT : au receveur de se protéger."""

    def __init__(self, cle, sur_message, urls=None):
        self.coffre = Coffre(cle)
        self.sur_message = sur_message
        self.urls = urls or RELAIS
        self.clients = []
        self.vus = {}
        self.verrou = threading.Lock()
        self.decale = 0.0          # heure du dernier message bien chiffré mais daté de travers : l'horloge d'un écran n'est pas à l'heure

    def branche(self):
        import paho.mqtt.client as mqtt
        for url in self.urls:
            u = urlparse(url)
            c = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id='gl' + os.urandom(5).hex(),
                            transport='websockets' if u.scheme in ('ws', 'wss') else 'tcp')
            if u.scheme in ('ws', 'wss'):
                c.ws_set_options(path=u.path or '/mqtt')
            if u.scheme in ('wss', 'mqtts'):
                c.tls_set()
            c.reconnect_delay_set(2, 30)
            c.user_data_set(u.hostname)
            c.on_connect = self._branche
            c.on_disconnect = self._coupe
            c.on_connect_fail = self._rate
            c.on_message = self._recu
            c.connect_async(u.hostname, u.port or (443 if u.scheme == 'wss' else 80), keepalive=25)
            c.loop_start()
            self.clients.append(c)

    def _branche(self, c, hote, _drapeaux=None, raison=None, *_):
        if raison is not None and getattr(raison, 'is_failure', False):
            journal.note('relais %s : refusé (%s)' % (hote, raison), 'relais-refus-%s' % hote, 300)
            return
        journal.note('relais %s : relié' % hote)
        c.subscribe([(self.coffre.sujet + 'c', 0), (self.coffre.sujet + 'q', 0)])

    def _coupe(self, c, hote, _drapeaux=None, raison=None, *_):
        journal.note('relais %s : coupé (%s)' % (hote, raison), 'relais-coupe-%s' % hote, 60)

    def _rate(self, c, hote, *_):
        journal.note('relais %s : injoignable' % hote, 'relais-rate-%s' % hote, 600)

    def _recu(self, c, _u, msg):
        canal = msg.topic[len(self.coffre.sujet):]
        if canal not in ('c', 'q'):
            return
        m = self.coffre.ouvre(msg.payload)
        if not m:
            return
        t = time.time()
        i = str(m.get('i') or '')
        try:
            age = abs(t - float(m.get('t', 0)) / 1000)
        except (TypeError, ValueError):
            return
        if not i or age > FRAICHEUR:
            if i and age < 400 * 86400:
                self.decale = t
                journal.note('message écarté : l\'horloge de l\'écran qui l\'envoie a %d secondes d\'écart avec celle de ce PC' % age, 'horloge', 60)
            return
        with self.verrou:                        # le même message arrive par chacun des relais
            if i in self.vus:
                return
            self.vus[i] = t
            if len(self.vus) > 4000:
                self.vus = {k: v for k, v in self.vus.items() if t - v < FRAICHEUR}
        try:
            self.sur_message(canal, m)
        except Exception as e:                   # un message mal formé ne doit jamais arrêter le programme
            journal.note('message ignoré (%s : %s)' % (type(e).__name__, e), 'ignore', 5)

    def dit(self, objet, canal='e'):
        objet = dict(objet, i=os.urandom(6).hex(), t=int(time.time() * 1000))
        p = self.coffre.ferme(objet)
        for c in self.clients:
            if c.is_connected():
                c.publish(self.coffre.sujet + canal, p, qos=0)

    def branches(self):
        return sum(1 for c in self.clients if c.is_connected())

    def noms(self):
        """Pour le diagnostic : chaque relais, et s'il est relié."""
        return ['%s %s' % (urlparse(u).hostname, 'relié' if c.is_connected() else 'NON RELIÉ') for u, c in zip(self.urls, self.clients)]

    def ferme(self):
        for c in self.clients:
            try:
                c.loop_stop()
                c.disconnect()
            except Exception:
                pass
