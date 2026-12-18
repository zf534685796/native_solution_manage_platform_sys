$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
$listener.Start()
$port = ($listener.LocalEndpoint).Port
$client = [System.Net.Sockets.TcpClient]::new()
try {
  $task = $client.ConnectAsync('127.0.0.1', $port)
  if ($task.Wait(3000)) { "dotnet loopback OK port=$port" } else { "dotnet loopback TIMEOUT port=$port" }
} catch { "dotnet loopback ERROR: $($_.Exception.Message)" }
$client.Close()
$listener.Stop()
