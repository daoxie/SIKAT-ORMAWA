$ErrorActionPreference = 'Stop'
$apiBase = 'http://localhost:3001'
$organizationId = 4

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
    $health = Invoke-RestMethod -Uri "$apiBase/api/health/db" -Method Get
    if ($health.database -ne 'connected') {
        throw 'Database belum terhubung. Pastikan MySQL Laragon aktif.'
    }

    $credential = Get-Credential -Message 'Masukkan email dan password Admin Ormawa organisasi 4'
    $password = Convert-SecureToPlainText $credential.Password
    $body = @{ email = $credential.UserName; password = $password } | ConvertTo-Json -Compress
    $login = Invoke-RestMethod -Uri "$apiBase/api/auth/login" -Method Post `
        -ContentType 'application/json' -Body $body -SessionVariable adminSession
    $password = $null
    $body = $null

    $hasAdminRole = @($login.user.roles | Where-Object {
        $_.role -eq 'admin_ormawa' -and [int]$_.organizationId -eq $organizationId
    }).Count -gt 0
    if (-not $hasAdminRole) {
        throw "Login berhasil, tetapi akun bukan Admin Ormawa organisasi $organizationId."
    }

    Set-Variable -Name 'adminSession' -Value $adminSession -Scope Global
    Write-Host 'Login berhasil. Sesi Admin tersedia pada variabel $adminSession.' -ForegroundColor Green
    $login.user | Select-Object name, roles | Format-List
}
catch {
    Write-Host "Login gagal: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails.Message) { Write-Host $_.ErrorDetails.Message }
    elseif ($_.Exception.Response) { Write-Host "HTTP $([int]$_.Exception.Response.StatusCode)" }
    exit 1
}
