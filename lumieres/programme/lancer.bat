@echo off
rem Geogame, les lumieres : double-clic pour lancer.
rem La premiere fois, ce fichier installe Python si besoin, puis les bibliotheques du programme.
title GeoBoum perso, les lumieres
cd /d "%~dp0"
setlocal

if not exist "lumieres.py" (
  echo Ce fichier doit rester dans son dossier, avec lumieres.py.
  echo Si tu l'as ouvert depuis le fichier .zip : fais d'abord un clic droit sur le .zip, "Extraire tout".
  pause
  exit /b 1
)

rem --- 1. trouver Python 3.10 ou plus recent
set "PYEXE="
set "PYARG="
py -3 -c "import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)" >nul 2>nul
if not errorlevel 1 (
  set "PYEXE=py"
  set "PYARG=-3"
)
if not defined PYEXE (
  python -c "import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)" >nul 2>nul
  if not errorlevel 1 set "PYEXE=python"
)
if not defined PYEXE if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set "PYEXE=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
if not defined PYEXE (
  echo Python n'est pas encore installe sur ce PC. Installation en cours, patiente...
  winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
  if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set "PYEXE=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
)
if not defined PYEXE if exist "%ProgramFiles%\Python312\python.exe" set "PYEXE=%ProgramFiles%\Python312\python.exe"
if not defined PYEXE (
  echo.
  echo Python n'a pas pu etre installe tout seul.
  echo Installe-le depuis https://www.python.org/downloads/ en cochant "Add python.exe to PATH",
  echo puis relance ce fichier.
  pause
  exit /b 1
)

rem --- 2. la premiere fois : un dossier "env" avec les bibliotheques du programme
if not exist "env\Scripts\python.exe" (
  echo Preparation, une seule fois. Compte 2 a 5 minutes, il faut Internet...
  "%PYEXE%" %PYARG% -m venv env
  if errorlevel 1 goto erreur
)
if not exist "env\pret.txt" (
  "env\Scripts\python.exe" -m pip install --disable-pip-version-check -q -r requirements.txt
  if errorlevel 1 goto erreur
  echo ok> "env\pret.txt"
)

rem --- 3. lancer : le programme ouvre la page des lumieres dans le navigateur
"env\Scripts\python.exe" lumieres.py %*
if errorlevel 1 goto erreur
exit /b 0

:erreur
echo.
echo Le programme s'est arrete sur une erreur.
echo Prends cette fenetre en photo et envoie-la a Claude.
pause
exit /b 1
