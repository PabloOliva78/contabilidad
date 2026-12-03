# Para el servidor de la aplicación de contabilidad (si está en marcha) y lo vuelve a arrancar en segundo plano.
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" | Where-Object { $_.CommandLine -match 'servidor\.js' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Start-Sleep -Seconds 1
Start-Process wscript.exe -ArgumentList ('"' + (Join-Path $aqui 'arrancar-servidor.vbs') + '"')
Start-Sleep -Seconds 2
try { $p = Invoke-RestMethod -Uri 'http://127.0.0.1:8787/api/ping' -TimeoutSec 5; Write-Host ('Servidor reiniciado y en marcha (carpeta ' + $p.carpeta + ').') } catch { Write-Host 'No he podido comprobar que arranque: abre iniciar-servidor.bat para ver el mensaje de error.' }
