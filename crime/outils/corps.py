"""La silhouette à la craie : des membres épais dessinés puis leur contour, en mètres (tête en haut, bassin à l'origine)."""
import cv2,numpy as np,json,math
K=400;S=900;im=np.zeros((S,S),np.uint8);P=lambda x,y:(int(S/2+x*K),int(S/2-y*K))
def membre(pts,l):
    for (a,la),(b,lb) in zip(zip(pts,l),zip(pts[1:],l[1:])):
        n=24
        for i in range(n+1):
            t=i/n;cv2.circle(im,P(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),int((la+(lb-la)*t)/2*K),255,-1)
cv2.ellipse(im,P(0,.80),(int(.1*K),int(.125*K)),0,0,360,255,-1)
membre([(0,.70),(0,.62)],[.11,.13])
cv2.fillPoly(im,[np.array([P(-.2,.6),P(.2,.6),P(.17,.3),P(.18,.02),P(-.18,.02),P(-.17,.3)])],255);membre([(-.15,.58),(.15,.58)],[.12,.12]);membre([(-.1,.03),(.1,.03)],[.17,.17])
membre([(.19,.57),(.45,.66),(.5,.96)],[.11,.095,.08]);membre([(.5,.98),(.5,1.05)],[.1,.085])
membre([(-.19,.57),(-.43,.36),(-.63,.12)],[.11,.095,.08]);membre([(-.65,.1),(-.7,.05)],[.1,.085])
membre([(.1,.03),(.16,-.42),(.14,-.84)],[.17,.13,.1]);membre([(.14,-.86),(.25,-.96)],[.1,.08])
membre([(-.1,.03),(-.4,-.3),(-.28,-.74)],[.17,.13,.1]);membre([(-.28,-.76),(-.41,-.83)],[.1,.08])
im=cv2.GaussianBlur(im,(0,0),7);_,im=cv2.threshold(im,128,255,cv2.THRESH_BINARY)
c=max(cv2.findContours(im,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0,:];n=len(c);pas=max(1,n//110)
pts=[((x-S/2)/K,(S/2-y)/K) for x,y in c[::pas]];json.dump([[round(x,3),round(y,3)] for x,y in pts],open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/corps.json','w'));print(len(pts));
