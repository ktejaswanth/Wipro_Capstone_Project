# Stops the services started by start-all.ps1.
$root = Split-Path $PSScriptRoot -Parent

# Match on the jar path rather than a saved process id: on Windows "java" is often a
# launcher that starts the real JVM as a child, so the saved id is not the service.
# Only jars built from this project match, so other Java programs are left alone.
$jar = [regex]::Escape((Join-Path $root "backend")) + '\\[\w-]+\\target\\[\w-]+\.jar'

$services = @(Get-CimInstance Win32_Process -Filter "Name='java.exe'" |
    Where-Object { $_.CommandLine -match $jar })

foreach ($service in $services) {
    Stop-Process -Id $service.ProcessId -Force -ErrorAction SilentlyContinue
}

Remove-Item (Join-Path $root ".run\pids.txt") -ErrorAction SilentlyContinue

if ($services.Count) {
    Write-Host "Stopped $($services.Count) service process(es)."
} else {
    Write-Host "Nothing to stop."
}
