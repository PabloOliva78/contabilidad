@echo off
rem Hace que el servidor se arranque solo al iniciar sesi?n en Windows (en segundo plano, sin ventana)
set "INICIO=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
> "%INICIO%\servidor-contabilidad.vbs" echo CreateObject("WScript.Shell").Run "cmd /c cd /d ""%~dp0"" && node servidor.js", 0, False
echo Hecho: el servidor se iniciara solo la proxima vez que inicies sesion.
echo Para quitarlo, borra "%INICIO%\servidor-contabilidad.vbs"
pause
