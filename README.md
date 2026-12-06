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
2. Jalankan file SQL melalui klien MySQL. Contoh di prompt MySQL: `SOURCE D:/SIKAT-ORMAWA/backend/db/schema.sql;`.
3. Salin `backend/.env.example` ke `backend/.env`, lalu isi kredensial MySQL lokal. Jangan commit file `.env`.
4. Jalankan:

```powershell
npm.cmd --prefix backend install
npm.cmd --prefix backend run dev
```

Cek `http://localhost:3001/api/health` untuk status server dan `http://localhost:3001/api/health/db` untuk koneksi database. Vite meneruskan request `/api` ke backend lokal.

## Status implementasi

- Backend saat ini hanya menyediakan pemeriksaan kesehatan server dan database. Belum ada autentikasi, otorisasi per organisasi, atau API kegiatan.
- Halaman frontend masih memakai data contoh dari `src/data/events.ts`; modal login/daftar masih simulasi.
- Langkah berikutnya: autentikasi email kampus dengan data uji sintetis, penetapan peran oleh super admin, dan pembatasan akses di server berdasarkan organisasi. Setelah itu, implementasikan pengajuan dan persetujuan kegiatan.
- Fitur peserta eksternal, tiket berbayar, dan pembayaran dalam schema masih rancangan tambahan. Ruang lingkup MVP mengikuti PRD sampai ada keputusan tim.
