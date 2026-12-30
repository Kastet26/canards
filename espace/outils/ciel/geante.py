"""Une planète gazeuse : vraie simulation de l'écoulement (vorticité, courants en bandes) qui étire un traceur. -> out/geante.webp (traceur, détail, relief) et out/geante_v.png (vitesses)"""
import numpy as np,cv2,time,scipy.fft as ft
from PIL import Image
t0=time.time();rg=np.random.default_rng(7);NX,NY=512,256;Lx,Ly=2*np.pi,np.pi
x=np.arange(NX)*Lx/NX;y=(np.arange(NY)+.5)*Ly/NY-Ly/2;kx=ft.rfftfreq(NX,1/NX)[None,:]*1.;ky=ft.fftfreq(NY,1/NY)[:,None]*2.;k2=kx**2+ky**2;ik=np.where(k2>0,-1/np.maximum(k2,1e-9),0)
f=lambda a:ft.rfft2(a,workers=2);g=lambda a:ft.irfft2(a,s=(NY,NX),workers=2)
U=(.55*np.cos(2*y*1)+.75*np.cos(12*y+.6)+.55*np.cos(18*y+2.1)+.35*np.cos(26*y+.4))*np.cos(y)**.5;U=1.25*(U-U.mean());Uy=np.gradient(U,y);Zy=-np.gradient(Uy,y)
U2,Zy2=U[:,None],Zy[:,None]
bruit=lambda a,b:g(f(rg.standard_normal((NY,NX)))*np.exp(-((np.sqrt(k2)-a)/b)**2))
ze=bruit(26,8);ze*=2.6/ze.std()
def tache(x0,y0,r,a): 
    d=((x[None]-x0+np.pi)%(2*np.pi)-np.pi);return a*np.exp(-((d/1.7)**2+(y[:,None]-y0)**2)/r**2)
ze+=tache(2.3,.38,.12,19)+tache(4.6,-.62,.05,-15)+tache(5.1,-.62,.045,-15)+tache(4.1,-.63,.04,-15)+tache(.7,.62,.04,14)
z=f(ze);cut=(kx<NX/3)&(np.abs(ky)<NY/3*2*1.);nu=np.exp(-(k2/(k2.max()*.32))**4*.9);dt=.002;fr=np.exp(-dt*9*np.exp(-(np.sqrt(k2)/11)**2))
# le traceur
TX,TY=2048,1024;yt=(np.arange(TY)+.5)*Ly/TY-Ly/2
base=np.interp(yt,y,cv2.GaussianBlur((np.cumsum(U)/np.abs(np.cumsum(U)).max()).reshape(-1,1).astype(np.float64),(1,0) if 0 else (1,5),1).ravel());rs=np.random.default_rng(3);fin=np.convolve(rs.standard_normal(TY+80),np.hanning(41)/20,'same')[40:-40];fin2=np.convolve(rs.standard_normal(TY+80),np.hanning(9)/4,'same')[40:-40]
base=base/np.abs(base).max()*1.1+.35*fin/np.abs(fin).max()+.16*fin2/np.abs(fin2).max();base=base.astype(np.float32)[:,None]
T=np.repeat(base,TX,1).astype(np.float32);D=cv2.resize(bruit(60,30).astype(np.float32),(TX,TY),interpolation=cv2.INTER_CUBIC);D/=D.std();T0=T.copy()
GX,GY=np.meshgrid(np.arange(TX,dtype=np.float32),np.arange(TY,dtype=np.float32));PAD=24;ol=None;K3=np.ones((3,3),np.uint8);N=3900
for i in range(N):
    ps=z*ik;u=g(-1j*ky*ps);v=g(1j*kx*ps);zx=g(1j*kx*z);zy=g(1j*ky*z);n=-((U2+u)*zx+v*(zy+Zy2+1.5*np.cos(y)[:,None]))
    if i%4==0: F=bruit(34,8);F*=2.2/F.std()
    nh=f(n+F*.55-.12*g(z))*cut;z=(z+dt*(1.5*nh-.5*(ol if ol is not None else nh)))*nu*fr;ol=nh
    if i%5==4:
        ut=cv2.resize((U2+u).astype(np.float32),(TX,TY),interpolation=cv2.INTER_LINEAR)*(5*dt*TX/Lx);vt=cv2.resize(v.astype(np.float32),(TX,TY),interpolation=cv2.INTER_LINEAR)*(5*dt*TY/Ly)
        mx=GX-ut+PAD;my=np.clip(GY-vt,0,TY-1);adv=lambda a:cv2.remap(cv2.copyMakeBorder(a,0,0,PAD,PAD,cv2.BORDER_WRAP),mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        m0,m1=adv(cv2.erode(T,K3)),adv(cv2.dilate(T,K3));T=np.clip(adv(T),np.minimum(m0,m1),np.maximum(m0,m1))
        if i<N-300: T+=(T0-T)*.006

    if i%600==0: print(i,round(float(np.abs(u).max()),2),round(float(u.std()),2),round(float(U.std()),2),round(time.time()-t0),flush=True)
print(T.min(),T.max(),D.std(),time.time()-t0)
np.savez_compressed('geante_brut.npz',T=T,z=g(z).astype(np.float32),u=(U2+u).astype(np.float32),v=v.astype(np.float32))
