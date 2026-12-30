<?php
declare(strict_types=1);

// ======================================================
// PETCARE ADOPT - HELPER FUNCTIONS
// ======================================================
// File ini berisi fungsi umum yang digunakan oleh REST API.
//
// Fungsi:
// 1. Membaca request JSON.
// 2. Mengirim respons JSON.
// 3. Membaca alamat endpoint.
// 4. Mengambil token JWT.
// 5. Membersihkan input teks.
// 6. Mencatat aktivitas API.
// 7. Memeriksa kolom wajib.
// ======================================================

// Menghubungkan aplikasi dengan konfigurasi database.
require_once __DIR__ . '/../config/database.php';


// ======================================================
// 1. MEMBACA BODY JSON
// ======================================================

/**
 * Membaca data JSON yang dikirim oleh frontend.
 *
 * Mengembalikan array kosong jika body tidak berisi data.
 * Mengirim respons 400 jika JSON tidak valid.
 */
function bodyJson(): array
{
    // Membaca isi request dari client.
    $raw = file_get_contents('php://input');

    // Mengembalikan array kosong jika body kosong.
    if ($raw === '' || $raw === false) {
        return [];
    }

    // Mengubah JSON menjadi array PHP.
    // PENJELASAN: body request berbentuk JSON diubah menjadi array PHP.
    $data = json_decode($raw, true);

    // Memastikan JSON berhasil dibaca sebagai array.
    if (!is_array($data)) {
        // Kirim respons 400 (request salah), lalu proses berhenti.
        jsonResponse([
            'message' => 'Body harus berupa JSON yang valid.'
        ], 400);
    }

    return $data;
}


// ======================================================
// 2. MENGIRIM RESPONS JSON
// ======================================================

/**
 * Mengirim respons dalam format JSON.
 *
 * Parameter:
 * $data   = isi respons.
 * $status = kode HTTP.
 *
 * Proses dihentikan setelah respons dikirim.
 */
function jsonResponse(array $data, int $status = 200): never
{
    // Mengatur kode status HTTP.
    http_response_code($status);

    // Memberi tahu browser bahwa respons berupa JSON.
    // Mengatur header respons.
    header('Content-Type: application/json; charset=utf-8');

    // Menghindari penyimpanan respons sensitif oleh cache browser.
    // Mengatur header respons.
    header('Cache-Control: no-store');

    // Mengubah array PHP menjadi JSON.
    $json = json_encode(
        $data,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );

    // Mengirim respons JSON.
    echo $json !== false
        ? $json
        : '{"message":"Gagal membuat respons JSON."}';

    // Menghentikan proses agar tidak ada output tambahan.
    exit;
}


// ======================================================
// 3. MEMBACA PATH ENDPOINT
// ======================================================

/**
 * Mengambil path endpoint tanpa query string.
 *
 * Contoh:
 * /petcare-adopt/server/hewan/1
 * menjadi:
 * /hewan/1
 */
function requestPath(): string
{
    // Mengambil path dari URL request.
    $path = parse_url(
        $_SERVER['REQUEST_URI'] ?? '/',
        PHP_URL_PATH
    ) ?: '/';

    // Menghapus awalan folder, apa pun nama folder proyeknya.
    // PENJELASAN: awalan folder dibuang, sehingga tersisa path endpoint seperti /hewan/1.
    $folderServer = rtrim(dirname($_SERVER['SCRIPT_NAME']), '/');

    if (str_starts_with($path, $folderServer)) {
        $path = substr($path, strlen($folderServer));
    }

    // Mendukung URL yang menggunakan index.php secara langsung.
    $path = preg_replace(
        '#^/index\.php#',
        '',
        $path
    );

    // Mengembalikan path dengan format konsisten.
    return '/' . trim($path, '/');
}


// ======================================================
// 4. MENGAMBIL BEARER TOKEN
// ======================================================

/**
 * Mengambil token JWT dari header Authorization.
 *
 * Format header:
 * Authorization: Bearer TOKEN
 */
