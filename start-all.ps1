# IndusInd Bank v2 - Service Virtualization Demo Startup Script (PowerShell)
Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host "  Starting IndusInd Bank v2 (WireMock Service Virtualization Demo) " -ForegroundColor Yellow
Write-Host "==================================================================" -ForegroundColor Cyan

$root = $PSScriptRoot

if (-not $env:JAVA_HOME) {
    if (Test-Path "D:\androidstudio\jbr\bin\java.exe") {
        $env:JAVA_HOME = "D:\androidstudio\jbr"
        $env:Path = "D:\androidstudio\jbr\bin;" + $env:Path
    }
}

if (-not $env:JWT_SECRET) {
    $jwtSecretBytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($jwtSecretBytes)
    $env:JWT_SECRET = [Convert]::ToBase64String($jwtSecretBytes)
    $rng.Dispose()
}

$pythonExe = "$root\app_dnn\.venv\Scripts\python.exe"
if (-not (Test-Path $pythonExe)) {
    $siblingPython = Join-Path (Split-Path $root -Parent) "Fraud-detection-app\app_dnn\.venv\Scripts\python.exe"
    if (Test-Path $siblingPython) {
        $pythonExe = $siblingPython
    } else {
        $pythonExe = "python"
    }
}

# 1. Start AI Fraud Detection DNN Service (Port 8000)
Write-Host "[1/5] Launching AI Fraud DNN Service on port 8000..." -ForegroundColor Magenta
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\app_dnn'; Write-Host '--- INDUSIND AI FRAUD DNN SERVICE (Port 8000) ---' -ForegroundColor Magenta; & '$pythonExe' -m uvicorn app:app --host 0.0.0.0 --port 8000"

Start-Sleep -Seconds 3

# 2. Start WireMock Virtual Notification Service (Port 8082) - REPLACES Spring Boot Notification Service
Write-Host "[2/5] Launching WireMock Virtual Notification Service on port 8082..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:JAVA_HOME='$env:JAVA_HOME'; `$env:Path='$env:Path'; cd '$root\virtual-notification-service'; Write-Host '--- WIREMOCK VIRTUAL NOTIFICATION SERVICE (Port 8082) ---' -ForegroundColor Cyan; java -jar wiremock-standalone-3.13.2.jar --port 8082 --root-dir . --global-response-templating --disable-http2-plain --verbose"

Start-Sleep -Seconds 3

# 3. Start Transaction Service (Port 8081) - Unchanged Real Microservice!
Write-Host "[3/5] Launching Transaction Service on port 8081..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:JAVA_HOME='$env:JAVA_HOME'; `$env:Path='$env:Path'; `$env:JWT_SECRET='$env:JWT_SECRET'; cd '$root\backend\transaction-service'; Write-Host '--- INDUSIND TRANSACTION SERVICE (Port 8081) ---' -ForegroundColor Green; .\mvnw.cmd spring-boot:run"

Start-Sleep -Seconds 3

# 4. Start API Gateway (Port 8080)
Write-Host "[4/5] Launching API Gateway on port 8080..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:JAVA_HOME='$env:JAVA_HOME'; `$env:Path='$env:Path'; cd '$root\api-gateway'; Write-Host '--- INDUSIND API GATEWAY (Port 8080) ---' -ForegroundColor Green; .\mvnw.cmd spring-boot:run"

Start-Sleep -Seconds 3

# 5. Start Frontend Dev Server (Port 5173)
Write-Host "[5/5] Launching Frontend UI on port 5173..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; Write-Host '--- INDUSIND FRONTEND UI v2 (Port 5173) ---' -ForegroundColor Yellow; npm run dev"

Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host "All v2 services launched!" -ForegroundColor Green
Write-Host "Web Application:      http://localhost:5173 (Dev) or http://localhost:8080 (Gateway)" -ForegroundColor Yellow
Write-Host "WireMock Admin API:   http://localhost:8082/__admin" -ForegroundColor Cyan
Write-Host "AI Fraud DNN Swagger: http://localhost:8000/docs" -ForegroundColor Magenta
Write-Host "  - Customer Login:   customer1 / Password@123" -ForegroundColor White
Write-Host "  - Admin Login:      admin / Admin@123" -ForegroundColor White
Write-Host "==================================================================" -ForegroundColor Cyan
