@echo off
rem Permite que la aplicacion arranque sola el servidor cuando eliges "Otro servidor - mi equipo".
rem Solo escribe en el registro del usuario actual (HKCU): no necesita permisos de administrador.
rem La primera vez, el navegador preguntara si permite abrir "wscript": marca "Permitir siempre".
set "VBS=%~dp0arrancar-servidor.vbs"
reg add "HKCU\Software\Classes\contabilidad-servidor" /ve /d "URL:Servidor de contabilidad" /f >nul
reg add "HKCU\Software\Classes\contabilidad-servidor" /v "URL Protocol" /d "" /f >nul
reg add "HKCU\Software\Classes\contabilidad-servidor\shell\open\command" /ve /d "wscript.exe \"%VBS%\"" /f >nul
echo Hecho. Ahora la aplicacion puede arrancar el servidor por si sola.
echo Para quitarlo, ejecuta quitar-arranque.bat
pause
