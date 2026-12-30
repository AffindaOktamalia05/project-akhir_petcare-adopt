/* =========================================================
   PETCARE ADOPT
   FILE: hewan.js

   Fungsi:
   1. Mengambil data hewan dari REST API.
   2. Menampilkan daftar hewan di halaman publik.
   3. Menampilkan daftar hewan di halaman khusus adopter.
   4. Mencari dan memfilter hewan.
   5. Menampilkan detail hewan.
   6. Mengatur tombol berdasarkan status login dan role.
   7. Melindungi halaman khusus adopter.

   PENYIMPANAN FOTO:
   Semua foto ditampilkan dari client/img/.
========================================================= */


// Menyimpan seluruh data hewan dari database.
// Menyiapkan variabel semuaDataHewan.
let semuaDataHewan = [];

// Menentukan apakah halaman yang sedang dibuka khusus adopter.
// Menyiapkan variabel halamanKhususAdopter.
const halamanKhususAdopter =
    document.body.classList.contains("adopter-only-page");


/* =========================================================
   1. FUNGSI DASAR
========================================================= */

// Mengambil elemen HTML berdasarkan ID.
// Fungsi elemenHewan: mengambil elemen HTML berdasarkan id.
function elemenHewan(id) {
    // Mengembalikan hasil ke pemanggil fungsi.
    return document.getElementById(id);
}

// Mengubah hasil API menjadi array agar mudah diproses.
// Fungsi arrayHewan: memastikan data hewan berbentuk array.
function arrayHewan(hasil) {
    // Jika kondisi ini benar: Array.isArray(hasil)
    if (Array.isArray(hasil)) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return hasil;
    }

    // Jika kondisi ini benar: hasil && Array.isArray(hasil.data)
    if (hasil && Array.isArray(hasil.data)) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return hasil.data;
    }

    // Mengembalikan hasil ke pemanggil fungsi.
    return [];
}

// Mengamankan teks sebelum dimasukkan ke HTML.
// Fungsi teksHewan: menyediakan teks pengganti jika data kosong.
function teksHewan(teks) {
    // Menyiapkan variabel nilai.
    const nilai = String(teks ?? "-");

    // Menggunakan escapeHTML dari config.js jika tersedia.
    // Jika kondisi ini benar: typeof escapeHTML === "function"
    if (typeof escapeHTML === "function") {
        // Mengembalikan hasil ke pemanggil fungsi.
        return escapeHTML(nilai);
    }

    // Pengamanan cadangan apabila escapeHTML tidak tersedia.
    // Mengembalikan hasil ke pemanggil fungsi.
    return nilai
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Mengubah status menjadi format seragam.
// Fungsi normalisasiStatusHewan: menyeragamkan penulisan status hewan.
function normalisasiStatusHewan(status) {
    // Menyiapkan variabel nilai.
    const nilai = String(status ?? "")
        .trim()
        .toLowerCase();

    // Jika kondisi ini benar: [ "tersedia", "available", "available for adoption" ].includ...
    if ([
        "tersedia",
        "available",
        "available for adoption"
    ].includes(nilai)) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return "tersedia";
    }

    // Jika kondisi ini benar: [ "diadopsi", "adopted", "sudah diadopsi" ].includes(nilai)
    if ([
        "diadopsi",
        "adopted",
        "sudah diadopsi"
    ].includes(nilai)) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return "diadopsi";
    }

    // Jika kondisi ini benar: [ "tidak tersedia", "unavailable" ].includes(nilai)
    if ([
        "tidak tersedia",
        "unavailable"
    ].includes(nilai)) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return "tidak tersedia";
    }

    // Mengembalikan hasil ke pemanggil fungsi.
    return nilai || "tidak diketahui";
}

