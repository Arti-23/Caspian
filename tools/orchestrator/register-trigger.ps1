$ErrorActionPreference = 'Stop'
$taskName = 'Caspian Continuous'
$state = Join-Path $env:USERPROFILE '.caspian'
$launcher = Join-Path $state 'Run-CaspianContinuous.ps1'
if (-not (Test-Path -LiteralPath $launcher -PathType Leaf)) { throw 'Falta el launcher local de Caspian.' }

$entry = Join-Path $state 'Run-CaspianScheduled.ps1'
@'
$ErrorActionPreference = 'Stop'
$state = Join-Path $env:USERPROFILE '.caspian'
$launcher = Join-Path $state 'Run-CaspianContinuous.ps1'
$mutex = [System.Threading.Mutex]::new($false, 'Local\CaspianContinuousScheduler')
try {
  if (-not $mutex.WaitOne(0)) { exit 0 }
  try {
    & $launcher *> (Join-Path $state 'CaspianScheduled.latest.log')
    exit $LASTEXITCODE
  } finally { $mutex.ReleaseMutex() }
} finally { $mutex.Dispose() }
'@ | Set-Content -LiteralPath $entry -Encoding utf8

$pwsh = (Get-Command pwsh -ErrorAction Stop).Source
$action = New-ScheduledTaskAction -Execute $pwsh -Argument ('-NoProfile -NonInteractive -WindowStyle Hidden -File "' + $entry + '"') -WorkingDirectory $state
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
$principal = New-ScheduledTaskPrincipal -UserId ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
Start-ScheduledTask -TaskName $taskName
