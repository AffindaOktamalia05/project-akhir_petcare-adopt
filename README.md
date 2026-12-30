Clone dengan perintah: `git clone https://github.com/AffindaOktamalia05/project-akhir_petcare-adopt.git petcare-adopt`

# PETCARE ADOPT: REST API & Web Client

Proyek akhir sistem informasi adopsi hewan. PHP Native, MySQL/MariaDB, PDO, JWT, cURL, dan client HTML/CSS/JavaScript.

**Nama:** AFFINDA OKTAMALIA  
**NIM:** 23670018

## 1. Kebutuhan
- PHP 8.1+ (`pdo_mysql`, `curl`, `mbstring`, `fileinfo`)
- MySQL/MariaDB dan Apache dengan `mod_rewrite` serta `AllowOverride All` (Laragon atau XAMPP)
- Composer, Postman, dan internet (API pihak ketiga dan Swagger UI dari CDN)

## 2. Cara menjalankan
1. Letakkan folder `petcare-adopt` di `htdocs` (XAMPP) atau `www` (Laragon). Nama folder harus `petcare-adopt`.
2. Jalankan Apache dan MySQL.
3. Import `database/petcare_adopt.sql`. Untuk database versi lama, jalankan `database/migrasi-dari-versi-lama.sql`.
4. Salin `.env.example` menjadi `.env`, sesuaikan koneksi database.
5. Buat secret: `php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"` lalu tempel ke `JWT_SECRET`.
6. Jalankan `composer install`.
7. Buka:
   - Website: `http://localhost/petcare-adopt/client/`
   - Swagger UI: `http://localhost/petcare-adopt/docs/`
   - API: `http://localhost/petcare-adopt/server/index.php/`

## 3. Akun uji
| Role | Username | Password |
|---|---|---|
| Admin | admin1 | Admin12345 |
| Petugas | petugas1 | Petugas12345 |
| Adopter | adopter1 | Adopter12345 |

Akun ini hanya untuk pengujian.

## 4. Matriks hak akses
| Endpoint | Tanpa login | Adopter | Petugas | Admin |
|---|:-:|:-:|:-:|:-:|
| Register, login | Ya | Ya | Ya | Ya |
| `/auth/me`, logout | Tidak | Ya | Ya | Ya |
| GET hewan, kategori, `/api/*` | Ya | Ya | Ya | Ya |
| Tambah/ubah/hapus hewan dan foto | Tidak | Tidak | Ya | Ya |
| Tambah/ubah/hapus kategori | Tidak | Tidak | Tidak | Ya |
| Buat/ubah pengajuan | Tidak | Milik sendiri | Tidak | Tidak |
| Hapus pengajuan (status menunggu) | Tidak | Milik sendiri | Tidak | Ya |
| Lihat pengajuan | Tidak | Milik sendiri | Semua | Semua |
| Proses status pengajuan | Tidak | Tidak | Ya | Ya |
| `/users`, ubah role, `/logs` | Tidak | Tidak | Tidak | Ya |

## 5. API pihak ketiga
| Sumber | Dipakai untuk |
|---|---|
| [API Wilayah Indonesia (Emsifa)](https://github.com/emsifa/api-wilayah-indonesia) | Pilihan wilayah pada form adopsi |
| [Dog CEO API](https://dog.ceo/dog-api/) | Endpoint ras dan foto anjing |

Keduanya tidak memerlukan API key. Dipanggil dari server dengan cURL, timeout 5 detik, cache 5 menit, cache lama dipakai sebagai cadangan (`"cadangan": true`), dan 503 bila tidak ada cadangan. Setiap panggilan dicatat di log dengan method `EXTERNAL` (status 0 berarti tidak tersambung). Form adopsi tetap bisa dipakai dengan alamat manual bila layanan wilayah mati.

## 6. Pengujian Postman
Import database baru, lalu jalankan koleksi `postman/PetCare-Adopt.postman_collection.json` dengan Collection Runner secara berurutan. Token diambil otomatis dari request login.

## 7. Struktur folder
| Folder/file | Isi |
|---|---|
| `server/index.php` | Router, validasi, CRUD, API pihak ketiga, log |
| `server/src/auth.php` | Buat dan periksa JWT, blacklist, pembatasan role |
| `server/src/helpers.php` | Respons JSON, validasi, paginasi, pencatatan log |
| `server/config/database.php` | Baca `.env` dan koneksi PDO |
| `client/` | Website |
| `database/`, `docs/`, `postman/` | SQL, OpenAPI dan Swagger UI, koleksi Postman |

## 8. Pernyataan penggunaan AI
AI (Claude) digunakan untuk memeriksa kesesuaian proyek dengan ketentuan, memperbaiki kode backend (role, paginasi, API pihak ketiga, log, keamanan file) dan website (halaman log, penyimpanan token, tampilan ponsel), menyusun dokumentasi OpenAPI dan koleksi Postman, menambahkan komentar penjelasan pada kode, serta menjalankan pengujian.
