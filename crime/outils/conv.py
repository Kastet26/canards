"""Convertit les rendus en WebP dans crime/img/ : conv.py (après piece.py et suspects.py)."""
import os;from PIL import Image
ICI=os.path.dirname(os.path.abspath(__file__));IMG=os.path.join(ICI,'..','img')
Image.open(ICI+'/piece.png').convert('RGB').save(IMG+'/piece.webp',quality=80,method=6)
for q in 'bruno clarisse igor jade octave solange'.split():
    Image.open(ICI+'/p_'+q+'.png').convert('RGB').resize((480,576),Image.LANCZOS).save(IMG+'/p_'+q+'.webp',quality=82,method=6)
