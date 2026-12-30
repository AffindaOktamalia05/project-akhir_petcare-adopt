<?php
/*
|--------------------------------------------------------------------------
| PETCARE ADOPT - REST API
|--------------------------------------------------------------------------
| File utama untuk seluruh endpoint REST API.
|
| Fitur:
| 1. Registrasi, login, logout, dan profil pengguna.
| 2. Pengelolaan pengguna.
| 3. CRUD kategori hewan.
| 4. CRUD hewan dan upload foto.
| 5. Pengajuan serta riwayat adopsi.
| 6. Integrasi Dog CEO API.
| 7. Integrasi wilayah Indonesia dari Emsifa.
| 8. Pencatatan aktivitas API.
|--------------------------------------------------------------------------
*/

// ======================================================
// 1. FILE PENDUKUNG
// ======================================================

// PENJELASAN: index.php adalah pintu masuk semua request.
// Alurnya: baca method dan path, cek token, cek role, validasi, query, lalu kirim JSON.
require_once __DIR__ . '/src/helpers.php';
require_once __DIR__ . '/src/auth.php';


// ======================================================
// 2. FUNGSI API EKSTERNAL
// ======================================================

/**
 * Mencatat panggilan ke API pihak ketiga (berhasil atau gagal) ke log_api.
 */
// PENJELASAN: mencatat setiap panggilan ke API luar, supaya terlihat berhasil atau gagal.
function logExternal(string $url, int $code, float $start): void
{
    // Coba jalankan. Jika error, masuk ke catch.
    try {
        $q = db()->prepare(
            'INSERT INTO log_api (method, path, status_code, ip, username, durasi_ms)
             VALUES (?, ?, ?, ?, NULL, ?)'
        );
        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([
            'EXTERNAL',
            substr($url, 0, 255),
            $code,               // 0 berarti tidak tersambung atau timeout
            $_SERVER['REMOTE_ADDR'] ?? null,
            (int) round((microtime(true) - $start) * 1000)
        ]);
    } catch (Throwable $e) {
        error_log('Gagal mencatat log eksternal: ' . $e->getMessage());
    }
}

/**
 * Mengambil data JSON dari layanan eksternal.
 * - Cache segar berlaku lima menit.
 * - Timeout total 5 detik.
 * - Jika layanan gagal, dipakai cache lama sebagai data cadangan.
 */
function externalGet(string $url, string $source): array
{
    $cacheDir = __DIR__ . '/storage/cache';
    $cacheFile = $cacheDir . '/' . hash('sha256', $url) . '.json';

    $cached = is_file($cacheFile)
        ? json_decode((string) file_get_contents($cacheFile), true)
        : null;

    // PENJELASAN: jika cache umurnya di bawah 300 detik, pakai cache dan tidak memanggil API luar.
    if (is_array($cached) && (time() - filemtime($cacheFile)) < 300) {
        return ['source' => $source, 'cadangan' => false, 'data' => $cached];
    }

    $start = microtime(true);
    $ch = curl_init($url);

    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => 3,
        // PENJELASAN: maksimal 3 detik untuk tersambung dan 5 detik untuk seluruh proses.
        CURLOPT_CONNECTTIMEOUT => 3,
        CURLOPT_TIMEOUT => 5,
        CURLOPT_HTTPHEADER => [
            'Accept: application/json',
            'User-Agent: PetCareAdopt/1.0'
        ]
    ]);

    $body = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    logExternal($url, $code, $start);

    $decoded = ($body !== false && $code >= 200 && $code < 300)
        ? json_decode($body, true)
        : null;

    // PENJELASAN: kalau berhasil, hasilnya disimpan sebagai cache lalu dikirim ke client.
    if (is_array($decoded)) {
        if (is_dir($cacheDir) || mkdir($cacheDir, 0775, true)) {
            @file_put_contents($cacheFile, json_encode($decoded), LOCK_EX);
        }
        return ['source' => $source, 'cadangan' => false, 'data' => $decoded];
    }

    // PENJELASAN: kalau gagal dan tidak punya cache, server membalas 503 dengan pesan yang rapi.
    // Layanan gagal: pakai cache lama jika ada.
    if (is_array($cached)) {
        return ['source' => $source, 'cadangan' => true, 'data' => $cached];
    }

    // Kirim respons 503 (layanan luar tidak tersedia), lalu proses berhenti.
    jsonResponse([
        'message' => "Layanan {$source} sedang tidak tersedia. Coba lagi nanti.",
        'source' => $source
    ], 503);
}


// ======================================================
// 3. FUNGSI VALIDASI TAMBAHAN
// ======================================================

/**
 * Memeriksa ID positif.
 */
function validId(mixed $value): ?int
{
    $id = filter_var($value, FILTER_VALIDATE_INT);

    if ($id === false || $id === null || $id <= 0) {
        return null;
    }

    return (int) $id;
}

/**
 * Memeriksa keberadaan kategori.
 */
function kategoriTersedia(PDO $pdo, int $id): bool
{
    // Query untuk mengambil data dari tabel kategori_hewan.
    $q = $pdo->prepare(
        'SELECT id FROM kategori_hewan WHERE id = ? LIMIT 1'
    );

    // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
    $q->execute([$id]);

    return (bool) $q->fetchColumn();
}

/**
 * Memeriksa keberadaan hewan.
 */
function hewanTersedia(PDO $pdo, int $id): bool
{
    // Query untuk mengambil data dari tabel hewan.
    $q = $pdo->prepare(
        'SELECT id FROM hewan WHERE id = ? LIMIT 1'
    );

    // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
    $q->execute([$id]);

    return (bool) $q->fetchColumn();
}

/**
 * Menghapus foto hewan dengan aman.
 *
 * Mendukung:
 * - Foto lama: uploads/hewan/nama-file.jpg
 * - Foto baru: nama-file.jpg di client/img/
 */
// PENJELASAN: basename() dan realpath() mencegah penghapusan file di luar folder foto.
function hapusFotoHewan(?string $foto): void
{
    if (!$foto) {
        return;
    }

    $foto = str_replace('\\', '/', trim($foto));
    $namaFile = basename($foto);

    if (
        $namaFile === '' ||
        $namaFile === '.' ||
        $namaFile === '..'
    ) {
        return;
    }

    // Menentukan folder berdasarkan format path foto.
    if (strpos($foto, 'uploads/hewan/') === 0) {
        $folder = dirname(__DIR__) . '/uploads/hewan/';
    } else {
        $folder = dirname(__DIR__) . '/client/img/';
    }

    $folderReal = realpath($folder);

    if ($folderReal === false) {
        return;
    }

    $fileReal = realpath(
        $folderReal . DIRECTORY_SEPARATOR . $namaFile
    );

    // Memastikan file berada tepat di folder penyimpanan.
    if (
        $fileReal !== false &&
        is_file($fileReal) &&
        dirname($fileReal) === $folderReal
    ) {
        @unlink($fileReal);
    }
}


// ======================================================
// 4. PERSIAPAN REQUEST DAN LOG
// ======================================================

$start = microtime(true);
$pdo = null;
$actor = null;
$status = 200;

