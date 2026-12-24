# SPMB3

Aplikasi SPMB berbasis Next.js dengan MySQL/MariaDB Laragon.

## Menjalankan di Laragon

1. Buka Laragon dan klik **Start All** (pastikan MySQL aktif).
2. Jalankan seluruh isi `database.sql` di HeidiSQL. File tersebut membuat database serta tabel autentikasi, pendaftar, seleksi, jadwal, pengumuman, pembayaran, dan pengaturan.
3. Periksa `.env.local`. Nilai awal menggunakan konfigurasi Laragon standar: `root`, tanpa password, dan port `3306`. Sesuaikan jika konfigurasi Laragon berbeda. Atur `ADMIN_INVITE_CODE` dan `KEPALA_SEKOLAH_INVITE_CODE` ke kode rahasia terpisah yang hanya dibagikan kepada masing-masing pengelola.
4. Dari terminal di folder proyek, jalankan:

   ```bash
   npm run dev
   ```

5. Buka [http://localhost:3000](http://localhost:3000) untuk mendaftar atau login sebagai Admin, Kepala Sekolah, atau Siswa. Admin mendapat dashboard untuk mengelola pendaftar, nilai seleksi, jadwal, pengumuman, laporan, pembayaran, dan pengaturan. Kepala Sekolah mendapat dashboard pemantauan tanpa akses ubah data. Siswa mendapat portal untuk melengkapi biodata, mengunggah berkas, memilih metode pembayaran, melihat jadwal dan pengumuman, serta mengatur profil dan kata sandi. Berkas disimpan privat di folder `.private`, bukan di folder publik. Pembayaran saat ini diverifikasi manual oleh Admin setelah bukti diunggah; integrasi VA/QRIS otomatis membutuhkan payment gateway sekolah. Pendaftar Siswa yang membuat akun otomatis muncul pada daftar pendaftar. Pendaftaran Admin dan Kepala Sekolah masing-masing memerlukan kode undangan di `.env.local`; email dan NIP/NISN yang digunakan harus unik.

Gunakan [http://localhost:3000/api/db-check](http://localhost:3000/api/db-check) untuk memeriksa koneksi dan semua tabel aplikasi. Respons `{"connected":true,"database":"spmb3","schemaReady":true}` menandakan database siap digunakan. Jika `schemaReady` bernilai `false`, jalankan `database.sql` di HeidiSQL; jika koneksi gagal, pastikan MySQL berjalan dan `.env.local` sesuai konfigurasi Laragon.

## Halaman Login dan Pendaftaran

Setiap jenis akun memiliki halaman login dan pendaftaran tersendiri:

- Siswa: `/siswa/login` dan `/siswa/daftar` (halaman utama `/` membuka login siswa).
- Admin: `/admin/login` dan `/admin/daftar`.
- Kepala Sekolah: `/kepala-sekolah/login` dan `/kepala-sekolah/daftar`.

Next.js dijalankan oleh Node.js di port 3000; folder ini berada di `C:\laragon\www` dan menggunakan layanan MySQL dari Laragon. Untuk perubahan konfigurasi `.env.local`, mulai ulang `npm run dev`.

## Perintah

```bash
npm run dev
npm run lint
npm run build
```
