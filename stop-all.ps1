# Stop all IndusInd v2 services running on ports 8000, 8080, 8081, 8082, 5173
$ports = @(8000, 8080, 8081, 8082, 5173)

Write-Host "Stopping all IndusInd Bank v2 services..." -ForegroundColor Yellow

foreach ($port in $ports) {
    $connections = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
    if ($connections) {
        foreach ($conn in $connections) {
            $pidToKill = $conn.OwningProcess
            if ($pidToKill -gt 0) {
                Write-Host "Terminating process on port $port (PID: $pidToKill)..." -ForegroundColor Red
                Stop-Process -Id $pidToKill -Force -ErrorAction SilentlyContinue
            }
        }
    } else {
        Write-Host "Port $port is already free." -ForegroundColor Green
    }
}

Write-Host "All IndusInd Bank v2 services stopped." -ForegroundColor Green