// Coba jalankan. Jika error, masuk ke catch.
try {

    // Membuka koneksi database.
    $pdo = db();

    // Mencatat aktivitas setelah request selesai.
    // PENJELASAN: fungsi ini dijalankan paling akhir, setelah respons dikirim.
    // Karena itu semua request tercatat, termasuk yang gagal (401, 403, 422).
    register_shutdown_function(
        function () use (&$pdo, &$start, &$actor, &$status): void {

            if (!$pdo instanceof PDO) {
                return;
            }

            // Coba jalankan. Jika error, masuk ke catch.
            try {
                $finalStatus = http_response_code();

                if (!$finalStatus) {
                    $finalStatus = $status;
                }

                logApi(
                    $pdo,
                    (int) $finalStatus,
                    $start,
                    $actor['username'] ?? null
                );

            } catch (Throwable $e) {
                error_log(
                    'Gagal mencatat log API: ' . $e->getMessage()
                );
            }
        }
    );

    // PENJELASAN: method (GET, POST, dll) dan path menentukan blok if mana yang dijalankan.
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    $path = requestPath();

    $data = in_array($method, ['GET', 'HEAD'], true)
        ? []
        : bodyJson();


    // ==================================================
    // 5. PEMERIKSAAN API
    // ==================================================

    // Endpoint GET /.
    if ($method === 'GET' && $path === '/') {
        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'app' => 'PetCare Adopt API',
            'status' => 'aktif',
            'message' => 'REST API berjalan dengan baik.'
        ]);
    }


    // ==================================================
    // 6. REGISTRASI
    // ==================================================

    // Endpoint POST /auth/register.
    if ($method === 'POST' && $path === '/auth/register') {

        // PENJELASAN: F1 pendaftaran. Pertama pastikan semua kolom wajib terisi.
        requireFields($data, [
            'nama',
            'username',
            'email',
            'password'
        ]);

        // Bersihkan input $nama dan batasi panjangnya.
        $nama = cleanString($data['nama'], 100);
        // Bersihkan input $username dan batasi panjangnya.
        $username = cleanString($data['username'], 30);

        $email = filter_var(
            trim((string) $data['email']),
            FILTER_VALIDATE_EMAIL
        );

        $password = (string) $data['password'];

        if ($nama === '') {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Nama wajib diisi.'
            ], 422);
        }

        // PENJELASAN: regex ini hanya menerima huruf dan angka sepanjang 4 sampai 30 karakter.
        if (!preg_match('/^[A-Za-z0-9]{4,30}$/', $username)) {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Username harus 4-30 karakter huruf atau angka.'
            ], 422);
        }

        if (!$email) {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Format email tidak valid.'
            ], 422);
        }

        if (strlen($password) < 8) {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Password minimal 8 karakter.'
            ], 422);
        }

        // PENJELASAN: tanda ? adalah prepared statement. Input tidak digabung ke teks SQL,
        // sehingga aman dari SQL Injection.
        // Memeriksa username atau email yang sudah digunakan.
        // Query untuk mengambil data dari tabel users.
        $q = $pdo->prepare(
            'SELECT id FROM users
             WHERE username = ? OR email = ?
             LIMIT 1'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$username, $email]);

        if ($q->fetch()) {
            // Kirim respons 409 (konflik data), lalu proses berhenti.
            jsonResponse([
                'message' => 'Username atau email sudah digunakan.'
            ], 409);
        }

        // PENJELASAN: password diubah menjadi hash satu arah, jadi password asli tidak pernah disimpan.
        $hash = password_hash($password, PASSWORD_DEFAULT);

        if ($hash === false) {
            // Kirim respons 500 (error server), lalu proses berhenti.
            jsonResponse([
                'message' => 'Password gagal diproses.'
            ], 500);
        }

        // Coba jalankan. Jika error, masuk ke catch.
        try {
            // Query untuk menambah data ke tabel users.
            $q = $pdo->prepare(
                // PENJELASAN: role ditulis langsung 'adopter', sehingga pendaftar tidak bisa memilih role sendiri.
                "INSERT INTO users
                (nama, username, email, password, role)
                VALUES (?, ?, ?, ?, 'adopter')"
            );

            // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
            $q->execute([
                $nama,
                $username,
                $email,
                $hash
            ]);

        } catch (PDOException $e) {
            error_log('Registrasi gagal: ' . $e->getMessage());

            if ($e->getCode() === '23000') {
                // Kirim respons 409 (konflik data), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Username atau email sudah digunakan.'
                ], 409);
            }

            // Lempar error agar ditangani blok catch.
            throw $e;
        }

        // Kirim respons 201 (data berhasil dibuat), lalu proses berhenti.
        jsonResponse([
            'message' => 'Registrasi berhasil. Silakan login.',
            'user_id' => (int) $pdo->lastInsertId()
        ], 201);
    }


    // ==================================================
    // 7. LOGIN
    // ==================================================

    // Endpoint POST /auth/login.
    if ($method === 'POST' && $path === '/auth/login') {

        // Pastikan kolom wajib sudah diisi.
        requireFields($data, ['username', 'password']);

        // Bersihkan input $loginName dan batasi panjangnya.
        $loginName = cleanString($data['username'], 150);
        $password = (string) $data['password'];
        $loginIp = $_SERVER['REMOTE_ADDR'] ?? 'unknown';

        if ($loginName === '' || $password === '') {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Username dan password wajib diisi.'
            ], 422);
        }

        // PENJELASAN: rate limit. Setelah 5 kali gagal dalam 15 menit, dibalas 429.
        // Memeriksa percobaan login dalam 15 menit terakhir.
        // Query untuk mengambil data dari tabel login_attempts.
        $q = $pdo->prepare(
            'SELECT COUNT(*)
             FROM login_attempts
             WHERE username = ?
             AND ip = ?
             AND attempted_at >= (NOW() - INTERVAL 15 MINUTE)'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$loginName, $loginIp]);

        if ((int) $q->fetchColumn() >= 5) {
            // Kirim respons 429 (terlalu banyak percobaan), lalu proses berhenti.
            jsonResponse([
                'message' => 'Terlalu banyak percobaan login. Coba lagi setelah 15 menit.'
            ], 429);
        }

        // Mencari akun berdasarkan username atau email.
        // Query untuk mengambil data dari tabel users.
        $q = $pdo->prepare(
            'SELECT id, nama, username, email, password, role
             FROM users
             WHERE username = ? OR email = ?
             LIMIT 1'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$loginName, $loginName]);

        // Mengambil hasil query.
        $user = $q->fetch(PDO::FETCH_ASSOC);

        if (
            !$user ||
            // PENJELASAN: password_verify() mencocokkan password dengan hash.
            // Pesan gagalnya dibuat sama agar orang tidak bisa menebak username yang terdaftar.
            !password_verify($password, (string) $user['password'])
        ) {
            // Query untuk menambah data ke tabel login_attempts.
            $q = $pdo->prepare(
                'INSERT INTO login_attempts(username, ip)
                 VALUES (?, ?)'
            );

            // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
            $q->execute([$loginName, $loginIp]);

            usleep(250000);

            // Kirim respons 401 (belum atau gagal login), lalu proses berhenti.
            jsonResponse([
                'message' => 'Username/email atau password salah.'
            ], 401);
        }

        // Menghapus percobaan login gagal.
        // Query untuk menghapus data dari tabel login_attempts.
        $q = $pdo->prepare(
            'DELETE FROM login_attempts
             WHERE username = ? AND ip = ?'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$loginName, $loginIp]);

        // PENJELASAN: login berhasil, server membuat token JWT (lihat src/auth.php).
        $token = createJwt($user);

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'message' => 'Login berhasil.',
            'token' => $token,
            'token_type' => 'Bearer',
            'expires_in' => (int) (getenv('JWT_EXPIRE') ?: 3600),
            'user' => [
                'id' => (int) $user['id'],
                'nama' => $user['nama'],
                'username' => $user['username'],
                'role' => $user['role']
            ]
        ]);
    }


    // ==================================================
    // 8. MENENTUKAN ENDPOINT PUBLIK
    // ==================================================

    // PENJELASAN: daftar endpoint yang boleh diakses tanpa login. Selain ini wajib membawa token.
    $isPublicRequest = $method === 'GET' && (
        $path === '/kategori' ||
        $path === '/hewan' ||
        preg_match('#^/hewan/\d+$#', $path) ||
        $path === '/api/dog/breeds' ||
        preg_match('#^/api/dog/images/[a-z-]+$#', $path) ||
        $path === '/api/wilayah/provinsi' ||
        preg_match('#^/api/wilayah/kabupaten/\d+$#', $path) ||
        preg_match('#^/api/wilayah/kecamatan/\d+$#', $path) ||
        preg_match('#^/api/wilayah/desa/\d+$#', $path)
    );

    // Endpoint selain daftar publik memerlukan token.
    if (!$isPublicRequest) {
        $actor = currentUser($pdo);
    }


    // ==================================================
    // 9. PROFIL DAN LOGOUT
    // ==================================================

    // Endpoint GET /auth/me.
    if ($method === 'GET' && $path === '/auth/me') {
        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'user' => $actor
        ]);
    }

    // Endpoint POST /auth/logout.
    if ($method === 'POST' && $path === '/auth/logout') {

        $token = bearerToken();

        if (!$token) {
            // Kirim respons 401 (belum atau gagal login), lalu proses berhenti.
            jsonResponse([
                'message' => 'Token tidak ditemukan.'
            ], 401);
        }

        $secret = (string) getenv('JWT_SECRET');

        if ($secret === '') {
            // Lempar error agar ditangani blok catch.
            throw new RuntimeException(
                'JWT_SECRET belum dikonfigurasi.'
            );
        }

        $claims = Firebase\JWT\JWT::decode(
            $token,
            new Firebase\JWT\Key($secret, 'HS256')
        );

        if (empty($claims->jti) || empty($claims->exp)) {
            // Kirim respons 401 (belum atau gagal login), lalu proses berhenti.
            jsonResponse([
                'message' => 'Klaim token tidak valid.'
            ], 401);
        }

        // Query untuk menambah data ke tabel token_blacklist.
        $q = $pdo->prepare(
            // PENJELASAN: logout memasukkan ID token (jti) ke daftar hitam, sehingga token tidak bisa dipakai lagi.
            'INSERT IGNORE INTO token_blacklist(jti, expired_at)
             VALUES (?, FROM_UNIXTIME(?))'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([
            $claims->jti,
            $claims->exp
        ]);

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'message' => 'Logout berhasil. Token telah dicabut.'
        ]);
    }


    // ==================================================
    // 10. PENGELOLAAN PENGGUNA
    // ==================================================

    // Endpoint GET /users.
    if ($method === 'GET' && $path === '/users') {

        // PENJELASAN: hanya admin. Role lain otomatis mendapat 403.
        allowRoles($actor, ['admin']);

        // Query untuk mengambil data dari tabel users.
        $rows = $pdo->query(
            'SELECT id, nama, username, email, role, alamat, created_at
             FROM users
             ORDER BY id DESC'
        )->fetchAll(PDO::FETCH_ASSOC);

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'data' => $rows
        ]);
    }

    // Endpoint PATCH /users/{id}/role.
    if (
        preg_match('#^/users/(\d+)/role$#', $path, $m) &&
        $method === 'PATCH'
    ) {

        allowRoles($actor, ['admin']);
        // Pastikan kolom wajib sudah diisi.
        requireFields($data, ['role']);

        // Ambil ID dari URL dan ubah menjadi angka.
        $id = (int) $m[1];
        // Bersihkan input $role dan batasi panjangnya.
        $role = cleanString($data['role'], 20);

        $allowedRoles = ['admin', 'petugas', 'adopter'];

        // Tolak nilai yang tidak ada di daftar yang diizinkan.
        if (!in_array($role, $allowedRoles, true)) {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Role tidak dikenal.'
            ], 422);
        }

        // PENJELASAN: admin dilarang mengubah role sendiri agar tidak kehilangan akses admin.
        if ($id === (int) $actor['id']) {
            // Kirim respons 403 (tidak berhak), lalu proses berhenti.
            jsonResponse([
                'message' => 'Admin tidak dapat mengubah role akunnya sendiri.'
            ], 403);
        }

        // Query untuk mengambil data dari tabel users.
        $q = $pdo->prepare(
            'SELECT id FROM users WHERE id = ?'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$id]);

        if (!$q->fetch()) {
            // Kirim respons 404 (data tidak ditemukan), lalu proses berhenti.
            jsonResponse([
                'message' => 'User tidak ditemukan.'
            ], 404);
        }

        // Query untuk mengubah data di tabel users.
        $q = $pdo->prepare(
            'UPDATE users SET role = ? WHERE id = ?'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$role, $id]);

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'message' => 'Role pengguna berhasil diperbarui.'
        ]);
    }


    // ==================================================
    // 11. CRUD KATEGORI HEWAN
    // ==================================================

    // Endpoint GET /kategori.
    if ($method === 'GET' && $path === '/kategori') {

        // Query untuk mengambil data dari tabel kategori_hewan.
        $q = $pdo->query(
            'SELECT id, nama_kategori, deskripsi, created_at
             FROM kategori_hewan
             ORDER BY id ASC'
        );

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'data' => $q->fetchAll(PDO::FETCH_ASSOC)
        ]);
    }

    // Endpoint POST /kategori.
    if ($method === 'POST' && $path === '/kategori') {

        allowRoles($actor, ['admin']);
        // Pastikan kolom wajib sudah diisi.
        requireFields($data, ['nama_kategori']);

        // Bersihkan input $nama dan batasi panjangnya.
        $nama = cleanString($data['nama_kategori'], 60);
        // Bersihkan input $deskripsi dan batasi panjangnya.
        $deskripsi = cleanString($data['deskripsi'] ?? '', 2000);

        if ($nama === '') {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Nama kategori wajib diisi.'
            ], 422);
        }

        // Query untuk mengambil data dari tabel kategori_hewan.
        $q = $pdo->prepare(
            'SELECT id FROM kategori_hewan
             WHERE nama_kategori = ?'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$nama]);

        if ($q->fetch()) {
            // Kirim respons 409 (konflik data), lalu proses berhenti.
            jsonResponse([
                'message' => 'Nama kategori sudah digunakan.'
            ], 409);
        }

        // Query untuk menambah data ke tabel kategori_hewan.
        $q = $pdo->prepare(
            'INSERT INTO kategori_hewan(nama_kategori, deskripsi)
             VALUES (?, ?)'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$nama, $deskripsi]);

        // Kirim respons 201 (data berhasil dibuat), lalu proses berhenti.
        jsonResponse([
            'message' => 'Kategori berhasil ditambahkan.',
            'id' => (int) $pdo->lastInsertId()
        ], 201);
    }

    // Endpoint PUT, PATCH /kategori/{id}.
    if (
        preg_match('#^/kategori/(\d+)$#', $path, $m) &&
        in_array($method, ['PUT', 'PATCH'], true)
    ) {

        allowRoles($actor, ['admin']);
        // Pastikan kolom wajib sudah diisi.
        requireFields($data, ['nama_kategori']);

        // Ambil ID dari URL dan ubah menjadi angka.
        $id = (int) $m[1];
        // Bersihkan input $nama dan batasi panjangnya.
        $nama = cleanString($data['nama_kategori'], 60);
        // Bersihkan input $deskripsi dan batasi panjangnya.
        $deskripsi = cleanString($data['deskripsi'] ?? '', 2000);

        if ($nama === '') {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Nama kategori wajib diisi.'
            ], 422);
        }

        if (!kategoriTersedia($pdo, $id)) {
            // Kirim respons 404 (data tidak ditemukan), lalu proses berhenti.
            jsonResponse([
                'message' => 'Kategori tidak ditemukan.'
            ], 404);
        }

        // Query untuk mengambil data dari tabel kategori_hewan.
        $q = $pdo->prepare(
            'SELECT id FROM kategori_hewan
             WHERE nama_kategori = ? AND id <> ?'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$nama, $id]);

        if ($q->fetch()) {
            // Kirim respons 409 (konflik data), lalu proses berhenti.
            jsonResponse([
                'message' => 'Nama kategori sudah digunakan.'
            ], 409);
        }

        // Query untuk mengubah data di tabel kategori_hewan.
        $q = $pdo->prepare(
            'UPDATE kategori_hewan
             SET nama_kategori = ?, deskripsi = ?
             WHERE id = ?'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$nama, $deskripsi, $id]);

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'message' => 'Kategori berhasil diperbarui.'
        ]);
    }

    // Endpoint DELETE /kategori/{id}.
    if (
        preg_match('#^/kategori/(\d+)$#', $path, $m) &&
        $method === 'DELETE'
    ) {

        allowRoles($actor, ['admin']);

        // Ambil ID dari URL dan ubah menjadi angka.
        $id = (int) $m[1];

        if (!kategoriTersedia($pdo, $id)) {
            // Kirim respons 404 (data tidak ditemukan), lalu proses berhenti.
            jsonResponse([
                'message' => 'Kategori tidak ditemukan.'
            ], 404);
        }

        // Query untuk mengambil data dari tabel hewan.
        $q = $pdo->prepare(
            'SELECT COUNT(*) FROM hewan WHERE kategori_id = ?'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$id]);

        if ((int) $q->fetchColumn() > 0) {
            // Kirim respons 409 (konflik data), lalu proses berhenti.
            jsonResponse([
                'message' => 'Kategori tidak dapat dihapus karena masih digunakan oleh data hewan.'
            ], 409);
        }

        // Query untuk menghapus data dari tabel kategori_hewan.
        $q = $pdo->prepare(
            'DELETE FROM kategori_hewan WHERE id = ?'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$id]);

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'message' => 'Kategori berhasil dihapus.'
        ]);
    }


    // ==================================================
    // 12. DAFTAR HEWAN DAN PENCARIAN
    // ==================================================

    // Endpoint GET /hewan.
    if ($method === 'GET' && $path === '/hewan') {

        $where = [];
        $params = [];

        // PENJELASAN: ?q= memakai LIKE untuk mencari sebagian kata.
        // Pencarian nama, jenis, dan ras.
        if (
            isset($_GET['q']) &&
            trim((string) $_GET['q']) !== ''
        ) {
            $keyword = '%' . cleanString($_GET['q'], 80) . '%';

            // Tambahkan syarat ke klausa WHERE.
            $where[] = '(h.nama LIKE ? OR h.jenis LIKE ? OR h.ras LIKE ?)';

            array_push(
                $params,
                $keyword,
                $keyword,
                $keyword
            );
        }

        // Filter status hewan.
        if (
            isset($_GET['status']) &&
            $_GET['status'] !== ''
        ) {
            // Bersihkan input $statusFilter dan batasi panjangnya.
            $statusFilter = cleanString($_GET['status'], 30);

            $allowedStatus = ['tersedia', 'diadopsi'];

            // Tolak nilai yang tidak ada di daftar yang diizinkan.
            if (!in_array($statusFilter, $allowedStatus, true)) {
                // Kirim respons 422 (validasi gagal), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Filter status hewan tidak valid.'
                ], 422);
            }

            // Tambahkan syarat ke klausa WHERE.
            $where[] = 'h.status = ?';
            $params[] = $statusFilter;
        }

        // PENJELASAN: ?page= dan ?limit=. Offset adalah jumlah data yang dilewati.
        // Pagination.
        // Hitung nilai paginasi.
        $page = max(1, (int) ($_GET['page'] ?? 1));
        // Hitung nilai paginasi.
        $limit = min(100, max(1, (int) ($_GET['limit'] ?? 10)));
        // Hitung nilai paginasi.
        $offset = ($page - 1) * $limit;

        // Pilihan pengurutan dibatasi.
        // PENJELASAN: ?sort= hanya boleh kolom di daftar ini (whitelist),
        // karena nama kolom tidak bisa memakai tanda ? pada prepared statement.
        $sortOptions = [
            'nama' => 'h.nama',
            'umur' => 'h.umur',
            'created_at' => 'h.created_at'
        ];

        $sortKey = (string) ($_GET['sort'] ?? 'created_at');
        $sort = $sortOptions[$sortKey] ?? 'h.created_at';

        $direction = strtolower(
            (string) ($_GET['order'] ?? 'desc')
        ) === 'asc' ? 'ASC' : 'DESC';

        $sql = '
            SELECT h.*, k.nama_kategori
            FROM hewan h
            LEFT JOIN kategori_hewan k ON k.id = h.kategori_id
        ';

        if ($where) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }

        $sql .= " ORDER BY {$sort} {$direction}
                  LIMIT {$limit} OFFSET {$offset}";

        // Menyiapkan query (prepared statement).
        $q = $pdo->prepare($sql);
        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute($params);

        // Mengambil hasil query.
        $rows = $q->fetchAll(PDO::FETCH_ASSOC);

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'data' => $rows,
            'pagination' => [
                'page' => $page,
                'limit' => $limit,
                'jumlah_data' => count($rows)
            ]
        ]);
    }


    // ==================================================
    // 13. MENAMBAHKAN HEWAN
    // ==================================================

    // Endpoint POST /hewan.
    if ($method === 'POST' && $path === '/hewan') {

        // PENJELASAN: kelola hewan hanya untuk admin dan petugas.
        allowRoles($actor, ['admin', 'petugas']);
        // Pastikan kolom wajib sudah diisi.
        requireFields($data, ['nama', 'jenis']);

        // Bersihkan input $nama dan batasi panjangnya.
        $nama = cleanString($data['nama'], 100);
        // Bersihkan input $jenis dan batasi panjangnya.
        $jenis = cleanString($data['jenis'], 50);
        // Bersihkan input $ras dan batasi panjangnya.
        $ras = cleanString($data['ras'] ?? '', 100);
        // Bersihkan input $deskripsi dan batasi panjangnya.
        $deskripsi = cleanString($data['deskripsi'] ?? '', 2000);

        if ($nama === '' || $jenis === '') {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Nama dan jenis hewan wajib diisi.'
            ], 422);
        }

        // Validasi umur.
        $umur = $data['umur'] ?? null;

        if (
            $umur !== null &&
            $umur !== '' &&
            (!is_numeric($umur) || (float) $umur < 0)
        ) {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Umur hewan harus berupa angka nol atau lebih.'
            ], 422);
        }

        $umur = ($umur === null || $umur === '')
            ? null
            : (int) $umur;

        // Validasi kategori.
        $kategoriId = $data['kategori_id'] ?? null;

        if ($kategoriId !== null && $kategoriId !== '') {
            $kategoriId = validId($kategoriId);

            if (
                !$kategoriId ||
                !kategoriTersedia($pdo, $kategoriId)
            ) {
                // Kirim respons 422 (validasi gagal), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Kategori hewan tidak valid atau tidak ditemukan.'
                ], 422);
            }
        } else {
            $kategoriId = null;
        }

        // Validasi jenis kelamin.
        $jenisKelamin = strtolower(
            trim((string) ($data['jenis_kelamin'] ?? 'tidak_diketahui'))
        );

        $allowedGender = [
            'jantan',
            'betina',
            'tidak_diketahui'
        ];

        // Tolak nilai yang tidak ada di daftar yang diizinkan.
        if (!in_array($jenisKelamin, $allowedGender, true)) {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Jenis kelamin hewan tidak valid.'
            ], 422);
        }

        // Menyimpan data hewan.
        // Query untuk menambah data ke tabel hewan.
        $q = $pdo->prepare(
            'INSERT INTO hewan
            (
                kategori_id,
                petugas_id,
                nama,
                jenis,
                ras,
                umur,
                jenis_kelamin,
                deskripsi,
                foto,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([
            $kategoriId,
            (int) $actor['id'],
            $nama,
            $jenis,
            $ras,
            $umur,
            $jenisKelamin,
            $deskripsi,
            'tersedia'
        ]);

        // Kirim respons 201 (data berhasil dibuat), lalu proses berhenti.
        jsonResponse([
            'message' => 'Hewan berhasil ditambahkan.',
            'id' => (int) $pdo->lastInsertId()
        ], 201);
    }


    // ==================================================
    // 14. UPLOAD FOTO HEWAN
    // ==================================================

    // Endpoint POST /hewan/{id}/foto.
    if (
        preg_match('#^/hewan/(\d+)/foto$#', $path, $m) &&
        $method === 'POST'
    ) {

        allowRoles($actor, ['admin', 'petugas']);

        // Ambil ID dari URL dan ubah menjadi angka.
        $id = (int) $m[1];

        // Mengambil data hewan dan foto sebelumnya.
        // Query untuk mengambil data dari tabel hewan.
        $q = $pdo->prepare(
            'SELECT id, foto FROM hewan WHERE id = ?'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$id]);

        // Mengambil hasil query.
        $hewanLama = $q->fetch(PDO::FETCH_ASSOC);

        // Jika data tidak ditemukan.
        if (!$hewanLama) {
            // Kirim respons 404 (data tidak ditemukan), lalu proses berhenti.
            jsonResponse([
                'message' => 'Hewan tidak ditemukan.'
            ], 404);
        }

        // Memeriksa file foto.
        if (
            !isset($_FILES['foto']) ||
            $_FILES['foto']['error'] !== UPLOAD_ERR_OK
        ) {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Foto belum dipilih atau gagal diunggah.'
            ], 422);
        }

        $file = $_FILES['foto'];

        // Memeriksa ukuran maksimal 2 MB.
        if ($file['size'] > 2 * 1024 * 1024) {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Ukuran foto maksimal 2 MB.'
            ], 422);
        }

        // Memastikan file merupakan hasil upload.
        if (!is_uploaded_file($file['tmp_name'])) {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'File upload tidak valid.'
            ], 422);
        }

        // PENJELASAN: jenis file dicek dari isinya, bukan dari nama ekstensinya.
        // Memeriksa MIME berdasarkan isi file.
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($file['tmp_name']);

        $extensions = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp'
        ];

        if (!isset($extensions[$mime])) {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Format foto harus JPG, PNG, atau WEBP.'
            ], 422);
        }

        // Folder penyimpanan foto.
        $uploadDir = dirname(__DIR__) . '/client/img/';

        // Membuat folder jika belum tersedia.
        if (!is_dir($uploadDir)) {
            if (!mkdir($uploadDir, 0755, true) && !is_dir($uploadDir)) {
                // Kirim respons 500 (error server), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Folder penyimpanan foto tidak dapat dibuat.'
                ], 500);
            }
        }

        // Memastikan folder bisa ditulisi.
        if (!is_writable($uploadDir)) {
            // Kirim respons 500 (error server), lalu proses berhenti.
            jsonResponse([
                'message' => 'Folder client/img tidak dapat ditulisi.'
            ], 500);
        }

        // Mencegah directory listing dan eksekusi PHP.
        $htaccessFile = $uploadDir . '.htaccess';

        if (!is_file($htaccessFile)) {
            $aturan = <<<'HTACCESS'
Options -Indexes
<FilesMatch "\.(php|phtml|php[0-9]?|phar)$">
    Require all denied
</FilesMatch>
HTACCESS;

            @file_put_contents($htaccessFile, $aturan, LOCK_EX);
        }

        // PENJELASAN: nama acak mencegah file saling menimpa.
        // Membuat nama file acak.
        $filename = 'hewan_' . $id . '_' .
            bin2hex(random_bytes(12)) . '.' .
            $extensions[$mime];

        $destination = $uploadDir . $filename;

        // Memindahkan foto ke client/img.
        if (!move_uploaded_file($file['tmp_name'], $destination)) {
            // Kirim respons 500 (error server), lalu proses berhenti.
            jsonResponse([
                'message' => 'Gagal menyimpan foto.'
            ], 500);
        }

        // Database menyimpan nama file saja.
        $fotoBaru = $filename;

        // Memperbarui foto pada database.
        // Coba jalankan. Jika error, masuk ke catch.
        try {
            // Query untuk mengubah data di tabel hewan.
            $q = $pdo->prepare(
                'UPDATE hewan SET foto = ? WHERE id = ?'
            );

            // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
            $q->execute([
                $fotoBaru,
                $id
            ]);

        } catch (Throwable $e) {
            // Menghapus foto baru jika database gagal.
            @unlink($destination);
            // Lempar error agar ditangani blok catch.
            throw $e;
        }

        // Menghapus foto lama setelah foto baru berhasil disimpan.
        hapusFotoHewan($hewanLama['foto'] ?? null);

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'message' => 'Foto hewan berhasil diunggah.',
            'foto' => $fotoBaru
        ]);
    }


    // ==================================================
    // 15. DETAIL, UPDATE, DAN DELETE HEWAN
    // ==================================================

    // Endpoint GET /hewan/{id}.
    if (preg_match('#^/hewan/(\d+)$#', $path, $m)) {

        // Ambil ID dari URL dan ubah menjadi angka.
        $id = (int) $m[1];

        // DETAIL HEWAN.
        if ($method === 'GET') {

            // Query untuk mengambil data dari tabel hewan.
            $q = $pdo->prepare(
                'SELECT h.*, k.nama_kategori
                 FROM hewan h
                 LEFT JOIN kategori_hewan k ON k.id = h.kategori_id
                 WHERE h.id = ?'
            );

            // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
            $q->execute([$id]);

            // Mengambil hasil query.
            $row = $q->fetch(PDO::FETCH_ASSOC);

            // Jika data tidak ditemukan.
            if (!$row) {
                // Kirim respons 404 (data tidak ditemukan), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Hewan tidak ditemukan.'
                ], 404);
            }

            // Kirim respons 200 (berhasil), lalu proses berhenti.
            jsonResponse([
                'data' => $row
            ]);
        }

        // UPDATE HEWAN.
        if (in_array($method, ['PUT', 'PATCH'], true)) {

            allowRoles($actor, ['admin', 'petugas']);

            // Query untuk mengambil data dari tabel hewan.
            $q = $pdo->prepare(
                'SELECT id, status FROM hewan WHERE id = ?'
            );

            // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
            $q->execute([$id]);

            // Mengambil hasil query.
            $hewanLama = $q->fetch(PDO::FETCH_ASSOC);

            // Jika data tidak ditemukan.
            if (!$hewanLama) {
                // Kirim respons 404 (data tidak ditemukan), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Hewan tidak ditemukan.'
                ], 404);
            }

            $sets = [];
            $params = [];

            // Kolom teks yang dapat diperbarui.
            $allowedFields = [
                'nama' => 100,
                'jenis' => 50,
                'ras' => 100,
                'deskripsi' => 2000
            ];

            // Perulangan untuk tiap data.
            foreach ($allowedFields as $field => $maxLength) {

                if (array_key_exists($field, $data)) {

                    // Bersihkan input $value dan batasi panjangnya.
                    $value = cleanString(
                        $data[$field],
                        $maxLength
                    );

                    if (
                        in_array($field, ['nama', 'jenis'], true) &&
                        $value === ''
                    ) {
                        // Kirim respons 422 (validasi gagal), lalu proses berhenti.
                        jsonResponse([
                            'message' => ucfirst($field) . ' tidak boleh kosong.'
                        ], 422);
                    }

                    $sets[] = "{$field} = ?";
                    $params[] = $value;
                }
            }

            // Validasi jenis kelamin.
            if (array_key_exists('jenis_kelamin', $data)) {

                $gender = strtolower(
                    trim((string) $data['jenis_kelamin'])
                );

                $allowedGender = [
                    'jantan',
                    'betina',
                    'tidak_diketahui'
                ];

                // Tolak nilai yang tidak ada di daftar yang diizinkan.
                if (!in_array($gender, $allowedGender, true)) {
                    // Kirim respons 422 (validasi gagal), lalu proses berhenti.
                    jsonResponse([
                        'message' => 'Jenis kelamin hewan tidak valid.'
                    ], 422);
                }

                $sets[] = 'jenis_kelamin = ?';
                $params[] = $gender;
            }

            // Validasi status hewan.
            if (array_key_exists('status', $data)) {

                // Bersihkan input $animalStatus dan batasi panjangnya.
                $animalStatus = cleanString($data['status'], 30);

                $allowedStatus = ['tersedia', 'diadopsi'];

                // Tolak nilai yang tidak ada di daftar yang diizinkan.
                if (!in_array($animalStatus, $allowedStatus, true)) {
                    // Kirim respons 422 (validasi gagal), lalu proses berhenti.
                    jsonResponse([
                        'message' => 'Status hewan tidak valid.'
                    ], 422);
                }

                if (
                    $hewanLama['status'] === 'diadopsi' &&
                    $animalStatus === 'tersedia'
                ) {
                    // Kirim respons 409 (konflik data), lalu proses berhenti.
                    jsonResponse([
                        'message' => 'Hewan yang sudah diadopsi tidak dapat diubah kembali menjadi tersedia.'
                    ], 409);
                }

                $sets[] = 'status = ?';
                $params[] = $animalStatus;
            }

            // Validasi umur.
            if (array_key_exists('umur', $data)) {

                $umur = $data['umur'];

                if (
                    $umur !== null &&
                    $umur !== '' &&
                    (!is_numeric($umur) || (float) $umur < 0)
                ) {
                    // Kirim respons 422 (validasi gagal), lalu proses berhenti.
                    jsonResponse([
                        'message' => 'Umur hewan harus berupa angka nol atau lebih.'
                    ], 422);
                }

                $sets[] = 'umur = ?';

                $params[] = ($umur === null || $umur === '')
                    ? null
                    : (int) $umur;
            }

            // Validasi kategori.
            if (array_key_exists('kategori_id', $data)) {

                $kategoriId = $data['kategori_id'];

                if ($kategoriId !== null && $kategoriId !== '') {

                    $kategoriId = validId($kategoriId);

                    if (
                        !$kategoriId ||
                        !kategoriTersedia($pdo, $kategoriId)
                    ) {
                        // Kirim respons 422 (validasi gagal), lalu proses berhenti.
                        jsonResponse([
                            'message' => 'Kategori hewan tidak valid atau tidak ditemukan.'
                        ], 422);
                    }

                } else {
                    $kategoriId = null;
                }

                $sets[] = 'kategori_id = ?';
                $params[] = $kategoriId;
            }

            if (!$sets) {
                // Kirim respons 422 (validasi gagal), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Tidak ada data yang dikirim untuk diperbarui.'
                ], 422);
            }

            $params[] = $id;

            $sql = 'UPDATE hewan SET ' .
                implode(', ', $sets) .
                ' WHERE id = ?';

            // Menyiapkan query (prepared statement).
            $q = $pdo->prepare($sql);
            // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
            $q->execute($params);

            // Kirim respons 200 (berhasil), lalu proses berhenti.
            jsonResponse([
                'message' => 'Data hewan berhasil diperbarui.'
            ]);
        }

        // DELETE HEWAN.
        if ($method === 'DELETE') {

            allowRoles($actor, ['admin', 'petugas']);

            // Query untuk mengambil data dari tabel hewan.
            $q = $pdo->prepare(
                'SELECT id, foto FROM hewan WHERE id = ?'
            );

            // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
            $q->execute([$id]);

            // Mengambil hasil query.
            $hewan = $q->fetch(PDO::FETCH_ASSOC);

            // Jika data tidak ditemukan.
            if (!$hewan) {
                // Kirim respons 404 (data tidak ditemukan), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Hewan tidak ditemukan.'
                ], 404);
            }

            // Hewan dengan riwayat pengajuan tidak boleh dihapus.
            // Query untuk mengambil data dari tabel pengajuan_adopsi.
            $q = $pdo->prepare(
                'SELECT COUNT(*)
                 FROM pengajuan_adopsi
                 WHERE hewan_id = ?'
            );

            // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
            $q->execute([$id]);

            if ((int) $q->fetchColumn() > 0) {
                // Kirim respons 409 (konflik data), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Data hewan tidak dapat dihapus karena memiliki riwayat pengajuan adopsi.'
                ], 409);
            }

            // Menghapus data hewan.
            // Query untuk menghapus data dari tabel hewan.
            $q = $pdo->prepare(
                'DELETE FROM hewan WHERE id = ?'
            );

            // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
            $q->execute([$id]);

            // Menghapus foto setelah data berhasil dihapus.
            hapusFotoHewan($hewan['foto'] ?? null);

            // Kirim respons 200 (berhasil), lalu proses berhenti.
            jsonResponse([
                'message' => 'Data hewan berhasil dihapus.'
            ]);
        }
    }


    // ==================================================
    // 16. DAFTAR PENGAJUAN ADOPSI
    // ==================================================

    // Endpoint GET /pengajuan-adopsi.
    if ($method === 'GET' && $path === '/pengajuan-adopsi') {

        allowRoles($actor, ['admin', 'petugas', 'adopter']);

        $from = '
            FROM pengajuan_adopsi p
            JOIN users u ON u.id = p.user_id
            JOIN hewan h ON h.id = p.hewan_id
        ';

        $where = [];
        $params = [];

        // Adopter hanya dapat melihat pengajuannya sendiri.
        // PENJELASAN: kepemilikan data. Adopter hanya mendapat pengajuan miliknya (p.user_id).
        if ($actor['role'] === 'adopter') {
            // Tambahkan syarat ke klausa WHERE.
            $where[] = 'p.user_id = ?';
            $params[] = (int) $actor['id'];
        }

        // Pencarian nama hewan, nama adopter, atau alasan.
        // Bersihkan input $keyword dan batasi panjangnya.
        $keyword = cleanString($_GET['q'] ?? '', 80);
        if ($keyword !== '') {
            // Tambahkan syarat ke klausa WHERE.
            $where[] = '(h.nama LIKE ? OR u.nama LIKE ? OR p.alasan LIKE ?)';
            array_push($params, "%{$keyword}%", "%{$keyword}%", "%{$keyword}%");
        }

        if ($where) {
            $from .= ' WHERE ' . implode(' AND ', $where);
        }

        // Pengurutan dibatasi pada kolom yang diizinkan.
        $sortOptions = [
            'id' => 'p.id',
            'status' => 'p.status',
            'created_at' => 'p.created_at'
        ];
        $sort = $sortOptions[cleanString($_GET['sort'] ?? 'id', 20)] ?? 'p.id';
        $direction = ($_GET['order'] ?? 'desc') === 'asc' ? 'ASC' : 'DESC';

        [$page, $limit, $offset] = paginasi(50);

        // Menyiapkan query (prepared statement).
        $q = $pdo->prepare('SELECT COUNT(*) ' . $from);
        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute($params);
        $total = (int) $q->fetchColumn();

        // Menyiapkan query (prepared statement).
        $q = $pdo->prepare(
            'SELECT p.*, u.nama AS nama_adopter, h.nama AS nama_hewan,
                    h.jenis AS jenis_hewan, h.ras AS ras_hewan '
            . $from
            . " ORDER BY {$sort} {$direction} LIMIT {$limit} OFFSET {$offset}"
        );
        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute($params);

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'data' => $q->fetchAll(PDO::FETCH_ASSOC),
            'pagination' => ['page' => $page, 'limit' => $limit, 'total' => $total]
        ]);
    }


    // ==================================================
    // 16B. UBAH DAN HAPUS PENGAJUAN
    // ==================================================

    // Endpoint PUT, DELETE /pengajuan-adopsi/{id}.
    if (
        preg_match('#^/pengajuan-adopsi/(\d+)$#', $path, $m) &&
        in_array($method, ['PUT', 'DELETE'], true)
    ) {
        // Ubah hanya oleh pemilik. Hapus oleh pemilik atau admin.
        allowRoles($actor, $method === 'PUT' ? ['adopter'] : ['adopter', 'admin']);

        // Ambil ID dari URL dan ubah menjadi angka.
        $id = (int) $m[1];

        // Query untuk mengambil data dari tabel pengajuan_adopsi.
        $q = $pdo->prepare('SELECT user_id, status FROM pengajuan_adopsi WHERE id = ?');
        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$id]);
        // Mengambil hasil query.
        $row = $q->fetch(PDO::FETCH_ASSOC);

        // Jika data tidak ditemukan.
        if (!$row) {
            // Kirim respons 404 (data tidak ditemukan), lalu proses berhenti.
            jsonResponse(['message' => 'Pengajuan tidak ditemukan.'], 404);
        }

        if (
            $actor['role'] === 'adopter' &&
            (int) $row['user_id'] !== (int) $actor['id']
        ) {
            // Kirim respons 403 (tidak berhak), lalu proses berhenti.
            jsonResponse(['message' => 'Anda hanya dapat mengubah pengajuan milik sendiri.'], 403);
        }

        // PENJELASAN: pengajuan yang sudah diproses dikunci, dibalas 409 (konflik).
        if ($row['status'] !== 'menunggu') {
            // Kirim respons 409 (konflik data), lalu proses berhenti.
            jsonResponse(['message' => 'Pengajuan yang sudah diproses tidak dapat diubah atau dihapus.'], 409);
        }

        if ($method === 'DELETE') {
            // Query untuk mengubah data di tabel pengajuan_adopsi.
            $pdo->prepare('DELETE FROM pengajuan_adopsi WHERE id = ?')->execute([$id]);
            // Kirim respons 200 (berhasil), lalu proses berhenti.
            jsonResponse(['message' => 'Pengajuan berhasil dihapus.']);
        }

        // Pastikan kolom wajib sudah diisi.
        requireFields($data, ['alamat', 'alasan']);

        // Query untuk mengubah data di tabel pengajuan_adopsi.
        $pdo->prepare('UPDATE pengajuan_adopsi SET alamat = ?, alasan = ? WHERE id = ?')
            ->execute([
                cleanString($data['alamat'], 2000),
                cleanString($data['alasan'], 2000),
                $id
            ]);

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse(['message' => 'Pengajuan berhasil diperbarui.']);
    }


