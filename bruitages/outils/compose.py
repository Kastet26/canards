"""Aperçu : pose les calques sur le décor. python compose.py dossier sortie.jpg calque1 calque2…"""
import sys,json;from PIL import Image
d=sys.argv[1];J=json.load(open(d+'/calques.json'));f=Image.open(d+'/fond.png').convert('RGBA');e=f.width/1920
for n in sys.argv[3:]:
    c=Image.open(d+'/'+n+'.png').convert('RGBA');x,y,l,h=J['calques'][n];f.alpha_composite(c,(round(x*e),round(y*e)))
f.convert('RGB').save(sys.argv[2],quality=90)
