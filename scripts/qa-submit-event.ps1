$ErrorActionPreference = 'Stop'
$apiBase = 'http://localhost:3001'
$organizationId = 4
$eventId = 1
$temporaryFiles = @()

try {
    $eventSession = Get-Variable -Name 'adminSession' -ValueOnly -Scope Global -ErrorAction SilentlyContinue
    if (-not $eventSession) {
        throw 'Sesi Admin belum ada. Jalankan .\scripts\qa-login-admin.ps1 di jendela PowerShell ini terlebih dahulu.'
    }

    $login = Invoke-RestMethod -Uri "$apiBase/api/auth/me" -Method Get -WebSession $eventSession
    $loggedInUser = $login.user

    $hasAdminRole = @($loggedInUser.roles | Where-Object {
        $_.role -eq 'admin_ormawa' -and [int]$_.organizationId -eq $organizationId
    }).Count -gt 0
    if (-not $hasAdminRole) {
        throw "Akun harus memiliki role admin_ormawa pada organisasi $organizationId."
    }

    $details = Invoke-RestMethod -Uri "$apiBase/api/organizations/$organizationId/events/$eventId" `
        -Method Get -WebSession $eventSession
    if ($details.event.status -notin @('draft', 'revision')) {
        Write-Host "Kegiatan ID ${eventId} berstatus '$($details.event.status)' dan tidak dapat disubmit ulang."
        exit 0
    }

    $proposalPath = Join-Path $env:TEMP "hima-mg-$eventId-proposal.pdf"
    $kakPath = Join-Path $env:TEMP "hima-mg-$eventId-kak.pdf"
    $temporaryFiles = @($proposalPath, $kakPath)
    [System.IO.File]::WriteAllBytes($proposalPath,
        [System.Text.Encoding]::ASCII.GetBytes("%PDF-1.4`r`nProposal sampel HIMA MG`r`n"))
    [System.IO.File]::WriteAllBytes($kakPath,
        [System.Text.Encoding]::ASCII.GetBytes("%PDF-1.4`r`nKAK sampel HIMA MG`r`n"))

    $documentTypes = @($details.documents | ForEach-Object { $_.type })
    foreach ($uploadType in @('proposal', 'kak')) {
        if ($documentTypes -contains $uploadType) {
            Write-Host "Dokumen $uploadType sudah ada; dilewati."
            continue
        }
        $filePath = if ($uploadType -eq 'proposal') { $proposalPath } else { $kakPath }
        $upload = Invoke-RestMethod -Uri "$apiBase/api/organizations/$organizationId/events/$eventId/documents?type=$uploadType" `
            -Method Post -ContentType 'application/pdf' -InFile $filePath -WebSession $eventSession
        Write-Host "Dokumen $uploadType berhasil diunggah (ID $($upload.document.id))." -ForegroundColor Green
    }

    $submitted = Invoke-RestMethod -Uri "$apiBase/api/organizations/$organizationId/events/$eventId/submit" `
        -Method Post -ContentType 'application/json' -Body '{}' -WebSession $eventSession
    Write-Host 'Pengajuan berhasil dikirim:' -ForegroundColor Green
    $submitted.event | Format-List
    Write-Host 'PDF sampel ini hanya untuk menguji penerimaan API; backend saat ini memeriksa header %PDF-.'
}
catch {
    Write-Host "Gagal: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails.Message) { Write-Host $_.ErrorDetails.Message }
    elseif ($_.Exception.Response) {
        Write-Host "HTTP $([int]$_.Exception.Response.StatusCode)"
    }
    exit 1
}
finally {
    foreach ($file in $temporaryFiles) {
        if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file -Force }
    }
}
