import sys, cv2, numpy as np
sys.path.insert(0, '/home/user/canards/tableau/outils')
from rig import *
im = cv2.imread(sys.argv[1])
for nom, x0, y0, x1, y1 in (('g',1170,590,1360,710),('d',1400,580,1590,700)):
    f = 8
    c = cv2.resize(im[y0:y1, x0:x1], None, fx=f, fy=f, interpolation=cv2.INTER_CUBIC)
    e = YEUX[nom]
    for cle, col in (('haut',(0,255,0)),('bas',(0,255,255)),('pli',(255,128,0))):
        fn = courbe(e[cle]); xs = np.arange(e[cle][0][0], e[cle][-1][0]+0.01, 0.25)
        pts = np.stack([(xs-x0+0.5)*f, (fn(xs)-y0+0.5)*f],1).astype(np.int32)
        cv2.polylines(c, [pts], False, col, 1)
    cx, cy, r = e['iris']
    cv2.circle(c, (int((cx-x0+0.5)*f), int((cy-y0+0.5)*f)), int(r*f), (255,0,255), 1)
    cv2.imwrite('/home/user/atelier/rig-%s.jpg' % nom, c)
