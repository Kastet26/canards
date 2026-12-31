"""Le service : il tient ensemble le moteur, le pont Hue, les ampoules Tuya, l'écoute de la musique et la liaison avec le site.

La page « Lumières » du site (lumieres/) est sa seule interface : elle pose ses questions par le relais chiffré (canal q), et le
service répond sur le canal e, où il donne aussi son état toutes les quelques secondes."""
import platform
import sys
import threading
import time

from . import VERSION, couleur, hue, journal, tuya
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
        self.cherche_tuya = False
        self.relais = Relais(self.r['cle'], self._recu, urls)
        self.discret = discret
        self.fini = False
        self.main = None                   # l'ambiance lancée à la main depuis la page : elle tient jusqu'à « Automatique »
        self.t_main = 0.0
        self.dit_ecran = {}                # {écran: sa dernière ambiance}, pour n'écrire au journal que les changements
        self.dit_attente = ''              # la raison pour laquelle une ambiance demandée n'allume rien

    # ---- démarrage ------------------------------------------------------------------------------------------------------------
    def lance(self):
        journal.note('programme %s, Python %s, %s' % (VERSION, platform.python_version(), platform.platform()))
        self.relais.branche()
        self._ouvre_pont()
        self._ouvre_tuya()
        self._ouvre_son()
        self._relit_lampes()
        threading.Thread(target=self._veille_tuya, daemon=True).start()
        journal.note('%d lampe(s) connue(s), %d choisie(s) pour la fête' % (len(self.liste), len(self.moteur.voies)))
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
        nouvelles = {}
        for c in self.r['tuya']:
            if c.get('ip') and c.get('cle') and c.get('genre') in tuya.LAMPES:
                a = anciennes.get('tuya:' + c['id'])
                if a and all(a.conf.get(k) == c.get(k) for k in ('ip', 'cle', 'version', 'direct')):
                    nouvelles[a.id] = a                  # rien de neuf pour elle : on ne la coupe pas en pleine fête
                    continue
                a = tuya.Ampoule(c)
                if a.id in anciennes:                    # en pleine fête : on garde de quoi lui rendre son état d'avant
                    a.sauve, a.couleur = anciennes[a.id].sauve, anciennes[a.id].couleur
                nouvelles[a.id] = a
        self.ampoules = nouvelles
        for i, a in anciennes.items():
            if nouvelles.get(i) is not a:
                a.ferme()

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
                          'genre': 'couleur', 'marque': 'tuya', 'sans_ip': not c.get('ip'), 'direct': bool(c.get('direct', True))})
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
            T = [a for a in (self.ampoules.get(i) for i in ids) if a]
            fils = [threading.Thread(target=lambda a=a: etats.__setitem__(a.id, a.etat()[0]), daemon=True) for a in T]
            for f in fils:                     # toutes ensemble, et pas plus de 4 secondes : une ampoule éteinte ne retarde pas les autres
                f.start()
            fin = time.monotonic() + 4
            for f in fils:
                f.join(max(0.0, fin - time.monotonic()))
            etats = {i: e for i, e in list(etats.items()) if e}
            with self.verrou:
                self._pose_lampes()            # une ampoule Tuya vient peut-être de dire qu'elle n'a pas de couleurs
                self.moteur.pris(etats)
            journal.note('lampes prises : %d (état relu pour %d) : %s' % (len(ids), len(etats), ', '.join(self._nom(i) for i in ids)[:160]))
        except Exception as e:
            journal.note('prise des lampes impossible (%s : %s)' % (type(e).__name__, e), 'prise', 10)
            time.sleep(1.0)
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
            journal.note('lampes rendues à leur état d\'avant')
        except Exception as e:
            journal.note('rendu des lampes impossible (%s : %s)' % (type(e).__name__, e), 'rendu', 10)
        finally:
            self.occupe = False
            self.change = True

    # ---- la boucle ------------------------------------------------------------------------------------------------------------
    def _tour(self):
        t = time.monotonic()
        with self.verrou:
            m = self.moteur
            if self.main and t - self.t_main >= 4.0:          # redite comme le ferait un écran
                self.t_main = t
                m.signal({'k': 'a', 's': 'soiree', 'g': 4, 'main': True, 'j': 'soiree', 'a': self.main}, t)
            veut = m.veut_tenir(t) and bool(m.voies)
            ordres = []
            pourquoi = ''
            if m.sources and not m.tenu:
                pourquoi = ('l\'interrupteur « Lumières de la fête » est coupé' if not m.reglages['actif'] else
                            'aucune lampe n\'est choisie pour la fête' if not m.voies else '')
            if pourquoi != self.dit_attente:
                self.dit_attente = pourquoi
                if pourquoi:
                    journal.note('une ambiance est demandée, mais ' + pourquoi)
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
            etat = {'k': 'e', 'v': VERSION, 'lampes': L, 'm': m, 'main': str((self.main or {}).get('n') or '')[:24], 'confort': dict(self.moteur.reglages),
                    'hue': {'etat': 'absent'} if not self.pont else
                           {'etat': 'souci' if self.pont.erreur else 'ok', 'nom': h.get('nom', ''), 'modele': h.get('modele', ''), 'souci': self.pont.erreur},
                    'tuya': {'n': len(self.r['tuya']), 'lampes': len(self.ampoules), 'cherche': self.cherche_tuya}, 'decale': time.time() - self.relais.decale < 60,
                    'relais': self.relais.branches(),
                    'son': {'source': self.r['son'].get('source', 'pc'), 'etat': e.etat if e else 'arret', 'detail': e.detail if e else '',
                            'force': round(e.force, 2) if e else 0, 'bpm': round(e.bpm) if e else 0}}
        self.relais.dit(etat)

    # ---- ce qui arrive du site ------------------------------------------------------------------------------------------------
    def _recu(self, canal, msg):
        if canal == 'c':
            msg.pop('main', None)              # le rang « choisie à la main » ne se demande que par la page des lumières
            with self.verrou:
                self.moteur.signal(msg, time.monotonic())
            self._note_ecran(msg)
            return
        q, n = msg.get('q'), msg.get('n')
        if q != 'regard':
            journal.note('page des lumières : %s' % str(q)[:30], 'q-%s' % str(q)[:30], 2)
        f = getattr(self, 'q_' + str(q).replace('-', '_'), None)
        if not f or not isinstance(q, str):
            return
        # une recherche sur le réseau peut durer : chaque question a son fil, la boucle des lumières ne s'arrête jamais
        threading.Thread(target=self._repond, args=(f, msg, n), daemon=True).start()

    def _note_ecran(self, m):
        """Au journal : ce que demandent les écrans, sans répéter ce qu'ils redisent toutes les cinq secondes."""
        s, k = str(m.get('s') or '')[:16], m.get('k')
        if k == 'a':
            a = m.get('a') if isinstance(m.get('a'), dict) else {}
            mot = '« %s » (rang %s, écran %s)' % (str(a.get('n') or 'sur mesure')[:20], m.get('g'), str(m.get('j') or '?')[:30])
            if self.dit_ecran.get(s) != mot:
                if len(self.dit_ecran) > 50:
                    self.dit_ecran.clear()
                self.dit_ecran[s] = mot
                journal.note('ambiance demandée : ' + mot)
        elif k == 'f':
            if self.dit_ecran.pop(s, None):
                journal.note('un écran se tait')
        elif k == 's':
            journal.note('signe demandé (%d étape(s))' % len(m.get('e') or []), 'signe', 2)

    def _nom(self, i):
        for l in self.liste:
            if l['id'] == i:
                return l['nom']
        return i[-6:]

    def _repond(self, f, msg, n):
        try:
            rep = f(msg) or {}
            rep.setdefault('ok', True)
        except Exception as e:
            rep = {'ok': False, 'souci': str(e) or type(e).__name__}
            journal.note('question « %s » : erreur %s : %s' % (str(msg.get('q'))[:30], type(e).__name__, e))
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
        avant = set(self._actives())
        self.r.d['choix'] = c
        if isinstance(m.get('ordre'), list):
            self.r.d['ordre'] = [i for i in m['ordre'] if i in connues][:200]
        with self.verrou:
            tenu = self.moteur.tenu and not self.occupe
            apres = set(self._actives())
            if tenu:                           # en pleine ambiance : on note l'état de celles qui arrivent, pour le leur rendre
                self._accueille(apres - avant)
            self._pose_lampes()
        if tenu:                               # et celles qui partent reprennent tout de suite leur état d'avant
            self._libere(avant - apres)
        journal.note('lampes de la fête : %d choisie(s)' % len(apres), 'choix', 1)
        self.r.garde()

    def _accueille(self, ids):
        hues = [i for i in ids if i.startswith('hue:')]
        if hues and self.pont:
            try:
                _, s = self.pont.etats(hues)
                self.sauves.update(s)
            except Exception as e:
                self.pont.erreur = str(e) or type(e).__name__
        for i in ids:
            a = self.ampoules.get(i)
            if a and not a.sauve:
                a.etat()

    def _libere(self, ids):
        for i in ids:
            if i.startswith('hue:') and self.pont and i in self.sauves:
                self.pont.rend({i: self.sauves.pop(i)}, tout=False)
            a = self.ampoules.get(i)
            if a and a.sauve:
                a.rend()
                a.sauve = None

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
        for k in ('actif', 'calme', 'noir', 'musique', 'vif'):
            if k in m:
                c[k] = bool(m[k])
        if 'intensite' in m:
            try:
                c['intensite'] = min(1.0, max(0.1, float(m['intensite'])))
            except (TypeError, ValueError):
                pass
        self.r.d['confort'] = c
        with self.verrou:
            self.moteur.regle(**c)
        journal.note('confort : %s' % ', '.join('%s=%s' % kv for kv in sorted(c.items())), 'confort', 1)
        self.r.garde()

    def q_ambiance(self, m):
        """L'ambiance de la soirée, lancée à la main : elle passe devant les jeux et tient sans qu'aucune page reste ouverte."""
        a = m.get('a')
        t = time.monotonic()
        with self.verrou:
            if isinstance(a, dict) and a.get('c'):
                self.main, self.t_main = a, t
                self.moteur.signal({'k': 'a', 's': 'soiree', 'g': 4, 'main': True, 'j': 'soiree', 'a': a}, t)
                journal.note('ambiance de la soirée : « %s »' % str(a.get('n') or 'sur mesure')[:24])
            else:
                self.main = None
                self.moteur.signal({'k': 'f', 's': 'soiree'}, t)
                journal.note('ambiance de la soirée : automatique (les jeux et la musique décident)')

    def q_diagnostic(self, m):
        """Tout ce qui aide à comprendre une panne, en clair et sans aucune clé."""
        t = time.monotonic()
        with self.verrou:
            mo = self.moteur
            src = sorted(mo.sources.values(), key=lambda d: (-d['g'], -d['debut']))
            R = ['programme %s, Python %s, %s' % (VERSION, platform.python_version(), platform.platform()),
                 'relais : ' + ' ; '.join(self.relais.noms()),
                 'interrupteur général : %s ; lampes tenues : %s ; prise ou rendu en cours : %s' % (
                     'allumé' if mo.reglages['actif'] else 'COUPÉ', 'oui' if mo.tenu else 'non', 'oui' if self.occupe else 'non'),
                 'confort : ' + ', '.join('%s=%s' % kv for kv in sorted(mo.reglages.items())),
                 'écrans qui demandent une ambiance : %d' % len(src)]
            for d in src[:6]:
                R.append('  « %s », rang %s, écran %s, redit il y a %.0f s' % ((d['a'] or {}).get('n', '?'), d['g'], d['j'] or '?', t - d['vu']))
            R.append('lampes connues : %d ; choisies : %d' % (len(self.liste), len(mo.voies)))
            for v in mo.voies[:40]:
                R.append('  %s : %s, dernier ordre %s' % (self._nom(v.id), ('%s à %d %%' % (couleur.en_hexa(v.rvb), round(v.lum * 100)) if v.connue else 'pas encore d\'ordre'),
                                                         ('il y a %.0f s' % (t - v.t_envoi)) if v.t_envoi > -1e8 else 'jamais'))
            p = self.pont
            R.append('pont Hue : ' + ('non relié' if not p else '%s (%s), %d ordres envoyés, %d acceptés, %d refusés, dernière réponse %s%s' % (
                self.r['hue'].get('nom', ''), self.r['hue'].get('modele', ''), p.envois, p.acceptes, p.refus,
                ('il y a %.0f s' % (time.time() - p.ok)) if p.ok else 'jamais', (' ; souci : ' + p.erreur) if p.erreur else '')))
            R.append('Tuya : %d appareil(s) dans les réglages, %d pilotable(s)' % (len(self.r['tuya']), len(self.ampoules)))
            for c in self.r['tuya'][:40]:
                if not c.get('ip') and c.get('genre') in tuya.LAMPES:
                    R.append('  %s : INTROUVABLE sur le réseau' % c['nom'])
            for a in list(self.ampoules.values())[:40]:
                R.append('  %s : %s, %s%s' % (self._nom(a.id), 'couleurs' if a.couleur else 'blancs', 'fondu' if a.fondu else 'pilotage simple',
                                             (' ; souci : ' + a.erreur) if a.erreur else ''))
            e = self.ecoute
            R.append('écoute : %s, %s %s' % (self.r['son'].get('source', 'pc'), e.etat if e else 'arrêt', (e.detail if e else '')[:120]))
            if self.r.souci:
                R.append('réglages : dernier enregistrement raté (%s)' % self.r.souci)
        return {'resume': R, 'journal': journal.lignes(120)}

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
        self.cherche_tuya = True
        self.change = True
        try:
            vus = tuya.cherche_reseau()
        finally:
            self.cherche_tuya = False
        anciens = {c['id']: c for c in self.r['tuya']}
        for d in L:
            v, a = vus.get(d['id']) or {}, anciens.get(d['id'], {})
            d['ip'] = v.get('ip') or a.get('ip', '')
            d['version'] = v.get('version') or a.get('version', '3.3')
            if 'direct' in a:
                d['direct'] = a['direct']
        self._tuya_garde(L)
        perdues = [d for d in L if d['genre'] in tuya.LAMPES and d['id'] not in vus and not self._repond_bien(d['id'])]
        if perdues:                            # les annonces ne passent pas : on frappe aux portes, sans faire attendre la page
            threading.Thread(target=self._tuya_porte, args=([dict(d) for d in perdues],), daemon=True).start()
        return {'cherche': bool(perdues), 'appareils': [{'nom': d['nom'], 'genre': tuya.LAMPES.get(d['genre'], ''), 'produit': d.get('produit', ''), 'ip': bool(d['ip'])} for d in L]}

    def _tuya_garde(self, L):
        self.r['tuya'] = L
        self._ouvre_tuya()
        self._relit_lampes()

    def _repond_bien(self, i):
        a = self.ampoules.get('tuya:' + i)
        return bool(a and a.d and not a.erreur)

    def _tuya_porte(self, perdues):
        if self.cherche_tuya:
            return
        self.cherche_tuya = True
        self.change = True
        try:
            pris = {c['ip'] for c in self.r['tuya'] if c.get('ip') and self._repond_bien(c['id'])}
            T = tuya.cherche_par_porte(perdues, pris)
            if T:
                self._tuya_garde([dict(c, **T.get(c['id'], {})) for c in self.r['tuya']])
        except Exception as e:
            journal.note('Tuya : recherche impossible (%s : %s)' % (type(e).__name__, e))
        finally:
            self.cherche_tuya = False
            self.change = True

    def _veille_tuya(self):
        """Une lampe choisie introuvable, ou muette (la box lui a donné une autre adresse) : on la recherche sans qu'on le demande."""
        attente = 180
        time.sleep(15)
        while self.vivant:
            choix = self.r['choix']
            P = [c for c in self.r['tuya'] if c.get('genre') in tuya.LAMPES and choix.get('tuya:' + c['id']) and
                 (not c.get('ip') or getattr(self.ampoules.get('tuya:' + c['id']), 'erreur', ''))]
            if P and not self.cherche_tuya:
                journal.note('Tuya : %d lampe(s) choisie(s) sans réponse, nouvelle recherche' % len(P))
                try:
                    self._tuya_pose([dict(c) for c in self.r['tuya']])
                except Exception as e:
                    journal.note('Tuya : recherche impossible (%s : %s)' % (type(e).__name__, e))
                attente = min(900, attente * 1.5)
            else:
                attente = 180
            for _ in range(int(attente if P else 20)):
                if not self.vivant:
                    return
                time.sleep(1)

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
