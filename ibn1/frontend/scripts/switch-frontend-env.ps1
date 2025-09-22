# Frontend Environment Switcher
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts\switch-frontend-env.ps1 local
#   powershell -ExecutionPolicy Bypass -File scripts\switch-frontend-env.ps1 server
#   powershell -ExecutionPolicy Bypass -File scripts\switch-frontend-env.ps1 status

param(
  [Parameter(Position=0)]
  [ValidateSet('local','server','status','')]
  [string]$Mode = 'status'
)

$envFile = "$(Split-Path $PSScriptRoot -Parent)\frontend\.env.local"
$devTemplate = "$(Split-Path $PSScriptRoot -Parent)\frontend\.env.development"

function Show-Status {
  if (!(Test-Path $envFile)) { Write-Host "No .env.local found" -ForegroundColor Red; return }
  $content = Get-Content $envFile | Where-Object { $_ -match 'NEXT_PUBLIC_API_URL' -or $_ -match 'NEXT_PUBLIC_WS_URL' -or $_ -match 'NEXT_PUBLIC_RUNTIME_MODE' }
  Write-Host "=== Frontend .env.local ===" -ForegroundColor Cyan
  $content | ForEach-Object { Write-Host $_ }
  if ($content -match 'localhost') {
    Write-Host "Mode: LOCAL" -ForegroundColor Green
  } elseif ($content -match '192.168.1.130') {
    Write-Host "Mode: SERVER" -ForegroundColor Yellow
  } else {
    Write-Host "Mode: UNKNOWN" -ForegroundColor Red
  }
}

function Switch-Local {
  if (!(Test-Path $devTemplate)) { Write-Host ".env.development missing" -ForegroundColor Red; return }
  $local = @(
    '# Local development mode',
    'NEXT_PUBLIC_RUNTIME_MODE=local',
    'NEXT_PUBLIC_API_URL=http://localhost:5001/api/v1',
    'NEXT_PUBLIC_WS_URL=ws://localhost:5001',
    'NEXT_PUBLIC_USE_MOCK=false'
  )
  $local | Out-File -FilePath $envFile -Encoding UTF8 -Force
  Write-Host "Switched to LOCAL" -ForegroundColor Green
}

function Switch-Server {
  $server = @(
    '# Server mode',
    'NEXT_PUBLIC_RUNTIME_MODE=server',
    'NEXT_PUBLIC_API_URL=http://192.168.1.130:5001/api/v1',
    'NEXT_PUBLIC_WS_URL=ws://192.168.1.130:5001',
    'NEXT_PUBLIC_USE_MOCK=false'
  )
  $server | Out-File -FilePath $envFile -Encoding UTF8 -Force
  Write-Host "Switched to SERVER" -ForegroundColor Yellow
}

switch ($Mode) {
  'local' { Switch-Local; Show-Status }
  'server' { Switch-Server; Show-Status }
  'status' { Show-Status }
  default { Show-Status }
}
