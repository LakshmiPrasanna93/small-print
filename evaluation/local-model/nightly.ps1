# Runs the local model test, then the pointing test, once and keeps the laptop awake while it works.
# Task Scheduler calls this. Finished clauses are skipped, so once everything is done a run ends in seconds.
$ErrorActionPreference = 'Continue'
Set-Location $PSScriptRoot
New-Item -ItemType Directory -Force results | Out-Null
Add-Type -Namespace Win32 -Name Power -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint flags);'
[Win32.Power]::SetThreadExecutionState([uint32]2147483649) | Out-Null   # stay awake, screen may turn off
$env:STOP_AT = '06:15'                                                  # before the 7:00 briefing needs Ollama
try {
    cmd /c "node run.js >> results\run.log 2>&1"
    if (Test-Path ..\pointing\clauses.json) { cmd /c "node ..\pointing\run.js >> results\run.log 2>&1" }
}
finally { [Win32.Power]::SetThreadExecutionState([uint32]2147483648) | Out-Null }
