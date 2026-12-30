// Halaman log, khusus admin. Server tetap memeriksa role (403 untuk selain admin).
// Menyiapkan variabel halaman.
let halaman = 1;
// Menyiapkan variabel totalHalaman.
let totalHalaman = 1;

// Fungsi muatLog: mengambil log dari server sesuai filter dan halaman.
async function muatLog() {
    // Membaca atau menyusun parameter URL.
    const query = new URLSearchParams({ page: halaman, limit: 20 });
    // Ambil elemen HTML "f-status" ke variabel status.
    const status = document.getElementById("f-status").value.trim();
    // Ambil elemen HTML "f-username" ke variabel username.
    const username = document.getElementById("f-username").value.trim();
    // Jika kondisi ini benar: status
    if (status) query.set("status", status);
    // Jika kondisi ini benar: username
    if (username) query.set("username", username);

    // Ambil elemen HTML "info-log" ke variabel info.
    const info = document.getElementById("info-log");

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {
        // Kirim GET ke server, endpoint /logs.
        const hasil = await apiGet(`/logs?${query}`);
        // Menyiapkan variabel data.
        const { total, limit } = hasil.pagination;
        totalHalaman = Math.max(1, Math.ceil(total / limit));

        // Mengisi elemen dengan HTML baru.
        document.getElementById("isi-log").innerHTML = hasil.data.map(log => `
            <tr>${[log.waktu, log.method, log.path, log.status_code, log.ip, log.username ?? "-", log.durasi_ms]
                .map(nilai => `<td>${escapeHTML(nilai)}</td>`).join("")}</tr>
        `).join("");

        // Mengganti teks pada elemen.
        info.textContent = `Halaman ${halaman} dari ${totalHalaman} (${total} catatan)`;
    } catch (error) {
        // Mengganti teks pada elemen.
        info.textContent = error.message;
        // Mengisi elemen dengan HTML baru.
        document.getElementById("isi-log").innerHTML = "";
    }

    // Mengaktifkan atau menonaktifkan elemen.
    document.getElementById("sebelumnya").disabled = halaman <= 1;
    // Mengaktifkan atau menonaktifkan elemen.
    document.getElementById("berikutnya").disabled = halaman >= totalHalaman;
}

// Menjalankan fungsi saat terjadi event "DOMContentLoaded".
document.addEventListener("DOMContentLoaded", function () {
    // Cek role pengguna.
    if (!requireRole("admin")) return;

    // Menjalankan fungsi saat terjadi event "submit".
    document.getElementById("form-filter").addEventListener("submit", event => {
        // Mencegah halaman dimuat ulang saat form dikirim.
        event.preventDefault();
        halaman = 1;
        // Memanggil muatLog(): mengambil log dari server sesuai filter dan halaman.
        muatLog();
    });
    // Menjalankan fungsi saat terjadi event "click".
    document.getElementById("sebelumnya").addEventListener("click", () => { halaman--; muatLog(); });
    // Menjalankan fungsi saat terjadi event "click".
    document.getElementById("berikutnya").addEventListener("click", () => { halaman++; muatLog(); });

    // Memanggil muatLog(): mengambil log dari server sesuai filter dan halaman.
    muatLog();
});
