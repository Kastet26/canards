"""Les photos des verres de la liste des boissons : le même studio que le bar (bar/outils/verres.py), avec les verres de cocktails.py, à côté.
   python verres.py <dossier des textures> <dossier de sortie> [taille] [échantillons] [clé clé …]      (textures : bar/outils/textures.py)"""
import os
ICI=os.path.dirname(os.path.abspath(__file__));SRC=os.path.join(ICI,'..','..','bar','outils','verres.py')
exec(compile(open(SRC,encoding='utf8').read(),SRC,'exec'),{'__name__':'__main__','__file__':os.path.join(ICI,'verres.py')})
