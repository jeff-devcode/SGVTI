param (
    [string]$BaseUrl = "http://localhost:5136/sgvti/api"
)

Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host "  SUITE DE PRUEBAS INTEGRALES API SGVTI (OPENAPI 3.1.0)" -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Cyan

# 1. Iniciar el servidor backend en segundo plano
Write-Host "`n[1/4] Iniciando servidor ASP.NET Core en $BaseUrl ..." -ForegroundColor Yellow
$projectPath = "C:\laragon\www\SGVTI\Backend\TestProject\TestProject.csproj"
$serverProc = Start-Process -FilePath "dotnet" -ArgumentList "run --no-build --project `"$projectPath`"" -PassThru

# Esperar a que el servidor esté activo
$maxAttempts = 15
$attempt = 0
$serverReady = $false

while (-not $serverReady -and $attempt -lt $maxAttempts) {
    Start-Sleep -Seconds 1
    $attempt++
    try {
        $testPing = Invoke-WebRequest -Uri "$BaseUrl/openapi/v1.json" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
        if ($testPing.StatusCode -eq 200) {
            $serverReady = $true
        }
    }
    catch {
        # Esperando inicio...
    }
}

if (-not $serverReady) {
    Write-Host "Error: No se pudo conectar al servidor en $BaseUrl tras $maxAttempts segundos." -ForegroundColor Red
    if ($serverProc -and -not $serverProc.HasExited) { Stop-Process -Id $serverProc.Id -Force }
    exit 1
}

Write-Host "Servidor listo y respondiendo.`n" -ForegroundColor Green

$results = [System.Collections.Generic.List[PSCustomObject]]::new()

function Run-Test {
    param (
        [string]$Name,
        [string]$Category,
        [scriptblock]$Action
    )
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    try {
        $detail = & $Action
        $sw.Stop()
        $results.Add([PSCustomObject]@{
            Categoria   = $Category
            Prueba      = $Name
            Resultado   = "PASS"
            DuracionMs  = $sw.ElapsedMilliseconds
            Detalle     = $detail
        })
        Write-Host "  [PASS] $Name ($($sw.ElapsedMilliseconds) ms)" -ForegroundColor Green
    }
    catch {
        $sw.Stop()
        $results.Add([PSCustomObject]@{
            Categoria   = $Category
            Prueba      = $Name
            Resultado   = "FAIL"
            DuracionMs  = $sw.ElapsedMilliseconds
            Detalle     = $_.Exception.Message
        })
        Write-Host "  [FAIL] $Name - $($_.Exception.Message)" -ForegroundColor Red
    }
}

