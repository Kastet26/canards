"""Télécharge la partie image d'une mosaïque JWST (HTTP par plages) et la ramène sur la grille du filtre de référence. prend.py cible"""
import sys,subprocess,numpy as np,cv2,io,warnings
from astropy.io import fits
from astropy.wcs import WCS
warnings.filterwarnings('ignore')
B='https://stpubdata.s3.amazonaws.com/jwst/public'
C={'cliffs':('jw02731','o001','t017',['f335m','f444w','f470n','f200w','f187n','f090w']),
 'pil':('jw02739','o001','t001',['f335m','f444w','f470n','f200w','f187n','f090w']),
 'tar':('jw02729','o001','t001',['f335m','f444w','f470n','f200w','f187n','f090w']),
 'ori':('jw01256','o001','t001',['f335m','f360m','f277w','f212n','f187n','f140m'])}
def tete(u,fin=400000):
    b=subprocess.run(['curl','-s','-r',f'0-{fin}',u],capture_output=True).stdout
    p=0;H=[]
    while len(H)<2:
        h=fits.Header.fromstring(b[p:p+2880*60],sep='') if 0 else None
        q=p
        while True:
            bl=b[q:q+2880]
            if len(bl)<2880: raise SystemExit('tete trop longue')
            q+=2880
            if any(bl[k:k+80].rstrip()==b'END' for k in range(0,2880,80)): break
        H.append((fits.Header.fromstring(b[p:q].decode('ascii','replace')),q))
        p=q                      # la première extension n'a pas de données
    return H[1]
def lis(nom,f):
    pr,o,t,_=C[nom];pu=f'f444w-{f}' if f in('f470n',) else f'clear-{f}'
    u=f'{B}/{pr}/L3/t/{o}/{pr}-{o}_{t}_nircam_{pu}_i2d.fits'
    h,d=tete(u);nx,ny=h['NAXIS1'],h['NAXIS2'];n=nx*ny*4
    P=subprocess.Popen(['curl','-s','--retry','3','-r',f'{d}-{d+n-1}',u],stdout=subprocess.PIPE,bufsize=1<<22)
    a=np.empty((ny,nx),np.float32);lig=0;bloc=256
    while lig<ny:
        k=min(bloc,ny-lig);b=P.stdout.read(k*nx*4)
        if len(b)<k*nx*4: raise SystemExit(f'coupe {f} {lig}/{ny}')
        a[lig:lig+k]=np.frombuffer(b,'>f4').reshape(k,nx);lig+=k
    return a,WCS(h)
nom=sys.argv[1];L=C[nom][3];ref=None
for f in L:
    a,w=lis(nom,f);ny,nx=a.shape
    if ref is None: ref=(w,nx,ny);r=a
    else:
        X,Y=ref[1],ref[2];g=2 if nx>1.5*X else 1
        if g==2:
            ny2,nx2=ny//2*2,nx//2*2;a=a[:ny2,:nx2];a=np.nanmean(np.stack([a[0::2,0::2],a[1::2,0::2],a[0::2,1::2],a[1::2,1::2]]),0)
        P=np.array([[X*.15,Y*.15],[X*.85,Y*.15],[X*.15,Y*.85],[X*.85,Y*.85]],float);ra,de=ref[0].wcs_pix2world(P[:,0],P[:,1],0);x,y=w.wcs_world2pix(ra,de,0)
        if g==2: x=(x-.5)/2;y=(y-.5)/2
        M,_=cv2.estimateAffine2D(np.stack([x,y],1).astype(np.float32),P.astype(np.float32))
        r=cv2.warpAffine(a,M,(X,Y),flags=cv2.INTER_LINEAR,borderValue=float('nan'))
    np.save(f'{nom}_{f}.npy',r.astype(np.float32));print(nom,f,a.shape,np.nanpercentile(r[::7,::7],[1,50,99,99.9]).round(2),flush=True)
