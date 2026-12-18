$c = [System.Net.Sockets.TcpClient]::new()
$t = $c.ConnectAsync('127.0.0.1', 19003)
if ($t.Wait(3000)) { 'dotnet->node OK' } else { 'dotnet->node TIMEOUT' }
$c.Close()