function bearerToken(): ?string
{
    // Membaca header dari server.
    $header = $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
        ?? '';

    // Mencoba membaca header melalui getallheaders().
    if ($header === '' && function_exists('getallheaders')) {

        $headers = getallheaders();

        $header = $headers['Authorization']
            ?? $headers['authorization']
            ?? '';
    }

    // Memastikan format Bearer sesuai.
    // PENJELASAN: token dikirim client lewat header Authorization: Bearer <token>.
    if (!preg_match('/^\s*Bearer\s+(\S+)\s*$/i', $header, $m)) {
        return null;
    }

    // Mengembalikan token tanpa awalan Bearer.
    return trim($m[1]);
}


// ======================================================
// 5. MEMBERSIHKAN INPUT TEKS
// ======================================================

/**
 * Membersihkan input teks dan membatasi panjang karakter.
 *
 * Catatan:
 * Fungsi ini tidak menggantikan escapeHTML().
 * Output tetap harus di-escape ketika ditampilkan di HTML.
 */
function cleanString(mixed $value, int $max = 255): string
{
    // Mengubah input menjadi teks dan menghapus spasi di awal/akhir.
    // Array atau object ditolak (dianggap kosong), bukan diubah menjadi "Array".
    $value = is_scalar($value) ? trim((string) $value) : '';

    // Membatasi panjang teks.
    if (function_exists('mb_substr')) {
        return mb_substr($value, 0, $max, 'UTF-8');
    }

    // Alternatif jika ekstensi mbstring belum aktif.
    return substr($value, 0, $max);
}


// ======================================================
// 6. MENCATAT AKTIVITAS API
// ======================================================

/**
 * Menyimpan metadata aktivitas request ke tabel log_api.
 *
 * Informasi yang disimpan:
 * - HTTP method.
 * - Endpoint.
 * - Status HTTP.
 * - IP pengguna.
 * - Username jika sudah login.
 * - Durasi request.
 *
 * Password dan token tidak disimpan.
 */
function logApi(
    PDO $pdo,
    int $status,
    float $start,
    ?string $username = null
): void {

    // Menyiapkan query pencatatan aktivitas.
    // PENJELASAN: F5 logging. Yang disimpan hanya informasi request, tanpa password dan token.
    $stmt = $pdo->prepare(
        'INSERT INTO log_api
        (method, path, status_code, ip, username, durasi_ms)
        VALUES (?, ?, ?, ?, ?, ?)'
    );

    // Menyimpan metadata request.
    // Menjalankan query. Nilai dikirim terpisah agar aman dari SQL Injection.
    $stmt->execute([
        $_SERVER['REQUEST_METHOD'] ?? 'GET',
        requestPath(),
        $status,
        $_SERVER['REMOTE_ADDR'] ?? null,
        $username,
        (int) round((microtime(true) - $start) * 1000)
    ]);
}


// ======================================================
// 7. MEMERIKSA FIELD WAJIB
// ======================================================

/**
 * Memastikan seluruh field wajib sudah dikirim.
 *
 * Jika ada field kosong, API mengirim status 422.
 */
function requireFields(array $data, array $fields): void
{
    // PENJELASAN: jika ada kolom wajib yang kosong, langsung dibalas 422.
    foreach ($fields as $field) {

        // Memeriksa apakah field tidak tersedia atau kosong.
        if (
            !isset($data[$field]) ||
            !is_scalar($data[$field]) ||
            (is_string($data[$field]) && trim($data[$field]) === '')
        ) {

            // Kirim respons 422 (validasi gagal), lalu proses berhenti.
            jsonResponse([
                'message' => "Field {$field} wajib diisi."
            ], 422);
        }
    }
}

// ======================================================
// 8. PAGINASI (?page=&limit=)
// ======================================================

/**
 * Mengembalikan [page, limit, offset]. Limit dibatasi 1 sampai 100.
 */
function paginasi(int $defaultLimit = 10): array
{
    // Hitung nilai paginasi.
    $page = max(1, (int) ($_GET['page'] ?? 1));
    // Hitung nilai paginasi.
    $limit = min(100, max(1, (int) ($_GET['limit'] ?? $defaultLimit)));

    return [$page, $limit, ($page - 1) * $limit];
}
