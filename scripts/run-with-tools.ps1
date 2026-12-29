param(
  [string]$NodeDir = $env:OFFDUE_NODE_DIR,
  [string]$JavaDir = $env:OFFDUE_JAVA_DIR,
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$CommandArgs
)

if (-not $CommandArgs -or $CommandArgs.Count -eq 0) {
  Write-Error "Usage: ./scripts/run-with-tools.ps1 [-NodeDir <path>] [-JavaDir <path>] <command> [args...]"
  exit 1
}

if ($NodeDir -and (Test-Path $NodeDir)) {
  $env:PATH = "$NodeDir;$env:PATH"
}
if ($JavaDir -and (Test-Path $JavaDir)) {
  $env:JAVA_HOME = $JavaDir
  $env:PATH = "$JavaDir\bin;$env:PATH"
}

$exe = $CommandArgs[0]
$rest = @()
if ($CommandArgs.Count -gt 1) {
  $rest = $CommandArgs[1..($CommandArgs.Count - 1)]
}
& $exe @rest
exit $LASTEXITCODE
