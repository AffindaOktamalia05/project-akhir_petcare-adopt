/* =========================================================
   PETCARE ADOPT
   FILE: admin.js

   Fungsi:
   1. Memeriksa hak akses admin dan petugas.
   2. Menampilkan statistik dashboard.
   3. Mengelola data hewan beserta foto.
   4. Mengelola kategori hewan.
   5. Mengelola akun dan role pengguna.
   6. Mengelola status pengajuan adopsi.

   PENYIMPANAN FOTO:
   Semua foto ditampilkan dari client/img/.
========================================================= */


/* =========================================================
   1. VARIABEL DAN FUNGSI BANTU
========================================================= */

// Menyimpan data dari API.
// Menyiapkan variabel daftarHewan.
let daftarHewan = [];
// Menyiapkan variabel daftarKategori.
let daftarKategori = [];
// Menyiapkan variabel daftarPengguna.
let daftarPengguna = [];
// Menyiapkan variabel daftarPengajuan.
let daftarPengajuan = [];

// Mengambil elemen HTML berdasarkan ID.
// Fungsi elemen: jalan pintas untuk mengambil elemen HTML berdasarkan id.
function elemen(id) {
    // Mengembalikan hasil ke pemanggil fungsi.
    return document.getElementById(id);
}

// Mengubah hasil API menjadi array.
// Fungsi ambilData: mengambil array data dari respons server.
function ambilData(hasil) {
    // Jika kondisi ini benar: Array.isArray(hasil)
    if (Array.isArray(hasil)) return hasil;
    // Jika kondisi ini benar: hasil && Array.isArray(hasil.data)
    if (hasil && Array.isArray(hasil.data)) return hasil.data;
    // Mengembalikan hasil ke pemanggil fungsi.
    return [];
}

// Mengamankan teks sebelum dimasukkan ke HTML.
// Fungsi aman: mengamankan teks sebelum ditampilkan di HTML.
function aman(teks) {
    // Mengembalikan hasil ke pemanggil fungsi.
    return escapeHTML(String(teks ?? ""));
}

// Menampilkan strip jika data kosong.
// Fungsi nilai: mengambil nilai pertama yang tidak kosong.
function nilai(teks) {
    // Mengembalikan hasil ke pemanggil fungsi.
    return teks === null || teks === undefined || teks === ""
        ? "-"
        : aman(teks);
}

// Menampilkan pesan pada dashboard.
// Fungsi tampilkanPesan: menampilkan pesan sukses atau gagal di layar.
function tampilkanPesan(pesan, jenis = "info") {
    // Ambil elemen HTML "status-dashboard" ke variabel tempat.
    const tempat = elemen("status-dashboard");

    // Jika tempat tidak ada atau tidak terpenuhi.
    if (!tempat) return;

    // Mengganti teks pada elemen.
    tempat.textContent = pesan;

    tempat.className =
        jenis === "error"
            ? "alert alert-danger"
            : jenis === "success"
                ? "alert alert-success"
                : "alert alert-info";
}

// Mengubah status menjadi tulisan yang konsisten.
// Fungsi labelStatus: mengubah kode status menjadi teks yang mudah dibaca.
function labelStatus(status) {
    // Menyiapkan variabel statusNormal.
    const statusNormal = String(status || "")
        .trim()
        .toLowerCase();

    // Menyiapkan variabel daftarLabel.
    const daftarLabel = {
        tersedia: "Tersedia",
        available: "Tersedia",
        diadopsi: "Diadopsi",
        adopted: "Diadopsi",
        menunggu: "Menunggu",
        diproses: "Diproses",
        diterima: "Diterima",
        ditolak: "Ditolak"
    };

    // Mengembalikan hasil ke pemanggil fungsi.
    return daftarLabel[statusNormal] || statusNormal || "-";
}

// Menampilkan badge status.
// Fungsi badgeStatus: membuat label status berwarna.
function badgeStatus(status) {
    // Menyiapkan variabel statusNormal.
    const statusNormal = String(status || "")
        .trim()
        .toLowerCase();

    // Menyiapkan variabel kelas.
    const kelas = {
        tersedia: "status-tersedia",
        available: "status-tersedia",
        diadopsi: "status-diadopsi",
        adopted: "status-diadopsi",
        menunggu: "status-menunggu",
        diproses: "status-diproses",
        diterima: "status-diterima",
        ditolak: "status-ditolak"
    };

    // Mengembalikan potongan HTML.
    return `
        <span class="status-badge ${kelas[statusNormal] || ""}">
            ${aman(labelStatus(status))}
        </span>
    `;
}

// Mengambil nama admin atau petugas yang sedang login.
// Fungsi tampilkanIdentitasAdmin: menampilkan nama dan role yang sedang login.
function tampilkanIdentitasAdmin() {
    // Menyiapkan variabel pengguna.
    const pengguna = getUser();
    // Ambil elemen HTML "nama-admin" ke variabel tempatNama.
    const tempatNama = elemen("nama-admin");

    // Jika kondisi ini benar: pengguna && tempatNama
    if (pengguna && tempatNama) {
        // Mengganti teks pada elemen.
        tempatNama.textContent =
            pengguna.nama || pengguna.username || "Pengelola";
    }
}


/* =========================================================
   2. PENGELOLAAN ALAMAT FOTO
========================================================= */

// Mengubah nama atau lokasi foto menjadi alamat URL yang benar.
// Fungsi alamatFotoAdmin: menyusun alamat file foto hewan.
function alamatFotoAdmin(foto) {
    // Jika foto tidak ada atau tidak terpenuhi.
    if (!foto) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return "";
    }

    // Menyiapkan variabel nilaiFoto.
    const nilaiFoto = String(foto).trim();

    // Jika foto berasal dari alamat internet, gunakan alamat tersebut.
    // Jika kondisi ini benar: /^https?:\/\//i.test(nilaiFoto)
    if (/^https?:\/\//i.test(nilaiFoto)) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return nilaiFoto;
    }

    // Mengambil nama file meskipun database berisi alamat folder lama.
    // Menyiapkan variabel namaFile.
    const namaFile = nilaiFoto
        .replace(/\\/g, "/")
        .split("/")
        .pop();

    // Foto baru berada di client/img.
    // Mengembalikan potongan HTML.
    return `img/${encodeURIComponent(namaFile)}`;
}

// Mengambil foto dari beberapa kemungkinan nama kolom API.
// Fungsi ambilFotoHewan: mengambil nama foto dari data hewan.
function ambilFotoHewan(hewan) {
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

// Mencari data hewan yang terkait dengan pengajuan.
// Fungsi cariDataHewanPengajuan: mencari data hewan milik sebuah pengajuan.
function cariDataHewanPengajuan(pengajuan) {
    // Menyiapkan variabel idHewan.
    const idHewan =
        pengajuan.hewan_id ||
        pengajuan.id_hewan ||
        pengajuan.id_animal ||
        pengajuan.animal_id ||
        pengajuan.hewan?.id ||
        "";

    // Prioritaskan pencocokan berdasarkan ID.
    // Jika kondisi ini benar: idHewan
    if (idHewan) {
        // Mencari satu data yang cocok, disimpan di berdasarkanId.
        const berdasarkanId = daftarHewan.find(hewan =>
            String(hewan.id) === String(idHewan)
        );

        // Jika kondisi ini benar: berdasarkanId
        if (berdasarkanId) return berdasarkanId;
    }

    // Jika ID tidak tersedia, cocokkan berdasarkan nama.
    // Menyiapkan variabel namaHewan.
    const namaHewan = String(
        pengajuan.nama_hewan ||
        pengajuan.hewan?.nama ||
        ""
    ).trim().toLowerCase();

    // Jika kondisi ini benar: namaHewan
    if (namaHewan) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return daftarHewan.find(hewan =>
            String(hewan.nama || "").trim().toLowerCase() === namaHewan
        ) || null;
    }

    // Mengembalikan hasil ke pemanggil fungsi.
    return null;
}

