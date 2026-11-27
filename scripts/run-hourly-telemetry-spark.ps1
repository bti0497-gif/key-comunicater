<#
.SYNOPSIS
Runs the hourly Spark telemetry aggregation & staging purge pipeline locally or from Windows Task Scheduler.

.EXAMPLE
powershell -ExecutionPolicy Bypass -File scripts/run-hourly-telemetry-spark.ps1
#>
param(
  [string]$Project = "antigravity-soft-web",
  [switch]$DryRun,
  [switch]$RegisterScheduledTask
)

$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
Push-Location $RepoRoot

try {
  if ($RegisterScheduledTask) {
    $taskName = "KeyComunicater-HourlyTelemetrySpark"
    $scriptFull = Join-Path $RepoRoot "scripts\run-hourly-telemetry-spark.ps1"
    $action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$scriptFull`" -Project $Project"
    $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Hours 1)
    Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Description "Hourly zero-text typing telemetry Spark ETL + staging purge" -Force | Out-Null
    Write-Output "Registered scheduled task: $taskName"
    exit 0
  }

  $py = (Get-Command python -ErrorAction SilentlyContinue).Source
  if (-not $py) { throw "python not found in PATH" }

  if (-not $env:JAVA_HOME) {
    $jdk17 = "C:\Program Files (x86)\Android\openjdk\jdk-17.0.14"
    if (Test-Path "$jdk17\bin\java.exe") {
      $env:JAVA_HOME = $jdk17
      $env:PATH = "$jdk17\bin;$env:PATH"
    }
  }

  $argsList = @("scripts/process-telemetry-spark.py", "--project", $Project)
  if ($DryRun) { $argsList += "--dry-run" }

  & $py @argsList
  if ($LASTEXITCODE -ne 0) {
    throw "process-telemetry-spark.py exited with code $LASTEXITCODE"
  }
} finally {
  Pop-Location
}
