@echo off
reg delete "HKCU\Software\Classes\contabilidad-servidor" /f >nul 2>&1
echo Quitado: la aplicacion ya no arrancara el servidor por si sola.
pause
