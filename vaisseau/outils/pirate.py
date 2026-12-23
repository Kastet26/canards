"""Le vaisseau des pirates, vu de dessus (Blender, Cycles) : coque noire, pinces à l'avant, ailes en lames, tête de mort peinte sur le dos.
  python3 pirate.py [essai]     -> ../img/pirate.webp"""
import sys, os, math, random
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI)
from kit import *
from vaisseau import webp

ESSAI = 'essai' in sys.argv
s = vide(); R = random.Random(4)
noirP = peinture('noirP', (.055, .055, .065), rug=.42, metal=.45, panneaux=1.3, usure=.7)
fer = peinture('fer', (.16, .16, .18), rug=.45, metal=.5, panneaux=1.6)
sang = peinture('sang', (.42, .03, .02), rug=.5, panneaux=1.5, usure=1.1)
os_ = peinture('os', (.72, .7, .62), rug=.6, panneaux=6, usure=.5)
acier = metal('acier', (.4, .41, .44), rug=.35); noir = metal('noir', (.03, .03, .035), rug=.5, met=.75)
rouge = lumiere('rouge', (1, .12, .04), 9, 'B'); braise = lumiere('braise', (1, .32, .06), 14, 'B')

ST = [(8.4, .3, .3), (7.2, .85, .55), (4.2, 1.6, .85), (.5, 2.1, 1.0), (-3.2, 2.35, 1.0), (-6.2, 1.9, .9), (-7.6, 1.35, .8)]
coque('coque', ST, noirP, .06); coque('eperon', [(9.3, .06, .1), (8.4, .3, .3)], acier, .02)
for sx in (-1, 1):
    # pinces à l'avant, ailes en lames, canons de bout d'aile
    prisme('pince', [(sx * .9, 2.2), (sx * 2.9, 3.2), (sx * 2.75, 8.6), (sx * 2.35, 9.1), (sx * 1.75, 5.2)], .05, .5, sang, .05)
    prisme('pince_b', [(sx * 2.45, 5.5), (sx * 2.75, 5.5), (sx * 2.62, 8.7), (sx * 2.4, 8.9)], .5, .56, fer, .01)
    prisme('aile', [(sx * 1.9, .8), (sx * 5.7, -3.2), (sx * 5.9, -6.4), (sx * 4.7, -4.6), (sx * 2.2, -5.0)], .15, .46, noirP, .05)
    prisme('aile_b', [(sx * 2.6, -.3), (sx * 5.3, -3.2), (sx * 5.35, -3.7), (sx * 2.6, -.9)], .46, .5, sang, .01)
    cyl('canon', .24, 3.4, (sx * 5.45, -1.9, .45), noir, 'Y', n=24, biseau=.02); cyl('bouche', .3, .5, (sx * 5.45, -.1, .45), acier, 'Y', n=24, biseau=.02)
    cyl('moteur', .8, 2.2, (sx * 2.6, -7.0, .3), fer, 'Y', n=40, biseau=.03); cyl('tuyere', .92, .8, (sx * 2.6, -8.4, .3), noir, 'Y', r2=.62, n=40, biseau=.02)
    for k in range(5): boite('ouie', (.9, .1, .05), (sx * 2.6, -6.2 - k * .24, 1.08), braise, .01)
    for k in range(4): prisme('pique', [(sx * (2.3 + k * .12), 1.6 - k * 1.45), (sx * (3.5 + k * .18), 1.2 - k * 1.45), (sx * (2.3 + k * .12), 1.0 - k * 1.45)], .3, .42, acier, .02)
cyl('tuyere', 1.05, 1.1, (0, -8.2, .2), noir, 'Y', r2=.6, n=40, biseau=.02)
# passerelle basse, à fentes rouges
tronc('pont', (1.9, 2.4), (1.1, 1.3), .6, 1.5, (0, 3.6, 0), fer, .04, (0, -.2))
for k in range(3): boite('fente', (.95 - k * .15, .1, .03), (0, 4.6 - k * .27, .74 + k * .26), rouge, .004, (.9, 0, 0))
boite('toit', (.7, .6, .06), (0, 3.4, 1.53), noirP, .015)
# tête de mort peinte sur le dos
z = 1.01
cyl('crane', .78, .03, (0, -1.6, z), os_, 'Z', n=40, biseau=0); boite('machoire', (.78, .6, .03), (0, -2.3, z), os_, .0)
for sx in (-1, 1): cyl('oeil', .23, .034, (sx * .32, -1.55, z + .004), noirP, 'Z', n=24, biseau=0)
prisme('nez', [(-.1, -2.0), (.1, -2.0), (0, -1.78)], z + .01, z + .02, noirP, 0)
for k in range(4): boite('dent', (.03, .3, .032), (-.24 + k * .16, -2.45, z + .002), noirP, 0)
for a in (.62, -.62):
    boite('tibia', (.2, 3.5, .02), (0, -1.9, z - .006), os_, 0, (0, 0, a))
    for sy in (-1, 1):
        for d in (-.12, .12): cyl('bout', .16, .02, (-math.sin(a) * sy * 1.75 + math.cos(a) * d, -1.9 + math.cos(a) * sy * 1.75 + math.sin(a) * d, z - .006), os_, 'Z', n=16, biseau=0)
semis('p', [(-1.2, 1.2, -6.4, -3.7, 1.0, 34), (-1.0, 1.0, .2, 2.2, 1.0, 22), (-.5, .5, 5.2, 6.6, .74, 8)], [fer, noir, sang], 9)
for x, y in ((-1.0, 1.0), (1.0, 1.0), (0, -5.6)):
    cyl('t_pied', .36, .14, (x, y, 1.07), noir, 'Z', biseau=.02); boule('t_dome', .28, (x, y, 1.14), fer, (1, 1, .72))
    for d in (-.1, .1): cyl('t_canon', .04, .8, (x + d, y + .5, 1.2), noir, 'Y', n=10, biseau=0)
for x, y, h in ((.5, 2.9, 1.3), (-.6, 5.0, .9), (.3, -3.0, 1.1)): cyl('mat', .018, h, (x, y, 1.0 + h / 2), acier, 'Z', n=8, biseau=0)

camera(12.6, 18.9, (0, 0)); soleil(4.6, 128, 40); monde(.14); allume(['B'])
os.makedirs('/tmp/vaisseau', exist_ok=True)
rendu('/tmp/vaisseau/pirate.png', 320 if ESSAI else 640, 480 if ESSAI else 960, 40 if ESSAI else 140)
webp('/tmp/vaisseau/pirate.png', os.path.join(ICI, '..', 'img', 'pirate.webp'), 90)
