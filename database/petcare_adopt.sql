CREATE DATABASE IF NOT EXISTS petcare_adopt
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE petcare_adopt;

-- 1. USERS: akun admin, petugas shelter, dan adopter
-- PENJELASAN: tabel users, akun pengguna beserta role dan hash password.
-- PENJELASAN: tabel users, akun pengguna beserta role dan hash password.
CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    username VARCHAR(30) NOT NULL UNIQUE,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'petugas', 'adopter') NOT NULL DEFAULT 'adopter',
    alamat TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. KATEGORI HEWAN
-- PENJELASAN: tabel kategori_hewan, kategori hewan.
-- PENJELASAN: tabel kategori_hewan, kategori hewan.
CREATE TABLE IF NOT EXISTS kategori_hewan (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nama_kategori VARCHAR(60) NOT NULL UNIQUE,
    deskripsi TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. HEWAN: data hewan yang dikelola petugas shelter
-- PENJELASAN: tabel hewan, objek utama. Berelasi ke kategori (foreign key).
-- PENJELASAN: tabel hewan, objek utama. Berelasi ke kategori (foreign key).
CREATE TABLE IF NOT EXISTS hewan (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kategori_id BIGINT UNSIGNED NULL,
    petugas_id BIGINT UNSIGNED NULL,
    nama VARCHAR(100) NOT NULL,
    jenis VARCHAR(50) NOT NULL,
    ras VARCHAR(100) NULL,
    umur SMALLINT UNSIGNED NULL,
    jenis_kelamin ENUM('jantan', 'betina', 'tidak_diketahui') NOT NULL DEFAULT 'tidak_diketahui',
    deskripsi TEXT NULL,
    foto VARCHAR(255) NULL,
    status ENUM('tersedia', 'dalam_proses', 'diadopsi') NOT NULL DEFAULT 'tersedia',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_hewan_kategori
        FOREIGN KEY (kategori_id) REFERENCES kategori_hewan(id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_hewan_petugas
        FOREIGN KEY (petugas_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    INDEX idx_hewan_status (status),
    INDEX idx_hewan_jenis (jenis),
    INDEX idx_hewan_nama (nama)
) ENGINE=InnoDB;

-- 4. PENGAJUAN ADOPSI: terhubung ke adopter dan hewan
-- PENJELASAN: tabel pengajuan_adopsi, resource kedua. Berelasi ke users dan hewan.
-- PENJELASAN: tabel pengajuan_adopsi, resource kedua. Berelasi ke users dan hewan.
CREATE TABLE IF NOT EXISTS pengajuan_adopsi (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    hewan_id BIGINT UNSIGNED NOT NULL,
    alamat TEXT NOT NULL,
    alasan TEXT NOT NULL,
    status ENUM('menunggu', 'diproses', 'diterima', 'ditolak', 'selesai')
        NOT NULL DEFAULT 'menunggu',
    catatan_petugas TEXT NULL,
    diproses_oleh BIGINT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_pengajuan_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_pengajuan_hewan
        FOREIGN KEY (hewan_id) REFERENCES hewan(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_pengajuan_petugas
        FOREIGN KEY (diproses_oleh) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    INDEX idx_pengajuan_user (user_id),
    INDEX idx_pengajuan_hewan (hewan_id),
    INDEX idx_pengajuan_status (status)
) ENGINE=InnoDB;

-- 5. LOG API: jangan simpan password atau token JWT di tabel ini
-- PENJELASAN: tabel log_api, catatan setiap request.
-- PENJELASAN: tabel log_api, catatan setiap request.
CREATE TABLE IF NOT EXISTS log_api (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    waktu TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    method VARCHAR(10) NOT NULL,
    path VARCHAR(255) NOT NULL,
    status_code SMALLINT UNSIGNED NOT NULL,
    ip VARCHAR(45) NULL,
    username VARCHAR(30) NULL,
    durasi_ms INT UNSIGNED NOT NULL DEFAULT 0,
    INDEX idx_log_waktu (waktu),
    INDEX idx_log_status (status_code),
    INDEX idx_log_username (username)
) ENGINE=InnoDB;

-- 6. TOKEN BLACKLIST: untuk mencatat JWT yang sudah logout/dicabut
-- PENJELASAN: tabel token_blacklist, token yang sudah logout.
-- PENJELASAN: tabel token_blacklist, token yang sudah logout.
CREATE TABLE IF NOT EXISTS token_blacklist (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    jti VARCHAR(100) NOT NULL UNIQUE,
    expired_at DATETIME NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_token_expired (expired_at)
) ENGINE=InnoDB;

-- Data kategori awal untuk kebutuhan pengujian
INSERT IGNORE INTO kategori_hewan (nama_kategori, deskripsi) VALUES
('Anjing', 'Hewan anjing yang tersedia untuk diadopsi'),
('Kucing', 'Hewan kucing yang tersedia untuk diadopsi'),
('Kelinci', 'Hewan kelinci yang tersedia untuk diadopsi'),
('Lainnya', 'Kategori hewan peliharaan lainnya');


-- 7. LOGIN ATTEMPTS: penghitung percobaan login untuk rate limit sederhana.
-- PENJELASAN: tabel login_attempts, percobaan login gagal untuk rate limit.
-- PENJELASAN: tabel login_attempts, percobaan login gagal untuk rate limit.
CREATE TABLE IF NOT EXISTS login_attempts (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(150) NOT NULL,
    ip VARCHAR(45) NULL,
    attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_login_attempt (username, ip, attempted_at)
) ENGINE=InnoDB;

-- Akun uji tiap role (lihat README untuk password)
INSERT IGNORE INTO users (nama, username, email, password, role) VALUES
('Admin Utama', 'admin1', 'admin@petcare.test', '$2y$10$wMcLb4eqbRjy2d8vjmNh.eB5657jt9X/9ZdC9Y3CTEGFLBaLKQ6ZW', 'admin'),
('Petugas Shelter', 'petugas1', 'petugas@petcare.test', '$2y$10$aKjQ8RSkSkggje78wwkliO8mU83ENLIOPrxxLbl50vFuYgxgUjftO', 'petugas'),
('Adopter Uji', 'adopter1', 'adopter@petcare.test', '$2y$10$ytjqxvrJtCQMC2Ta8CsVVexKMFyDNNT8vREjXxAY0pgPtPseaScGC', 'adopter');

-- Data hewan contoh
INSERT INTO hewan (kategori_id, nama, jenis, ras, umur, jenis_kelamin, deskripsi)
SELECT * FROM (
  SELECT 2 AS kategori_id, 'Milo' AS nama, 'Kucing' AS jenis, 'Domestik' AS ras, 2 AS umur, 'jantan' AS jenis_kelamin, 'Ramah dan sudah divaksin' AS deskripsi UNION ALL
  SELECT 1, 'Bruno', 'Anjing', 'Beagle', 3, 'jantan', 'Aktif dan suka bermain' UNION ALL
  SELECT 3, 'Luna', 'Kelinci', 'Lokal', 1, 'betina', 'Tenang dan jinak'
) AS contoh
WHERE NOT EXISTS (SELECT 1 FROM hewan);

-- Foto dan data hewan tambahan

UPDATE hewan SET foto = 'milo.jpg'    WHERE nama = 'Milo';
UPDATE hewan SET foto = 'anjing.jpg', ras = 'Corgi' WHERE nama = 'Bruno';
UPDATE hewan SET foto = 'kelinci.jpg' WHERE nama = 'Luna';

INSERT INTO hewan (kategori_id, nama, jenis, ras, umur, jenis_kelamin, deskripsi, foto)
SELECT k.id, x.nama, x.jenis, x.ras, x.umur, x.kelamin, x.deskripsi, x.foto
FROM (
    SELECT 'Kucing' AS kategori, 'Oyen' AS nama, 'Kucing' AS jenis, 'Domestik' AS ras, 2 AS umur, 'jantan' AS kelamin, 'Tenang dan manja' AS deskripsi, 'kucing.jpg' AS foto
    UNION ALL SELECT 'Kucing', 'Mochi', 'Kucing', 'Domestik', 1, 'betina', 'Masih kecil dan suka bermain', 'kucing1.jpg'
    UNION ALL SELECT 'Lainnya', 'Kiki', 'Burung', NULL, 1, 'tidak_diketahui', 'Aktif dan berbulu cerah', 'burung.jpg'
    UNION ALL SELECT 'Lainnya', 'Hamtaro', 'Hamster', NULL, 1, 'jantan', 'Lincah dan suka ngemil', 'hamster.jpg'
    UNION ALL SELECT 'Lainnya', 'Kura', 'Kura-kura', NULL, 3, 'tidak_diketahui', 'Kalem dan mudah dirawat', 'kura-kura.jpg'
) AS x
JOIN kategori_hewan k ON k.nama_kategori = x.kategori
WHERE NOT EXISTS (SELECT 1 FROM hewan h WHERE h.nama = x.nama);
