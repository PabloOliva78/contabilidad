@echo off
rem Crea o cambia un usuario del servidor (pide la contrasena). Roles: admin, contable, consulta
cd /d "%~dp0"
set /p NOMBRE=Nombre del usuario: 
set /p ROL=Rol (admin, contable o consulta): 
node servidor.js usuario %NOMBRE% %ROL%
pause
