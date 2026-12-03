' Arranca el servidor de la aplicacion de contabilidad en segundo plano (sin ventana).
' Si ya estaba en marcha, el segundo intento termina solo sin hacer nada.
Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = Left(WScript.ScriptFullName, InStrRev(WScript.ScriptFullName, "\"))
sh.Run "cmd /c node servidor.js", 0, False
