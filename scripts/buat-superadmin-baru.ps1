$ErrorActionPreference = 'Stop'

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
  $env:NEW_SUPERADMIN_NAME = Read-Host 'Nama Super Admin baru'
  $env:NEW_SUPERADMIN_EMAIL = Read-Host 'Email UISI Super Admin baru'
  $env:NEW_SUPERADMIN_PASSWORD = Read-SecretText 'Kata sandi baru (minimal 12 karakter)'
  npm.cmd --prefix backend run admin:create-super
  if ($LASTEXITCODE -ne 0) { throw 'Pembuatan akun gagal. Periksa pesan di atas.' }
} finally {
  Remove-Item Env:NEW_SUPERADMIN_NAME -ErrorAction SilentlyContinue
  Remove-Item Env:NEW_SUPERADMIN_EMAIL -ErrorAction SilentlyContinue
  Remove-Item Env:NEW_SUPERADMIN_PASSWORD -ErrorAction SilentlyContinue
}
