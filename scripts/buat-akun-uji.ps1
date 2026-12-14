$ErrorActionPreference = 'Stop'
$api = 'http://localhost:3001/api'

function Read-SecretText([string]$prompt) {
  $secure = Read-Host $prompt -AsSecureString
  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try {
    return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
  }
}

try {
  $health = Invoke-RestMethod "$api/health/db"
  if ($health.database -ne 'connected') { throw 'Database belum terhubung. Nyalakan MySQL di Laragon.' }

  $superEmail = Read-Host 'Email Super Admin'
  $superPassword = Read-SecretText 'Kata sandi Super Admin'
  $loginBody = @{ email = $superEmail; password = $superPassword } | ConvertTo-Json -Compress
  $null = Invoke-RestMethod "$api/auth/login" -Method Post -ContentType 'application/json' `
    -Body $loginBody -SessionVariable adminSession
  $superPassword = $null
  $loginBody = $null
  Write-Host 'Login Super Admin berhasil.' -ForegroundColor Green

  $organizationName = Read-Host 'Nama organisasi baru'
  $organizationType = (Read-Host 'Jenis organisasi: BEM, SEMA, HIMPUNAN, atau UKM').ToUpperInvariant()
  if ($organizationType -notin @('BEM', 'SEMA', 'HIMPUNAN', 'UKM')) {
    throw 'Jenis organisasi harus BEM, SEMA, HIMPUNAN, atau UKM.'
  }
  $organizationBody = @{ name = $organizationName; type = $organizationType } | ConvertTo-Json -Compress
  $organization = Invoke-RestMethod "$api/admin/organizations" -Method Post -WebSession $adminSession `
    -ContentType 'application/json' -Body $organizationBody
  $organizationId = $organization.organization.id
  Write-Host "Organisasi dibuat. ID: $organizationId" -ForegroundColor Green

  foreach ($role in @('admin_ormawa', 'pic_ormawa')) {
    $label = if ($role -eq 'admin_ormawa') { 'Admin Ormawa' } else { 'PIC' }
    $name = Read-Host "Nama $label"
    $userEmail = Read-Host "Email kampus $label"
    $userPassword = Read-SecretText "Kata sandi $label (minimal 12 karakter)"
    $userBody = @{
      name = $name
      email = $userEmail
      password = $userPassword
      role = $role
      organizationId = $organizationId
      reason = 'Pembuatan akun uji'
    } | ConvertTo-Json -Compress
    $created = Invoke-RestMethod "$api/admin/users" -Method Post -WebSession $adminSession `
      -ContentType 'application/json' -Body $userBody
    $userPassword = $null
    $userBody = $null
    Write-Host "$label dibuat: $($created.user.email)" -ForegroundColor Green
  }

  $createStudent = (Read-Host 'Buat akun Mahasiswa juga? (y/n)').ToLowerInvariant()
  if ($createStudent -eq 'y') {
    $programName = Read-Host 'Nama program studi'
    $programBody = @{ name = $programName } | ConvertTo-Json -Compress
    try {
      $program = Invoke-RestMethod "$api/admin/study-programs" -Method Post -WebSession $adminSession `
        -ContentType 'application/json' -Body $programBody
      $programId = $program.studyProgram.id
    } catch {
      if ([int]$_.Exception.Response.StatusCode -ne 409) { throw }
      $programs = Invoke-RestMethod "$api/admin/study-programs" -WebSession $adminSession
      $match = $programs.studyPrograms | Where-Object { $_.name -eq $programName } | Select-Object -First 1
      if (-not $match) { throw }
      $programId = $match.id
    }

    $studentEmail = Read-Host 'Email mahasiswa (@student.uisi.ac.id)'
    $year = [int](Read-Host 'Tahun angkatan, contoh 2023')
    $studentBody = @{ email = $studentEmail; studyProgramId = $programId; enrollmentYear = $year } | ConvertTo-Json -Compress
    $student = Invoke-RestMethod "$api/admin/students" -Method Post -WebSession $adminSession `
      -ContentType 'application/json' -Body $studentBody
    $studentId = $student.students[0].id

    $studentName = Read-Host 'Nama mahasiswa'
    $studentPassword = Read-SecretText 'Kata sandi mahasiswa (minimal 12 karakter)'
    $accountBody = @{ name = $studentName; password = $studentPassword; reason = 'Pembuatan akun uji' } | ConvertTo-Json -Compress
    $account = Invoke-RestMethod "$api/admin/students/$studentId/account" -Method Post -WebSession $adminSession `
      -ContentType 'application/json' -Body $accountBody
    $studentPassword = $null
    $accountBody = $null
    Write-Host "Akun Mahasiswa dibuat: $($account.student.email)" -ForegroundColor Green
  }

  Write-Host 'Selesai. Anda dapat login memakai email dan kata sandi yang tadi dimasukkan.' -ForegroundColor Green
} catch {
  $message = $_.Exception.Message
  if ($_.ErrorDetails -and $_.ErrorDetails.Message) { $message = $_.ErrorDetails.Message }
  Write-Host "Gagal: $message" -ForegroundColor Red
  exit 1
}
