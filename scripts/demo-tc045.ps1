$ErrorActionPreference = 'Stop'
$apiBase = 'http://localhost:3001'
$organizationId = 4
$eventId = $null
$stage = 'Persiapan'

function Show-ApiError([string]$Step, $ErrorRecord) {
    $status = 0
    if ($ErrorRecord.Exception.Response) {
        try { $status = [int]$ErrorRecord.Exception.Response.StatusCode } catch { }
    }
    Write-Host "GAGAL pada tahap: $Step" -ForegroundColor Red
    if ($status) { Write-Host "HTTP $status" -ForegroundColor Red }
    if ($ErrorRecord.ErrorDetails.Message) {
        Write-Host $ErrorRecord.ErrorDetails.Message
    }
    else {
        Write-Host $ErrorRecord.Exception.Message
    }
}

try {
    $health = Invoke-RestMethod -Uri "$apiBase/api/health/db" -Method Get
    if ($health.database -ne 'connected') {
        throw 'Database belum terhubung. Nyalakan MySQL/Laragon dan backend terlebih dahulu.'
    }
    Write-Host 'Database terhubung.' -ForegroundColor Green

    $stage = 'Login Admin Ormawa'
    $adminCredential = Get-Credential -Message 'Masukkan akun Admin Ormawa organisasi 4'
    $adminLoginData = @{
        email = $adminCredential.UserName
        password = $adminCredential.GetNetworkCredential().Password
    }
    $adminLoginBody = ConvertTo-Json -InputObject $adminLoginData -Compress
    $adminLogin = Invoke-RestMethod -Uri "$apiBase/api/auth/login" -Method Post `
        -ContentType 'application/json' -Body $adminLoginBody -SessionVariable adminSession
    $adminLoginData = $null
    $adminLoginBody = $null
    $adminCredential = $null

    $hasAdminRole = @($adminLogin.user.roles | Where-Object {
        $_.role -eq 'admin_ormawa' -and [int]$_.organizationId -eq $organizationId
    }).Count -gt 0
    if (-not $hasAdminRole) {
        throw 'Akun harus memiliki role admin_ormawa pada organisasi 4.'
    }
    Write-Host 'Login Admin Ormawa berhasil.' -ForegroundColor Green

    $stage = 'Membuat kegiatan'
    $created = $null
    for ($dayOffset = 60; $dayOffset -le 90 -and -not $created; $dayOffset++) {
        $startAt = (Get-Date).Date.AddDays($dayOffset).AddHours(9)
        $endAt = $startAt.AddHours(3)
        $startText = $startAt.ToString('yyyy-MM-ddTHH:mm:sszzz')
        $endText = $endAt.ToString('yyyy-MM-ddTHH:mm:sszzz')
        $eventData = @{
            title = 'Seminar End-to-End QA'
            description = 'Seminar pengujian alur end-to-end SIKAT ORMAWA.'
            location = 'Ruang Uji End-to-End'
            startAt = $startText
            endAt = $endText
            quota = 30
            requirements = 'Terbuka bagi seluruh mahasiswa UISI.'
            sessions = @(@{
                name = 'Sesi utama'
                startAt = $startText
                endAt = $endText
            })
            targets = @(@{ type = 'all' })
        }
        $eventBody = ConvertTo-Json -InputObject $eventData -Depth 8 -Compress
        try {
            $created = Invoke-RestMethod -Uri "$apiBase/api/organizations/$organizationId/events" `
                -Method Post -ContentType 'application/json' -Body $eventBody -WebSession $adminSession
        }
        catch {
            $status = 0
            if ($_.Exception.Response) {
                try { $status = [int]$_.Exception.Response.StatusCode } catch { }
            }
            if ($status -ne 409) { throw }
            Write-Host "Jadwal $($startAt.ToString('yyyy-MM-dd')) bentrok; mencoba hari berikutnya." -ForegroundColor Yellow
        }
    }
    if (-not $created) {
        throw 'Tidak ditemukan jadwal kosong dalam 31 hari percobaan.'
    }
    $eventId = $created.event.id
    Write-Host "Kegiatan dibuat: ID $eventId, status $($created.event.status)." -ForegroundColor Green

    $stage = 'Memilih dokumen PDF'
    $proposalPath = Read-Host 'Tempel path lengkap file Proposal PDF yang valid'
    $kakPath = Read-Host 'Tempel path lengkap file KAK PDF yang valid'
    foreach ($filePath in @($proposalPath, $kakPath)) {
        if (-not (Test-Path -LiteralPath $filePath -PathType Leaf)) {
            throw "File tidak ditemukan: $filePath"
        }
        $file = Get-Item -LiteralPath $filePath
        if ($file.Length -ge 10MB) {
            throw "Ukuran file harus kurang dari 10 MB: $($file.Name)"
        }
        if ($file.Extension -ne '.pdf') {
            throw "File harus berekstensi .pdf: $($file.Name)"
        }
        $stream = [System.IO.File]::OpenRead($file.FullName)
        try {
            $header = New-Object byte[] 5
            $read = $stream.Read($header, 0, 5)
            if ($read -ne 5 -or [System.Text.Encoding]::ASCII.GetString($header) -ne '%PDF-') {
                throw "Berkas bukan PDF valid: $($file.Name)"
            }
        }
        finally {
            $stream.Dispose()
        }
    }

    $stage = 'Unggah Proposal'
    $proposalUpload = Invoke-RestMethod `
        -Uri "$apiBase/api/organizations/$organizationId/events/$eventId/documents?type=proposal" `
        -Method Post -ContentType 'application/pdf' -InFile $proposalPath -WebSession $adminSession
    Write-Host "Proposal terunggah: dokumen ID $($proposalUpload.document.id)." -ForegroundColor Green

    $stage = 'Unggah KAK'
    $kakUpload = Invoke-RestMethod `
        -Uri "$apiBase/api/organizations/$organizationId/events/$eventId/documents?type=kak" `
        -Method Post -ContentType 'application/pdf' -InFile $kakPath -WebSession $adminSession
    Write-Host "KAK terunggah: dokumen ID $($kakUpload.document.id)." -ForegroundColor Green

    $stage = 'Memeriksa dokumen tersimpan'
    $detail = Invoke-RestMethod -Uri "$apiBase/api/organizations/$organizationId/events/$eventId" `
        -Method Get -WebSession $adminSession
    $types = @($detail.documents | ForEach-Object { $_.type })
    if (($types -notcontains 'proposal') -or ($types -notcontains 'kak')) {
        throw 'Proposal dan KAK belum sama-sama tercatat pada kegiatan.'
    }
    Write-Host 'Proposal dan KAK tercatat:' -ForegroundColor Green
    $detail.documents | Format-Table id, type, fileName, version

    $stage = 'Mengajukan kegiatan'
    $submitted = Invoke-RestMethod -Uri "$apiBase/api/organizations/$organizationId/events/$eventId/submit" `
        -Method Post -ContentType 'application/json' -Body '{}' -WebSession $adminSession
    if ($submitted.event.status -ne 'submitted') {
        throw "Status pengajuan tidak sesuai: $($submitted.event.status)"
    }
    Write-Host "Pengajuan terkirim. Status: $($submitted.event.status)." -ForegroundColor Green

    $stage = 'Logout Admin Ormawa'
    Invoke-RestMethod -Uri "$apiBase/api/auth/logout" -Method Post -WebSession $adminSession | Out-Null
    Write-Host 'Sesi Admin Ormawa sudah logout.' -ForegroundColor Green

    $stage = 'Login PIC Ormawa'
    $picCredential = Get-Credential -Message 'Masukkan akun PIC Ormawa organisasi 4'
    $picLoginData = @{
        email = $picCredential.UserName
        password = $picCredential.GetNetworkCredential().Password
    }
    $picLoginBody = ConvertTo-Json -InputObject $picLoginData -Compress
    $picLogin = Invoke-RestMethod -Uri "$apiBase/api/auth/login" -Method Post `
        -ContentType 'application/json' -Body $picLoginBody -SessionVariable picSession
    $picLoginData = $null
    $picLoginBody = $null
    $picCredential = $null
    $hasPicRole = @($picLogin.user.roles | Where-Object {
        $_.role -eq 'pic_ormawa' -and [int]$_.organizationId -eq $organizationId
    }).Count -gt 0
    if (-not $hasPicRole) {
        throw 'Akun harus memiliki role pic_ormawa pada organisasi 4.'
    }
    Write-Host 'Login PIC Ormawa berhasil.' -ForegroundColor Green

    $stage = 'Memeriksa pengajuan sebagai PIC'
    $picDetail = Invoke-RestMethod -Uri "$apiBase/api/organizations/$organizationId/events/$eventId" `
        -Method Get -WebSession $picSession
    if ($picDetail.event.status -ne 'submitted') {
        throw "PIC melihat status yang tidak diharapkan: $($picDetail.event.status)"
    }
    $picDetail.event | Format-List id, title, status
    $picDetail.documents | Format-Table id, type, fileName, version

    $stage = 'Persetujuan PIC'
    $approvalBody = ConvertTo-Json -InputObject @{ decision = 'approved' } -Compress
    $approved = Invoke-RestMethod -Uri "$apiBase/api/organizations/$organizationId/events/$eventId/review" `
        -Method Post -ContentType 'application/json' -Body $approvalBody -WebSession $picSession
    if ($approved.event.status -ne 'approved') {
        throw "Status persetujuan tidak sesuai: $($approved.event.status)"
    }
    Write-Host 'Kegiatan disetujui; backend memublikasikannya otomatis.' -ForegroundColor Green

    $stage = 'Memverifikasi Guest tanpa login'
    $guestUri = "$apiBase/api/events?q=Seminar%20End-to-End%20QA"
    $guestResult = Invoke-RestMethod -Uri $guestUri -Method Get
    $guestEvent = @($guestResult.events | Where-Object { [int]$_.id -eq [int]$eventId })
    if (-not $guestEvent.Count) {
        throw 'Kegiatan belum terlihat pada daftar publik Guest.'
    }
    Write-Host 'Kegiatan terlihat oleh Guest:' -ForegroundColor Green
    $guestEvent | Format-Table id, title, organization, startAt, endAt

    Write-Host ''
    Write-Host 'Bukti UI Guest: buka jendela Incognito, kunjungi http://localhost:5173/jelajahi, cari Seminar End-to-End QA, lalu ambil screenshot.' -ForegroundColor Cyan
    Read-Host 'Tekan Enter setelah pemeriksaan Guest selesai' | Out-Null

    $stage = 'Login Mahasiswa'
    $studentCredential = Get-Credential -Message 'Masukkan akun Mahasiswa aktif'
    $studentLoginData = @{
        email = $studentCredential.UserName
        password = $studentCredential.GetNetworkCredential().Password
    }
    $studentLoginBody = ConvertTo-Json -InputObject $studentLoginData -Compress
    $studentLogin = Invoke-RestMethod -Uri "$apiBase/api/auth/login" -Method Post `
        -ContentType 'application/json' -Body $studentLoginBody -SessionVariable studentSession
    $studentLoginData = $null
    $studentLoginBody = $null
    $studentCredential = $null
    $isStudent = @($studentLogin.user.roles | Where-Object { $_.role -eq 'mahasiswa' }).Count -gt 0
    if (-not $isStudent) {
        throw 'Akun yang dipakai tidak memiliki role mahasiswa.'
    }

    $stage = 'Memverifikasi Mahasiswa'
    $studentResult = Invoke-RestMethod -Uri $guestUri -Method Get -WebSession $studentSession
    $studentEvent = @($studentResult.events | Where-Object { [int]$_.id -eq [int]$eventId })
    if (-not $studentEvent.Count) {
        throw 'Kegiatan tidak terlihat bagi mahasiswa. Pastikan profil mahasiswa sudah terhubung.'
    }
    Write-Host 'Kegiatan terlihat oleh Mahasiswa:' -ForegroundColor Green
    $studentEvent | Format-Table id, title, organization, startAt, endAt

    Write-Host ''
    Write-Host "TC-045 LULUS. Event ID $eventId telah dibuat, diajukan, disetujui, dan terlihat oleh Guest serta Mahasiswa." -ForegroundColor Green
}
catch {
    Show-ApiError $stage $_
    if ($stage -like 'Unggah*') {
        Write-Host 'TC-045 BLOCKED pada unggah dokumen. Simpan error dan screenshot; jangan lanjutkan submit/approval.' -ForegroundColor Yellow
    }
    elseif ($eventId) {
        Write-Host "Event ID $eventId mungkin masih tersimpan. Periksa statusnya sebelum mengulang agar tidak membuat duplikat." -ForegroundColor Yellow
    }
    exit 1
}
