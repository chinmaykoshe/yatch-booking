param(
  [int]$Port = 4173,
  [Alias('Network')][switch]$BindAll,
  [switch]$NoOpen,
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$ExtraArgs
)

$isHostMode = [bool]$BindAll
foreach ($arg in ($ExtraArgs | Where-Object { $_ })) {
  if ($arg -match '^(--host|-host|-h|0\.0\.0\.0)$') { $isHostMode = $true }
  elseif ($arg -eq '--no-open') { $NoOpen = $true }
  elseif ($arg -match '^--port=(\d+)$') { $Port = [int]$Matches[1] }
}

$root = [System.IO.Path]::GetFullPath((Split-Path -Parent $MyInvocation.MyCommand.Path))

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".png"  = "image/png"
  ".svg"  = "image/svg+xml"
  ".webp" = "image/webp"
}

$bindAddr = if ($isHostMode) { [System.Net.IPAddress]::IPv6Any } else { [System.Net.IPAddress]::IPv6Loopback }
$listener = New-Object System.Net.Sockets.TcpListener($bindAddr, $Port)
$listener.Server.DualMode = $true
$listener.Start()

$localUrl = "http://localhost:$Port/"
Write-Host ""
Write-Host "  SEA WAVE SAILING CLUB Dev Server" -ForegroundColor Cyan
Write-Host "  Local:   $localUrl" -ForegroundColor Green

if ($isHostMode) {
  $lanIps = @()
  try {
    $lanIps = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
      Where-Object { $_.IPAddress -ne '127.0.0.1' -and $_.IPAddress -notlike '169.254.*' -and $_.PrefixOrigin -ne 'WellKnown' } |
      Select-Object -ExpandProperty IPAddress -Unique
  } catch {}
  if (-not $lanIps -or $lanIps.Count -eq 0) {
    $lanIps = [System.Net.Dns]::GetHostAddresses([System.Net.Dns]::GetHostName()) |
      Where-Object { $_.AddressFamily -eq 'InterNetwork' -and $_.ToString() -ne '127.0.0.1' } |
      ForEach-Object { $_.ToString() } | Select-Object -Unique
  }
  foreach ($ip in $lanIps) {
    Write-Host ("  Network: http://" + $ip + ":" + $Port + "/") -ForegroundColor Yellow
  }
} else {
  Write-Host "  Network: pass --host (or run npm run host) to expose on LAN" -ForegroundColor DarkGray
}
Write-Host "  Press Ctrl+C to stop." -ForegroundColor Gray
Write-Host ""

if (-not $NoOpen) {
  Start-Process $localUrl
}

function Send-HttpResponse($stream, [int]$statusCode, [string]$statusText, [string]$contentType, [byte[]]$body) {
  $header = "HTTP/1.1 $statusCode $statusText`r`nContent-Type: $contentType`r`nContent-Length: $($body.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
  $hBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
  $stream.Write($hBytes, 0, $hBytes.Length)
  if ($body.Length -gt 0) {
    $stream.Write($body, 0, $body.Length)
  }
  $stream.Flush()
}

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 3000
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $requestLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($requestLine)) { continue }
      while (($line = $reader.ReadLine()) -ne $null -and $line -ne "") {}

      $parts = $requestLine.Split(' ')
      $rawUrl = if ($parts.Length -ge 2) { $parts[1] } else { '/' }
      $cleanPath = ($rawUrl -split '\?')[0].TrimStart('/')
      if ([string]::IsNullOrWhiteSpace($cleanPath)) { $cleanPath = 'index.html' }
      $relPath = [Uri]::UnescapeDataString($cleanPath).Replace('/', '\')
      $fullPath = [System.IO.Path]::GetFullPath((Join-Path $root $relPath))

      if (-not $fullPath.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $fullPath -PathType Leaf)) {
        $errBytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
        Send-HttpResponse $stream 404 "Not Found" "text/plain; charset=utf-8" $errBytes
        continue
      }

      $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
      $ctype = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
      $fileBytes = [System.IO.File]::ReadAllBytes($fullPath)
      Send-HttpResponse $stream 200 "OK" $ctype $fileBytes
    } catch {
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
