# Ruang Reka frontend

Frontend React + Vite untuk katalog desain digital.

## Menjalankan lokal

1. Pastikan MongoDB berjalan dan root `.env` telah dikonfigurasi.
2. Dari folder repository, jalankan `npm run seed` untuk mengisi akun dan katalog demo.
3. Jalankan backend di terminal pertama dengan `npm run dev` dari root repository.
4. Salin `.env.example` di folder ini menjadi `.env` bila URL API berbeda dari `http://localhost:4000/api`.
5. Jalankan `npm run dev` dari folder `frontend`, lalu buka URL yang dicetak Vite.

Akun lokal dari seed: `admin@example.com / Admin12345` untuk mengelola produk, atau `pembeli1@example.com / User12345` untuk menguji alur pembeli. Login menggunakan email, bukan username. Jika akun demo lama gagal login, jalankan ulang `npm run seed` dari root repository; seed akan menyinkronkan password dan role tiga akun demo saja. Pendaftaran meminta nama pengguna, email, dan password. Email akun menjadi alamat checkout dan penerima tautan desain setelah pembayaran. Ganti kredensial demo sebelum deployment dan konfigurasi SMTP di backend untuk mengaktifkan pengiriman.

## Fitur

- Katalog publik sebagai halaman utama dengan pencarian, filter kategori, dan pagination; jumlah kolom produk menyesuaikan ponsel, tablet, dan laptop.
- Setiap produk memiliki halaman tersendiri di `/design/:slug`, berisi preview besar, harga, deskripsi, tombol beli langsung, dan tombol tambah ke troli.
- Keranjang, login/registrasi, checkout Midtrans, riwayat pembelian, dan tautan desain setelah pembayaran lunas.
- CRUD produk melalui panel admin. Hapus produk menggunakan endpoint backend yang mengarsipkan produk, agar riwayat transaksi tetap tersimpan.
- URL API backend dapat diatur melalui `VITE_API_URL`.

Build dan lint dengan `npm run build` dan `npm run lint`.
