# Toko Desain Digital

Backend Express 5 dan MongoDB untuk menjual desain digital siap pakai. Pembayaran menggunakan Midtrans Snap. Siapkan `.env` dari `.env.example`, lalu isi koneksi database, JWT secret, dan kunci Midtrans dari dashboard. Jalankan dengan `npm run dev`.

## Arsitektur backend

Proyek menggunakan pola MVC berlapis:

- `routes/` mendefinisikan endpoint REST dan memasang middleware akses.
- `controllers/` menangani request/response dan validasi input HTTP.
- `services/` mengisolasi integrasi layanan eksternal, termasuk Midtrans.
- `models/` mendefinisikan schema, validasi, index, dan relasi MongoDB.
- `middlewares/` menangani autentikasi JWT, role, rate limit, logging, dan error API.

Alur request: **Route → Middleware → Controller → Service/Model → MongoDB atau Midtrans**.

## Pemodelan NoSQL

MongoDB memakai tiga koleksi utama. `User` menyimpan akun dan role; password hanya disimpan sebagai hash bcrypt. `Design` menyimpan katalog serta harga, dengan tautan distribusi disembunyikan dari query publik. `Purchase` mereferensikan pemilik melalui `userId` dan menyimpan item sebagai embedded snapshot berisi judul, slug, serta harga saat dibeli. Snapshot menjaga riwayat transaksi tetap benar walau harga katalog berubah, sementara `designId` tetap mereferensikan produk untuk pemeriksaan akses unduhan.

## Autentikasi dan keamanan API

Autentikasi bersifat stateless: pelanggan dan admin login memakai email/password, login mengembalikan JWT bertanda tangan HS256 dengan masa berlaku, dan klien mengirimkannya melalui `Authorization: Bearer <token>`. Endpoint admin memeriksa role dari token, dan endpoint transaksi memeriksa kepemilikan data. Registrasi tidak menerima role dari klien.

API menerapkan Helmet, allowlist CORS dari `CORS_ORIGIN`, batas body JSON 32 KB, rate limit pada login/registrasi dan checkout, validasi input berbasis allowlist, serta pembatasan akses unduhan sampai transaksi berstatus lunas. Jangan simpan JWT atau kunci Midtrans di source code/frontend. `.env` sudah diabaikan Git.

Buat secret JWT acak minimal 32 byte, misalnya dengan `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`, lalu pasang hasilnya di `.env`. Untuk beberapa origin frontend, tulis daftar origin dipisahkan koma di `CORS_ORIGIN`. Gunakan HTTPS saat deployment.

## Endpoint

Autentikasi:

| Method | Endpoint | Akses |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Publik |
| `POST` | `/api/auth/login` | Publik |
| `GET` | `/api/auth/me` | Token |

Katalog:

| Method | Endpoint | Akses |
| --- | --- | --- |
| `GET` | `/api/designs` | Publik; mendukung `?category=`, `?q=`, `?page=`, `?limit=` |
| `GET` | `/api/designs/categories` | Publik |
| `GET` | `/api/designs/:slug` | Publik |
| `GET` | `/api/admin/designs` | Admin |
| `POST` | `/api/admin/designs` | Admin |
| `PUT` | `/api/admin/designs/:id` | Admin |
| `DELETE` | `/api/admin/designs/:id` | Admin; menonaktifkan desain, tidak menghapus riwayat pembelian |

Admin perlu login dan role akun diset menjadi `admin` di MongoDB. Data desain admin menerima `title`, `slug`, `description`, `category`, `price` (Rupiah bulat), `previewImageUrl`, dan `deliveryUrl`. Tautan `deliveryUrl` tidak pernah muncul di katalog publik.

Pembelian:

