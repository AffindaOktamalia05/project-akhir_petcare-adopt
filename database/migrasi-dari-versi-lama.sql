-- Jalankan HANYA jika database lama sudah terlanjur diimport.
USE petcare_adopt;
ALTER TABLE pengajuan_adopsi
  MODIFY status ENUM('menunggu','diproses','diterima','ditolak','selesai') NOT NULL DEFAULT 'menunggu';
