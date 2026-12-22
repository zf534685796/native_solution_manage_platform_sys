$i = Invoke-WebRequest -UseBasicParsing 'http://localhost:8787/'
Write-Output "index status: $($i.StatusCode) len: $($i.Content.Length)"
Write-Output "has root div: $($i.Content -match 'id=.root.')"
$m = [regex]::Match($i.Content, 'assets/index-[^"]+\.js')
Write-Output "asset ref: $($m.Value)"
$assetUrl = "http://localhost:8787/$($m.Value)"
$a = Invoke-WebRequest -UseBasicParsing $assetUrl
Write-Output "asset status: $($a.StatusCode) len: $($a.Content.Length)"

Write-Output "--- risk update test ---"
$body = '{"risk_note":"测试风险事项：招投标述标文件编写中，客户对比用友/汉得"}'
$r = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:8787/api/opportunities/3/risk' -Method PATCH -Body $body -ContentType 'application/json'
Write-Output "patch status: $($r.StatusCode)"
$g = Invoke-WebRequest -UseBasicParsing 'http://localhost:8787/api/opportunities/3'
$gj = $g.Content | ConvertFrom-Json
Write-Output "risk_note now: $($gj.risk_note)"
Write-Output "risk_updated_at: $($gj.risk_updated_at)"

Write-Output "--- agent preview ---"
$p = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:8787/api/agent/preview' -Method POST
$pj = $p.Content | ConvertFrom-Json
Write-Output "preview total: $($pj.counts.total) excel: $($pj.counts.excel) folders: $($pj.counts.folders)"