| Method | Endpoint | Akses |
| --- | --- | --- |
| `POST` | `/api/purchases` | Token; membuat checkout Midtrans |
| `GET` | `/api/purchases` | Token; daftar transaksi milik sendiri, admin melihat semua |
| `GET` | `/api/purchases/:orderId` | Token; detail transaksi milik sendiri |
| `GET` | `/api/purchases/:orderId/download/:designId` | Token; tautan hanya diberikan setelah pembayaran lunas |
| `GET` | `/api/purchases/:orderId/email-download/:designId?token=...` | Token bertanda tangan dari email; berlaku 30 hari |
| `POST` | `/api/purchases/midtrans/notification` | Callback server-to-server Midtrans |
| `POST` | `/api/admin/purchases/:orderId/retry-email` | Admin; kirim ulang email yang gagal |

Buat checkout dengan `POST /api/purchases`:

```json
{
  "designIds": ["ID_DESAIN_DARI_KATALOG"],
  "phone": "08123456789"
}
```

Server mengambil email penerima dari akun JWT, mencari harga dari katalog, membuat `orderId`, dan mengembalikan `snapToken` serta `redirectUrl`. Setelah notifikasi Midtrans tervalidasi dan status pembayaran lunas, backend mengirim tautan akses unik ke email akun. Tautan bertanda tangan akan memeriksa kembali bahwa transaksi lunas dan desain termasuk dalam pesanan sebelum mengalihkan ke aset. Jangan percaya nominal, status pembayaran, email, atau URL unduhan yang dikirim dari frontend. Frontend dapat memakai Snap JS dengan client key; server key hanya disimpan di backend.

## Konfigurasi Midtrans

Isi `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, dan `MIDTRANS_IS_PRODUCTION` dari dashboard Midtrans. Untuk uji coba gunakan kredensial sandbox dan `false`. Atur URL notifikasi pembayaran di dashboard ke:

```text
https://alamat-backend-anda/api/purchases/midtrans/notification
```

Endpoint callback harus dapat dijangkau Midtrans melalui HTTPS. Untuk pengujian lokal, gunakan tunnel HTTPS. Gunakan URL publik dan Midtrans production hanya setelah konfigurasi, domain, serta kredensial production siap.

## Email akses desain

Konfigurasikan `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, dan `SMTP_FROM_EMAIL` di `.env`. Opsional: atur `SMTP_FROM_NAME`. `PUBLIC_API_URL` harus berupa URL publik backend tanpa akhiran `/api`, agar tautan unduhan di email mengarah ke server yang benar. Pengiriman otomatis baru berfungsi setelah SMTP dan callback Midtrans dikonfigurasi. Jika email gagal, status pesanan menjadi `failed`; admin dapat mengirim ulang dengan `POST /api/admin/purchases/:orderId/retry-email`.

Akun lama di luar akun seed yang belum memiliki email harus diperbarui di MongoDB sebelum dapat login atau checkout memakai email.

## Seed data untuk pengujian

Jalankan `npm run seed` untuk menambahkan tiga akun demo dan delapan produk katalog ke MongoDB. Produk yang sudah ada tidak diubah. Akun dengan username demo `admin`, `pembeli1`, dan `pembeli2` akan disinkronkan ulang dengan email, role, dan password di tabel ini agar selalu dapat digunakan; akun lain tidak diubah. Seed menolak berjalan jika `NODE_ENV=production`.

Kredensial akun demo (jalankan ulang `npm run seed` jika akun demo lama tidak bisa login):

| Email | Password | Role |
| --- | --- | --- |
| `admin@example.com` | `Admin12345` | admin |
| `pembeli1@example.com` | `User12345` | user |
| `pembeli2@example.com` | `User12345` | user |

Gambar dan tautan desain seed adalah placeholder demo, bukan aset yang siap dijual. Ganti melalui endpoint admin dengan preview dan tautan Canva/file milik Anda sebelum menerima pembelian nyata. Pembayaran checkout tetap memerlukan kredensial Midtrans sandbox di `.env`.

## Batas pengiriman aset

Endpoint download memeriksa pemilik transaksi dan status pembayaran sebelum mengembalikan tautan. Tautan Canva sendiri dapat dibagikan ulang oleh pembeli; backend tidak dapat mencabut salinan tautan yang sudah terlihat oleh pembeli. Untuk file privat, simpan aset di object storage privat dan gunakan signed URL berjangka pendek sebagai `deliveryUrl`.
