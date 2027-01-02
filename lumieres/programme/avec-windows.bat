@echo off
rem Geogame, les lumieres : lancer le programme tout seul a l'ouverture de Windows (ou ne plus le lancer).
rem Double-clic pour l'ajouter, double-clic une deuxieme fois pour le retirer.
title GeoBoum perso, les lumieres
setlocal
set "CIBLE=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Geogame lumieres.bat"
if exist "%CIBLE%" (
  del "%CIBLE%"
  echo C'est retire : le programme des lumieres ne se lancera plus avec Windows.
) else (
  > "%CIBLE%" echo @start "GeoBoum perso, les lumieres" /min "%~dp0lancer.bat" --discret
  echo C'est ajoute : le programme des lumieres se lancera tout seul, fenetre reduite, a chaque ouverture de Windows.
  echo Pour le retirer : double-clic sur ce meme fichier.
)
pause
