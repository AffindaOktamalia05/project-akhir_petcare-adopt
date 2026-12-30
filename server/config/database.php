<?php
declare(strict_types=1);

/**
 * KONFIGURASI DATABASE (dipakai seluruh endpoint API).
 * .env dibaca dari root project agar kredensial tidak ditulis di source code.
 */
function loadProjectEnv(): void {
    // PENJELASAN: password database dan JWT_SECRET dibaca dari .env, tidak ditulis di kode.
    $file = dirname(__DIR__, 2) . '/.env';
    if (!is_file($file)) {
        // Lempar error agar ditangani blok catch.
        throw new RuntimeException('File .env belum ada. Salin .env.example menjadi .env.');
    }
    $values = parse_ini_file($file, false, INI_SCANNER_RAW);
    if ($values === false) throw new RuntimeException('File .env tidak valid.');
    // Perulangan untuk tiap data.
    foreach ($values as $key => $value) {
        if (getenv((string)$key) === false) {
            putenv($key . '=' . $value);
            $_ENV[$key] = $value;
        }
    }
}
// Fungsi db.
function db(): PDO {
    // PENJELASAN: PDO adalah penghubung PHP dengan MySQL.
    static $pdo = null; // Satu koneksi dipakai ulang selama request berlangsung.
    if ($pdo instanceof PDO) return $pdo;
    loadProjectEnv();
    $host = getenv('DB_HOST') ?: '127.0.0.1';
    $port = getenv('DB_PORT') ?: '3306';
    $name = getenv('DB_NAME') ?: 'petcare_adopt';
    $user = getenv('DB_USER') ?: 'root';
    $pass = getenv('DB_PASS') ?: '';
    $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";
    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,       // Error SQL menjadi exception.
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, // Hasil query berupa associative array.
        PDO::ATTR_EMULATE_PREPARES => false,               // Prepared statement native.
    ]);
    return $pdo;
}
