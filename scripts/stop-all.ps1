# Stops the services started by start-all.ps1.
$root = Split-Path $PSScriptRoot -Parent
$pidFile = Join-Path $root ".run\pids.txt"

if (-not (Test-Path $pidFile)) {
    Write-Host "Nothing to stop."
    return
}

foreach ($id in Get-Content $pidFile) {
    $process = Get-Process -Id $id -ErrorAction SilentlyContinue
    # The id may have been reused by another program, so check it is still Java.
    if ($process -and $process.ProcessName -eq "java") {
        Stop-Process -Id $id -Force
    }
}
Remove-Item $pidFile
Write-Host "Services stopped."
