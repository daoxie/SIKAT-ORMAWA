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

    Write-Host 'Login Super Admin untuk membuat akun Admin QA.'
    $superAdminEmail = Read-Host 'Email Super Admin'
    $superAdminSecure = Read-Host 'Password Super Admin (input tersembunyi)' -AsSecureString
    $superAdminPassword = Convert-SecureToPlainText $superAdminSecure
    $loginBody = @{ email = $superAdminEmail; password = $superAdminPassword } | ConvertTo-Json -Compress
    $login = Invoke-RestMethod -Uri "$apiBase/api/auth/login" -Method Post `
        -ContentType 'application/json' -Body $loginBody -SessionVariable apiSession
    $superAdminPassword = $null
    $loginBody = $null
    $superAdminSecure.Dispose()

    $isSuperAdmin = @($login.user.roles | Where-Object { $_.role -eq 'super_admin' }).Count -gt 0
    if (-not $isSuperAdmin) {
        throw 'Akun yang digunakan bukan Super Admin.'
    }

    Write-Host "Akun baru akan dibuat untuk organisasi HIMA MG (ID $organizationId)."
    $name = Read-Host 'Nama Admin Ormawa'
    $email = Read-Host 'Email Admin baru (@student.uisi.ac.id atau @uisi.ac.id); Enter untuk dibuat otomatis'
    if ([string]::IsNullOrWhiteSpace($email)) {
        $stamp = Get-Date -Format 'yyyyMMddHHmmssfff'
        $email = "admin.hima.mg.$stamp@student.uisi.ac.id"
        Write-Host "Email yang akan digunakan: $email"
    }

    $securePassword = Read-Host 'Password baru (minimal 12 karakter, input tersembunyi)' -AsSecureString
    $confirmSecurePassword = Read-Host 'Ulangi password (input tersembunyi)' -AsSecureString
    $password = Convert-SecureToPlainText $securePassword
    $confirmPassword = Convert-SecureToPlainText $confirmSecurePassword
    if ($password.Length -lt 12) {
        throw 'Password harus minimal 12 karakter.'
    }
    if ($password -cne $confirmPassword) {
        throw 'Password tidak sama. Jalankan ulang script.'
    }
    $confirmPassword = $null
    $confirmSecurePassword.Dispose()

    $createBody = @{
        name = $name
        email = $email
        password = $password
        role = 'admin_ormawa'
        organizationId = $organizationId
        reason = 'Penambahan akun Admin Ormawa HIMA MG'
    } | ConvertTo-Json -Compress

    $created = Invoke-RestMethod -Uri "$apiBase/api/admin/users" -Method Post `
        -ContentType 'application/json' -Body $createBody -WebSession $apiSession
    $password = $null
    $createBody = $null
    $securePassword.Dispose()

    Write-Host 'Akun berhasil dibuat.' -ForegroundColor Green
    $created.user | Select-Object id, name, email, role, organizationId | Format-List
    Write-Host 'Simpan password yang tadi dimasukkan di tempat aman. Script tidak menyimpannya.'
}
catch {
    Write-Host "Gagal: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        try {
            $reader = [IO.StreamReader]::new($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            if ($responseBody) { Write-Host $responseBody }
        }
        catch { }
    }
    exit 1
}
