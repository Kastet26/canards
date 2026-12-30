"""La Terre, première étape : les canaux du satellite (GOES-19, disque entier, fichier ABI-L2-MCMIPF renommé goes.nc) deviennent une image en couleurs -> goes_rgb.npz"""
import h5py,numpy as np,cv2
f=h5py.File('goes.nc','r')
def b(n):
    d=f[n];a=d[:].astype(np.float32);m=d[:]==d.attrs['_FillValue'];a=a*d.attrs['scale_factor']+d.attrs['add_offset'];a[m]=0;return a
B,R,V=b('CMI_C01'),b('CMI_C02'),b('CMI_C03');x=f['x'][:]*f['x'].attrs['scale_factor']+f['x'].attrs['add_offset'];y=f['y'][:]*f['y'].attrs['scale_factor']+f['y'].attrs['add_offset']
np.savez('goes_rgb.npz',R=R,B=B,V=V,x=x,y=y,lon=f['goes_imager_projection'].attrs['longitude_of_projection_origin'])
G=.45*R+.10*V+.45*B;im=np.clip(np.stack([B,G,R],-1),0,1)**(1/2.2);cv2.imwrite('goes.jpg',(cv2.resize(im,(1400,1400),interpolation=cv2.INTER_AREA)*255).astype(np.uint8));print(R.shape,x[[0,-1]],y[[0,-1]])
