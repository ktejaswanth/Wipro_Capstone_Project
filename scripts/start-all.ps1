<#
.SYNOPSIS
    Builds the backend and starts every service in the background.
.EXAMPLE
    .\scripts\start-all.ps1 -DbPassword "your-mysql-password"
#>
param(
    [string]$DbUser = "root",
    [string]$DbPassword = "root",
    [string]$DbHost = "localhost",
    [int]$DbPort = 3306,
    # Change these if another program already uses the default ports.
    [int]$DiscoveryPort = 8761,
    [int]$GatewayPort = 8090,
    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$backend = Join-Path $root "backend"
$runDir = Join-Path $root ".run"
New-Item -ItemType Directory -Force $runDir | Out-Null

function Test-Port([int]$Port) {
    $client = New-Object Net.Sockets.TcpClient
    try { $client.Connect("127.0.0.1", $Port); return $true }
    catch { return $false }
    finally { $client.Dispose() }
}

function Wait-Port([string]$Name, [int]$Port, [int]$Seconds = 120) {
    for ($i = 0; $i -lt $Seconds; $i++) {
        if (Test-Port $Port) { Write-Host "  $Name is up on port $Port"; return }
        Start-Sleep -Seconds 1
    }
    throw "$Name did not start. See .run\$Name.log"
}

if (-not (Test-Port $DbPort)) { throw "MySQL is not reachable on port $DbPort." }
if (-not (Test-Port 9092)) { throw "Kafka is not reachable on port 9092. Run: docker compose up -d" }

# Name -> port, in start order.
$services = [ordered]@{
    "discovery-server"       = $DiscoveryPort
    "auth-service"           = 8101
    "user-service"           = 8102
    "product-service"        = 8103
    "supplier-service"       = 8104
    "warehouse-service"      = 8105
    "inventory-service"      = 8106
    "purchase-order-service" = 8107
    "notification-service"   = 8108
    "api-gateway"            = $GatewayPort
}

foreach ($entry in $services.GetEnumerator()) {
    if (Test-Port $entry.Value) { throw "Port $($entry.Value) is already in use (needed by $($entry.Key))." }
}

if (-not $SkipBuild) {
    Write-Host "Building backend..."
    Push-Location $backend
    try {
        mvn -q -B clean package -DskipTests
        if ($LASTEXITCODE -ne 0) { throw "Maven build failed." }
    } finally { Pop-Location }
}

# Sign in tokens are signed with a secret that exists only on this machine.
$secretFile = Join-Path $runDir "jwt-secret"
if (-not $env:JWT_SECRET) {
    if (-not (Test-Path $secretFile)) {
        $bytes = New-Object byte[] 48
        $generator = [Security.Cryptography.RandomNumberGenerator]::Create()
        $generator.GetBytes($bytes)
        $generator.Dispose()
        [Convert]::ToBase64String($bytes) | Set-Content $secretFile -Encoding ascii
    }
    $env:JWT_SECRET = (Get-Content $secretFile -Raw).Trim()
}

$env:DB_USERNAME = $DbUser
$env:DB_PASSWORD = $DbPassword
$env:DB_HOST = $DbHost
$env:DB_PORT = "$DbPort"
$env:DISCOVERY_PORT = "$DiscoveryPort"
$env:GATEWAY_PORT = "$GatewayPort"

foreach ($entry in $services.GetEnumerator()) {
    $name = $entry.Key
    $jar = Join-Path $backend "$name\target\$name.jar"
    Start-Process java -WindowStyle Hidden `
        -ArgumentList "-XX:TieredStopAtLevel=1", "-XX:+UseSerialGC", "-Xms32m", "-Xmx200m", "-jar", "`"$jar`"" `
        -RedirectStandardOutput (Join-Path $runDir "$name.log") `
        -RedirectStandardError (Join-Path $runDir "$name.err.log")
    # The others register with discovery, so it has to be listening first.
    if ($name -eq "discovery-server") { Wait-Port $name $entry.Value }
}

foreach ($entry in $services.GetEnumerator()) {
    if ($entry.Key -ne "discovery-server") { Wait-Port $entry.Key $entry.Value 180 }
}

Write-Host ""
Write-Host "All services are running."
Write-Host "  API gateway  http://localhost:$GatewayPort"
Write-Host "  Swagger UI   http://localhost:$GatewayPort/swagger-ui.html"
Write-Host "  Eureka       http://localhost:$DiscoveryPort"
Write-Host "Stop them with .\scripts\stop-all.ps1"
