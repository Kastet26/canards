"""Convertit les trois éclairages de machine.py en WebP dans mensonge/img/."""
import os,sys;from PIL import Image
ICI=os.path.dirname(os.path.abspath(__file__));SRC=sys.argv[1] if len(sys.argv)>1 else ICI
for m in('normal','rouge','vert'):Image.open(f'{SRC}/machine_{m}.png').convert('RGB').save(f'{ICI}/../img/machine-{m}.webp',quality=84 if m=='normal' else 82,method=6)
