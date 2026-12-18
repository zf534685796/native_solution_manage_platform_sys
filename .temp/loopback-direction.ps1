$ErrorActionPreference = 'Continue'
# A: .NET listener <- node client
$dotnetJob = Start-Job -ScriptBlock {
  $l = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 19001)
  $l.Start()
  Start-Sleep -Seconds 6
  $l.Stop()
}
Start-Sleep -Seconds 2
node -e "const net=require('net');const c=net.connect(19001,'127.0.0.1',()=>{console.log('A node->dotnet OK');c.end();process.exit(0)});c.on('error',e=>{console.log('A node->dotnet ERR',e.code);process.exit(0)});setTimeout(()=>{console.log('A timeout');process.exit(0)},4000)"
Wait-Job $dotnetJob | Out-Null
Remove-Job $dotnetJob
# B: node listener <- .NET client
$nodeJob = Start-Process -FilePath node -ArgumentList @('-e', 'const net=require("net");net.createServer(s=>s.end()).listen(19002,"127.0.0.1",()=>console.log("node listening"))' ) -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 2
try {
  $c = [System.Net.Sockets.TcpClient]::new()
  $t = $c.ConnectAsync('127.0.0.1', 19002)
  if ($t.Wait(3000)) { 'B dotnet->node OK' } else { 'B dotnet->node TIMEOUT' }
  $c.Close()
} catch { "B dotnet->node ERROR: $($_.Exception.Message)" }
Stop-Process -Id $nodeJob.Id -Force -ErrorAction SilentlyContinue