try {
    Write-Host "[2/4] Ejecutando validaciones de especificación OpenAPI 3.1.0 e interfaces..." -ForegroundColor Yellow

    # Test 1: Verificar versión OpenAPI 3.1 (OpenAPI 3.1.0 / 3.1.1)
    Run-Test -Category "OpenAPI 3.1.0" -Name "Validar versión 'openapi: 3.1.x' en /openapi/v1.json" -Action {
        $spec = Invoke-RestMethod -Uri "$BaseUrl/openapi/v1.json" -Method Get
        if ($spec.openapi -notlike "3.1*") {
            throw "Se esperaba especificación de la familia OpenAPI 3.1 (ej. 3.1.0 o 3.1.1), pero se obtuvo '$($spec.openapi)'"
        }
        return "openapi: $($spec.openapi) | Titulo: $($spec.info.title)"
    }

    # Test 2: Verificar interfaz interactiva Scalar para OpenAPI 3.1
    Run-Test -Category "OpenAPI 3.1.0" -Name "Verificar cliente interactivo Scalar en /scalar/v1" -Action {
        $response = Invoke-WebRequest -Uri "$BaseUrl/scalar/v1" -UseBasicParsing
        if ($response.StatusCode -ne 200) { throw "Código HTTP no esperado: $($response.StatusCode)" }
        return "HTTP 200 OK - Interfaz interactiva Scalar lista"
    }

    # Test 3: Verificar Swagger UI
    Run-Test -Category "OpenAPI 3.1.0" -Name "Verificar Swagger UI en /swagger" -Action {
        $response = Invoke-WebRequest -Uri "$BaseUrl/swagger/index.html" -UseBasicParsing
        if ($response.StatusCode -ne 200) { throw "Código HTTP no esperado: $($response.StatusCode)" }
        return "HTTP 200 OK - Swagger UI enlazado a OpenAPI 3.1.0"
    }

    Write-Host "`n[3/4] Ejecutando pruebas funcionales de endpoints..." -ForegroundColor Yellow

    # Test 4: Listar visitantes
    Run-Test -Category "Visitantes" -Name "GET /api/visitantes (Listado y semilla)" -Action {
        $res = Invoke-RestMethod -Uri "$BaseUrl/api/visitantes"
        if (-not $res.success -or $res.data.Count -lt 1) { throw "No se encontraron visitantes" }
        return "Total registrados: $($res.data.Count)"
    }

    # Test 5: Consultar por documento
    Run-Test -Category "Visitantes" -Name "GET /api/visitantes/documento/V-18452136" -Action {
        $res = Invoke-RestMethod -Uri "$BaseUrl/api/visitantes/documento/V-18452136"
        if (-not $res.success -or $res.data.documento -ne "V-18452136") { throw "Documento no coincide" }
        return "Visitante: $($res.data.nombreCompleto)"
    }

    # Test 6: Crear nuevo visitante
    $nuevoDoc = "V-$((Get-Random -Minimum 10000000 -Maximum 99999999))"
    Run-Test -Category "Visitantes" -Name "POST /api/visitantes (Crear ciudadano)" -Action {
        $body = @{
            documento = $nuevoDoc
            nombres = "Alejandro"
            apellidos = "Bermúdez"
            telefono = "0414-9988776"
            correoElectronico = "alejandro.b@example.com"
        } | ConvertTo-Json
        $res = Invoke-RestMethod -Uri "$BaseUrl/api/visitantes" -Method Post -Body $body -ContentType "application/json"
        if (-not $res.success) { throw "Error al crear: $($res.message)" }
        return "Creado ID $($res.data.id) - $($res.data.nombreCompleto)"
    }

    # Test 7: Registro ágil de Turno en Recepción
    $script:createdTurnoId = 0
    Run-Test -Category "Turnos" -Name "POST /api/turnos (Generar correlativo y código diario)" -Action {
        $body = @{
            documento = "V-26112233"
            nombres = "Daniela"
            apellidos = "Paredes"
            sala = "Sala 02 - Reclamos"
            motivoVisita = "Reclamación por salario retenido"
            prioridad = $true
        } | ConvertTo-Json
        $res = Invoke-RestMethod -Uri "$BaseUrl/api/turnos" -Method Post -Body $body -ContentType "application/json"
        if (-not $res.success) { throw "Error al registrar turno: $($res.message)" }
        $script:createdTurnoId = $res.data.id
        return "Turno $($res.data.codigo) emitido para $($res.data.nombreVisitante)"
    }

    # Test 8: Cola de espera priorizada
    Run-Test -Category "Turnos" -Name "GET /api/turnos/cola-espera" -Action {
        $res = Invoke-RestMethod -Uri "$BaseUrl/api/turnos/cola-espera"
        if (-not $res.success) { throw "Error en cola" }
        return "Turnos en espera: $($res.data.Count)"
    }

    # Test 9: Llamar turno en sala
    Run-Test -Category "Operaciones Sala" -Name "PUT /api/turnos/{id}/llamar (Funcionario convoca)" -Action {
        $body = @{
            funcionario = "Abg. Roberto Carrillo"
            observaciones = "Llamado formal"
        } | ConvertTo-Json
        $res = Invoke-RestMethod -Uri "$BaseUrl/api/turnos/$script:createdTurnoId/llamar" -Method Put -Body $body -ContentType "application/json"
        if (-not $res.success -or $res.data.estado -ne "Llamado") { throw "Estado no cambió a Llamado" }
        return "Turno $($res.data.codigo) llamado a las $($res.data.horaLlamado)"
    }

    # Test 10: Iniciar atención
    Run-Test -Category "Operaciones Sala" -Name "PUT /api/turnos/{id}/iniciar (Inicia atención efectiva)" -Action {
        $res = Invoke-RestMethod -Uri "$BaseUrl/api/turnos/$script:createdTurnoId/iniciar?funcionario=Abg.%20Roberto%20Carrillo" -Method Put
        if (-not $res.success -or $res.data.estado -ne "EnAtencion") { throw "Estado no cambió a EnAtencion" }
        return "Estado: $($res.data.estado)"
    }

    # Test 11: Finalizar atención
    Run-Test -Category "Operaciones Sala" -Name "PUT /api/turnos/{id}/finalizar (Atención completada)" -Action {
        $res = Invoke-RestMethod -Uri "$BaseUrl/api/turnos/$script:createdTurnoId/finalizar?observaciones=Caso%20resuelto%20exitosamente" -Method Put
        if (-not $res.success -or $res.data.estado -ne "Atendido") { throw "Estado no cambió a Atendido" }
        return "Estado: $($res.data.estado)"
    }

    # Test 12: Pantalla pública anónima
    Run-Test -Category "Pantalla Pública" -Name "GET /api/turnos/pantalla-publica (Proyección anónima)" -Action {
        $res = Invoke-RestMethod -Uri "$BaseUrl/api/turnos/pantalla-publica"
        if (-not $res.success) { throw "Error al consultar pantalla" }
        return "Turnos proyectados: $($res.data.Count)"
    }

    # Test 13: Resumen diario de métricas
    Run-Test -Category "Gestión y Reportes" -Name "GET /api/turnos/resumen-diario (Indicadores)" -Action {
        $res = Invoke-RestMethod -Uri "$BaseUrl/api/turnos/resumen-diario"
        if (-not $res.success) { throw "Error en resumen diario" }
        return "Total hoy: $($res.data.totalTurnos) | En espera: $($res.data.enEspera) | Atendidos: $($res.data.atendidos)"
    }

    Write-Host "`n[4/4] RESUMEN DE RESULTADOS DE PRUEBAS" -ForegroundColor Yellow
    $results | Format-Table -Property Categoria, Prueba, Resultado, DuracionMs, Detalle -AutoSize

    $totalPass = ($results | Where-Object { $_.Resultado -eq "PASS" }).Count
    $totalFail = ($results | Where-Object { $_.Resultado -eq "FAIL" }).Count
    Write-Host "`nTOTAL: $($results.Count) pruebas | " -NoNewline
    Write-Host "PASS: $totalPass " -ForegroundColor Green -NoNewline
    Write-Host "| FAIL: $totalFail" -ForegroundColor $(if ($totalFail -gt 0) { "Red" } else { "Green" })
}
finally {
    Write-Host "`nDeteniendo proceso del servidor (PID: $($serverProc.Id))..." -ForegroundColor DarkGray
    if ($serverProc -and -not $serverProc.HasExited) {
        Stop-Process -Id $serverProc.Id -Force
    }
}