// Menampilkan status dengan tulisan yang mudah dipahami.
// Fungsi labelStatusHewan: mengubah status hewan menjadi teks.
function labelStatusHewan(status) {
    // Menyiapkan variabel statusNormal.
    const statusNormal = normalisasiStatusHewan(status);

    // Jika kondisi ini benar: statusNormal === "tersedia"
    if (statusNormal === "tersedia") {
        // Mengembalikan hasil ke pemanggil fungsi.
        return "Tersedia";
    }

    // Jika kondisi ini benar: statusNormal === "diadopsi"
    if (statusNormal === "diadopsi") {
        // Mengembalikan hasil ke pemanggil fungsi.
        return "Sudah Diadopsi";
    }

    // Jika kondisi ini benar: statusNormal === "tidak tersedia"
    if (statusNormal === "tidak tersedia") {
        // Mengembalikan hasil ke pemanggil fungsi.
        return "Tidak Tersedia";
    }

    // Mengembalikan hasil ke pemanggil fungsi.
    return statusNormal.charAt(0).toUpperCase() +
        statusNormal.slice(1);
}

// Memeriksa apakah hewan masih bisa diajukan untuk adopsi.
// Fungsi hewanMasihTersedia: mengecek apakah hewan masih bisa diadopsi.
function hewanMasihTersedia(hewan) {
    // Mengembalikan hasil ke pemanggil fungsi.
    return normalisasiStatusHewan(hewan.status) === "tersedia";
}


/* =========================================================
   2. PENGELOLAAN ALAMAT FOTO
========================================================= */

// Membuat alamat foto dari folder client/img.
// Nama fungsi dibuat berbeda dari admin.js agar tidak bertabrakan.
// Fungsi alamatFotoPublik: menyusun alamat file foto.
function alamatFotoPublik(pathFoto) {
    // Jika pathFoto tidak ada atau tidak terpenuhi.
    if (!pathFoto) return "";

    // Menyiapkan variabel path.
    const path = String(pathFoto).trim();

    // Jika foto menggunakan alamat HTTP/HTTPS.
    // Jika kondisi ini benar: /^https?:\/\//i.test(path)
    if (/^https?:\/\//i.test(path)) {
        // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
        try {
            // Menyiapkan variabel url.
            const url = new URL(path);

            // Mengarahkan path foto lama ke client/img.
            // Jika kondisi ini benar: url.pathname.includes("/uploads/hewan/") || url.pathname.inc...
            if (
                url.pathname.includes("/uploads/hewan/") ||
                url.pathname.includes("/client/img/")
            ) {
                // Menyiapkan variabel namaFile.
                const namaFile = url.pathname.split("/").pop();

                // Jika namaFile tidak ada atau tidak terpenuhi.
                if (!namaFile) return "";

                // Mengembalikan potongan HTML.
                return `img/${encodeURIComponent(namaFile)}`;
            }

            // Alamat eksternal tetap digunakan.
            // Mengembalikan hasil ke pemanggil fungsi.
            return path;

        } catch (error) {
            // Mencatat ke console browser untuk pemeriksaan.
            console.error("Alamat foto tidak valid:", error);
            // Mengembalikan hasil ke pemanggil fungsi.
            return "";
        }
    }

    // Mengambil nama file saja dari path database.
    // Contoh uploads/hewan/foto.jpg menjadi foto.jpg.
    // Menyiapkan variabel namaFile.
    const namaFile = path.split(/[\\/]/).pop();

    // Jika namaFile tidak ada atau tidak terpenuhi.
    if (!namaFile) return "";

    // Mengembalikan potongan HTML.
    return `img/${encodeURIComponent(namaFile)}`;
}

// Mengambil foto dari beberapa kemungkinan nama kolom API.
// Fungsi ambilFotoPublik: mengambil nama foto dari data hewan.
function ambilFotoPublik(hewan) {
    // Jika hewan tidak ada atau tidak terpenuhi.
    if (!hewan) return "";

    // Mengembalikan hasil ke pemanggil fungsi.
    return (
        hewan.foto ||
        hewan.foto_hewan ||
        hewan.foto_url ||
        hewan.gambar ||
        ""
    );
}


/* =========================================================
   3. PERLINDUNGAN HALAMAN KHUSUS ADOPTER
========================================================= */

