#!/bin/sh
# Recalcule toutes les images de « La disparue du lac » (environ 25 minutes sur 4 cœurs), puis les tire en WebP dans lac/img/.
cd "$(dirname "$0")"
python3 tex.py
python3 lac.py nuit 2400 56
python3 lac.py vide 2400 48
for s in "solene" "ponton" "affiche" "futs 0" "futs 1" "futs 2" "futs 3" "barque" "salle" "bidon"; do python3 photos.py $s 1100 56 2>&1 | grep -E "fini|Error|Traceback"; done
for s in "objet yann" "objet mado" "objet gerard" "objet bruno"; do python3 photos.py $s 760 56 2>&1 | grep -E "fini|Error|Traceback"; done
python3 tirage.py
