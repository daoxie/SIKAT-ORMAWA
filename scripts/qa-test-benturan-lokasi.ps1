$ErrorActionPreference = 'Stop'
$apiBase = 'http://localhost:3001'
$organizationId = 1

function Convert-SecureToPlainText([Security.SecureString]$Value) {
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Value)
    try {
        return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    }
    finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
    }
}

try {
    Write-Host "Login sebagai Admin Ormawa organisasi $organizationId."
    $credential = Get-Credential -Message 'Masukkan kredensial Admin organisasi 1'
    $password = Convert-SecureToPlainText $credential.Password
    $loginBody = @{ email = $credential.UserName; password = $password } | ConvertTo-Json -Compress
    $login = Invoke-RestMethod -Uri "$apiBase/api/auth/login" -Method Post `
        -ContentType 'application/json' -Body $loginBody -SessionVariable locationSession
    $password = $null
    $loginBody = $null

    $hasAdminRole = @($login.user.roles | Where-Object {
        $_.role -eq 'admin_ormawa' -and [int]$_.organizationId -eq $organizationId
    }).Count -gt 0
    if (-not $hasAdminRole) {
        throw "Akun harus memiliki role admin_ormawa pada organisasi $organizationId."
    }

    $body = @{
        title = 'Uji benturan lokasi HIMA MG'
        description = 'Pengujian benturan lokasi lintas organisasi'
        location = 'Auditorium HIMA MG'
        startAt = '2027-01-20T09:00:00+07:00'
        endAt = '2027-01-20T12:00:00+07:00'
        quota = 30
        sessions = @(@{
            name = 'Sesi benturan lokasi'
            startAt = '2027-01-20T09:00:00+07:00'
            endAt = '2027-01-20T12:00:00+07:00'
        })
        targets = @(@{ type = 'all' })
    } | ConvertTo-Json -Depth 6

    Write-Host 'Mencoba lokasi dan waktu yang sama dengan kegiatan organisasi 4; harapan HTTP 409.'
    try {
        $created = Invoke-RestMethod -Uri "$apiBase/api/organizations/$organizationId/events" `
            -Method Post -ContentType 'application/json' -Body $body -WebSession $locationSession
        Write-Host "GAGAL: jadwal lokasi yang bentrok diterima; kegiatan baru ID $($created.event.id)." -ForegroundColor Red
    }
    catch {
        $status = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 0 }
        if ($status -eq 409) {
            Write-Host 'LULUS: benturan lokasi ditolak dengan HTTP 409.' -ForegroundColor Green
            if ($_.ErrorDetails.Message) { Write-Host $_.ErrorDetails.Message }
        }
        else { throw }
    }
}
catch {
    Write-Host "Gagal: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails.Message) { Write-Host $_.ErrorDetails.Message }
    elseif ($_.Exception.Response) { Write-Host "HTTP $([int]$_.Exception.Response.StatusCode)" }
    exit 1
}
