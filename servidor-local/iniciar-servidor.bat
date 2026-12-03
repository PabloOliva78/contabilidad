@echo off
rem Arranca el servidor local de la aplicaci?n de contabilidad (guarda en la carpeta indicada en ruta.txt)
title Servidor local - Contabilidad
cd /d "%~dp0"
node servidor.js
pause
