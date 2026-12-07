# SIKAT ORMAWA

Frontend React/Vite dan fondasi backend Node.js/MySQL untuk sistem kegiatan organisasi kemahasiswaan UISI.

## Menjalankan frontend

```powershell
npm.cmd install
npm.cmd run dev
```

## Menjalankan backend

Persyaratan: Node.js 22+, MySQL 8.0.16+, dan database lokal yang masih kosong untuk pemasangan schema awal.

1. Tinjau [schema awal](backend/db/schema.sql). Schema ini disalin dari rancangan v0.4 dan **hanya boleh dijalankan pada database kosong**. File tersebut membuat database `sikat_ormawa` dan tabelnya; belum berupa migration untuk memperbarui database yang sudah ada.
2. Jalankan file SQL melalui klien MySQL. Contoh di prompt MySQL: `SOURCE D:/SIKAT-ORMAWA/backend/db/schema.sql;`. Lalu jalankan `SOURCE D:/SIKAT-ORMAWA/backend/db/migrations/001_auth_sessions.sql;` untuk tabel sesi login.
3. Salin `backend/.env.example` ke `backend/.env`, lalu isi kredensial MySQL lokal. Jangan commit file `.env`.
4. Jalankan:

```powershell
npm.cmd --prefix backend install
npm.cmd --prefix backend run dev
```

Cek `http://localhost:3001/api/health` untuk status server dan `http://localhost:3001/api/health/db` untuk koneksi database. Vite meneruskan request `/api` ke backend lokal.

Untuk unggahan dokumen, set `UPLOAD_DIR` di `backend/.env` ke folder yang dapat ditulisi oleh proses Node.js. Contoh Windows: `UPLOAD_DIR=D:/SIKAT-ORMAWA/backend/uploads/events`. Contoh uji lokal: `UPLOAD_DIR=D:/SIKAT-ORMAWA/tmp/uploads/events`.

### Menyalakan MySQL dengan Laragon di Windows

1. Buka Laragon dan klik **Start All** atau **Start MySQL**.
2. Buka terminal Laragon, jalankan `mysql -u root -p`, lalu masukkan kata sandi root lokal. Pada instalasi tanpa kata sandi, tekan Enter.
3. Jalankan kedua perintah `SOURCE` di atas dari prompt MySQL. Jangan mengulang `schema.sql` pada database yang sudah berisi tabel.
4. Buat akun database untuk aplikasi sesuai kebijakan lokal Anda, lalu isi `DB_USER` dan `DB_PASSWORD` pada `backend/.env`. Untuk uji lokal, Anda juga bisa memakai kredensial MySQL lokal yang sudah ada.
5. Jalankan backend dan pastikan `/api/health/db` mengembalikan `{"status":"ok","database":"connected"}`.

### Akun super admin awal

Setelah schema dan migration terpasang, isi `BOOTSTRAP_NAME`, `BOOTSTRAP_EMAIL` (alamat UISI), dan `BOOTSTRAP_PASSWORD` (minimal 12 karakter) pada `backend/.env`. Jalankan `npm.cmd --prefix backend run bootstrap:admin` **sekali saja**, lalu hapus tiga variabel bootstrap tersebut dari `.env`. Password di-hash sebelum disimpan. Login melalui modal frontend atau `POST /api/auth/login` dengan email dan password tersebut.

### API super admin

Semua endpoint berikut memakai sesi login super admin. Perubahan peran dan status meminta `reason` dan dicatat di `activity_logs`.

| Endpoint | Isi utama |
| --- | --- |
| `GET /api/admin/organizations` | Daftar organisasi |
| `POST /api/admin/organizations` | `name`, `type` (`BEM`, `SEMA`, `HIMPUNAN`, `UKM`), `abbreviation` dan `description` opsional |
| `PATCH /api/admin/organizations/:organizationId/status` | `isActive` (boolean), `reason` |
| `GET /api/admin/users` | Daftar akun beserta penetapan peran aktif (maksimal 500 baris) |
| `POST /api/admin/users` | `name`, `email`, `password`, `role` (`admin_ormawa` atau `pic_ormawa`), `organizationId`, `reason` |
| `PATCH /api/admin/users/:userId/status` | `isActive` (boolean), `reason`; penonaktifan mengakhiri sesi pengguna |
| `POST /api/admin/users/:userId/roles` | `role`, `organizationId`, `reason` |
| `POST /api/admin/role-assignments/:assignmentId/revoke` | `reason` |
| `GET /api/admin/study-programs` | Daftar program studi |
| `POST /api/admin/study-programs` | `name` |
| `GET /api/admin/students?page=1` | Data mahasiswa, 100 per halaman |
| `POST /api/admin/students` | `email` (`@student.uisi.ac.id`), `studyProgramId`, `enrollmentYear` |
| `POST /api/admin/students/import` | `students`: array berisi 1–500 data mahasiswa; seluruh batch dibatalkan jika ada data tidak valid atau email ganda |
| `POST /api/admin/students/:studentId/account` | `reason`; untuk akun baru juga perlu `name` dan `password`. Jika email sudah punya akun aktif, akun tersebut dihubungkan ke data mahasiswa. |

### API pengajuan kegiatan

Admin Ormawa dan PIC harus mempunyai peran aktif pada organisasi di URL. Semua waktu dikirim dalam ISO 8601 beserta zona waktu. Dokumen proposal dan KAK harus PDF dan maksimal 10 MB.