// Halaman dengan class adopter-only-page hanya boleh dibuka
// oleh pengguna yang sudah login dan memiliki role adopter.
// Fungsi periksaAksesHalamanAdopter: memeriksa siapa yang boleh membuka halaman ini.
function periksaAksesHalamanAdopter() {
    // Jika halamanKhususAdopter tidak ada atau tidak terpenuhi.
    if (!halamanKhususAdopter) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return true;
    }

    // Menyiapkan variabel token.
    const token = getToken();
    // Menyiapkan variabel pengguna.
    const pengguna = getUser();

    // Jika belum login, arahkan ke halaman login.
    // Cek apakah pengguna sudah login.
    if (!token || !pengguna) {
        // Pindah atau muat ulang halaman.
        window.location.replace("login.html");
        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Jika role bukan adopter, arahkan ke halaman sesuai role.
    // Cek role pengguna.
    if (pengguna.role !== "adopter") {
        // Cek role pengguna.
        if (
            pengguna.role === "admin" ||
            pengguna.role === "petugas"
        ) {
            // Pindah atau muat ulang halaman.
            window.location.replace("dashboard-admin.html");
        } else {
            // Pindah atau muat ulang halaman.
            window.location.replace("index.html");
        }

        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Mengembalikan hasil ke pemanggil fungsi.
    return true;
}


/* =========================================================
   4. TOMBOL AKSI HEWAN
========================================================= */

// Tombol ditentukan berdasarkan status hewan dan role pengguna.
// Fungsi tombolAksiHewan: membuat tombol detail dan ajukan adopsi.
function tombolAksiHewan(hewan) {

    // Hewan yang sudah diadopsi tidak dapat diajukan kembali.
    // Jika hewanMasihTersedia(hewan) tidak ada atau tidak terpenuhi.
    if (!hewanMasihTersedia(hewan)) {
        // Mengembalikan potongan HTML.
        return `
            <span class="status-badge status-diadopsi">
                ${teksHewan(labelStatusHewan(hewan.status))}
            </span>
        `;
    }

    // Menyiapkan variabel token.
    const token = getToken();
    // Menyiapkan variabel pengguna.
    const pengguna = getUser();

    // Pengunjung yang belum login diarahkan ke halaman login.
    // Cek apakah pengguna sudah login.
    if (!token || !pengguna) {
        // Mengembalikan potongan HTML.
        return `
            <a href="login.html" class="btn-primary">
                Login untuk Adopsi
            </a>
        `;
    }

    // Hanya adopter yang dapat mengajukan adopsi.
    // Cek role pengguna.
    if (pengguna.role === "adopter") {
        // Mengembalikan potongan HTML.
        return `
            <a
                href="pengajuan.html?id=${encodeURIComponent(hewan.id)}"
                class="btn-primary">
                Ajukan Adopsi
            </a>
        `;
    }

    // Admin dan petugas diarahkan ke dashboard pengelola.
    // Mengembalikan potongan HTML.
    return `
        <a href="dashboard-admin.html" class="btn-secondary">
            Dashboard Pengelola
        </a>
    `;
}


/* =========================================================
   5. TAMPILAN FOTO HEWAN
========================================================= */

// Menampilkan foto atau gambar pengganti jika foto tidak tersedia.
// Fungsi tampilanFotoHewan: membuat HTML foto hewan.
function tampilanFotoHewan(hewan) {
    // Menyiapkan variabel foto.
    const foto = alamatFotoPublik(ambilFotoPublik(hewan));

    // Jika database belum memiliki foto, tampilkan placeholder.
    // Jika foto tidak ada atau tidak terpenuhi.
    if (!foto) {
        // Mengembalikan potongan HTML.
        return `
            <div class="animal-placeholder">
                🐾
            </div>
        `;
    }

    // Mengembalikan potongan HTML.
    return `
        <div class="foto-hewan-wrapper">

            <div
                class="animal-placeholder foto-pengganti"
                style="display:none;">
                🐾
            </div>

            <img
                src="${teksHewan(foto)}"
                alt="Foto ${teksHewan(hewan.nama)}"
                loading="lazy"
                onerror="
                    this.style.display='none';
                    this.previousElementSibling.style.display='flex';
                ">

        </div>
    `;
}


/* =========================================================
   6. MEMBUAT KARTU HEWAN
========================================================= */

// Membuat tampilan satu hewan dari data database.
// Fungsi kartuHewan: membuat HTML satu kartu hewan.
function kartuHewan(hewan) {
    // Menyiapkan variabel statusNormal.
    const statusNormal = normalisasiStatusHewan(hewan.status);

    // Menyiapkan variabel kelasStatus.
    const kelasStatus = statusNormal === "tersedia"
        ? "status-tersedia"
        : "status-diadopsi";

    // Mengembalikan potongan HTML.
    return `
        <article class="animal-card">

            <div class="animal-card-image">
                ${tampilanFotoHewan(hewan)}
            </div>

            <div class="animal-card-content">

                <div class="animal-status ${kelasStatus}">
                    ${teksHewan(labelStatusHewan(hewan.status))}
                </div>

                <h3>${teksHewan(hewan.nama)}</h3>

                <p>
                    <strong>Jenis:</strong>
                    ${teksHewan(hewan.jenis)}
                </p>

                <p>
                    <strong>Ras:</strong>
                    ${teksHewan(hewan.ras)}
                </p>

                <p>
                    <strong>Umur:</strong>
                    ${teksHewan(hewan.umur)}
                </p>

                <div class="animal-card-actions">

                    <a
                        href="detail-hewan.html?id=${encodeURIComponent(hewan.id)}"
                        class="btn-outline">
                        Detail
                    </a>

                    ${tombolAksiHewan(hewan)}

                </div>

            </div>
        </article>
    `;
}


/* =========================================================
   7. MENAMPILKAN DAFTAR HEWAN
========================================================= */

// Menampilkan hasil pencarian ke dalam halaman.
// Fungsi tampilkanDaftarHewan: menampilkan kartu hewan.
function tampilkanDaftarHewan(data) {
    // Ambil elemen HTML "daftar-hewan-container" ke variabel container.
    const container = elemenHewan("daftar-hewan-container");
    // Ambil elemen HTML "pesan-daftar-hewan" ke variabel pesan.
    const pesan = elemenHewan("pesan-daftar-hewan");

    // Jika container tidak ada atau tidak terpenuhi.
    if (!container) {
        // Berhenti di sini.
        return;
    }

    // Jika tidak ada hasil, tampilkan pesan kosong.
    // Jika data.length tidak ada atau tidak terpenuhi.
    if (!data.length) {
        // Mengisi elemen dengan HTML baru.
        container.innerHTML = "";

        // Jika kondisi ini benar: pesan
        if (pesan) {
            // Mengganti teks pada elemen.
            pesan.textContent =
                "Belum ada hewan yang sesuai dengan pencarian.";
        }

        // Berhenti di sini.
        return;
    }

    // Membuat kartu dari seluruh data hewan.
    // Mengisi elemen dengan HTML baru.
    container.innerHTML = data.map(kartuHewan).join("");

    // Jika kondisi ini benar: pesan
    if (pesan) {
        // Mengganti teks pada elemen.
        pesan.textContent = `Menampilkan ${data.length} hewan.`;
    }
}


/* =========================================================
   8. MENGAMBIL DATA HEWAN DARI API
========================================================= */

// Mengambil data hewan dari backend.
// Fungsi muatDaftarHewan: mengambil daftar hewan dari server.
async function muatDaftarHewan() {
    // Ambil elemen HTML "pesan-daftar-hewan" ke variabel pesan.
    const pesan = elemenHewan("pesan-daftar-hewan");

    // Jika kondisi ini benar: pesan
    if (pesan) {
        // Mengganti teks pada elemen.
        pesan.textContent = "Memuat daftar hewan...";
    }

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {
        // Kirim GET ke server, endpoint /hewan.
        const hasil = await apiGet("/hewan?limit=100");

        // Menyimpan semua data hewan untuk pencarian dan filter.
        semuaDataHewan = arrayHewan(hasil);

        // Setelah data didapatkan, terapkan filter.
        // Memanggil terapkanFilterHewan(): menyaring hewan sesuai pencarian dan status.
        terapkanFilterHewan();

    } catch (error) {
        // Mencatat ke console browser untuk pemeriksaan.
        console.error("Gagal mengambil data hewan:", error);

        // Ambil elemen HTML "daftar-hewan-container" ke variabel container.
        const container = elemenHewan("daftar-hewan-container");

        // Jika kondisi ini benar: container
        if (container) {
            // Mengisi elemen dengan HTML baru.
            container.innerHTML = "";
        }

        // Jika kondisi ini benar: pesan
        if (pesan) {
            // Mengganti teks pada elemen.
            pesan.textContent =
                "Daftar hewan gagal dimuat. Periksa koneksi server.";
        }
    }
}


/* =========================================================
   9. PENCARIAN DAN FILTER
========================================================= */

// Mencari berdasarkan nama, jenis, dan ras hewan.
// Fungsi terapkanFilterHewan: menyaring hewan sesuai pencarian dan status.
function terapkanFilterHewan() {
    // Ambil elemen HTML "cari-hewan" ke variabel inputCari.
    const inputCari = elemenHewan("cari-hewan");
    // Ambil elemen HTML "filter-hewan" ke variabel inputFilter.
    const inputFilter = elemenHewan("filter-hewan");

    // Menyiapkan variabel kataKunci.
    const kataKunci = inputCari
        ? inputCari.value.trim().toLowerCase()
        : "";

    // Menyiapkan variabel statusDipilih.
    const statusDipilih = inputFilter
        ? inputFilter.value
        : "tersedia";

    // Menyaring data, hasilnya di hasil.
    const hasil = semuaDataHewan.filter(hewan => {

        // Memeriksa apakah nama, jenis, atau ras cocok dengan pencarian.
        // Menyiapkan variabel cocokKataKunci.
        const cocokKataKunci = [
            hewan.nama,
            hewan.jenis,
            hewan.ras
        ].some(teks =>
            String(teks || "")
                .toLowerCase()
                .includes(kataKunci)
        );

        // Menyiapkan variabel statusNormal.
        const statusNormal = normalisasiStatusHewan(hewan.status);

        // Halaman khusus adopter hanya menampilkan hewan tersedia.
        // Jika kondisi ini benar: halamanKhususAdopter
        if (halamanKhususAdopter) {
            // Mengembalikan hasil ke pemanggil fungsi.
            return cocokKataKunci && statusNormal === "tersedia";
        }

        // Halaman publik mengikuti pilihan filter pengguna.
        // Menyiapkan variabel cocokStatus.
        const cocokStatus =
            statusDipilih === "semua" ||
            statusNormal === normalisasiStatusHewan(statusDipilih);

        // Mengembalikan hasil ke pemanggil fungsi.
        return cocokKataKunci && cocokStatus;
    });

    // Memanggil tampilkanDaftarHewan(): menampilkan kartu hewan.
    tampilkanDaftarHewan(hasil);
}


/* =========================================================
   10. MENAMPILKAN DETAIL HEWAN
========================================================= */

// Mengambil detail satu hewan berdasarkan ID pada URL.
// Fungsi tampilkanDetailHewan: menampilkan detail satu hewan.
async function tampilkanDetailHewan() {
    // Ambil elemen HTML "detail-hewan" ke variabel container.
    const container = elemenHewan("detail-hewan");

    // Jika container tidak ada atau tidak terpenuhi.
    if (!container) {
        // Berhenti di sini.
        return;
    }

    // Membaca atau menyusun parameter URL.
    const id = new URLSearchParams(window.location.search).get("id");

    // Memastikan ID yang dikirim melalui URL berupa angka.
    // Jika id || !/^\d+$/.test(id) tidak ada atau tidak terpenuhi.
    if (!id || !/^\d+$/.test(id)) {
        // Mengganti teks pada elemen.
        container.textContent = "ID hewan tidak valid.";
        // Berhenti di sini.
        return;
    }

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {
        // Kirim GET ke server, endpoint /hewan/.
        const hasil = await apiGet(
            `/hewan/${encodeURIComponent(id)}`
        );

        // Menyiapkan variabel hewan.
        const hewan = hasil.data || hasil;

        // Jika hewan || !hewan.id tidak ada atau tidak terpenuhi.
        if (!hewan || !hewan.id) {
            // Mengganti teks pada elemen.
            container.textContent = "Data hewan tidak ditemukan.";
            // Berhenti di sini.
            return;
        }

        // Mengisi elemen dengan HTML baru.
        container.innerHTML = `
            <div class="detail-layout">

                <div class="detail-image">
                    ${tampilanFotoHewan(hewan)}
                </div>

                <div class="detail-info">

                    <h1>${teksHewan(hewan.nama)}</h1>

                    <p>
                        <strong>Jenis:</strong>
                        ${teksHewan(hewan.jenis)}
                    </p>

                    <p>
                        <strong>Ras:</strong>
                        ${teksHewan(hewan.ras)}
                    </p>

                    <p>
                        <strong>Umur:</strong>
                        ${teksHewan(hewan.umur)}
                    </p>

                    <p>
                        <strong>Jenis kelamin:</strong>
                        ${teksHewan(hewan.jenis_kelamin)}
                    </p>

                    <p>
                        <strong>Status:</strong>
                        ${teksHewan(labelStatusHewan(hewan.status))}
                    </p>

                    <p>
                        <strong>Deskripsi:</strong>
                        ${teksHewan(hewan.deskripsi)}
                    </p>

                    <div class="detail-actions">
                        ${tombolAksiHewan(hewan)}
                    </div>

                </div>
            </div>
        `;

    } catch (error) {
        // Mencatat ke console browser untuk pemeriksaan.
        console.error("Gagal mengambil detail hewan:", error);

        // Mengisi elemen dengan HTML baru.
        container.innerHTML = `
            <div class="alert alert-danger">
                ${teksHewan(
                    error.message || "Gagal mengambil detail hewan."
                )}
            </div>
        `;
    }
}


/* =========================================================
   11. MENJALANKAN FUNGSI SAAT HALAMAN DIBUKA
========================================================= */

// Menjalankan fungsi saat terjadi event "DOMContentLoaded".
document.addEventListener("DOMContentLoaded", () => {

    // Periksa hak akses sebelum memuat data di halaman adopter.
    // Jika periksaAksesHalamanAdopter() tidak ada atau tidak terpenuhi.
    if (!periksaAksesHalamanAdopter()) {
        // Berhenti di sini.
        return;
    }

    // Mengaktifkan daftar hewan jika elemen daftar tersedia.
    // Jika kondisi ini benar: elemenHewan("daftar-hewan-container")
    if (elemenHewan("daftar-hewan-container")) {

        // Menjalankan fungsi saat terjadi event "input".
        elemenHewan("cari-hewan")
            ?.addEventListener("input", terapkanFilterHewan);

        // Menjalankan fungsi saat terjadi event "change".
        elemenHewan("filter-hewan")
            ?.addEventListener("change", terapkanFilterHewan);

        // Memanggil muatDaftarHewan(): mengambil daftar hewan dari server.
        muatDaftarHewan();
    }

    // Mengaktifkan detail hewan jika halaman detail dibuka.
    // Jika kondisi ini benar: elemenHewan("detail-hewan")
    if (elemenHewan("detail-hewan")) {
        // Memanggil tampilkanDetailHewan(): menampilkan detail satu hewan.
        tampilkanDetailHewan();
    }
});