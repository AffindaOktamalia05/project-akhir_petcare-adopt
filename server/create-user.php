<?php
/**
 * SCRIPT CLI UNTUK MEMBUAT AKUN ADMIN/PETUGAS PERTAMA.
 * Jalankan dari terminal: php server/create-user.php
 * Script tidak menyediakan endpoint publik untuk membuat admin.
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__.'/config/database.php';
$pdo=db();
echo "Nama: "; $nama=trim((string)fgets(STDIN));
echo "Username: "; $username=trim((string)fgets(STDIN));
echo "Email: "; $email=trim((string)fgets(STDIN));
echo "Role (admin/petugas): "; $role=trim((string)fgets(STDIN));
echo "Password: "; $password=trim((string)fgets(STDIN));
if (!in_array($role,['admin','petugas'],true) || strlen($password)<8 || !filter_var($email,FILTER_VALIDATE_EMAIL)) {
    exit("Input tidak valid. Role admin/petugas, email valid, password minimal 8 karakter.\n");
}
$stmt=$pdo->prepare('INSERT INTO users(nama,username,email,password,role) VALUES(?,?,?,?,?)');
$stmt->execute([$nama,$username,$email,password_hash($password,PASSWORD_DEFAULT),$role]);
echo "Akun {$role} berhasil dibuat.\n";