// Menampilkan foto atau placeholder jika foto tidak tersedia.
// Fungsi tampilanFoto: membuat HTML untuk menampilkan foto.
function tampilanFoto(pathFoto, nama = "Hewan") {
    // Menyiapkan variabel urlFoto.
    const urlFoto = alamatFotoAdmin(pathFoto);

    // Jika urlFoto tidak ada atau tidak terpenuhi.
    if (!urlFoto) {
        // Mengembalikan potongan HTML.
        return `
            <div class="admin-foto-placeholder">
                Foto tidak tersedia
            </div>
        `;
    }

    // Mengembalikan potongan HTML.
    return `
        <div class="admin-foto-wrapper">
            <img
                src="${aman(urlFoto)}"
                alt="Foto ${aman(nama)}"
                class="admin-foto"
                loading="lazy"
                onerror="
                    this.style.display='none';
                    this.nextElementSibling.style.display='flex';
                ">

            <span
                class="admin-foto-placeholder"
                style="display:none;">
                Foto tidak tersedia
            </span>
        </div>
    `;
}

// Mengubah tanggal menjadi format Indonesia.
// Fungsi formatTanggal: mengubah tanggal ke format Indonesia.
function formatTanggal(tanggal) {
    // Jika tanggal tidak ada atau tidak terpenuhi.
    if (!tanggal) return "-";

    // Menyiapkan variabel hasilTanggal.
    const hasilTanggal = new Date(
        String(tanggal).replace(" ", "T")
    );

    // Jika kondisi ini benar: Number.isNaN(hasilTanggal.getTime())
    if (Number.isNaN(hasilTanggal.getTime())) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return aman(tanggal);
    }

    // Mengembalikan hasil ke pemanggil fungsi.
    return hasilTanggal.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}


/* =========================================================
   3. PEMERIKSAAN HAK AKSES DAN LOGOUT
========================================================= */

