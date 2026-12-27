"""Le service : il tient ensemble le moteur, le pont Hue, les ampoules Tuya, l'écoute de la musique et la liaison avec le site.

La page « Lumières » du site (lumieres/) est sa seule interface : elle pose ses questions par le relais chiffré (canal q), et le
service répond sur le canal e, où il donne aussi son état toutes les quelques secondes."""
import threading
import time

from . import VERSION, hue, tuya
from .moteur import Moteur
from .relais import Relais
from .son import Ecoute

AVANCE = 0.08          # secondes : l'ordre part un peu avant le battement, le temps que la lampe réagisse
TEMOIN = {'c': ['#3a7bff'], 'l': 0.7, 'm': 'fixe', 'tr': 0.4}


class Service:
    def __init__(self, reglages, urls=None, discret=False):
        self.r = reglages
        self.verrou = threading.RLock()
        self.moteur = Moteur()
        self.moteur.regle(**self.r['confort'])
        self.pont = None
        self.ampoules = {}
        self.liste = []                    # toutes les lampes connues : [{id, nom, piece, genre, marque}]
        self.sauves = {}
        self.occupe = False                # on prend ou on rend les lampes
        self.regards = 0.0                 # une page des lumières est ouverte : on lui montre les couleurs en direct
        self.t_etat = 0.0
        self.t_presence = 0.0
        self.change = True
        self.vivant = True
        self.ecoute = None
        self.t_lampes = 0.0
        self.relais = Relais(self.r['cle'], self._recu, urls)
        self.discret = discret
        self.fini = False

    # ---- démarrage ------------------------------------------------------------------------------------------------------------
    def lance(self):
        self.relais.branche()
        self._ouvre_pont()
        self._ouvre_tuya()
        self._ouvre_son()
        self._relit_lampes()
        try:
            while self.vivant:
                self._tour()
                time.sleep(0.05)
        finally:
            self.arrete()

    def arrete(self):
        """Rend les lampes et prévient les pages. Peut être appelé deux fois (fenêtre fermée pendant l'arrêt)."""
        self.vivant = False
        with self.verrou:
            if self.fini:
                return
            self.fini = True
            tenu = self.moteur.tenu
            self.moteur.rendu()
        if tenu:
            self._rend()
        self.relais.dit({'k': 'x'}, 'p')            # « je m'arrête » : la page n'attend pas pour le montrer
        time.sleep(0.3)
        self.relais.ferme()

    def _ouvre_pont(self):
        h = self.r['hue']
        if self.pont:
            self.pont.ferme()
            self.pont = None
        if h.get('ip') and h.get('cle'):
            self.pont = hue.Pont(h['ip'], h['cle'], h.get('empreinte', ''))

    def _ouvre_tuya(self):
        anciennes = self.ampoules
        for a in anciennes.values():
            a.ferme()
        self.ampoules = {}
        for c in self.r['tuya']:
            if c.get('ip') and c.get('cle') and c.get('genre') in tuya.LAMPES:
                a = tuya.Ampoule(c)
                if a.id in anciennes:                    # en pleine fête : on garde de quoi lui rendre son état d'avant
                    a.sauve, a.couleur = anciennes[a.id].sauve, anciennes[a.id].couleur
                self.ampoules[a.id] = a

    def _ouvre_son(self):
        if self.ecoute:
            self.ecoute.ferme()
        self.ecoute = Ecoute(self.r['son'].get('source', 'pc'), self._tempo)

    def _tempo(self, bpm, t_battement, force):
        with self.verrou:
            self.moteur.entend(bpm, t_battement - AVANCE, force, time.monotonic())

    # ---- les lampes -----------------------------------------------------------------------------------------------------------
    def _relit_lampes(self):
        """Refait la liste des lampes (le pont est relu), puis dit au moteur lesquelles sont de la fête."""
        L = []
        if self.pont:
            try:
                L += self.pont.lampes()
            except Exception as e:
                self.pont.erreur = str(e) or type(e).__name__
                L += [l for l in self.liste if l['marque'] == 'hue']
        for c in self.r['tuya']:
            if c.get('genre') in tuya.LAMPES:
                L.append({'id': 'tuya:' + c['id'], 'nom': c['nom'], 'piece': 'Tuya / Smart Life', 'sorte': tuya.LAMPES[c['genre']],
                          'genre': 'couleur', 'marque': 'tuya', 'sans_ip': not c.get('ip'), 'direct': bool(c.get('direct'))})
        with self.verrou:
            self.liste = L
            self.t_lampes = time.time()
            self._pose_lampes()
        self.change = True

    def _actives(self):
        choix, ordre = self.r['choix'], self.r['ordre']
        ids = [l['id'] for l in self.liste if choix.get(l['id']) and not l.get('sans_ip')]
        return sorted(ids, key=lambda i: ordre.index(i) if i in ordre else 10 ** 6)

    def _pose_lampes(self):
        infos = []
        h = self.r['hue']
        for i in self._actives():
            if i.startswith('hue:'):
                m = (self.pont.meta.get(i) if self.pont else None) or {}
                infos.append({'id': i, 'couleur': m.get('couleur', True), 'fond': True, 'intervalle': 0.3, 'pont': 'hue:' + h.get('id', '')})
            elif i in self.ampoules:
                infos.append({'id': i, 'couleur': self.ampoules[i].couleur, 'fond': False, 'intervalle': 0.8, 'pont': ''})
        self.moteur.pose_lampes(infos)

    def _prend(self):
        try:
            ids = [v.id for v in self.moteur.voies]
            etats, self.sauves = {}, {}
            if self.pont:
                try:
                    e, s = self.pont.etats([i for i in ids if i.startswith('hue:')])
                    etats.update(e)
                    self.sauves = s
                except Exception as ex:
                    self.pont.erreur = str(ex) or type(ex).__name__
            for i in ids:
                a = self.ampoules.get(i)
                if a:
                    e, _ = a.etat()
                    if e:
                        etats[i] = e
            with self.verrou:
                self._pose_lampes()            # une ampoule Tuya vient peut-être de dire qu'elle n'a pas de couleurs
                self.moteur.pris(etats)
        finally:
            self.occupe = False
            self.change = True

    def _rend(self):
        try:
            if self.pont and self.sauves:
                self.pont.rend(self.sauves)
            for a in self.ampoules.values():
                if a.sauve:
                    a.rend()
                    a.sauve = None
            self.sauves = {}
        finally:
            self.occupe = False
            self.change = True

    # ---- la boucle ------------------------------------------------------------------------------------------------------------
    def _tour(self):
        t = time.monotonic()
        with self.verrou:
            m = self.moteur
            veut = m.veut_tenir(t) and bool(m.voies)
            ordres = []
            if not self.occupe:
                if veut and not m.tenu:
                    self.occupe = True
                    threading.Thread(target=self._prend, daemon=True).start()
                elif not veut and m.tenu:
                    self.occupe = True
                    m.rendu()
                    threading.Thread(target=self._rend, daemon=True).start()
                else:
                    ordres = m.pas(t)
        for o in ordres:
            if o.lampe.startswith('hue:'):
                if self.pont:
                    self.pont.ordre(o)
            elif o.lampe in self.ampoules:
                self.ampoules[o.lampe].ordre(o)
        maintenant = time.time()
        if maintenant - self.t_presence >= 5.0:            # « je suis là » : les écrans ne parlent que si on les écoute
            self.t_presence = maintenant
            self.relais.dit({'k': 'p', 'v': VERSION, 'actif': bool(m.reglages['actif']), 'tenu': bool(m.tenu), 'lampes': len(m.voies)}, 'p')
        # l'état détaillé n'intéresse que la page des lumières : on ne le donne que si elle regarde
        if maintenant - self.regards < 20 and (self.change or maintenant - self.t_etat >= (1.0 if m.tenu else 4.0)):
            self._dit_etat()

    def _dit_etat(self):
        self.change = False
        self.t_etat = time.time()
        with self.verrou:
            m = self.moteur.etat(time.monotonic())
            choix = self.r['choix']
            L = []
            for l in self.liste:
                d = {'id': l['id'], 'nom': l['nom'], 'piece': l['piece'], 'genre': l['genre'], 'marque': l['marque'], 'actif': bool(choix.get(l['id']))}
                a = self.ampoules.get(l['id'])
                if l['marque'] == 'tuya':
                    d['direct'] = l.get('direct', False)
                    d['genre'] = 'couleur' if not a or a.couleur else 'blanc'
                if l.get('sans_ip'):
                    d['souci'] = 'introuvable sur le réseau de la maison'
                elif a and a.erreur:
                    d['souci'] = a.erreur
                L.append(d)
            h = self.r['hue']
            e = self.ecoute
            etat = {'k': 'e', 'v': VERSION, 'lampes': L, 'm': m, 'confort': dict(self.moteur.reglages),
                    'hue': {'etat': 'absent'} if not self.pont else
                           {'etat': 'souci' if self.pont.erreur else 'ok', 'nom': h.get('nom', ''), 'modele': h.get('modele', ''), 'souci': self.pont.erreur},
                    'tuya': {'n': len(self.r['tuya']), 'lampes': len(self.ampoules)}, 'decale': time.time() - self.relais.decale < 60,
                    'relais': self.relais.branches(),
                    'son': {'source': self.r['son'].get('source', 'pc'), 'etat': e.etat if e else 'arret', 'detail': e.detail if e else '',
                            'force': round(e.force, 2) if e else 0, 'bpm': round(e.bpm) if e else 0}}
        self.relais.dit(etat)

    # ---- ce qui arrive du site ------------------------------------------------------------------------------------------------
    def _recu(self, canal, msg):
        if canal == 'c':
            with self.verrou:
                self.moteur.signal(msg, time.monotonic())
            return
        q, n = msg.get('q'), msg.get('n')
        f = getattr(self, 'q_' + str(q).replace('-', '_'), None)
        if not f or not isinstance(q, str):
            return
        # une recherche sur le réseau peut durer : chaque question a son fil, la boucle des lumières ne s'arrête jamais
        threading.Thread(target=self._repond, args=(f, msg, n), daemon=True).start()

    def _repond(self, f, msg, n):
        try:
            rep = f(msg) or {}
            rep.setdefault('ok', True)
        except Exception as e:
            rep = {'ok': False, 'souci': str(e) or type(e).__name__}
        if n is not None:
            self.relais.dit(dict(rep, k='r', r=n))
        self.change = True

    def q_regard(self, m):
        if time.time() - self.regards > 20:
            self.change = True
        self.regards = time.time()

    def q_hue_cherche(self, m):
        connus = [self.r['hue'].get('ip', '')] + ([str(m['ip']).strip()] if m.get('ip') else [])
        ponts = hue.cherche(connus=connus)
        return {'ponts': [{k: p[k] for k in ('ip', 'id', 'nom', 'modele', 'v2')} for p in ponts]}

    def q_hue_relie(self, m):
        ip = str(m.get('ip') or '').strip()
        p = hue.infos(ip)
        if not p:
            return {'ok': False, 'souci': 'Aucun pont Hue ne répond à cette adresse.'}
        if not p['v2']:
            return {'ok': False, 'souci': 'Ce pont rond de première génération n\'est pas pris en charge.'}
        try:
            cle, empreinte = hue.relie(ip)
        except hue.Bouton:
            return {'ok': False, 'bouton': True}
        self.r['hue'] = {'ip': ip, 'id': p['id'], 'nom': p['nom'], 'modele': p['modele'], 'cle': cle, 'empreinte': empreinte}
        self._ouvre_pont()
        self._relit_lampes()
        return {'nom': p['nom']}

    def q_hue_oublie(self, m):
        self.r['hue'] = {}
        self._ouvre_pont()
        self._relit_lampes()

    def q_lampes(self, m):
        self._relit_lampes()

    def q_choix(self, m):
        c = dict(self.r['choix'])
        connues = {l['id'] for l in self.liste}
        for i, v in (m.get('c') or {}).items():
            if i in connues:
                c[i] = bool(v)
        self.r['choix'] = c
        if isinstance(m.get('ordre'), list):
            self.r['ordre'] = [i for i in m['ordre'] if i in connues][:200]
        with self.verrou:
            self._pose_lampes()

    def q_repere(self, m):
        i = str(m.get('id') or '')
        if i.startswith('hue:') and self.pont:
            return {'ok': self.pont.repere(i)}
        a = self.ampoules.get(i)
        if a and not self.moteur.tenu:
            from .moteur import Ordre
            e, _ = a.etat()
            a.ordre(Ordre(i, (0.23, 0.48, 1.0), 0.7, 0.5))
            time.sleep(2.5)
            a.rend()
            return {'ok': bool(e)}
        return {'ok': False, 'souci': 'Pendant que les lumières jouent, regarde plutôt l\'aperçu.'}

    def q_confort(self, m):
        c = dict(self.r['confort'])
        for k in ('actif', 'calme', 'noir', 'musique'):
            if k in m:
                c[k] = bool(m[k])
        if 'intensite' in m:
            try:
                c['intensite'] = min(1.0, max(0.1, float(m['intensite'])))
            except (TypeError, ValueError):
                pass
        self.r['confort'] = c
        with self.verrou:
            self.moteur.regle(**c)

    def q_son(self, m):
        s = m.get('source')
        if s in ('pc', 'micro', 'aucun'):
            self.r['son'] = {'source': s}
            self._ouvre_son()

    def q_tuya_cles(self, m):
        """Les identifiants du compte développeur servent une fois, ici, et ne sont pas gardés."""
        L = tuya.demande_cles(str(m.get('region') or 'eu'), str(m.get('id') or ''), str(m.get('secret') or ''))
        if not L:
            return {'ok': False, 'souci': 'Le compte Tuya ne montre aucun appareil : l\'appli Smart Life est-elle bien liée au projet ?'}
        return self._tuya_pose(L)

    def q_tuya_cherche(self, m):
        return self._tuya_pose([dict(c) for c in self.r['tuya']])

    def _tuya_pose(self, L):
        vus = tuya.cherche_reseau()
        anciens = {c['id']: c for c in self.r['tuya']}
        for d in L:
            v = vus.get(d['id']) or {}
            d['ip'] = v.get('ip') or anciens.get(d['id'], {}).get('ip', '')
            d['version'] = v.get('version') or anciens.get(d['id'], {}).get('version', '3.3')
        self.r['tuya'] = L
        self._ouvre_tuya()
        self._relit_lampes()
        return {'appareils': [{'nom': d['nom'], 'genre': tuya.LAMPES.get(d['genre'], ''), 'produit': d.get('produit', ''), 'ip': bool(d['ip'])} for d in L]}

    def q_tuya_direct(self, m):
        """Pilotage simple d'une lampe qui ne connaît pas le fondu du mode « musique »."""
        L = [dict(c) for c in self.r['tuya']]
        for c in L:
            if 'tuya:' + c['id'] == str(m.get('id') or ''):
                c['direct'] = bool(m.get('direct'))
        self.r['tuya'] = L
        self._ouvre_tuya()
        self._relit_lampes()

    def q_tuya_oublie(self, m):
        self.r['tuya'] = []
        self._ouvre_tuya()
        self._relit_lampes()
