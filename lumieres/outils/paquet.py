"""Refait lumieres/geogame-lumieres.zip, le fichier que la page des lumières propose de télécharger.
À relancer après toute retouche du programme :   python lumieres/outils/paquet.py"""
import os
import zipfile

ICI = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ICI, '..', 'programme')
ZIP = os.path.join(ICI, '..', 'geogame-lumieres.zip')
FICHIERS = ['lancer.bat', 'avec-windows.bat', 'LISEZ-MOI.txt', 'requirements.txt', 'lumieres.py'] + \
    sorted('geolum/' + f for f in os.listdir(os.path.join(SRC, 'geolum')) if f.endswith('.py'))
WINDOWS = ('.bat', '.txt')          # fins de ligne de Windows, et pour le LISEZ-MOI un encodage que le Bloc-notes lit toujours

if __name__ == '__main__':
    with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in FICHIERS:
            b = open(os.path.join(SRC, f), 'rb').read()
            if f.endswith(WINDOWS):
                b = b.replace(b'\r\n', b'\n').replace(b'\n', b'\r\n')
            if f == 'LISEZ-MOI.txt':
                b = b'\xef\xbb\xbf' + b
            if f.endswith('.bat'):
                b.decode('ascii')       # un accent dans un .bat s'affiche de travers dans la fenêtre noire
            i = zipfile.ZipInfo('geogame-lumieres/' + f, (2026, 12, 27, 12, 0, 0))     # date fixe : même contenu, même fichier
            i.compress_type = zipfile.ZIP_DEFLATED
            i.external_attr = 0o644 << 16
            z.writestr(i, b)
    print('%s : %d fichiers, %d Ko' % (os.path.basename(ZIP), len(FICHIERS), os.path.getsize(ZIP) // 1024 + 1))