// ==================================================
    // 17. MEMBUAT PENGAJUAN ADOPSI
    // ==================================================

    // Endpoint POST /pengajuan-adopsi.
    if ($method === 'POST' && $path === '/pengajuan-adopsi') {

        allowRoles($actor, ['adopter']);

        // Pastikan kolom wajib sudah diisi.
        requireFields($data, [
            'hewan_id',
            'alamat',
            'alasan'
        ]);

        $hewanId = validId($data['hewan_id']);

        // Jika data tidak ditemukan.
        if (!$hewanId) {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'ID hewan tidak valid.'
            ], 422);
        }

        // Bersihkan input $alamat dan batasi panjangnya.
        $alamat = cleanString($data['alamat'], 2000);
        // Bersihkan input $alasan dan batasi panjangnya.
        $alasan = cleanString($data['alasan'], 2000);

        if ($alamat === '' || $alasan === '') {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Alamat dan alasan pengajuan wajib diisi.'
            ], 422);
        }

        // PENJELASAN: transaksi. Semua query berhasil bersama atau dibatalkan bersama.
        $pdo->beginTransaction();

        // Coba jalankan. Jika error, masuk ke catch.
        try {

            // Mengunci data hewan selama transaksi.
            // Query untuk mengambil data dari tabel hewan.
            $q = $pdo->prepare(
                'SELECT id, status
                 FROM hewan
                 WHERE id = ?
                 FOR UPDATE'
            );

            // PENJELASAN: query di atas memakai FOR UPDATE, yaitu mengunci baris hewan
            // agar dua orang yang mengirim bersamaan diproses bergantian.
            // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
            $q->execute([$hewanId]);

            // Mengambil hasil query.
            $hewan = $q->fetch(PDO::FETCH_ASSOC);

            if (!$hewan || $hewan['status'] !== 'tersedia') {
                // Lempar error agar ditangani blok catch.
                throw new RuntimeException('HEWAN_TIDAK_TERSEDIA');
            }

            // Memeriksa pengajuan aktif sebelumnya.
            // Query untuk mengambil data dari tabel pengajuan_adopsi.
            $q = $pdo->prepare(
                "SELECT id
                 FROM pengajuan_adopsi
                 WHERE user_id = ?
                 AND hewan_id = ?
                 AND status IN ('menunggu', 'diproses')
                 LIMIT 1"
            );

            // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
            $q->execute([
                (int) $actor['id'],
                $hewanId
            ]);

            if ($q->fetch()) {
                // Lempar error agar ditangani blok catch.
                throw new RuntimeException('PENGAJUAN_SUDAH_AKTIF');
            }

            // Menyimpan pengajuan baru.
            // Query untuk menambah data ke tabel pengajuan_adopsi.
            $q = $pdo->prepare(
                'INSERT INTO pengajuan_adopsi
                (user_id, hewan_id, alamat, alasan)
                VALUES (?, ?, ?, ?)'
            );

            // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
            $q->execute([
                (int) $actor['id'],
                $hewanId,
                $alamat,
                $alasan
            ]);

            $newId = (int) $pdo->lastInsertId();

            // Simpan permanen semua perubahan transaksi.
            $pdo->commit();

        } catch (Throwable $e) {

            if ($pdo->inTransaction()) {
                // Batalkan semua perubahan karena ada yang gagal.
                $pdo->rollBack();
            }

            $errorCode = $e->getMessage();

            if ($errorCode === 'HEWAN_TIDAK_TERSEDIA') {
                // Kirim respons 409 (konflik data), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Hewan tidak tersedia atau tidak ditemukan.'
                ], 409);
            }

            if ($errorCode === 'PENGAJUAN_SUDAH_AKTIF') {
                // Kirim respons 409 (konflik data), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Kamu sudah memiliki pengajuan aktif untuk hewan ini.'
                ], 409);
            }

            // Lempar error agar ditangani blok catch.
            throw $e;
        }

        // Kirim respons 201 (data berhasil dibuat), lalu proses berhenti.
        jsonResponse([
            'message' => 'Pengajuan adopsi berhasil dikirim.',
            'id' => $newId
        ], 201);
    }


    // ==================================================
    // 18. DETAIL PENGAJUAN ADOPSI
    // ==================================================

    // Endpoint GET /pengajuan-adopsi/{id}.
    if (
        preg_match('#^/pengajuan-adopsi/(\d+)$#', $path, $m) &&
        $method === 'GET'
    ) {

        // Ambil ID dari URL dan ubah menjadi angka.
        $id = (int) $m[1];

        // Query untuk mengambil data dari tabel pengajuan_adopsi.
        $q = $pdo->prepare(
            'SELECT
                p.*,
                u.nama AS nama_adopter,
                h.nama AS nama_hewan,
                h.jenis AS jenis_hewan,
                h.ras AS ras_hewan
             FROM pengajuan_adopsi p
             JOIN users u ON u.id = p.user_id
             JOIN hewan h ON h.id = p.hewan_id
             WHERE p.id = ?'
        );

        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute([$id]);

        // Mengambil hasil query.
        $row = $q->fetch(PDO::FETCH_ASSOC);

        // Jika data tidak ditemukan.
        if (!$row) {
            // Kirim respons 404 (data tidak ditemukan), lalu proses berhenti.
            jsonResponse([
                'message' => 'Pengajuan tidak ditemukan.'
            ], 404);
        }

        // Adopter hanya dapat melihat pengajuannya sendiri.
        if (
            $actor['role'] === 'adopter' &&
            (int) $row['user_id'] !== (int) $actor['id']
        ) {
            // Kirim respons 403 (tidak berhak), lalu proses berhenti.
            jsonResponse([
                'message' => 'Anda hanya dapat melihat pengajuan milik sendiri.'
            ], 403);
        }

        allowRoles($actor, ['admin', 'petugas', 'adopter']);

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'data' => $row
        ]);
    }


    // ==================================================
    // 19. MEMPERBARUI STATUS PENGAJUAN
    // ==================================================

    // Endpoint PATCH /pengajuan-adopsi/{id}/status.
    if (
        preg_match('#^/pengajuan-adopsi/(\d+)/status$#', $path, $m) &&
        $method === 'PATCH'
    ) {

        allowRoles($actor, ['admin', 'petugas']);
        // Pastikan kolom wajib sudah diisi.
        requireFields($data, ['status']);

        // Ambil ID dari URL dan ubah menjadi angka.
        $id = (int) $m[1];
        // Bersihkan input $newStatus dan batasi panjangnya.
        $newStatus = cleanString($data['status'], 30);
        // Bersihkan input $catatan dan batasi panjangnya.
        $catatan = cleanString(
            $data['catatan_petugas'] ?? '',
            2000
        );

        $allowedStatuses = [
            'diproses',
            'diterima',
            'ditolak',
            'selesai'
        ];

        // Tolak nilai yang tidak ada di daftar yang diizinkan.
        if (!in_array($newStatus, $allowedStatuses, true)) {
            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => 'Status pengajuan tidak valid.'
            ], 422);
        }

        // PENJELASAN: perubahan status menyentuh dua tabel, jadi memakai transaksi.
        $pdo->beginTransaction();

        // Coba jalankan. Jika error, masuk ke catch.
        try {

            // Mengunci pengajuan dan data hewan.
            // Query untuk mengambil data dari tabel pengajuan_adopsi.
            $q = $pdo->prepare(
                'SELECT
                    p.id,
                    p.status AS status_pengajuan,
                    p.hewan_id,
                    h.status AS status_hewan
                 FROM pengajuan_adopsi p
                 JOIN hewan h ON h.id = p.hewan_id
                 WHERE p.id = ?
                 FOR UPDATE'
            );

            // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
            $q->execute([$id]);

            // Mengambil hasil query.
            $application = $q->fetch(PDO::FETCH_ASSOC);

            // Jika data tidak ditemukan.
            if (!$application) {
                // Lempar error agar ditangani blok catch.
                throw new RuntimeException(
                    'PENGAJUAN_TIDAK_DITEMUKAN'
                );
            }

            // PENJELASAN: alur status: menunggu, diproses, diterima atau ditolak, lalu selesai.
            // Status final tidak dapat diproses ulang.
            if (
                in_array(
                    $application['status_pengajuan'],
                    ['ditolak', 'selesai'],
                    true
                )
            ) {
                // Lempar error agar ditangani blok catch.
                throw new RuntimeException(
                    'STATUS_PENGAJUAN_FINAL'
                );
            }

            // Status diterima hanya boleh dilanjutkan menjadi selesai.
            // Status selesai hanya boleh berasal dari diterima.
            if (
                (
                    $application['status_pengajuan'] === 'diterima' &&
                    $newStatus !== 'selesai'
                ) ||
                (
                    $newStatus === 'selesai' &&
                    $application['status_pengajuan'] !== 'diterima'
                )
            ) {
                // Lempar error agar ditangani blok catch.
                throw new RuntimeException(
                    'TRANSISI_STATUS_TIDAK_VALID'
                );
            }

            if (
                $application['status_pengajuan'] === 'diproses' &&
                $newStatus === 'diproses'
            ) {
                // Lempar error agar ditangani blok catch.
                throw new RuntimeException(
                    'STATUS_TIDAK_BERUBAH'
                );
            }

            // Hewan harus tersedia jika pengajuan diterima.
            if (
                $newStatus === 'diterima' &&
                $application['status_hewan'] !== 'tersedia'
            ) {
                // Lempar error agar ditangani blok catch.
                throw new RuntimeException(
                    'HEWAN_TIDAK_TERSEDIA'
                );
            }

            // Memperbarui status pengajuan.
            // Query untuk mengubah data di tabel pengajuan_adopsi.
            $q = $pdo->prepare(
                'UPDATE pengajuan_adopsi
                 SET status = ?,
                     catatan_petugas = ?,
                     diproses_oleh = ?
                 WHERE id = ?'
            );

            // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
            $q->execute([
                $newStatus,
                $catatan,
                (int) $actor['id'],
                $id
            ]);

            // Jika diterima, tandai hewan sudah diadopsi.
            // PENJELASAN: jika diterima, hewan menjadi diadopsi dan pengajuan lain untuk hewan itu ditolak.
            if ($newStatus === 'diterima') {

                // Query untuk mengubah data di tabel hewan.
                $q = $pdo->prepare(
                    "UPDATE hewan
                     SET status = 'diadopsi'
                     WHERE id = ? AND status = 'tersedia'"
                );

                // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
                $q->execute([
                    (int) $application['hewan_id']
                ]);

                if ($q->rowCount() !== 1) {
                    // Lempar error agar ditangani blok catch.
                    throw new RuntimeException(
                        'HEWAN_GAGAL_DIPERBARUI'
                    );
                }

                // Menolak pengajuan aktif lain untuk hewan tersebut.
                // Query untuk mengubah data di tabel pengajuan_adopsi.
                $q = $pdo->prepare(
                    "UPDATE pengajuan_adopsi
                     SET status = 'ditolak',
                         catatan_petugas = ?,
                         diproses_oleh = ?
                     WHERE hewan_id = ?
                     AND id <> ?
                     AND status IN ('menunggu', 'diproses')"
                );

                // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
                $q->execute([
                    'Pengajuan ditolak karena hewan telah diadopsi oleh pemohon lain.',
                    (int) $actor['id'],
                    (int) $application['hewan_id'],
                    $id
                ]);
            }

            // Simpan permanen semua perubahan transaksi.
            $pdo->commit();

        } catch (Throwable $e) {

            if ($pdo->inTransaction()) {
                // Batalkan semua perubahan karena ada yang gagal.
                $pdo->rollBack();
            }

            $errorCode = $e->getMessage();

            if ($errorCode === 'PENGAJUAN_TIDAK_DITEMUKAN') {
                // Kirim respons 404 (data tidak ditemukan), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Pengajuan tidak ditemukan.'
                ], 404);
            }

            if ($errorCode === 'STATUS_PENGAJUAN_FINAL') {
                // Kirim respons 409 (konflik data), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Pengajuan yang sudah diterima atau ditolak tidak dapat diproses kembali.'
                ], 409);
            }

            if ($errorCode === 'TRANSISI_STATUS_TIDAK_VALID') {
                // Kirim respons 409 (konflik data), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Perubahan status pengajuan tidak diizinkan.'
                ], 409);
            }

            if ($errorCode === 'STATUS_TIDAK_BERUBAH') {
                // Kirim respons 409 (konflik data), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Pengajuan sudah berada dalam status diproses.'
                ], 409);
            }

            if ($errorCode === 'HEWAN_TIDAK_TERSEDIA') {
                // Kirim respons 409 (konflik data), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Hewan sudah tidak tersedia untuk diadopsi.'
                ], 409);
            }

            // Lempar error agar ditangani blok catch.
            throw $e;
        }

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'message' => 'Status pengajuan berhasil diperbarui.'
        ]);
    }


    // ==================================================
    // 20. INTEGRASI DOG CEO API
    // ==================================================

    // Mengambil seluruh ras anjing.
    // PENJELASAN: F6 API pihak ketiga. Browser memanggil server kita,
    // lalu server yang memanggil API luar lewat externalGet().
    // Endpoint GET /api/dog/breeds.
    if ($method === 'GET' && $path === '/api/dog/breeds') {

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse(externalGet(
            'https://dog.ceo/api/breeds/list/all',
            'Dog CEO API'
        ));
    }

    // Mengambil gambar berdasarkan ras anjing.
    // Endpoint GET /api/dog/images/([a-z-]+).
    if (
        preg_match('#^/api/dog/images/([a-z-]+)$#', $path, $m) &&
        $method === 'GET'
    ) {

        $breed = str_replace('-', '/', $m[1]);
        $segments = explode('/', $breed);

        $encodedBreed = implode(
            '/',
            array_map('rawurlencode', $segments)
        );

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse(externalGet(
            'https://dog.ceo/api/breed/' .
            $encodedBreed .
            '/images/random',
            'Dog CEO API'
        ));
    }


    // ==================================================
    // 21. INTEGRASI EMSIFA
    // ==================================================

    // Mengambil daftar provinsi.
    // Endpoint GET /api/wilayah/provinsi.
    if ($method === 'GET' && $path === '/api/wilayah/provinsi') {

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse(externalGet(
            'https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json',
            'Emsifa'
        ));
    }

    // Mengambil kabupaten/kota.
    // Endpoint GET /api/wilayah/kabupaten/{id}.
    if (
        preg_match('#^/api/wilayah/kabupaten/(\d+)$#', $path, $m) &&
        $method === 'GET'
    ) {

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse(externalGet(
            'https://www.emsifa.com/api-wilayah-indonesia/api/regencies/' .
            (int) $m[1] . '.json',
            'Emsifa'
        ));
    }

    // Mengambil kecamatan.
    // Endpoint GET /api/wilayah/kecamatan/{id}.
    if (
        preg_match('#^/api/wilayah/kecamatan/(\d+)$#', $path, $m) &&
        $method === 'GET'
    ) {

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse(externalGet(
            'https://www.emsifa.com/api-wilayah-indonesia/api/districts/' .
            (int) $m[1] . '.json',
            'Emsifa'
        ));
    }

    // Mengambil desa/kelurahan.
    // Endpoint GET /api/wilayah/desa/{id}.
    if (
        preg_match('#^/api/wilayah/desa/(\d+)$#', $path, $m) &&
        $method === 'GET'
    ) {

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse(externalGet(
            'https://www.emsifa.com/api-wilayah-indonesia/api/villages/' .
            (int) $m[1] . '.json',
            'Emsifa'
        ));
    }


    // ==================================================
    // 22. LOG AKTIVITAS API
    // ==================================================

    // Endpoint GET /logs.
    if ($method === 'GET' && $path === '/logs') {

        allowRoles($actor, ['admin']);

        $sql = ' FROM log_api WHERE 1 = 1';
        $params = [];

        // Filter status HTTP.
        if (
            isset($_GET['status']) &&
            $_GET['status'] !== ''
        ) {

            $httpStatus = filter_var(
                $_GET['status'],
                FILTER_VALIDATE_INT
            );

            if (
                $httpStatus === false ||
                $httpStatus < 100 ||
                $httpStatus > 599
            ) {
                // Kirim respons 422 (validasi gagal), lalu proses berhenti.
                jsonResponse([
                    'message' => 'Filter status HTTP tidak valid.'
                ], 422);
            }

            $sql .= ' AND status_code = ?';
            $params[] = $httpStatus;
        }

        // Filter username.
        if (
            isset($_GET['username']) &&
            $_GET['username'] !== ''
        ) {
            $sql .= ' AND username = ?';

            $params[] = cleanString(
                $_GET['username'],
                30
            );
        }

        // PENJELASAN: log bisa difilter lewat ?status= dan ?username=, lalu dibagi per halaman.
        [$page, $limit, $offset] = paginasi(20);

        // Menyiapkan query (prepared statement).
        $q = $pdo->prepare('SELECT COUNT(*)' . $sql);
        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute($params);
        $total = (int) $q->fetchColumn();

        // Menyiapkan query (prepared statement).
        $q = $pdo->prepare("SELECT *{$sql} ORDER BY id DESC LIMIT {$limit} OFFSET {$offset}");
        // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
        $q->execute($params);

        // Kirim respons 200 (berhasil), lalu proses berhenti.
        jsonResponse([
            'data' => $q->fetchAll(PDO::FETCH_ASSOC),
            'pagination' => ['page' => $page, 'limit' => $limit, 'total' => $total]
        ]);
    }


    // ==================================================
    // 23. ENDPOINT TIDAK DITEMUKAN
    // ==================================================

    // Kirim respons 404 (data tidak ditemukan), lalu proses berhenti.
    jsonResponse([
        'message' => 'Endpoint tidak ditemukan.'
    ], 404);


// ======================================================
// 24. PENANGANAN ERROR UTAMA
// ======================================================

} catch (Throwable $e) {

    // PENJELASAN: error yang tidak terduga ditangkap di sini.
    // Detailnya masuk log server, sedangkan pengguna hanya menerima pesan umum.
    // Mengambil status HTTP yang sudah ditentukan.
    $currentStatus = http_response_code();

    // Jika belum ada status error, gunakan 500.
    $status = (
        is_int($currentStatus) &&
        $currentStatus >= 400
    )
        ? $currentStatus
        : 500;

    // Mencatat detail error pada server log.
    error_log(
        'PETCARE API ERROR: ' . $e->getMessage()
    );

    // Mengirim respons umum ke frontend.
    // Kirim respons 200 (berhasil), lalu proses berhenti.
    jsonResponse([
        'message' => 'Terjadi kesalahan pada server atau layanan eksternal. Periksa server log.'
    ], $status);
}
