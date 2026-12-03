@echo off
rem Reinicia el servidor (util despues de actualizar la aplicacion).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0reiniciar-servidor.ps1"
pause
