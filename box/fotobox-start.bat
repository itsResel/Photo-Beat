@echo off
REM ============================================================
REM  Photo Beat – Autostart für die Fotobox
REM  Startet Upload (beobachten), Druck-Warteschlange (drucken), das Gästebuch auf dem
REM  hinteren Bildschirm und das Box-Menü. Läuft auch ohne Internet.
REM  Stürzt eins davon ab, startet es nach 10 Sekunden von selbst neu.
REM
REM  Einrichten (einmalig):
REM   1. Diese Datei in den Ordner mit galerie.py und .env legen.
REM   2. Windows-Taste + R, "shell:startup" eingeben, Enter.
REM   3. Rechtsklick auf diese Datei > Verknüpfung erstellen,
REM      die Verknüpfung in den geöffneten Autostart-Ordner ziehen.
REM ============================================================
cd /d "%~dp0"
title Photo Beat Start

REM Position des hinteren Bildschirms (Gästebuch). Steht er in Windows rechts neben
REM dem Hauptbildschirm mit 1920 Pixel Breite, passt 1920,0. Links daneben: -1920,0
set GB_POS=1920,0

echo Warte bis zu 60 Sekunden auf Internet ...
set /a versuche=0
:warte
ping -n 1 -w 2000 1.1.1.1 >nul 2>&1
if not errorlevel 1 goto online
set /a versuche+=1
if %versuche% geq 12 goto offline
timeout /t 5 /nobreak >nul
goto warte
:offline
echo Kein Internet - die Box laeuft trotzdem. Fotos und Gruesse werden spaeter hochgeladen.
goto weiter
:online
echo Internet da.
:weiter

start "Photo Beat Upload" /min cmd /c "for /l %%i in () do (python galerie.py beobachten & echo Neustart in 10 Sekunden ... & timeout /t 10 /nobreak >nul)"
start "Photo Beat Drucken" /min cmd /c "for /l %%i in () do (python galerie.py drucken & echo Neustart in 10 Sekunden ... & timeout /t 10 /nobreak >nul)"
start "Photo Beat Gaestebuch" /min cmd /c "for /l %%i in () do (python galerie.py gaestebuch & echo Neustart in 10 Sekunden ... & timeout /t 10 /nobreak >nul)"
timeout /t 4 /nobreak >nul
start "" msedge --kiosk http://localhost:8765 --edge-kiosk-type=fullscreen --no-first-run --window-position=%GB_POS% --user-data-dir="%LOCALAPPDATA%\PhotoBeatGaestebuch"
start "Photo Beat Menue" /min cmd /c "for /l %%i in () do (pythonw boxmenue.py & timeout /t 5 /nobreak >nul)"
exit