// Mengatur tampilan dashboard berdasarkan role pengguna.
// Fungsi terapkanHakAksesDashboard: menyembunyikan menu yang bukan hak role tersebut.
function terapkanHakAksesDashboard() {
    // Menyiapkan variabel role.
    const role = String(window.roleDashboardPetCare || "").toLowerCase();

    // Dashboard admin tetap menampilkan seluruh fitur.
    // Cek role pengguna.
    if (role !== "petugas") return;

    // Petugas tidak boleh melihat pengelolaan kategori dan pengguna.
    // Menampilkan atau menyembunyikan elemen.
    ["kelola-kategori", "kelola-pengguna"].forEach(id => {
        // Menyiapkan variabel bagian.
        const bagian = document.getElementById(id);
        // Jika kondisi ini benar: bagian
        if (bagian) bagian.style.display = "none";
    });

    // Ambil elemen HTML "menu-log" ke variabel menuLog.
    const menuLog = document.getElementById("menu-log");
    // Jika kondisi ini benar: menuLog
    if (menuLog) menuLog.style.display = "none";

    // Sembunyikan menu navigasi kategori dan pengguna.
    // Menampilkan atau menyembunyikan elemen.
    document.querySelectorAll(
        'a[href="#kelola-kategori"], a[href="#kelola-pengguna"]'
    ).forEach(menu => {
        // Menampilkan atau menyembunyikan elemen.
        menu.style.display = "none";
    });

    // Statistik pengguna dan kategori hanya untuk admin.
    // Menampilkan atau menyembunyikan elemen.
    ["total-pengguna", "total-kategori"].forEach(id => {
        // Menyiapkan variabel angka.
        const angka = document.getElementById(id);
        // Menyiapkan variabel kartu.
        const kartu = angka?.closest(".stat-card");
        // Jika kondisi ini benar: kartu
        if (kartu) kartu.style.display = "none";
    });

    // Mengubah identitas tampilan dashboard petugas.
    // Cari elemen HTML, simpan di tagline.
    const tagline = document.querySelector(".dashboard-header .tagline");
    // Jika kondisi ini benar: tagline
    if (tagline) tagline.textContent = "DASHBOARD PETUGAS ADOPSI";
}
// Dashboard hanya dapat digunakan admin dan petugas.
// Fungsi periksaAksesAdmin: memastikan hanya admin atau petugas yang membuka dashboard ini.
function periksaAksesAdmin() {
    // Menyiapkan variabel pengguna.
    const pengguna = getUser();

    // Cek apakah pengguna sudah login.
    if (!getToken() || !pengguna) {
        // Menampilkan pesan ke pengguna.
        alert("Silakan login terlebih dahulu.");
        // Pindah atau muat ulang halaman.
        window.location.href = "login.html";
        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Menyiapkan variabel role.
    const role = String(pengguna.role || "").toLowerCase();
    window.roleDashboardPetCare = role;

    // Cek role pengguna.
    if (!["admin", "petugas"].includes(role)) {
        // Menampilkan pesan ke pengguna.
        alert("Akun Anda tidak memiliki akses dashboard pengelola.");
        // Pindah atau muat ulang halaman.
        window.location.href = "index.html";
        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Mengembalikan hasil ke pemanggil fungsi.
    return true;
}

// Mengakhiri sesi pengguna.
// Fungsi aturLogoutAdmin: mengatur tombol keluar.
function aturLogoutAdmin() {
    // Ambil elemen HTML "tombol-logout" ke variabel tombol.
    const tombol = elemen("tombol-logout");

    // Jika tombol tidak ada atau tidak terpenuhi.
    if (!tombol) return;

    // Menjalankan fungsi saat terjadi event "click".
    tombol.addEventListener("click", () => {
        // Jika confirm("Apakah Anda yakin ingin keluar?") tidak ada atau tidak terpenuhi.
        if (!confirm("Apakah Anda yakin ingin keluar?")) return;

        // Memanggil logout(): keluar dari akun dan menghapus data login.
        logout();
    });
}


/* =========================================================
   4. MEMUAT DATA DARI API
========================================================= */

// Mengambil seluruh data yang diperlukan dashboard.
// Fungsi muatSemuaData: mengambil semua data dashboard dari server.
async function muatSemuaData() {
    // Memanggil tampilkanPesan(): menampilkan pesan sukses atau gagal di layar.
    tampilkanPesan("Memuat data dashboard...");

    // Kirim GET ke server, endpoint /hewan.
    const hasil = await Promise.allSettled([
        apiGet("/hewan?limit=100"),
        apiGet("/kategori"),
        (getUserRole() === "admin" ? apiGet("/users") : Promise.resolve({ data: [] })),
        apiGet("/pengajuan-adopsi")
    ]);

    // Data hewan.
    // Jika kondisi ini benar: hasil[0].status === "fulfilled"
    if (hasil[0].status === "fulfilled") {
        daftarHewan = ambilData(hasil[0].value);
    } else {
        daftarHewan = [];
        // Mencatat ke console browser untuk pemeriksaan.
        console.error("Gagal memuat data hewan:", hasil[0].reason);
    }

    // Data kategori.
    // Jika kondisi ini benar: hasil[1].status === "fulfilled"
    if (hasil[1].status === "fulfilled") {
        daftarKategori = ambilData(hasil[1].value);
    } else {
        daftarKategori = [];
        // Mencatat ke console browser untuk pemeriksaan.
        console.error("Gagal memuat kategori:", hasil[1].reason);
    }

    // Data pengguna.
    // Jika kondisi ini benar: hasil[2].status === "fulfilled"
    if (hasil[2].status === "fulfilled") {
        daftarPengguna = ambilData(hasil[2].value);
    } else {
        daftarPengguna = [];
        // Mencatat ke console browser untuk pemeriksaan.
        console.warn("Data pengguna tidak dapat diakses:", hasil[2].reason);
    }

    // Data pengajuan adopsi.
    // Jika kondisi ini benar: hasil[3].status === "fulfilled"
    if (hasil[3].status === "fulfilled") {
        daftarPengajuan = ambilData(hasil[3].value);
    } else {
        daftarPengajuan = [];
        // Mencatat ke console browser untuk pemeriksaan.
        console.error("Gagal memuat pengajuan:", hasil[3].reason);
    }

    // Memperbarui seluruh tampilan.
    // Memanggil tampilkanStatistik(): menampilkan angka ringkasan dashboard.
    tampilkanStatistik();
    // Memanggil tampilkanTabelHewan(): menampilkan tabel hewan.
    tampilkanTabelHewan();
    // Memanggil tampilkanTabelKategori(): menampilkan tabel kategori.
    tampilkanTabelKategori();
    // Memanggil tampilkanTabelPengguna(): menampilkan tabel pengguna.
    tampilkanTabelPengguna();
    // Memanggil tampilkanTabelPengajuan(): menampilkan tabel pengajuan adopsi.
    tampilkanTabelPengajuan();
    // Memanggil terapkanHakAksesDashboard(): menyembunyikan menu yang bukan hak role tersebut.
    terapkanHakAksesDashboard();

    // Memeriksa kegagalan pemuatan data.
    // Menyiapkan variabel adaKegagalan.
    const adaKegagalan = hasil.some((item, index) =>
        item.status === "rejected" && index !== 2
    );

    // Memanggil tampilkanPesan(): menampilkan pesan sukses atau gagal di layar.
    tampilkanPesan(
        adaKegagalan
            ? "Dashboard dimuat, tetapi sebagian data gagal diambil. Periksa koneksi atau hak akses."
            : "Dashboard berhasil dimuat.",
        adaKegagalan ? "error" : "success"
    );
}


/* =========================================================
   5. STATISTIK DASHBOARD
========================================================= */

// Memperbarui jumlah data pada kartu statistik.
// Fungsi tampilkanStatistik: menampilkan angka ringkasan dashboard.
function tampilkanStatistik() {
    // Jika kondisi ini benar: elemen("total-hewan")
    if (elemen("total-hewan")) {
        // Mengganti teks pada elemen.
        elemen("total-hewan").textContent = daftarHewan.length;
    }

    // Kategori Lainnya tidak dihitung dalam statistik.
    // Jika kondisi ini benar: elemen("total-kategori")
    if (elemen("total-kategori")) {
        // Mengganti teks pada elemen.
        elemen("total-kategori").textContent =
            daftarKategori.filter(kategori =>
                String(kategori.nama_kategori || "")
                    .trim()
                    .toLowerCase() !== "lainnya"
            ).length;
    }

    // Jika kondisi ini benar: elemen("total-pengguna")
    if (elemen("total-pengguna")) {
        // Mengganti teks pada elemen.
        elemen("total-pengguna").textContent = daftarPengguna.length;
    }

    // Jika kondisi ini benar: elemen("total-pengajuan")
    if (elemen("total-pengajuan")) {
        // Mengganti teks pada elemen.
        elemen("total-pengajuan").textContent = daftarPengajuan.length;
    }
}


/* =========================================================
   6. PENGELOLAAN DATA HEWAN
========================================================= */

// Membuat pilihan kategori tanpa kategori Lainnya.
// Fungsi pilihanKategori: membuat daftar pilihan kategori.
function pilihanKategori(kategoriTerpilih = "") {
    // Menyiapkan variabel html.
    let html = `<option value="">Pilih kategori</option>`;

    // Menyaring data, hasilnya di kategoriAktif.
    const kategoriAktif = daftarKategori.filter(kategori =>
        String(kategori.nama_kategori || "")
            .trim()
            .toLowerCase() !== "lainnya"
    );

    // Jika data lama menggunakan kategori Lainnya,
    // pertahankan pilihan tersebut saat form edit dibuka.
    // Mencari satu data yang cocok, disimpan di kategoriLama.
    const kategoriLama = daftarKategori.find(kategori =>
        String(kategori.id) === String(kategoriTerpilih)
    );

    // Jika kondisi ini benar: kategoriLama && String(kategoriLama.nama_kategori || "") .tr...
    if (
        kategoriLama &&
        String(kategoriLama.nama_kategori || "")
            .trim()
            .toLowerCase() === "lainnya"
    ) {
        html += `
            <option value="${aman(kategoriLama.id)}" selected>
                ${aman(kategoriLama.nama_kategori)}
            </option>
        `;
    }

    // Perulangan untuk tiap item.
    kategoriAktif.forEach(kategori => {
        // Menyiapkan variabel terpilih.
        const terpilih =
            String(kategori.id) === String(kategoriTerpilih)
                ? "selected"
                : "";

        html += `
            <option value="${aman(kategori.id)}" ${terpilih}>
                ${aman(kategori.nama_kategori)}
            </option>
        `;
    });

    // Mengembalikan hasil ke pemanggil fungsi.
    return html;
}

// Menampilkan form tambah atau edit hewan.
// Fungsi tampilkanFormHewan: menampilkan form tambah atau edit hewan.
function tampilkanFormHewan(data = null) {
    // Ambil elemen HTML "form-hewan-container" ke variabel container.
    const container = elemen("form-hewan-container");

    // Jika container tidak ada atau tidak terpenuhi.
    if (!container) return;

    // Menyiapkan variabel edit.
    const edit = Boolean(data);

    // Menyiapkan variabel jenisKelamin.
    const jenisKelamin = String(data?.jenis_kelamin || "")
        .trim()
        .toLowerCase();

    // Menyiapkan variabel fotoLama.
    const fotoLama = edit
        ? alamatFotoAdmin(ambilFotoHewan(data))
        : "";

    // Mengisi elemen dengan HTML baru.
    container.innerHTML = `
        <form id="form-hewan" class="form-container">

            <h3>${edit ? "Edit Data Hewan" : "Tambah Hewan Baru"}</h3>

            <input
                type="hidden"
                name="id"
                value="${edit ? aman(data.id) : ""}">

            <div class="form-group">
                <label for="hewan-nama">Nama hewan</label>
                <input
                    class="form-control"
                    id="hewan-nama"
                    name="nama"
                    value="${edit ? aman(data.nama) : ""}"
                    required>
            </div>

            <div class="form-group">
                <label for="hewan-jenis">Jenis hewan</label>
                <input
                    class="form-control"
                    id="hewan-jenis"
                    name="jenis"
                    placeholder="Contoh: Kucing atau Anjing"
                    value="${edit ? aman(data.jenis) : ""}"
                    required>
            </div>

            <div class="form-group">
                <label for="hewan-kategori">Kategori</label>
                <select
                    class="form-control"
                    id="hewan-kategori"
                    name="kategori_id">
                    ${pilihanKategori(edit ? data.kategori_id : "")}
                </select>
            </div>

            <div class="form-group">
                <label for="hewan-ras">Ras</label>
                <input
                    class="form-control"
                    id="hewan-ras"
                    name="ras"
                    value="${edit ? aman(data.ras) : ""}">
            </div>

            <div class="form-group">
                <label for="hewan-umur">Umur</label>
                <input
                    class="form-control"
                    id="hewan-umur"
                    name="umur"
                    type="number"
                    min="0"
                    value="${edit ? aman(data.umur) : ""}">
            </div>

            <div class="form-group">
                <label for="hewan-kelamin">Jenis kelamin</label>
                <select
                    class="form-control"
                    id="hewan-kelamin"
                    name="jenis_kelamin"
                    required>

                    <option value="">Pilih jenis kelamin</option>

                    <option value="jantan"
                        ${jenisKelamin === "jantan" ? "selected" : ""}>
                        Jantan
                    </option>

                    <option value="betina"
                        ${jenisKelamin === "betina" ? "selected" : ""}>
                        Betina
                    </option>
                </select>
            </div>

            <div class="form-group">
                <label for="hewan-deskripsi">Deskripsi</label>
                <textarea
                    class="form-control"
                    id="hewan-deskripsi"
                    name="deskripsi"
                    rows="4">${edit ? aman(data.deskripsi) : ""}</textarea>
            </div>

            <div class="form-group">
                <label for="hewan-foto">Foto hewan</label>

                ${fotoLama ? `
                    <div class="preview-foto-admin">
                        <img
                            src="${aman(fotoLama)}"
                            alt="Foto ${aman(data.nama)}"
                            onerror="this.style.display='none'">
                    </div>

                    <p class="form-help">
                        Foto saat ini. Pilih file baru jika ingin menggantinya.
                    </p>
                ` : ""}

                <input
                    class="form-control"
                    type="file"
                    id="hewan-foto"
                    name="foto"
                    accept="image/jpeg,image/png,image/webp">
            </div>

            <div class="form-group">
                <button type="submit" class="btn-primary">
                    ${edit ? "Simpan Perubahan" : "Tambah Hewan"}
                </button>

                <button
                    type="button"
                    id="batal-form-hewan"
                    class="btn-secondary">
                    Batal
                </button>
            </div>

        </form>
    `;

    // Menjalankan fungsi saat terjadi event "submit".
    elemen("form-hewan").addEventListener("submit", simpanHewan);

    // Menjalankan fungsi saat terjadi event "click".
    elemen("batal-form-hewan").addEventListener("click", () => {
        // Mengisi elemen dengan HTML baru.
        container.innerHTML = "";
    });
}

// Menampilkan tabel data hewan beserta foto.
// Fungsi tampilkanTabelHewan: menampilkan tabel hewan.
function tampilkanTabelHewan() {
    // Ambil elemen HTML "tabel-hewan-container" ke variabel container.
    const container = elemen("tabel-hewan-container");

    // Jika container tidak ada atau tidak terpenuhi.
    if (!container) return;

    // Jika kondisi ini benar: daftarHewan.length === 0
    if (daftarHewan.length === 0) {
        // Mengisi elemen dengan HTML baru.
        container.innerHTML = `
            <p class="empty-state">Belum ada data hewan.</p>
        `;
        // Berhenti di sini.
        return;
    }

    // Menyiapkan variabel html.
    let html = `
        <div class="tabel-responsive">
            <table class="tabel-admin-hewan">
                <thead>
                    <tr>
                        <th>Foto</th>
                        <th>Nama</th>
                        <th>Jenis</th>
                        <th>Kategori</th>
                        <th>Status</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody>
    `;

    // Perulangan untuk tiap item.
    daftarHewan.forEach(hewan => {
        html += `
            <tr>
                <td class="kolom-foto">
                    ${tampilanFoto(
                        ambilFotoHewan(hewan),
                        hewan.nama || "Hewan"
                    )}
                </td>

                <td>${nilai(hewan.nama)}</td>
                <td>${nilai(hewan.jenis)}</td>
                <td>${nilai(hewan.nama_kategori)}</td>
                <td>${badgeStatus(hewan.status)}</td>


<td class="kolom-aksi">
    <div class="admin-action-group">
        <button
            type="button"
            class="admin-action btn-detail"
            data-aksi="detail-hewan"
            data-id="${aman(hewan.id)}">
            Detail
        </button>

        <button
            type="button"
            class="admin-action btn-edit"
            data-aksi="edit-hewan"
            data-id="${aman(hewan.id)}">
            Edit
        </button>

        <button
            type="button"
            class="admin-action btn-delete"
            data-aksi="hapus-hewan"
            data-id="${aman(hewan.id)}">
            Hapus
        </button>
    </div>
</td>

            </tr>
        `;
    });

    html += `
                </tbody>
            </table>
        </div>
    `;

    // Mengisi elemen dengan HTML baru.
    container.innerHTML = html;
}

// Menyimpan data hewan baru atau perubahan data.
// Fungsi simpanHewan: menyimpan hewan baru atau perubahan, lalu mengunggah foto.
async function simpanHewan(event) {
    // Mencegah halaman dimuat ulang saat form dikirim.
    event.preventDefault();

    // Menyiapkan variabel form.
    const form = event.currentTarget;
    // Cari elemen HTML, simpan di tombol.
    const tombol = form.querySelector('button[type="submit"]');

    // Jika kondisi ini benar: tombol.disabled
    if (tombol.disabled) return;

    // Mengumpulkan isian form atau file.
    const formData = new FormData(form);

    // Menyiapkan variabel id.
    const id = String(formData.get("id") || "").trim();
    // Menyiapkan variabel foto.
    const foto = formData.get("foto");

    // Menyiapkan variabel jenisKelamin.
    const jenisKelamin = String(
        formData.get("jenis_kelamin") || ""
    ).trim().toLowerCase();

    // Jika ["jantan", "betina"].includes(jenisKelamin) tidak ada atau tidak terpenuhi.
    if (!["jantan", "betina"].includes(jenisKelamin)) {
        // Menampilkan pesan ke pengguna.
        alert("Silakan pilih jenis kelamin Jantan atau Betina.");
        // Berhenti di sini.
        return;
    }

    // Menyiapkan variabel data.
    const data = {
        nama: String(formData.get("nama") || "").trim(),
        jenis: String(formData.get("jenis") || "").trim(),
        kategori_id: formData.get("kategori_id") || null,
        ras: String(formData.get("ras") || "").trim(),
        umur: String(formData.get("umur") || "").trim(),
        jenis_kelamin: jenisKelamin,
        deskripsi: String(formData.get("deskripsi") || "").trim()
    };

    // Mengaktifkan atau menonaktifkan elemen.
    tombol.disabled = true;
    // Mengganti teks pada elemen.
    tombol.textContent = "Menyimpan...";

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {
        // Menyimpan data utama hewan terlebih dahulu.
        // Kirim PUT ke server, endpoint /hewan/.
        const hasil = id
            ? await apiPut(`/hewan/${encodeURIComponent(id)}`, data)
            : await apiPost("/hewan", data);

        // Menyiapkan variabel idHewan.
        const idHewan =
            id ||
            hasil?.id ||
            hasil?.data?.id ||
            hasil?.hewan?.id;

        // Upload foto hanya jika pengguna memilih file baru.
        // Jika kondisi ini benar: foto && foto.size > 0
        if (foto && foto.size > 0) {
            // Jika idHewan tidak ada atau tidak terpenuhi.
            if (!idHewan) {
                // Membuat error agar ditangani oleh blok catch.
                throw new Error(
                    "Data hewan tersimpan, tetapi ID hewan tidak ditemukan untuk upload foto."
                );
            }

            // Mengumpulkan isian form atau file.
            const dataFoto = new FormData();
            dataFoto.append("foto", foto);

            // Kirim file ke server, endpoint /hewan/.
            await apiUpload(
                `/hewan/${encodeURIComponent(idHewan)}/foto`,
                dataFoto
            );
        }

        // Menampilkan pesan ke pengguna.
        alert(
            id
                ? "Data hewan berhasil diperbarui."
                : "Hewan berhasil ditambahkan."
        );

        // Mengisi elemen dengan HTML baru.
        elemen("form-hewan-container").innerHTML = "";

        // Memanggil muatSemuaData(): mengambil semua data dashboard dari server.
        await muatSemuaData();

    } catch (error) {
        // Mencatat ke console browser untuk pemeriksaan.
        console.error("Gagal menyimpan hewan:", error);

        // Menampilkan pesan ke pengguna.
        alert(error.message || "Gagal menyimpan data hewan.");

    } finally {
        // Jika kondisi ini benar: tombol.isConnected
        if (tombol.isConnected) {
            // Mengaktifkan atau menonaktifkan elemen.
            tombol.disabled = false;
            // Mengganti teks pada elemen.
            tombol.textContent =
                id ? "Simpan Perubahan" : "Tambah Hewan";
        }
    }
}


/* Mengatur tombol detail, edit, dan hapus pada tabel hewan. */
// Fungsi aksiTabelHewan: menangani tombol detail, edit, dan hapus hewan.
async function aksiTabelHewan(event) {
    // Menyiapkan variabel tombol.
    const tombol = event.target.closest("button[data-aksi]");

    // Jika tombol tidak ada atau tidak terpenuhi.
    if (!tombol) return;

    // Menyiapkan variabel id.
    const id = tombol.dataset.id;
    // Menyiapkan variabel aksi.
    const aksi = tombol.dataset.aksi;

    // Mencari satu data yang cocok, disimpan di data.
    const data = daftarHewan.find(item =>
        String(item.id) === String(id)
    );

    // Jika data tidak ada atau tidak terpenuhi.
    if (!data) return;

    // Menampilkan detail hewan.
    // Jika kondisi ini benar: aksi === "detail-hewan"
    if (aksi === "detail-hewan") {
        // Menyiapkan variabel isi.
        const isi = `
            <div class="detail-admin-foto">
                ${tampilanFoto(
                    ambilFotoHewan(data),
                    data.nama || "Hewan"
                )}
            </div>

            <div class="detail-admin-list">
                ${barisDetailAdmin("ID Hewan", data.id)}
                ${barisDetailAdmin("Nama Hewan", data.nama)}
                ${barisDetailAdmin("Jenis", data.jenis)}
                ${barisDetailAdmin("Kategori", data.nama_kategori)}
                ${barisDetailAdmin("Ras", data.ras)}
                ${barisDetailAdmin("Umur", data.umur ? data.umur + " tahun" : "-")}
                ${barisDetailAdmin("Jenis Kelamin", data.jenis_kelamin)}
                ${barisDetailAdmin("Status", data.status)}
                ${barisDetailAdmin("Deskripsi", data.deskripsi)}
            </div>
        `;

        // Memanggil tampilkanDetailAdmin(): menampilkan kotak detail.
        tampilkanDetailAdmin("Detail Data Hewan", isi);
        // Berhenti di sini.
        return;
    }

    // Mengedit data hewan.
    // Jika kondisi ini benar: aksi === "edit-hewan"
    if (aksi === "edit-hewan") {
        // Memanggil tampilkanFormHewan(): menampilkan form tambah atau edit hewan.
        tampilkanFormHewan(data);

        // Memanggil elemen(): jalan pintas untuk mengambil elemen HTML berdasarkan id.
        elemen("form-hewan-container")?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        // Berhenti di sini.
        return;
    }

    // Menghapus data hewan.
    // Jika kondisi ini benar: aksi === "hapus-hewan"
    if (aksi === "hapus-hewan") {
        // Jika confirm("Yakin ingin menghapus data hewan ini?") tidak ada atau tidak terpenuhi.
        if (!confirm("Yakin ingin menghapus data hewan ini?")) return;

        // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
        try {
            // Kirim DELETE ke server, endpoint /hewan/.
            await apiDelete(`/hewan/${encodeURIComponent(id)}`);

            // Menampilkan pesan ke pengguna.
            alert("Data hewan berhasil dihapus.");

            // Memanggil muatSemuaData(): mengambil semua data dashboard dari server.
            await muatSemuaData();

        } catch (error) {
            // Menampilkan pesan ke pengguna.
            alert(error.message || "Gagal menghapus data hewan.");
        }
    }
}



/* =========================================================
   POP-UP DETAIL DATA ADMIN
   Digunakan untuk melihat detail hewan, kategori,
   dan pengajuan adopsi.
========================================================= */

// Membuat dan menampilkan pop-up detail.
// Fungsi tampilkanDetailAdmin: menampilkan kotak detail.
function tampilkanDetailAdmin(judul, isi) {
    // Hapus pop-up lama jika masih terbuka.
    document.getElementById("modal-detail-admin")?.remove();

    // Membuat elemen pop-up.
    // Menyiapkan variabel modal.
    const modal = document.createElement("div");
    modal.id = "modal-detail-admin";
    modal.className = "modal-detail-admin";

    // Mengisi elemen dengan HTML baru.
    modal.innerHTML = `
        <div class="modal-detail-konten" role="dialog"
             aria-modal="true" aria-labelledby="judul-detail-admin">

            <div class="modal-detail-header">
                <h3 id="judul-detail-admin">${aman(judul)}</h3>

                <button type="button"
                    class="modal-detail-tutup"
                    data-aksi="tutup-detail"
                    aria-label="Tutup detail">
                    &times;
                </button>
            </div>

            <div class="modal-detail-body">
                ${isi}
            </div>

            <div class="modal-detail-footer">
                <button type="button"
                    class="btn-secondary"
                    data-aksi="tutup-detail">
                    Tutup
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
}

// Menutup pop-up ketika tombol tutup ditekan
// atau area luar pop-up diklik.
// Menjalankan fungsi saat terjadi event "click".
document.addEventListener("click", function(event) {
    // Ambil elemen HTML "modal-detail-admin" ke variabel modal.
    const modal = document.getElementById("modal-detail-admin");

    // Jika modal tidak ada atau tidak terpenuhi.
    if (!modal) return;

    // Jika kondisi ini benar: event.target.closest('[data-aksi="tutup-detail"]')
    if (event.target.closest('[data-aksi="tutup-detail"]')) {
        modal.remove();
        // Berhenti di sini.
        return;
    }

    // Jika kondisi ini benar: event.target === modal
    if (event.target === modal) {
        modal.remove();
    }
});

// Menampilkan satu baris informasi pada pop-up.
// Fungsi barisDetailAdmin: membuat satu baris informasi detail.
function barisDetailAdmin(label, isi) {
    // Mengembalikan potongan HTML.
    return `
        <div class="detail-admin-item">
            <span>${aman(label)}</span>
            <strong>${nilai(isi)}</strong>
        </div>
    `;
}


/* =========================================================
   7. PENGELOLAAN KATEGORI
========================================================= */

// Menampilkan form tambah atau edit kategori.
// Fungsi tampilkanFormKategori: menampilkan form kategori.
function tampilkanFormKategori(data = null) {
    // Ambil elemen HTML "form-kategori-container" ke variabel container.
    const container = elemen("form-kategori-container");

    // Jika container tidak ada atau tidak terpenuhi.
    if (!container) return;

    // Menyiapkan variabel edit.
    const edit = Boolean(data);

    // Mengisi elemen dengan HTML baru.
    container.innerHTML = `
        <form id="form-kategori" class="form-container">

            <h3>${edit ? "Edit Kategori" : "Tambah Kategori"}</h3>

            <input
                type="hidden"
                name="id"
                value="${edit ? aman(data.id) : ""}">

            <div class="form-group">
                <label for="nama-kategori">Nama kategori</label>
                <input
                    class="form-control"
                    id="nama-kategori"
                    name="nama_kategori"
                    value="${edit ? aman(data.nama_kategori) : ""}"
                    required>
            </div>

            <div class="form-group">
                <label for="deskripsi-kategori">Deskripsi</label>
                <textarea
                    class="form-control"
                    id="deskripsi-kategori"
                    name="deskripsi"
                    rows="3">${edit ? aman(data.deskripsi) : ""}</textarea>
            </div>

            <button type="submit" class="btn-primary">
                ${edit ? "Simpan Perubahan" : "Tambah Kategori"}
            </button>

            <button
                type="button"
                id="batal-form-kategori"
                class="btn-secondary">
                Batal
            </button>

        </form>
    `;

    // Menjalankan fungsi saat terjadi event "submit".
    elemen("form-kategori").addEventListener("submit", simpanKategori);

    // Menjalankan fungsi saat terjadi event "click".
    elemen("batal-form-kategori").addEventListener("click", () => {
        // Mengisi elemen dengan HTML baru.
        container.innerHTML = "";
    });
}

// Menampilkan tabel kategori tanpa kategori Lainnya.
// Fungsi tampilkanTabelKategori: menampilkan tabel kategori.
function tampilkanTabelKategori() {
    // Ambil elemen HTML "tabel-kategori-container" ke variabel container.
    const container = elemen("tabel-kategori-container");

    // Jika container tidak ada atau tidak terpenuhi.
    if (!container) return;

    // Menyaring data, hasilnya di kategoriAktif.
    const kategoriAktif = daftarKategori.filter(kategori =>
        String(kategori.nama_kategori || "")
            .trim()
            .toLowerCase() !== "lainnya"
    );

    // Jika kondisi ini benar: kategoriAktif.length === 0
    if (kategoriAktif.length === 0) {
        // Mengisi elemen dengan HTML baru.
        container.innerHTML = `
            <p class="empty-state">Belum ada kategori.</p>
        `;
        // Berhenti di sini.
        return;
    }

    // Menyiapkan variabel html.
    let html = `
        <div class="tabel-responsive">
            <table class="tabel-admin-kategori">
                <thead>
                    <tr>
                        <th>Nama Kategori</th>
                        <th>Deskripsi</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody>
    `;

    // Perulangan untuk tiap item.
    kategoriAktif.forEach(kategori => {
        html += `
            <tr>
                <td>${nilai(kategori.nama_kategori)}</td>
                <td>${nilai(kategori.deskripsi)}</td>

                <td class="kolom-aksi">
                    <div class="admin-action-group">

                        <button type="button"
                            class="admin-action btn-detail"
                            data-aksi="detail-kategori"
                            data-id="${aman(kategori.id)}">
                            Detail
                        </button>

                        <button type="button"
                            class="admin-action btn-edit"
                            data-aksi="edit-kategori"
                            data-id="${aman(kategori.id)}">
                            Edit
                        </button>

                        <button type="button"
                            class="admin-action btn-delete"
                            data-aksi="hapus-kategori"
                            data-id="${aman(kategori.id)}">
                            Hapus
                        </button>

                    </div>
                </td>
            </tr>
        `;
    });

    html += `
                </tbody>
            </table>
        </div>
    `;

    // Mengisi elemen dengan HTML baru.
    container.innerHTML = html;
}
// Menambah atau memperbarui kategori.
// Fungsi simpanKategori: menyimpan kategori baru atau perubahan.
async function simpanKategori(event) {
    // Mencegah halaman dimuat ulang saat form dikirim.
    event.preventDefault();

    // Menyiapkan variabel form.
    const form = event.currentTarget;
    // Cari elemen HTML, simpan di tombol.
    const tombol = form.querySelector('button[type="submit"]');

    // Jika kondisi ini benar: tombol.disabled
    if (tombol.disabled) return;

    // Mengumpulkan isian form atau file.
    const formData = new FormData(form);
    // Menyiapkan variabel id.
    const id = String(formData.get("id") || "").trim();

    // Menyiapkan variabel data.
    const data = {
        nama_kategori: String(
            formData.get("nama_kategori") || ""
        ).trim(),

        deskripsi: String(
            formData.get("deskripsi") || ""
        ).trim()
    };

    // Jika data.nama_kategori tidak ada atau tidak terpenuhi.
    if (!data.nama_kategori) {
        // Menampilkan pesan ke pengguna.
        alert("Nama kategori harus diisi.");
        // Berhenti di sini.
        return;
    }

    // Kategori Lainnya tidak ditampilkan atau ditambahkan melalui dashboard.
    // Jika kondisi ini benar: data.nama_kategori.toLowerCase() === "lainnya"
    if (data.nama_kategori.toLowerCase() === "lainnya") {
        // Menampilkan pesan ke pengguna.
        alert("Nama kategori Lainnya tidak dapat digunakan.");
        // Berhenti di sini.
        return;
    }

    // Mengaktifkan atau menonaktifkan elemen.
    tombol.disabled = true;
    // Mengganti teks pada elemen.
    tombol.textContent = "Menyimpan...";

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {
        // Jika kondisi ini benar: id
        if (id) {
            // Kirim PUT ke server, endpoint /kategori/.
            await apiPut(`/kategori/${encodeURIComponent(id)}`, data);
        } else {
            // Kirim POST ke server, endpoint /kategori.
            await apiPost("/kategori", data);
        }

        // Menampilkan pesan ke pengguna.
        alert(
            id
                ? "Kategori berhasil diperbarui."
                : "Kategori berhasil ditambahkan."
        );

        // Mengisi elemen dengan HTML baru.
        elemen("form-kategori-container").innerHTML = "";

        // Memanggil muatSemuaData(): mengambil semua data dashboard dari server.
        await muatSemuaData();

    } catch (error) {
        // Menampilkan pesan ke pengguna.
        alert(error.message || "Gagal menyimpan kategori.");

    } finally {
        // Jika kondisi ini benar: tombol.isConnected
        if (tombol.isConnected) {
            // Mengaktifkan atau menonaktifkan elemen.
            tombol.disabled = false;
            // Mengganti teks pada elemen.
            tombol.textContent =
                id ? "Simpan Perubahan" : "Tambah Kategori";
        }
    }
}

// Mengatur tombol edit dan hapus kategori.
// Fungsi aksiTabelKategori: menangani tombol edit dan hapus kategori.
async function aksiTabelKategori(event) {
    // Menyiapkan variabel tombol.
    const tombol = event.target.closest("button[data-aksi]");

    // Jika tombol tidak ada atau tidak terpenuhi.
    if (!tombol) return;

    // Menyiapkan variabel id.
    const id = tombol.dataset.id;
    // Menyiapkan variabel aksi.
    const aksi = tombol.dataset.aksi;

    // Mencari satu data yang cocok, disimpan di data.
    const data = daftarKategori.find(item =>
        String(item.id) === String(id)
    );

    // Jika data tidak ada atau tidak terpenuhi.
    if (!data) return;

    // Melihat detail kategori.
    // Jika kondisi ini benar: aksi === "detail-kategori"
    if (aksi === "detail-kategori") {
        // Menyiapkan variabel isi.
        const isi = `
            <div class="detail-admin-list">
                ${barisDetailAdmin("ID Kategori", data.id)}
                ${barisDetailAdmin("Nama Kategori", data.nama_kategori)}
                ${barisDetailAdmin("Deskripsi", data.deskripsi)}
            </div>
        `;

        // Memanggil tampilkanDetailAdmin(): menampilkan kotak detail.
        tampilkanDetailAdmin("Detail Kategori", isi);
        // Berhenti di sini.
        return;
    }

    // Mengedit kategori.
    // Jika kondisi ini benar: aksi === "edit-kategori"
    if (aksi === "edit-kategori") {
        // Memanggil tampilkanFormKategori(): menampilkan form kategori.
        tampilkanFormKategori(data);

        // Memanggil elemen(): jalan pintas untuk mengambil elemen HTML berdasarkan id.
        elemen("form-kategori-container")?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        // Berhenti di sini.
        return;
    }

    // Menghapus kategori.
    // Jika kondisi ini benar: aksi === "hapus-kategori"
    if (aksi === "hapus-kategori") {
        // Jika confirm("Yakin ingin menghapus kategori ini?") tidak ada atau tidak terpenuhi.
        if (!confirm("Yakin ingin menghapus kategori ini?")) return;

        // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
        try {
            // Kirim DELETE ke server, endpoint /kategori/.
            await apiDelete(`/kategori/${encodeURIComponent(id)}`);

            // Menampilkan pesan ke pengguna.
            alert("Kategori berhasil dihapus.");

            // Memanggil muatSemuaData(): mengambil semua data dashboard dari server.
            await muatSemuaData();

        } catch (error) {
            // Menampilkan pesan ke pengguna.
            alert(error.message || "Gagal menghapus kategori.");
        }
    }
}
/* =========================================================
   8. PENGELOLAAN PENGGUNA DAN ROLE
========================================================= */

// Menampilkan daftar akun pengguna.
// Fungsi tampilkanTabelPengguna: menampilkan tabel pengguna.
function tampilkanTabelPengguna() {
    // Ambil elemen HTML "tabel-pengguna-container" ke variabel container.
    const container = elemen("tabel-pengguna-container");

    // Jika container tidak ada atau tidak terpenuhi.
    if (!container) return;

    // Jika kondisi ini benar: daftarPengguna.length === 0
    if (daftarPengguna.length === 0) {
        // Mengisi elemen dengan HTML baru.
        container.innerHTML = `
            <p class="empty-state">
                Data pengguna tidak tersedia atau akun ini
                tidak memiliki izin melihat pengguna.
            </p>
        `;
        // Berhenti di sini.
        return;
    }

    // Menyiapkan variabel html.
    let html = `
        <div class="tabel-responsive">
            <table>
                <thead>
                    <tr>
                        <th>Nama</th>
                        <th>Username</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody>
    `;

    // Perulangan untuk tiap item.
    daftarPengguna.forEach(user => {
        // Mengubah tiap data menjadi bentuk baru (pilihanRole).
        const pilihanRole = ["adopter", "petugas", "admin"]
            .map(role => `
                <option
                    value="${role}"
                    ${String(user.role).toLowerCase() === role
                        ? "selected"
                        : ""}>
                    ${role}
                </option>
            `).join("");

        html += `
            <tr>
                <td>${nilai(user.nama)}</td>
                <td>${nilai(user.username)}</td>
                <td>${nilai(user.email)}</td>
                <td>
                    <select
                        class="form-control"
                        id="role-user-${aman(user.id)}">
                        ${pilihanRole}
                    </select>
                </td>
                <td>
                    <button
                        type="button"
                        class="btn-primary"
                        data-aksi="ubah-role"
                        data-id="${aman(user.id)}">
                        Simpan Role
                    </button>
                </td>
            </tr>
        `;
    });

    html += `
                </tbody>
            </table>
        </div>
    `;

    // Mengisi elemen dengan HTML baru.
    container.innerHTML = html;
}

// Mengubah role pengguna melalui API.
// Fungsi ubahRolePengguna: mengirim perubahan role ke server.
async function ubahRolePengguna(id) {
    // Menyiapkan variabel pilihan.
    const pilihan = elemen(`role-user-${id}`);

    // Jika pilihan tidak ada atau tidak terpenuhi.
    if (!pilihan) return;

    // Menyiapkan variabel roleBaru.
    const roleBaru = pilihan.value;

    // Cek role pengguna.
    if (!confirm(`Ubah role pengguna menjadi ${roleBaru}?`)) return;

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {
        // Kirim PATCH ke server, endpoint /users/.
        await apiPatch(`/users/${encodeURIComponent(id)}/role`, {
            role: roleBaru
        });

        // Menampilkan pesan ke pengguna.
        alert("Role pengguna berhasil diperbarui.");

        // Memanggil muatSemuaData(): mengambil semua data dashboard dari server.
        await muatSemuaData();

    } catch (error) {
        // Menampilkan pesan ke pengguna.
        alert(error.message || "Gagal mengubah role pengguna.");
    }
}

// Menangani tombol simpan role.
// Fungsi aksiTabelPengguna: menangani tombol di tabel pengguna.
function aksiTabelPengguna(event) {
    // Menyiapkan variabel tombol.
    const tombol = event.target.closest("button[data-aksi]");

    // Cek role pengguna.
    if (!tombol || tombol.dataset.aksi !== "ubah-role") return;

    // Memanggil ubahRolePengguna(): mengirim perubahan role ke server.
    ubahRolePengguna(tombol.dataset.id);
}


/* =========================================================
   9. PENGELOLAAN PENGAJUAN ADOPSI
========================================================= */

// Menampilkan seluruh pengajuan adopsi beserta foto hewan.
// Fungsi tampilkanTabelPengajuan: menampilkan tabel pengajuan adopsi.
function tampilkanTabelPengajuan() {
    // Ambil elemen HTML "tabel-pengajuan-container" ke variabel container.
    const container = elemen("tabel-pengajuan-container");

    // Jika container tidak ada atau tidak terpenuhi.
    if (!container) return;

    // Jika kondisi ini benar: daftarPengajuan.length === 0
    if (daftarPengajuan.length === 0) {
        // Mengisi elemen dengan HTML baru.
        container.innerHTML = `
            <p class="empty-state">Belum ada pengajuan adopsi.</p>
        `;
        // Berhenti di sini.
        return;
    }

    // Menyiapkan variabel html.
    let html = `
        <div class="tabel-responsive">
            <table class="tabel-admin-pengajuan">
                <thead>
                    <tr>
                        <th>Foto</th>
                        <th>Nama Hewan</th>
                        <th>Jenis</th>
                        <th>Adopter</th>
                        <th>Tanggal</th>
                        <th>Status</th>
                        <th>Catatan Petugas</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody>
    `;

    // Perulangan untuk tiap item.
    daftarPengajuan.forEach(pengajuan => {
        // Menyiapkan variabel status.
        const status = String(pengajuan.status || "")
            .trim()
            .toLowerCase();

        // Menyiapkan variabel dataHewan.
        const dataHewan = cariDataHewanPengajuan(pengajuan);

        // Menyiapkan variabel fotoPengajuan.
        const fotoPengajuan =
            pengajuan.foto_hewan ||
            pengajuan.foto ||
            pengajuan.foto_url ||
            ambilFotoHewan(pengajuan.hewan) ||
            ambilFotoHewan(dataHewan);

        // Menyiapkan variabel namaHewan.
        const namaHewan =
            pengajuan.nama_hewan ||
            dataHewan?.nama ||
            "-";

        // Menyiapkan variabel jenisHewan.
        const jenisHewan =
            pengajuan.jenis_hewan ||
            dataHewan?.jenis ||
            "-";

        // Menyiapkan variabel tanggal.
        const tanggal =
            pengajuan.created_at ||
            pengajuan.tanggal_pengajuan ||
            pengajuan.tanggal ||
            "";

        // Menyiapkan variabel tombolAksi.
        let tombolAksi = "";

        // Jika kondisi ini benar: status === "diterima"
        if (status === "diterima") {
            tombolAksi = `
                <button type="button"
                    class="admin-action btn-finish"
                    data-aksi="selesai-pengajuan"
                    data-id="${aman(pengajuan.id)}">
                    Selesai
                </button>
            `;
        } else if (status === "selesai") {
            tombolAksi = `
                <span class="status-selesai">Selesai</span>
            `;
        } else if (status === "ditolak") {
            tombolAksi = `
                <span class="status-ditolak">Ditolak</span>
            `;
        } else {
            tombolAksi = `
                <button type="button"
                    class="admin-action btn-process"
                    data-aksi="proses-pengajuan"
                    data-id="${aman(pengajuan.id)}">
                    Proses
                </button>

                <button type="button"
                    class="admin-action btn-accept"
                    data-aksi="terima-pengajuan"
                    data-id="${aman(pengajuan.id)}">
                    Terima
                </button>

                <button type="button"
                    class="admin-action btn-delete"
                    data-aksi="tolak-pengajuan"
                    data-id="${aman(pengajuan.id)}">
                    Tolak
                </button>
            `;
        }

        html += `
            <tr>
                <td class="kolom-foto">
                    ${tampilanFoto(fotoPengajuan, namaHewan)}
                </td>
                <td>${nilai(namaHewan)}</td>
                <td>${nilai(jenisHewan)}</td>
                <td>${nilai(pengajuan.nama_adopter)}</td>
                <td>${formatTanggal(tanggal)}</td>
                <td>${badgeStatus(status)}</td>
                <td>${nilai(pengajuan.catatan_petugas)}</td>
                <td class="aksi-pengajuan">
                    <div class="admin-action-group admin-action-pengajuan">
                        <button type="button"
                            class="admin-action btn-detail"
                            data-aksi="detail-pengajuan"
                            data-id="${aman(pengajuan.id)}">
                            Detail
                        </button>
                        ${tombolAksi}
                    </div>
                </td>
            </tr>
        `;
    });

    html += `
                </tbody>
            </table>
        </div>
    `;

    // Mengisi elemen dengan HTML baru.
    container.innerHTML = html;
}

// Memperbarui status pengajuan adopsi.// Memperbarui status pengajuan adopsi.
// Fungsi ubahStatusPengajuan: mengirim perubahan status pengajuan.
async function ubahStatusPengajuan(id, status) {
    // Menyiapkan variabel catatan.
    let catatan = "";

    // Jika kondisi ini benar: status === "ditolak"
    if (status === "ditolak") {
        // Meminta isian dari pengguna.
        catatan = prompt("Masukkan alasan penolakan:");

        // Jika kondisi ini benar: catatan === null || !catatan.trim()
        if (catatan === null || !catatan.trim()) {
            // Menampilkan pesan ke pengguna.
            alert("Alasan penolakan harus diisi.");
            // Berhenti di sini.
            return;
        }
    } else if (status === "diterima") {
        // Jika confirm("Terima pengajuan ini? Pastikan data suda tidak ada atau tidak terpenuhi.
        if (!confirm("Terima pengajuan ini? Pastikan data sudah diperiksa.")) {
            // Berhenti di sini.
            return;
        }

        // Meminta isian dari pengguna.
        catatan = prompt("Catatan petugas (opsional):") || "";
    } else if (status === "diproses") {
        // Meminta isian dari pengguna.
        catatan = prompt("Catatan proses (opsional):") || "";
    } else if (status === "selesai") {
        // Jika confirm("Tandai pengajuan ini sebagai selesai?") tidak ada atau tidak terpenuhi.
        if (!confirm("Tandai pengajuan ini sebagai selesai?")) {
            // Berhenti di sini.
            return;
        }
    }

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {
        // Kirim PATCH ke server, endpoint /pengajuan-adopsi/.
        await apiPatch(
            `/pengajuan-adopsi/${encodeURIComponent(id)}/status`,
            {
                status: status,
                catatan_petugas: catatan.trim()
            }
        );

        // Menampilkan pesan ke pengguna.
        alert("Status pengajuan berhasil diperbarui.");
        // Memanggil muatSemuaData(): mengambil semua data dashboard dari server.
        await muatSemuaData();

    } catch (error) {
        // Menampilkan pesan ke pengguna.
        alert(error.message || "Gagal memperbarui status pengajuan.");
    }
}

// Menangani tombol proses, terima, tolak, dan selesai.// Menangani tombol proses, terima, dan tolak.
// Menampilkan identitas adopter dan informasi pengajuan.
// Fungsi tampilkanDetailPengajuan: menampilkan detail pengajuan.
function tampilkanDetailPengajuan(data) {
    // Menyiapkan variabel dataHewan.
    const dataHewan = cariDataHewanPengajuan(data);

    // Menyiapkan variabel namaAdopter.
    const namaAdopter =
        data.nama_adopter ||
        data.nama ||
        "-";

    // Menyiapkan variabel namaHewan.
    const namaHewan =
        data.nama_hewan ||
        dataHewan?.nama ||
        "-";

    // Menyiapkan variabel jenisHewan.
    const jenisHewan =
        data.jenis_hewan ||
        dataHewan?.jenis ||
        "-";

    // Menyiapkan variabel rasHewan.
    const rasHewan =
        data.ras_hewan ||
        dataHewan?.ras ||
        "-";

    // Menyiapkan variabel tanggal.
    const tanggal =
        data.created_at ||
        data.tanggal_pengajuan ||
        data.tanggal ||
        "";

    // Menyiapkan variabel status.
    const status = String(data.status || "")
        .trim()
        .toLowerCase();

    // Semua teks menggunakan helper nilai() agar aman ditampilkan.
    // Menyiapkan variabel isi.
    const isi = `
        <div class="detail-pengajuan-admin">

            <h4>Identitas Calon Adopter</h4>

            <table class="tabel-detail-admin">
                <tr>
                    <th>Nama adopter</th>
                    <td>${nilai(namaAdopter)}</td>
                </tr>
                <tr>
                    <th>ID akun</th>
                    <td>${nilai(data.user_id)}</td>
                </tr>
                <tr>
                    <th>ID pengajuan</th>
                    <td>${nilai(data.id)}</td>
                </tr>
            </table>

            <h4>Informasi Hewan</h4>

            <table class="tabel-detail-admin">
                <tr>
                    <th>Nama hewan</th>
                    <td>${nilai(namaHewan)}</td>
                </tr>
                <tr>
                    <th>Jenis hewan</th>
                    <td>${nilai(jenisHewan)}</td>
                </tr>
                <tr>
                    <th>Ras</th>
                    <td>${nilai(rasHewan)}</td>
                </tr>
            </table>

            <h4>Informasi Pengajuan</h4>

            <table class="tabel-detail-admin">
                <tr>
                    <th>Tanggal pengajuan</th>
                    <td>${nilai(formatTanggal(tanggal))}</td>
                </tr>
                <tr>
                    <th>Status</th>
                    <td>${badgeStatus(status)}</td>
                </tr>
                <tr>
                    <th>Alamat lengkap</th>
                    <td>${nilai(data.alamat)}</td>
                </tr>
                <tr>
                    <th>Alasan adopsi</th>
                    <td>${nilai(data.alasan)}</td>
                </tr>
                <tr>
                    <th>Catatan petugas</th>
                    <td>${nilai(data.catatan_petugas)}</td>
                </tr>
            </table>

        </div>
    `;

    // Memanggil tampilkanDetailAdmin(): menampilkan kotak detail.
    tampilkanDetailAdmin(
        "Detail Pengajuan Adopsi",
        isi
    );
}
// Fungsi aksiTabelPengajuan: menangani tombol proses, terima, tolak, dan selesai.
function aksiTabelPengajuan(event) {
    // Menyiapkan variabel tombol.
    const tombol = event.target.closest("button[data-aksi]");

    // Jika tombol tidak ada atau tidak terpenuhi.
    if (!tombol) return;

    // Menyiapkan variabel id.
    const id = tombol.dataset.id;
    // Menyiapkan variabel aksi.
    const aksi = tombol.dataset.aksi;

    // Mencari satu data yang cocok, disimpan di data.
    const data = daftarPengajuan.find(item =>
        String(item.id) === String(id)
    );

    // Jika data tidak ada atau tidak terpenuhi.
    if (!data) return;

    // Membuka detail calon adopter tanpa mengubah status pengajuan.
    // Jika kondisi ini benar: aksi === "detail-pengajuan"
    if (aksi === "detail-pengajuan") {
        // Memanggil tampilkanDetailPengajuan(): menampilkan detail pengajuan.
        tampilkanDetailPengajuan(data);
        // Berhenti di sini.
        return;
    }

    // Jika kondisi ini benar: aksi === "proses-pengajuan"
    if (aksi === "proses-pengajuan") {
        // Memanggil ubahStatusPengajuan(): mengirim perubahan status pengajuan.
        ubahStatusPengajuan(id, "diproses");
    } else if (aksi === "terima-pengajuan") {
        // Memanggil ubahStatusPengajuan(): mengirim perubahan status pengajuan.
        ubahStatusPengajuan(id, "diterima");
    } else if (aksi === "tolak-pengajuan") {
        // Memanggil ubahStatusPengajuan(): mengirim perubahan status pengajuan.
        ubahStatusPengajuan(id, "ditolak");
    } else if (aksi === "selesai-pengajuan") {
        // Memanggil ubahStatusPengajuan(): mengirim perubahan status pengajuan.
        ubahStatusPengajuan(id, "selesai");
    }
}

/* =========================================================
   10. TOMBOL TAMBAH DATA/* =========================================================
   10. TOMBOL TAMBAH DATA
========================================================= */

// Membuat tombol tambah hewan dan kategori.
// Fungsi buatTombolTambah: membuat tombol tambah hewan dan kategori.
function buatTombolTambah() {

    // Tombol tambah hewan.
    // Ambil elemen HTML "kelola-hewan" ke variabel bagianHewan.
    const bagianHewan = elemen("kelola-hewan");
    // Ambil elemen HTML "form-hewan-container" ke variabel formHewan.
    const formHewan = elemen("form-hewan-container");

    // Jika kondisi ini benar: bagianHewan && formHewan && !elemen("tombol-tambah-hewan")
    if (bagianHewan && formHewan && !elemen("tombol-tambah-hewan")) {
        // Menyiapkan variabel tombolHewan.
        const tombolHewan = document.createElement("button");

        tombolHewan.type = "button";
        tombolHewan.id = "tombol-tambah-hewan";
        tombolHewan.className = "btn-primary";
        // Mengganti teks pada elemen.
        tombolHewan.textContent = "Tambah Hewan";

        // Menjalankan fungsi saat terjadi event "click".
        tombolHewan.addEventListener("click", () => {
            // Memanggil tampilkanFormHewan(): menampilkan form tambah atau edit hewan.
            tampilkanFormHewan();

            formHewan.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        });

        bagianHewan.insertBefore(tombolHewan, formHewan);
    }

    // Tombol tambah kategori.
    // Ambil elemen HTML "kelola-kategori" ke variabel bagianKategori.
    const bagianKategori = elemen("kelola-kategori");
    // Ambil elemen HTML "form-kategori-container" ke variabel formKategori.
    const formKategori = elemen("form-kategori-container");

    // Jika kondisi ini benar: bagianKategori && formKategori && !elemen("tombol-tambah-kat...
    if (
        bagianKategori &&
        formKategori &&
        !elemen("tombol-tambah-kategori")
    ) {
        // Menyiapkan variabel tombolKategori.
        const tombolKategori = document.createElement("button");

        tombolKategori.type = "button";
        tombolKategori.id = "tombol-tambah-kategori";
        tombolKategori.className = "btn-primary";
        // Mengganti teks pada elemen.
        tombolKategori.textContent = "Tambah Kategori";

        // Menjalankan fungsi saat terjadi event "click".
        tombolKategori.addEventListener("click", () => {
            // Memanggil tampilkanFormKategori(): menampilkan form kategori.
            tampilkanFormKategori();

            formKategori.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        });

        bagianKategori.insertBefore(tombolKategori, formKategori);
    }
}


/* =========================================================
   11. MENJALANKAN DASHBOARD
========================================================= */

// Menjalankan fungsi setelah HTML selesai dimuat.
// Menjalankan fungsi saat terjadi event "DOMContentLoaded".
document.addEventListener("DOMContentLoaded", async () => {

    // Memeriksa login dan hak akses.
    // Jika periksaAksesAdmin() tidak ada atau tidak terpenuhi.
    if (!periksaAksesAdmin()) return;

    // Menampilkan identitas pengelola.
    // Memanggil tampilkanIdentitasAdmin(): menampilkan nama dan role yang sedang login.
    tampilkanIdentitasAdmin();

    // Mengaktifkan tombol logout.
    // Memanggil aturLogoutAdmin(): mengatur tombol keluar.
    aturLogoutAdmin();

    // Mengaktifkan tombol tabel hewan.
    // Menjalankan fungsi saat terjadi event "click".
    elemen("tabel-hewan-container")
        ?.addEventListener("click", aksiTabelHewan);

    // Mengaktifkan tombol tabel kategori.
    // Menjalankan fungsi saat terjadi event "click".
    elemen("tabel-kategori-container")
        ?.addEventListener("click", aksiTabelKategori);

    // Mengaktifkan tombol tabel pengguna.
    // Menjalankan fungsi saat terjadi event "click".
    elemen("tabel-pengguna-container")
        ?.addEventListener("click", aksiTabelPengguna);

    // Mengaktifkan tombol tabel pengajuan.
    // Menjalankan fungsi saat terjadi event "click".
    elemen("tabel-pengajuan-container")
        ?.addEventListener("click", aksiTabelPengajuan);

    // Membuat tombol tambah hewan dan kategori.
    // Cek role pengguna.
    if (["admin", "petugas"].includes(window.roleDashboardPetCare)) {
        // Memanggil buatTombolTambah(): membuat tombol tambah hewan dan kategori.
        buatTombolTambah();
    }

    // Mengambil dan menampilkan data dashboard.
    // Memanggil muatSemuaData(): mengambil semua data dashboard dari server.
    await muatSemuaData();
});

