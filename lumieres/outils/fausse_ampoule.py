"""Une fausse ampoule Tuya pour les bancs : elle parle le protocole local 3.3 (celui de la plupart des ampoules et rubans),
chiffré avec sa clé, n'accepte qu'un client à la fois, raccroche si on ne lui dit rien, et note tout ce qu'on lui demande.

  genre « couleur » : interrupteur 20, mode 21, clarté 22, blanc 23, couleur 24 (teinte, saturation, valeur), musique 28
  genre « blanc »   : interrupteur 20, mode 21, clarté 22, blanc 23
  genre « ancien »  : interrupteur 1, mode 2, clarté 3, blanc 4, couleur 5 (ampoules d'avant 2019, autre codage)
"""
import json
import socket
import struct
import threading
import time

from tinytuya.core import AESCipher, TuyaMessage, pack_message, parse_header, unpack_message

ENTETE_33 = b'3.3' + b'\x00' * 12
DEPART = {
    'couleur': {'20': True, '21': 'white', '22': 600, '23': 300, '24': '00f003e803e8', '25': '000e0d0000000000000000c803e8', '26': 0},
    'blanc': {'20': True, '21': 'white', '22': 500, '23': 0, '26': 0},
    'ancien': {'1': True, '2': 'white', '3': 200, '4': 100, '5': 'ff00000000ffff'},
}
MUETS = {'28', '8', '27'}          # ces réglages ne sont jamais redits par l'ampoule


class Ampoule:
    def __init__(self, ident, cle, genre='couleur', port=0, silence=30.0):
        self.id, self.cle, self.genre, self.silence = ident, cle.encode(), genre, silence
        self.dps = dict(DEPART[genre])
        self.journal = []                 # [{t, dps}]
        self.connexions = 0
        self.refusees = 0
        self.client = None
        self.sourde = False               # True : elle ne répond plus (éteinte au mur)
        self.s = socket.socket()
        self.s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self.s.bind(('127.0.0.1', port))
        self.s.listen(4)
        self.port = self.s.getsockname()[1]
        threading.Thread(target=self._accueil, daemon=True).start()

    def conf(self, nom='Ampoule', genre='dj'):
        return {'id': self.id, 'nom': nom, 'cle': self.cle.decode(), 'genre': genre, 'ip': '127.0.0.1', 'port': self.port, 'version': '3.3', 'direct': False}

    def _accueil(self):
        while True:
            try:
                c, _ = self.s.accept()
            except OSError:
                return
            if self.client is not None or self.sourde:          # une seule connexion à la fois, comme les vraies
                self.refusees += 1
                c.close()
                continue
            self.client = c
            self.connexions += 1
            threading.Thread(target=self._sert, args=(c,), daemon=True).start()

    def _envoie(self, c, seq, cmd, clair=None, entete=False):
        charge = b''
        if clair is not None:
            charge = AESCipher(self.cle).encrypt(json.dumps(clair, separators=(',', ':')).encode(), use_base64=False)
            if entete:
                charge = ENTETE_33 + charge
        c.sendall(pack_message(TuyaMessage(seq, cmd, 0, struct.pack('>I', 0) + charge, 0, True, 0x55AA, None)))

    def _sert(self, c):
        c.settimeout(self.silence)
        tampon = b''
        try:
            while True:
                while True:
                    if len(tampon) >= 16:
                        h = parse_header(tampon)
                        if len(tampon) >= h.total_length:
                            break
                    b = c.recv(4096)
                    if not b:
                        return
                    tampon += b
                brut, tampon = tampon[:h.total_length], tampon[h.total_length:]
                m = unpack_message(brut, header=h, no_retcode=True)
                if self.sourde:
                    return
                if m.cmd == 9:                                   # « tu es là ? »
                    self._envoie(c, m.seqno, 9)
                elif m.cmd == 10:                                # « que montres-tu ? »
                    json.loads(AESCipher(self.cle).decrypt(m.payload, use_base64=False))
                    self._envoie(c, m.seqno, 10, {'devId': self.id, 'dps': {k: v for k, v in self.dps.items()}})
                elif m.cmd == 7:                                 # un ordre
                    assert m.payload[:15] == ENTETE_33, 'ordre sans son en-tête 3.3'
                    j = json.loads(AESCipher(self.cle).decrypt(m.payload[15:], use_base64=False))
                    change = {}
                    for k, v in j['dps'].items():
                        self._controle(k, v)
                        if k not in MUETS and self.dps.get(k) != v:
                            change[k] = v
                        self.dps[k] = v
                    self.journal.append({'t': time.time(), 'dps': dict(j['dps'])})
                    self._envoie(c, m.seqno, 7)
                    if change:
                        self._envoie(c, 0, 8, {'devId': self.id, 'dps': change, 't': int(time.time())}, entete=True)
        except (OSError, ValueError):
            pass
        finally:
            c.close()
            self.client = None

    def _controle(self, k, v):
        """Refuse ce qu'une vraie ampoule n'accepterait pas (l'erreur arrête la connexion, le banc la voit)."""
        g = self.genre
        connus = set(DEPART[g]) | ({'28'} if g == 'couleur' else {'8'} if g == 'ancien' else set())
        assert k in connus, 'réglage inconnu de cette ampoule : %s' % k
        if k in ('20', '1'):
            assert isinstance(v, bool)
        elif k in ('21', '2'):
            assert v in ('white', 'colour', 'scene', 'music'), 'mode inconnu : %r' % v
        elif k in ('22', '23'):
            assert isinstance(v, int) and (10 if k == '22' else 0) <= v <= 1000, 'valeur hors bornes : %s=%r' % (k, v)
        elif k in ('3', '4'):
            assert isinstance(v, int) and (25 if k == '3' else 0) <= v <= 255, 'valeur hors bornes : %s=%r' % (k, v)
        elif k == '24':
            assert isinstance(v, str) and len(v) == 12 and int(v[:4], 16) <= 360 and int(v[4:8], 16) <= 1000 and int(v[8:], 16) <= 1000, v
        elif k == '28':
            assert isinstance(v, str) and len(v) == 21 and v[0] in '01' and int(v[1:5], 16) <= 360 and int(v[5:9], 16) <= 1000 \
                and int(v[9:13], 16) <= 1000, v
            assert self.dps.get('21') == 'music', 'couleur de musique reçue hors du mode musique'
        elif k == '5':
            assert isinstance(v, str) and len(v) == 14, v

    def montre(self):
        """Ce qu'on verrait : (allumée, mode, teinte en degrés, saturation, valeur) ou (allumée, 'white', clarté, blanc)."""
        d = self.dps
        if self.genre == 'ancien':
            return d['1'], d['2'], d.get('5'), d['3']
        if d['21'] == 'music' and '28' in d:
            v = d['28']
            return d['20'], 'music', int(v[1:5], 16), int(v[5:9], 16) / 1000, int(v[9:13], 16) / 1000
        if d['21'] == 'colour':
            v = d['24']
            return d['20'], 'colour', int(v[:4], 16), int(v[4:8], 16) / 1000, int(v[8:], 16) / 1000
        return d['20'], 'white', d['22'] / 1000, d['23'] / 1000

    def ferme(self):
        self.s.close()
        if self.client:
            self.client.close()
