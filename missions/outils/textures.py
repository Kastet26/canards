import numpy as np
from PIL import Image, ImageFilter
rng=np.random.default_rng(7);N=512
def flou(a,r):
    k=np.fft.fftfreq(N);kx,ky=np.meshgrid(k,k);return np.real(np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*(np.pi*r)**2*(kx**2+ky**2))))
def nb(r):
    a=flou(rng.normal(size=(N,N)),r);return (a-a.mean())/a.std()
def fibres(n,lmin,lmax,force):
    c=np.zeros((N,N))
    for _ in range(n):
        x,y=rng.random(2)*N;t=rng.random()*np.pi;co=(rng.random()-.5)*.05;L=int(rng.uniform(lmin,lmax));v=rng.choice([-1,1])*rng.uniform(.4,1)
        for _ in range(L):
            c[int(y)%N,int(x)%N]+=v;x+=np.cos(t);y+=np.sin(t);t+=co
    return flou(c,.55)*force
def tex(base,fond,grain,fib,q,nom):
    l=nb(26)*fond+nb(5)*fond*.45+nb(.6)*grain+fib
    im=np.clip(np.array(base)[None,None,:]+l[...,None]*np.array([1,.94,.82]),0,255).astype('uint8')
    Image.fromarray(im).save('missions/'+nom,quality=q,method=6)
tex((211,174,118),3.2,4.2,fibres(1500,8,46,26),62,'kraft.webp')
tex((247,240,225),1.0,1.7,fibres(420,6,26,9),58,'papier.webp')