| Endpoint | Fungsi |
| --- | --- |
| `POST /api/organizations/:organizationId/events` | Buat draft kegiatan dengan `title`, `description`, `location`, `startAt`, `endAt`, `quota`, `sessions`, dan `targets`; `registrationStart`, `registrationEnd`, `requirements`, `categoryId` opsional |
| `PUT /api/organizations/:organizationId/events/:eventId` | Ubah draft atau pengajuan yang diminta revisi |
| `POST /api/organizations/:organizationId/events/:eventId/documents?type=proposal` | Unggah PDF proposal; kirim body file mentah dengan `Content-Type: application/pdf` |
| `POST /api/organizations/:organizationId/events/:eventId/documents?type=kak` | Unggah PDF KAK |
| `GET /api/organizations/:organizationId/events/:eventId/documents/:documentId` | Unduh dokumen untuk Admin/PIC organisasi terkait |
| `POST /api/organizations/:organizationId/events/:eventId/submit` | Ajukan setelah proposal dan KAK tersedia |
| `POST /api/organizations/:organizationId/events/:eventId/review` | Keputusan PIC dengan `decision` (`approved`, `revision`, `rejected`); `notes` wajib untuk revisi/penolakan |
| `GET /api/organizations/:organizationId/events/:eventId` | Lihat rincian, sesi, sasaran, dan dokumen |

### API kegiatan publik

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/events?page=1&pageSize=12` | Daftar kegiatan disetujui dan organisasi aktif; mendukung `categoryId` dan `q` |
| `GET /api/event-categories` | Kategori yang mempunyai kegiatan publik |
| `GET /api/events/:eventId` | Detail kegiatan beserta sesi dan sasaran |

Pengunjung tanpa login hanya melihat kegiatan dengan sasaran umum. Mahasiswa yang login melihat sasaran umum dan kegiatan yang cocok dengan program studi/angkatan pada data mahasiswa. Respons daftar memiliki `events`, `page`, `pageSize`, `total`, dan `totalPages`.

### API kalender

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/calendar?from=2026-12-01&to=2026-12-31` | Kalender publik: kegiatan disetujui dan sasaran sesuai pengunjung; mahasiswa login mendapat sasaran program studi/angkatan yang cocok |
| `GET /api/organizations/:organizationId/calendar?from=2026-12-01&to=2026-12-31` | Kalender internal organisasi untuk Admin Ormawa/PIC; memuat semua status |

Tanggal `from` dan `to` wajib berformat `YYYY-MM-DD`; rentang maksimal 367 hari. Setiap kegiatan menyertakan sesi yang waktunya beririsan dengan rentang kalender. Saat membuat atau mengubah draft, API menolak jadwal sesi yang bertabrakan dengan sesi kegiatan lain pada organisasi yang sama atau lokasi yang sama, dengan HTTP 409 dan rincian benturan.

### API notifikasi

Semua endpoint memerlukan login dan hanya mengembalikan notifikasi milik akun yang sedang masuk.

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/notifications?page=1&pageSize=20` | Daftar notifikasi, jumlah total, dan `unreadCount`; filter `unreadOnly=true` opsional |
| `PATCH /api/notifications/:notificationId/read` | Tandai satu notifikasi sebagai dibaca |
| `POST /api/notifications/read-all` | Tandai semua notifikasi akun sebagai dibaca |

Respons daftar memakai `notifications`, `page`, `pageSize`, `total`, `totalPages`, dan `unreadCount`. Frontend dapat memakai `unreadCount` untuk badge inbox.

Pengajuan dan keputusan dicatat di `activity_logs`; notifikasi dibuat untuk PIC terkait dan Admin pengaju. Persetujuan mengisi `published_at`. Berkas disimpan di folder `UPLOAD_DIR` dan tidak masuk Git.

Contoh: `POST /api/admin/organizations` dengan JSON `{"name":"UKM Contoh","type":"UKM"}`. Pemanggil harus sudah login lewat `POST /api/auth/login`; cookie sesi dikirim otomatis oleh browser pada origin yang sama. Belum ada halaman administrasi pada frontend.

## Status implementasi

- Backend menyediakan login email/password untuk akun yang sudah dibuat, sesi database, logout, profil akun, dan pembatasan akses organisasi pada `GET /api/organizations/:organizationId/events`. Ini **belum integrasi SSO UISI**.
- Halaman kegiatan frontend masih memakai data contoh dari `src/data/events.ts`; endpoint publik sudah tersedia untuk integrasi frontend. Halaman administrasi dan integrasi UI pengajuan belum tersedia.
- Alur pengajuan dan persetujuan tersedia sebagai API, termasuk unggah dokumen PDF. Fitur tersebut telah diuji dengan database dan akun sintetis.
- Super admin dapat membuat/menonaktifkan organisasi dan akun Admin Ormawa/PIC, menetapkan/mencabut peran, mengimpor data mahasiswa, serta mengaktifkan akun mahasiswa melalui API. Langkah berikutnya: API daftar publik dan pendaftaran peserta.
- Fitur peserta eksternal, tiket berbayar, dan pembayaran dalam schema masih rancangan tambahan. Ruang lingkup MVP mengikuti PRD sampai ada keputusan tim.
