"""L'écoute de la musique : le programme entend ce que joue le PC (ou un micro) et en tire le tempo.

Rien n'est enregistré ni envoyé : le son est réduit sur place à trois nombres (force, tempo, instant d'un battement).

  Battements : le calcul, sans matériel (essayé sur des sons de synthèse dans lumieres/outils/tson.py).
  Ecoute     : la prise de son sous Windows, avec la bibliothèque soundcard.
"""
import threading
import time

import numpy as np

FE = 22050            # fréquence de travail
SAUT = 256            # un point d'enveloppe toutes les 11,6 ms
FEN = 1024
MEMOIRE = 8.0         # secondes d'enveloppe gardées pour chercher le tempo
SILENCE = 2e-4        # en dessous de ce niveau (-74 dB), il n'y a pas de musique


class Battements:
    """On lui donne le son par blocs (mono, FE échantillons par seconde). Il tient à jour :
       bpm (0 si aucun tempo net), dernier (instant du dernier battement, sur l'horloge des échantillons), force (0 à 1)."""

    def __init__(self):
        self.reste = np.zeros(0, dtype=np.float32)
        self.fenetre = np.hanning(FEN).astype(np.float32)
        self.avant = None
        self.env = np.zeros(int(MEMOIRE * FE / SAUT), dtype=np.float32)
        self.n_env = 0                 # points d'enveloppe calculés depuis le début
        self.bpm, self.dernier, self.force, self.surete = 0.0, 0.0, 0.0, 0.0
        self.crete = 1e-5
        cl = np.hanning(129).astype(np.float32)
        self.cloche = cl / cl.sum()
        self.niveau = 0.0
        self.essais = []
        self.depuis = 0
        f = np.fft.rfftfreq(FEN, 1 / FE)
        self.poids = np.where(f < 200, 2.0, np.where(f < 3000, 1.0, 0.3)).astype(np.float32)   # la grosse caisse d'abord

    def donne(self, bloc):
        x = np.concatenate([self.reste, np.asarray(bloc, dtype=np.float32)])
        n = (len(x) - FEN) // SAUT + 1 if len(x) >= FEN else 0
        for k in range(n):
            tr = x[k * SAUT:k * SAUT + FEN]
            rms = float(np.sqrt(np.mean(tr * tr)))
            self.niveau += (rms - self.niveau) * 0.05
            self.crete = max(self.crete * 0.9995, self.niveau, 1e-5)
            # le son est ramené à un volume constant : fort ou tout bas, une attaque pèse pareil
            sp = np.log1p(4 * np.abs(np.fft.rfft(tr * self.fenetre)) / self.crete)
            flux = float(np.sum(np.maximum(0, sp - self.avant) * self.poids)) if self.avant is not None else 0.0
            self.avant = sp
            self.env = np.roll(self.env, -1)
            self.env[-1] = flux
            self.n_env += 1
            self.depuis += 1
        self.reste = x[n * SAUT:] if n else x
        self.force = 0.0 if self.niveau < SILENCE else float(min(1.0, max(0.0, 1 + np.log10(self.niveau / self.crete + 1e-9) / 1.2)))
        if self.depuis >= int(0.5 * FE / SAUT) and self.n_env >= len(self.env) // 2:
            self.depuis = 0
            self._tempo()

    def _rien(self, surete=0.0):
        self.bpm, self.surete = 0.0, surete

    def _tempo(self):
        e = self.env[-min(self.n_env, len(self.env)):]
        if self.niveau < SILENCE:
            self.essais = []
            return self._rien()
        # l'enveloppe sans sa moyenne glissante (une seconde et demie, en cloche) : ne restent que les attaques
        e = np.maximum(0, e - np.convolve(e, self.cloche, mode='same'))
        if e.max() < 25:                      # aucune attaque nette : une note tenue, un souffle
            self.essais = []
            return self._rien()
        e = e / e.max()
        par_s = FE / SAUT
        ac = np.correlate(e, e, mode='full')[len(e) - 1:]
        ac = ac / (ac[0] + 1e-9)
        dmin, dmax = int(par_s * 60 / 200), int(par_s * 60 / 60)
        d = np.arange(dmin, dmax + 1)
        bpm = 60 * par_s / d
        note = ac[d] + 0.5 * ac[np.minimum(2 * d, len(ac) - 1)]          # un vrai tempo revient aussi au double du délai
        i = int(np.argmax(note * np.exp(-0.5 * (np.log2(bpm / 120) / 0.9) ** 2)))   # à égalité, plutôt près de 120
        # entre deux délais entiers, le sommet se devine par une parabole
        dec = 0.0
        if 0 < i < len(d) - 1:
            a, b, c = note[i - 1], note[i], note[i + 1]
            if (a - 2 * b + c) != 0:
                dec = float(np.clip(0.5 * (a - c) / (a - 2 * b + c), -0.5, 0.5))
        pas = d[i] + dec                                                   # la période, en points d'enveloppe
        surete = float(ac[d[i]])
        relief = surete - float(np.median(ac[dmin:dmax + 1]))
        self.essais = (self.essais + [pas])[-7:]
        med = float(np.median(self.essais))
        stable = sum(1 for q in self.essais if abs(q - med) < 0.04 * med) >= max(3, len(self.essais) // 2 + 1)
        if surete < 0.25 or relief < 0.2 or not stable:
            return self._rien(surete)
        pas = med
        # la phase : un peigne de cette période posé sur la fin de l'enveloppe ; on garde le décalage qui attrape le plus d'attaques
        n = len(e)

        def peigne(ph, p):
            idx = np.round(n - 1 - ph - np.arange(0, n - ph - 1, p)).astype(int)
            idx = idx[idx >= 1]
            return float(np.maximum(e[idx], e[idx - 1]).sum()) / max(1, len(idx)) if len(idx) else 0.0
        phase = max(range(int(round(pas))), key=lambda ph: peigne(ph, pas))
        # un temps sur deux est souvent plus fort (la grosse caisse) : on cale le battement dessus
        fort, faible = peigne(phase, 2 * pas), peigne(phase + pas, 2 * pas)
        if faible > fort * 1.15:
            phase += pas
        # le tempo est ramené entre 80 et 160 : pour des lumières, 72 ou 144 battements par minute, c'est le même pas
        b = 60 * par_s / pas
        while b < 80:
            b *= 2
        while b >= 160:
            b /= 2
        self.bpm, self.surete = float(b), surete
        # heure du dernier battement, en secondes depuis le début du son reçu (au centre de la fenêtre d'analyse)
        self.dernier = (self.n_env - 1 - phase) * SAUT / FE + FEN / (2 * FE)


class Ecoute:
    """Un fil d'exécution qui écoute le PC et prévient : sur_tempo(bpm, instant du battement sur time.monotonic(), force)."""

    def __init__(self, source, sur_tempo):
        self.source, self.sur_tempo = source, sur_tempo
        self.etat, self.detail = 'arret', ''
        self.force, self.bpm = 0.0, 0.0
        self.vu = 0.0
        self.vivant = True
        if source in ('pc', 'micro'):
            threading.Thread(target=self._boucle, daemon=True).start()

    def _boucle(self):
        while self.vivant:
            try:
                self._ecoute()
            except Exception as e:
                self.etat, self.detail = 'panne', (str(e) or type(e).__name__)[:160]
                self.force = self.bpm = 0.0
            for _ in range(50):
                if not self.vivant:
                    return
                time.sleep(0.1)

    def _ecoute(self):
        import soundcard as sc             # chargé ici : sous Windows, c'est ce fil qui doit ouvrir la carte son
        if self.source == 'pc':
            hp = sc.default_speaker()
            entree = sc.get_microphone(id=str(hp.name), include_loopback=True)
            self.detail = 'Ce que joue : ' + str(hp.name)
        else:
            entree = sc.default_microphone()
            self.detail = 'Micro : ' + str(entree.name)
        fe = 44100
        bt = Battements()
        with entree.recorder(samplerate=fe, channels=1, blocksize=1024) as prise:
            self.etat = 'ecoute'
            recu = 0
            debut = None
            while self.vivant:
                bloc = prise.record(numframes=2048)
                maintenant = time.monotonic()
                if debut is None:
                    debut = maintenant - len(bloc) / fe
                x = np.asarray(bloc, dtype=np.float32).reshape(len(bloc), -1).mean(axis=1)
                x = x[:len(x) // 2 * 2].reshape(-1, 2).mean(axis=1)          # 44 100 → 22 050
                recu += len(x)
                bt.donne(x)
                # l'horloge du son glisse par rapport à celle du PC : on la recale sur le dernier bloc reçu
                debut = maintenant - recu / FE
                self.force, self.bpm, self.vu = bt.force, bt.bpm, maintenant
                self.sur_tempo(bt.bpm, debut + bt.dernier, bt.force)

    def ferme(self):
        self.vivant = False
