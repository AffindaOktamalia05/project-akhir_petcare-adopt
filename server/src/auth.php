
<?php
// Jangan menambahkan spasi, baris kosong, atau karakter apa pun
// sebelum tag pembuka PHP di atas.

// Memuat library JWT untuk autentikasi.
// PENJELASAN: memakai library firebase/php-jwt yang dipasang lewat Composer.
require_once __DIR__ . '/../../vendor/autoload.php';

use Firebase\JWT\JWT;
use Firebase\JWT\Key;

/**
 * Membuat token JWT setelah pengguna berhasil login.
 */
function createJwt(array $user): string
{
    $secret = getenv('JWT_SECRET') ?: '';

    if (strlen($secret) < 32) {
        // Lempar error agar ditangani blok catch.
        throw new RuntimeException(
            'JWT_SECRET harus minimal 32 karakter.'
        );
    }

    $now = time();

    // PENJELASAN: isi token. sub = ID user, iat = waktu dibuat, exp = waktu kedaluwarsa,
    // jti = ID unik token untuk logout. Isi token bisa dibaca, jadi tidak boleh berisi password.
    $payload = [
        'iss' => 'petcare-adopt',
        'iat' => $now,
        'exp' => $now + (int)(getenv('JWT_EXPIRE') ?: 3600),
        'jti' => bin2hex(random_bytes(16)),
        'sub' => (string)$user['id'],
        'username' => $user['username'],
        'role' => $user['role']
    ];

    // PENJELASAN: token ditandatangani dengan JWT_SECRET (HS256). Jika isinya diubah, tanda tangannya tidak cocok.
    return JWT::encode($payload, $secret, 'HS256');
}

/**
 * Memeriksa token pengguna yang mengakses endpoint terlindungi.
 */
function currentUser(PDO $pdo): array
{
    // PENJELASAN: langkah cek login: ambil token, cek tanda tangan dan exp,
    // cek daftar hitam, lalu ambil data user dari database.
    $token = bearerToken();

    if (!$token) {
        // Kirim respons 401 (belum atau gagal login), lalu proses berhenti.
        jsonResponse([
            'message' => 'Token tidak ditemukan. Silakan login kembali.'
        ], 401);
    }

    $secret = getenv('JWT_SECRET') ?: '';

    if (strlen($secret) < 32) {
        // Lempar error agar ditangani blok catch.
        throw new RuntimeException(
            'JWT_SECRET belum benar atau kurang dari 32 karakter.'
        );
    }

    // Kesalahan saat membaca token ditangani sebagai autentikasi gagal.
    // Coba jalankan. Jika error, masuk ke catch.
    try {
        // PENJELASAN: decode otomatis menolak token palsu atau kedaluwarsa, lalu dibalas 401.
        $claims = JWT::decode($token, new Key($secret, 'HS256'));
    } catch (Throwable $e) {
        // Kirim respons 401 (belum atau gagal login), lalu proses berhenti.
        jsonResponse([
            'message' => 'Token tidak valid atau kedaluwarsa. Silakan login kembali.'
        ], 401);
    }

    if (!isset($claims->sub) || !isset($claims->jti)) {
        // Kirim respons 401 (belum atau gagal login), lalu proses berhenti.
        jsonResponse([
            'message' => 'Informasi token tidak lengkap. Silakan login kembali.'
        ], 401);
    }

    // Memeriksa apakah token sudah dicabut.
    // Query untuk mengambil data dari tabel token_blacklist.
    $check = $pdo->prepare(
        'SELECT id FROM token_blacklist
         WHERE jti = ? AND expired_at > NOW()
         LIMIT 1'
    );

    // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
    $check->execute([$claims->jti]);

    if ($check->fetch(PDO::FETCH_ASSOC)) {
        // Kirim respons 401 (belum atau gagal login), lalu proses berhenti.
        jsonResponse([
            'message' => 'Token sudah dicabut. Silakan login kembali.'
        ], 401);
    }

    // PENJELASAN: role diambil dari database, sehingga perubahan role oleh admin langsung berlaku.
    // Mengambil data pengguna berdasarkan ID di dalam token.
    // Query untuk mengambil data dari tabel users.
    $query = $pdo->prepare(
        'SELECT id, nama, username, email, role, alamat
         FROM users WHERE id = ? LIMIT 1'
    );

    // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
    $query->execute([(int)$claims->sub]);

    // Mengambil hasil query.
    $user = $query->fetch(PDO::FETCH_ASSOC);

    // Jika data tidak ditemukan.
    if (!$user) {
        // Kirim respons 401 (belum atau gagal login), lalu proses berhenti.
        jsonResponse([
            'message' => 'Pengguna tidak ditemukan. Silakan login kembali.'
        ], 401);
    }

    return $user;
}

/**
 * Membatasi akses endpoint berdasarkan role pengguna.
 */
function allowRoles(array $user, array $roles): void
{
    // PENJELASAN: 401 berarti belum login. 403 berarti sudah login tetapi tidak berhak.
    if (!in_array($user['role'], $roles, true)) {
        // Kirim respons 403 (tidak berhak), lalu proses berhenti.
        jsonResponse([
            'message' => 'Akses ditolak. Role pengguna tidak memiliki izin.'
        ], 403);
    }
}
