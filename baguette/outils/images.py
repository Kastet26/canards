"""Les rendus des baguettes, allégés pour le téléphone : python3 baguette/outils/images.py <dossier des rendus>"""
import sys,os
from PIL import Image
ICI=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../img')
for q in range(4):
    im=Image.open('%s/baguette%d.png'%(sys.argv[1],q)).convert('RGBA');im.save('%s/baguette%d.webp'%(ICI,q),quality=84,alpha_quality=90,method=6);print(q,im.size,im.getbbox(),os.path.getsize('%s/baguette%d.webp'%(ICI,q))//1024,'Ko')
