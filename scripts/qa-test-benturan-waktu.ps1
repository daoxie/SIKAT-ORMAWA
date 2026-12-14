$ErrorActionPreference = 'Stop'
$apiBase = 'http://localhost:3001'
$organizationId = 4
$eventId = 1

try {
    $session = Get-Variable -Name 'adminSession' -ValueOnly -Scope Global -ErrorAction SilentlyContinue
    if (-not $session) {
        throw 'Sesi Admin belum ada. Jalankan .\scripts\qa-login-admin.ps1 terlebih dahulu.'
    }

    $baseline = Invoke-RestMethod -Uri "$apiBase/api/organizations/$organizationId/events/$eventId" `
        -Method Get -WebSession $session
    if (-not $baseline.sessions -or $baseline.event.status -notin @('draft', 'revision')) {
        throw 'Kegiatan ID 1 harus memiliki sesi dan berstatus draft/revision untuk tes benturan.'
    }

    $sessionStart = ([DateTimeOffset]$baseline.sessions[0].startAt).ToString('yyyy-MM-ddTHH:mm:ss.fffZ')
    $sessionEnd = ([DateTimeOffset]$baseline.sessions[0].endAt).ToString('yyyy-MM-ddTHH:mm:ss.fffZ')
    $startAt = ([DateTimeOffset]$baseline.event.startAt).ToString('yyyy-MM-ddTHH:mm:ss.fffZ')
    $endAt = ([DateTimeOffset]$baseline.event.endAt).ToString('yyyy-MM-ddTHH:mm:ss.fffZ')

    $conflictingBody = @{
        title = 'Seminar Jadwal Bentrok HIMA MG'
        description = 'Pengujian penolakan jadwal yang bertabrakan'
        location = $baseline.event.location
        startAt = $startAt
        endAt = $endAt
        quota = 30
        sessions = @(@{ name = 'Sesi bentrok'; startAt = $sessionStart; endAt = $sessionEnd })
        targets = @(@{ type = 'restricted'; enrollmentYear = 2023 })
    } | ConvertTo-Json -Depth 6

    Write-Host 'Tes jadwal sama dengan kegiatan ID 1; harapan HTTP 409.'
    try {
        $conflict = Invoke-RestMethod -Uri "$apiBase/api/organizations/$organizationId/events" `
            -Method Post -ContentType 'application/json' -Body $conflictingBody -WebSession $session
        Write-Host "GAGAL: jadwal bentrok diterima (kegiatan ID $($conflict.event.id))." -ForegroundColor Red
    }
    catch {
        $status = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 0 }
        if ($status -eq 409) {
            Write-Host 'LULUS: jadwal bentrok ditolak dengan HTTP 409.' -ForegroundColor Green
            if ($_.ErrorDetails.Message) { Write-Host $_.ErrorDetails.Message }
        }
        else { throw }
    }

    $nextStart = ([DateTimeOffset]$baseline.event.startAt).AddDays(1).ToString('yyyy-MM-ddTHH:mm:ss.fffZ')
    $nextEnd = ([DateTimeOffset]$baseline.event.endAt).AddDays(1).ToString('yyyy-MM-ddTHH:mm:ss.fffZ')
    $nextSessionStart = ([DateTimeOffset]$baseline.sessions[0].startAt).AddDays(1).ToString('yyyy-MM-ddTHH:mm:ss.fffZ')
    $nextSessionEnd = ([DateTimeOffset]$baseline.sessions[0].endAt).AddDays(1).ToString('yyyy-MM-ddTHH:mm:ss.fffZ')
    $clearBody = @{
        title = 'Seminar Jadwal Tanpa Benturan HIMA MG'
        description = 'Pengujian jadwal tanpa benturan'
        location = $baseline.event.location
        startAt = $nextStart
        endAt = $nextEnd
        quota = 30
        sessions = @(@{ name = 'Sesi tanpa benturan'; startAt = $nextSessionStart; endAt = $nextSessionEnd })
        targets = @(@{ type = 'restricted'; enrollmentYear = 2023 })
    } | ConvertTo-Json -Depth 6

    Write-Host 'Tes jadwal hari berikutnya; harapan HTTP 201.'
    $clear = Invoke-RestMethod -Uri "$apiBase/api/organizations/$organizationId/events" `
        -Method Post -ContentType 'application/json' -Body $clearBody -WebSession $session
    Write-Host 'LULUS: jadwal tanpa benturan diterima.' -ForegroundColor Green
    $clear.event | Format-List
}
catch {
    Write-Host "Gagal: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails.Message) { Write-Host $_.ErrorDetails.Message }
    elseif ($_.Exception.Response) { Write-Host "HTTP $([int]$_.Exception.Response.StatusCode)" }
    exit 1
}
