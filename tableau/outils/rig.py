# Le tableau vivant : repères du visage, relevés à la main sur l'original
# (Bronzino, « Portrait d'un jeune homme », The Met, 29.100.16, domaine public).
# Toutes les coordonnées sont en pixels de l'image d'origine (2936 x 3722).
import numpy as np
from scipy.interpolate import PchipInterpolator

SRC = (2936, 3722)
TETE = (1000, 150, 1900, 1350)      # zone de la tête, recomposée à chaque image
ECH_TETE = 0.8                      # 720 x 960
ECH_TOILE = 0.55                    # 1615 x 2047

YEUX = {
 'g': dict(   # à gauche de l'image (son œil droit)
   haut=[(1209,652.5),(1220,646.5),(1230,642.5),(1240,638.5),(1250,636),(1260,634.5),(1270,634),(1280,635.5),(1290,638.5),(1300,643.5),(1310,650)],
   bas =[(1209,652.5),(1220,655.5),(1230,659.5),(1240,663.5),(1250,667),(1260,669),(1270,667.5),(1280,664),(1290,660),(1300,655.5),(1310,650)],
   pli =[(1195,650),(1210,636),(1225,625),(1240,617.5),(1255,613.5),(1270,612.5),(1285,614.5),(1300,620),(1315,629),(1325,640)],
   iris=(1264,649,24.5), reflet=(1248.5,642.5), nez=+1),
 'd': dict(   # à droite de l'image (son œil gauche, celui qui part de côté)
   haut=[(1436,648.5),(1450,640),(1460,636),(1470,633),(1480,631.5),(1490,630.5),(1500,630),(1510,630),(1520,631.5),(1530,634.5),(1540,639.5),(1547,644.5)],
   bas =[(1436,648.5),(1450,653),(1460,657),(1470,660.5),(1480,662.5),(1490,664),(1500,665),(1510,665),(1520,662.5),(1530,658),(1540,651),(1547,644.5)],
   pli =[(1425,642),(1440,626),(1455,615),(1470,609),(1485,606.5),(1500,606),(1515,607.5),(1530,611.5),(1545,619),(1558,630)],
   iris=(1515,645.5,24.5), reflet=(1495.5,638.5), nez=-1),
}

def courbe(pts):
    p = np.array(pts, float)
    return PchipInterpolator(p[:,0], p[:,1], extrapolate=True)

# Zone de travail de chaque œil (pixels d'origine) : x0, y0, x1, y1
PATCH = {'g': (1176, 584, 1344, 704), 'd': (1404, 578, 1580, 698)}
# Ouvertures calculées : -0.6 = yeux écarquillés, 0 = le tableau d'origine, 1 = fermé
OUVERTURES = [-0.6, -0.3, 0.0, 0.2, 0.4, 0.6, 0.8, 1.0]
