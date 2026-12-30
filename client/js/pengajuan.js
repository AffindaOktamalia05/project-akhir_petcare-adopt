
/* =========================================================
   PETCARE ADOPT
   FILE: pengajuan.js

   Fungsi utama:
   1. Memeriksa login dan role adopter.
   2. Mengambil detail hewan dari REST API.
   3. Memuat daftar provinsi.
   4. Memuat kabupaten/kota berdasarkan provinsi.
   5. Memvalidasi alamat dan alasan adopsi.
   6. Mengirim pengajuan ke REST API.
   7. Mengarahkan adopter ke dashboard setelah berhasil.
========================================================= */


/* =========================================================
   1. VARIABEL UTAMA
========================================================= */

// Mengambil ID hewan dari parameter URL.
// Contoh: pengajuan.html?id=3
// Membaca atau menyusun parameter URL.
const parameterURL = new URLSearchParams(window.location.search);
// Menyiapkan variabel hewanId.
const hewanId = parameterURL.get("id");

// Menyimpan informasi hewan yang akan diajukan.
// Menyiapkan variabel dataHewanPengajuan.
let dataHewanPengajuan = null;

// Menandai apakah daftar provinsi sudah berhasil dimuat.
// Menyiapkan variabel provinsiSiap.
let provinsiSiap = false;

// Menandai apakah proses pengajuan sedang berjalan.
// Menyiapkan variabel pengajuanSedangDikirim.
let pengajuanSedangDikirim = false;


/* =========================================================
   2. FUNGSI BANTU
========================================================= */

// Mengambil elemen HTML berdasarkan ID.
// Fungsi elemenPengajuan: mengambil elemen HTML berdasarkan id.
function elemenPengajuan(id) {
    // Mengembalikan hasil ke pemanggil fungsi.
    return document.getElementById(id);
}

// Mengubah hasil API menjadi array agar mudah diproses.
// Fungsi arrayPengajuan: memastikan data berbentuk array.
function arrayPengajuan(hasil) {

    // Jika API langsung mengembalikan array.
    // Jika kondisi ini benar: Array.isArray(hasil)
    if (Array.isArray(hasil)) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return hasil;
    }

    // Jika API mengembalikan objek dengan properti data.
    // Jika kondisi ini benar: hasil && Array.isArray(hasil.data)
    if (hasil && Array.isArray(hasil.data)) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return hasil.data;
    }

    // Mendukung respons dengan data bertingkat.
    // Jika kondisi ini benar: hasil && hasil.data && Array.isArray(hasil.data.data)
    if (hasil && hasil.data && Array.isArray(hasil.data.data)) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return hasil.data.data;
    }

    // Jika tidak ditemukan array, kembalikan array kosong.
    // Mengembalikan hasil ke pemanggil fungsi.
    return [];
}

// Mengamankan teks sebelum dimasukkan ke HTML.
// Fungsi amanPengajuan: mengamankan teks sebelum ditampilkan.
function amanPengajuan(teks) {
    // Mengembalikan hasil ke pemanggil fungsi.
    return escapeHTML(String(teks ?? "-"));
}

// Memeriksa apakah status hewan menunjukkan bahwa hewan tersedia.
// Fungsi hewanMasihTersedia: mengecek apakah hewan masih bisa diadopsi.
function hewanMasihTersedia(status) {

    // Mengubah status menjadi huruf kecil agar pemeriksaan konsisten.
    // Menyiapkan variabel statusNormal.
    const statusNormal = String(status ?? "")
        .trim()
        .toLowerCase();

    // Mengembalikan hasil ke pemanggil fungsi.
    return statusNormal === "tersedia";
}


/* =========================================================
   3. PEMERIKSAAN AKSES ADOPTER
========================================================= */

// Halaman pengajuan hanya boleh digunakan oleh adopter.
// Fungsi periksaAdopterPengajuan: memastikan yang mengajukan adalah adopter.
function periksaAdopterPengajuan() {

    // Mengambil informasi pengguna dari penyimpanan aplikasi.
    // Menyiapkan variabel pengguna.
    const pengguna = getUser();
    // Menyiapkan variabel token.
    const token = getToken();

    // Memeriksa apakah pengguna sudah login.
    // Cek apakah pengguna sudah login.
    if (!token || !pengguna) {

        // Menampilkan pesan ke pengguna.
        alert("Silakan login terlebih dahulu untuk mengajukan adopsi.");

        // Pindah atau muat ulang halaman.
        window.location.href = "login.html";

        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Memeriksa role pengguna.
    // Cek role pengguna.
    if (pengguna.role !== "adopter") {

        // Menampilkan pesan ke pengguna.
        alert("Maaf, hanya pengguna dengan role adopter yang dapat mengajukan adopsi.");

        // Admin dan petugas diarahkan ke dashboard admin.
        // Cek role pengguna.
        if (
            pengguna.role === "admin" ||
            pengguna.role === "petugas"
        ) {
            // Pindah atau muat ulang halaman.
            window.location.href = "dashboard-admin.html";
        } else {
            // Pindah atau muat ulang halaman.
            window.location.href = "login.html";
        }

        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Memastikan ID hewan tersedia dan berbentuk angka.
    // Jika hewanId || !/^\d+$/.test(hewanId) tidak ada atau tidak terpenuhi.
    if (!hewanId || !/^\d+$/.test(hewanId)) {

        // Menampilkan pesan ke pengguna.
        alert("ID hewan tidak valid. Silakan pilih hewan kembali.");

        // Pindah atau muat ulang halaman.
        window.location.href = "daftar-hewan-adopter.html";

        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Mengembalikan hasil ke pemanggil fungsi.
    return true;
}


/* =========================================================
   4. MENAMPILKAN PESAN
========================================================= */

// Menampilkan informasi proses kepada pengguna.
// Fungsi pesanPengajuan: menampilkan pesan pada form pengajuan.
function pesanPengajuan(teks, jenis = "info") {

    // Ambil elemen HTML "pesan-pengajuan" ke variabel tempat.
    const tempat = elemenPengajuan("pesan-pengajuan");

    // Jika tempat tidak ada atau tidak terpenuhi.
    if (!tempat) return;

    // Kelas CSS disesuaikan dengan jenis pesan.
    // Menyiapkan variabel kelasPesan.
    const kelasPesan = {
        success: "alert alert-success",
        error: "alert alert-danger",
        warning: "alert alert-warning",
        info: "alert alert-info"
    };

    tempat.className = kelasPesan[jenis] || kelasPesan.info;

    // textContent mencegah teks pesan diperlakukan sebagai HTML.
    // Mengganti teks pada elemen.
    tempat.textContent = teks;
}


/* =========================================================
   5. MENGATUR STATUS TOMBOL PENGAJUAN
========================================================= */

// Tombol hanya aktif ketika data hewan dan provinsi sudah siap.
// Menyiapkan variabel wilayahManual.
let wilayahManual = false;

// Fungsi perbaruiTombolPengajuan: mengaktifkan tombol kirim jika semua sudah siap.
function perbaruiTombolPengajuan() {

    // Ambil elemen HTML "tombol-pengajuan" ke variabel tombol.
    const tombol = elemenPengajuan("tombol-pengajuan");

    // Jika tombol tidak ada atau tidak terpenuhi.
    if (!tombol) return;

    // Menyiapkan variabel hewanSiap.
    const hewanSiap = dataHewanPengajuan !== null;

    // Tombol tidak bisa digunakan selama data belum lengkap.
    // Mengaktifkan atau menonaktifkan elemen.
    tombol.disabled =
        !hewanSiap ||
        !provinsiSiap ||
        pengajuanSedangDikirim;

}


/* =========================================================
   6. MENGAMBIL DETAIL HEWAN
========================================================= */

// Mengambil informasi hewan berdasarkan ID dari REST API.
// Fungsi muatDetailHewanPengajuan: menampilkan hewan yang akan diadopsi.
async function muatDetailHewanPengajuan() {

    // Ambil elemen HTML "informasi-hewan" ke variabel container.
    const container = elemenPengajuan("informasi-hewan");

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {

        // Mengambil detail hewan dari endpoint GET /hewan/{id}.
        // Kirim GET ke server, endpoint /hewan/.
        const hasil = await apiGet(
            `/hewan/${encodeURIComponent(hewanId)}`
        );

        // Mendukung respons objek langsung maupun objek di dalam data.
        // Menyiapkan variabel hewan.
        const hewan = hasil?.data || hasil;

        // Memastikan data hewan benar-benar tersedia.
        // Jika hewan || !hewan.id tidak ada atau tidak terpenuhi.
        if (!hewan || !hewan.id) {
            // Membuat error agar ditangani oleh blok catch.
            throw new Error("Data hewan tidak ditemukan.");
        }

        // Pengajuan hanya dapat dilakukan untuk hewan yang tersedia.
        // Jika hewanMasihTersedia(hewan.status) tidak ada atau tidak terpenuhi.
        if (!hewanMasihTersedia(hewan.status)) {
            // Membuat error agar ditangani oleh blok catch.
            throw new Error(
                "Hewan ini sudah tidak tersedia untuk diadopsi."
            );
        }

        // Menyimpan data hewan untuk digunakan saat pengajuan.
        dataHewanPengajuan = hewan;

        // Mengisi input tersembunyi dengan ID hewan.
        // Mengisi nilai input.
        elemenPengajuan("hewan_id").value = hewan.id;

        // Menampilkan informasi hewan yang akan diajukan.
        // Mengisi elemen dengan HTML baru.
        container.innerHTML = `
            <div class="info-hewan-pengajuan">

                <h2>${amanPengajuan(hewan.nama)}</h2>

                <p>
                    <strong>Jenis:</strong>
                    ${amanPengajuan(hewan.jenis)}
                </p>

                <p>
                    <strong>Ras:</strong>
                    ${amanPengajuan(hewan.ras)}
                </p>

                <p>
                    <strong>Umur:</strong>
                    ${amanPengajuan(hewan.umur)}
                </p>

                <p>
                    <strong>Jenis Kelamin:</strong>
                    ${amanPengajuan(hewan.jenis_kelamin)}
                </p>

                <p>
                    <strong>Kategori:</strong>
                    ${amanPengajuan(hewan.nama_kategori)}
                </p>

                <p>
                    <strong>Status:</strong>
                    ${amanPengajuan(hewan.status)}
                </p>

                <p>
                    <strong>Deskripsi:</strong>
                    ${amanPengajuan(hewan.deskripsi)}
                </p>

            </div>
        `;

        // Memperbarui kondisi tombol setelah detail hewan berhasil dimuat.
        // Memanggil perbaruiTombolPengajuan(): mengaktifkan tombol kirim jika semua sudah siap.
        perbaruiTombolPengajuan();

    } catch (error) {

        // Jika gagal, data hewan dikosongkan agar pengajuan tidak bisa dilakukan.
        dataHewanPengajuan = null;

        // Mengisi elemen dengan HTML baru.
        container.innerHTML = `
            <div class="alert alert-danger">
                ${amanPengajuan(
                    error.message || "Gagal memuat informasi hewan."
                )}
            </div>
        `;

        // Memanggil perbaruiTombolPengajuan(): mengaktifkan tombol kirim jika semua sudah siap.
        perbaruiTombolPengajuan();

        // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
        pesanPengajuan(
            "Formulir belum dapat digunakan karena informasi hewan tidak tersedia.",
            "error"
        );
    }
}


/* =========================================================
   7. MEMUAT DAFTAR PROVINSI
========================================================= */

// Mengambil daftar provinsi melalui endpoint backend.
// Fungsi muatProvinsi: mengambil provinsi (API pihak ketiga lewat server).
async function muatProvinsi() {

    // Ambil elemen HTML "provinsi" ke variabel pilihan.
    const pilihan = elemenPengajuan("provinsi");

    // Mengunci pilihan sampai data provinsi berhasil dimuat.
    // Mengaktifkan atau menonaktifkan elemen.
    pilihan.disabled = true;
    provinsiSiap = false;

    // Mengisi elemen dengan HTML baru.
    pilihan.innerHTML = `
        <option value="">Memuat daftar provinsi...</option>
    `;

    // Memanggil perbaruiTombolPengajuan(): mengaktifkan tombol kirim jika semua sudah siap.
    perbaruiTombolPengajuan();

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {

        // Backend mengambil data provinsi dari layanan wilayah.
        // Kirim GET ke server, endpoint /api/wilayah/provinsi.
        const hasil = await apiGet("/api/wilayah/provinsi");

        // Menyiapkan variabel daftarProvinsi.
        const daftarProvinsi = arrayPengajuan(hasil);

        // Memastikan API mengembalikan daftar provinsi.
        // Jika kondisi ini benar: daftarProvinsi.length === 0
        if (daftarProvinsi.length === 0) {
            // Membuat error agar ditangani oleh blok catch.
            throw new Error("Daftar provinsi tidak ditemukan.");
        }

        // Mengosongkan pilihan sebelum mengisi data baru.
        // Mengisi elemen dengan HTML baru.
        pilihan.innerHTML = `
            <option value="">Pilih provinsi</option>
        `;

        // Membuat pilihan untuk setiap provinsi.
        // Mengganti teks pada elemen.
        daftarProvinsi.forEach(item => {

            // Menyiapkan variabel option.
            const option = document.createElement("option");

            // ID digunakan untuk mengambil kabupaten/kota.
            // Mengisi nilai input.
            option.value = item.id;

            // Nama ditampilkan kepada pengguna.
            // Mengganti teks pada elemen.
            option.textContent = item.name;

            pilihan.appendChild(option);
        });

        // Mengaktifkan pilihan provinsi setelah berhasil dimuat.
        // Mengaktifkan atau menonaktifkan elemen.
        pilihan.disabled = false;

        provinsiSiap = true;

        // Memanggil perbaruiTombolPengajuan(): mengaktifkan tombol kirim jika semua sudah siap.
        perbaruiTombolPengajuan();

    } catch (error) {

        // Mencatat ke console browser untuk pemeriksaan.
        console.error("Gagal memuat provinsi:", error);

        // Memanggil aktifkanWilayahManual(): cadangan jika API wilayah mati, alamat diketik manual.
        aktifkanWilayahManual();
    }
}

// Cadangan jika layanan wilayah mati: pengguna mengetik alamat lengkap sendiri.
// Fungsi aktifkanWilayahManual: cadangan jika API wilayah mati, alamat diketik manual.
function aktifkanWilayahManual() {
    wilayahManual = true;

    // Mengaktifkan atau menonaktifkan elemen.
    ["provinsi", "kabupaten", "kecamatan", "desa"].forEach(id => {
        // Menyiapkan variabel pilihan.
        const pilihan = elemenPengajuan(id);
        pilihan.required = false;
        // Mengaktifkan atau menonaktifkan elemen.
        pilihan.disabled = true;
        // Menampilkan atau menyembunyikan elemen.
        (pilihan.closest(".form-group") || pilihan).style.display = "none";
    });

    provinsiSiap = true;
    // Memanggil perbaruiTombolPengajuan(): mengaktifkan tombol kirim jika semua sudah siap.
    perbaruiTombolPengajuan();

    // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
    pesanPengajuan(
        "Layanan wilayah sedang tidak tersedia. Tulis alamat lengkap beserta desa, kecamatan, kabupaten, dan provinsi.",
        "warning"
    );
}


/* =========================================================
   8. MEMUAT KABUPATEN/KOTA, KECAMATAN, DAN DESA
========================================================= */

// Mengatur ulang pilihan wilayah tingkat bawah.
// Fungsi resetPilihanWilayah: mengosongkan pilihan wilayah di bawahnya.
function resetPilihanWilayah(id, teks) {
    // Menyiapkan variabel pilihan.
    const pilihan = elemenPengajuan(id);
    // Jika pilihan tidak ada atau tidak terpenuhi.
    if (!pilihan) return;

    // Mengisi elemen dengan HTML baru.
    pilihan.innerHTML = `<option value="">${teks}</option>`;
    // Mengaktifkan atau menonaktifkan elemen.
    pilihan.disabled = true;
}

// Mengambil kabupaten/kota berdasarkan provinsi.
// Fungsi muatKabupaten: mengambil kabupaten sesuai provinsi.
async function muatKabupaten(provinsiId) {
    // Ambil elemen HTML "kabupaten" ke variabel pilihan.
    const pilihan = elemenPengajuan("kabupaten");

    // Memanggil resetPilihanWilayah(): mengosongkan pilihan wilayah di bawahnya.
    resetPilihanWilayah(
        "kabupaten",
        "Memuat kabupaten/kota..."
    );

    // Memanggil resetPilihanWilayah(): mengosongkan pilihan wilayah di bawahnya.
    resetPilihanWilayah(
        "kecamatan",
        "Pilih kabupaten/kota terlebih dahulu"
    );

    // Memanggil resetPilihanWilayah(): mengosongkan pilihan wilayah di bawahnya.
    resetPilihanWilayah(
        "desa",
        "Pilih kecamatan terlebih dahulu"
    );

    // Jika provinsiId tidak ada atau tidak terpenuhi.
    if (!provinsiId) {
        // Memanggil resetPilihanWilayah(): mengosongkan pilihan wilayah di bawahnya.
        resetPilihanWilayah(
            "kabupaten",
            "Pilih provinsi terlebih dahulu"
        );
        // Berhenti di sini.
        return;
    }

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {
        // Kirim GET ke server, endpoint /api/wilayah/kabupaten/.
        const hasil = await apiGet(
            `/api/wilayah/kabupaten/${encodeURIComponent(provinsiId)}`
        );

        // Menyiapkan variabel daftar.
        const daftar = arrayPengajuan(hasil);

        // Jika daftar.length tidak ada atau tidak terpenuhi.
        if (!daftar.length) {
            // Membuat error agar ditangani oleh blok catch.
            throw new Error("Kabupaten/kota tidak ditemukan.");
        }

        // Mengisi elemen dengan HTML baru.
        pilihan.innerHTML = '<option value="">Pilih kabupaten/kota</option>';

        // Mengganti teks pada elemen.
        daftar.forEach(item => {
            // Menyiapkan variabel option.
            const option = document.createElement("option");
            // Mengisi nilai input.
            option.value = item.id;
            // Mengganti teks pada elemen.
            option.textContent = item.name;
            pilihan.appendChild(option);
        });

        // Mengaktifkan atau menonaktifkan elemen.
        pilihan.disabled = false;

    } catch (error) {
        // Mencatat ke console browser untuk pemeriksaan.
        console.error("Gagal memuat kabupaten/kota:", error);

        // Memanggil resetPilihanWilayah(): mengosongkan pilihan wilayah di bawahnya.
        resetPilihanWilayah(
            "kabupaten",
            "Gagal memuat kabupaten/kota"
        );

        // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
        pesanPengajuan(
            "Kabupaten/kota gagal dimuat. Silakan coba kembali.",
            "error"
        );
    }
}

// Mengambil kecamatan berdasarkan kabupaten/kota.
// Fungsi muatKecamatan: mengambil kecamatan sesuai kabupaten.
async function muatKecamatan(kabupatenId) {
    // Ambil elemen HTML "kecamatan" ke variabel pilihan.
    const pilihan = elemenPengajuan("kecamatan");

    // Memanggil resetPilihanWilayah(): mengosongkan pilihan wilayah di bawahnya.
    resetPilihanWilayah("kecamatan", "Memuat kecamatan...");

    // Memanggil resetPilihanWilayah(): mengosongkan pilihan wilayah di bawahnya.
    resetPilihanWilayah(
        "desa",
        "Pilih kecamatan terlebih dahulu"
    );

    // Jika kabupatenId tidak ada atau tidak terpenuhi.
    if (!kabupatenId) {
        // Memanggil resetPilihanWilayah(): mengosongkan pilihan wilayah di bawahnya.
        resetPilihanWilayah(
            "kecamatan",
            "Pilih kabupaten/kota terlebih dahulu"
        );
        // Berhenti di sini.
        return;
    }

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {
        // Kirim GET ke server, endpoint /api/wilayah/kecamatan/.
        const hasil = await apiGet(
            `/api/wilayah/kecamatan/${encodeURIComponent(kabupatenId)}`
        );

        // Menyiapkan variabel daftar.
        const daftar = arrayPengajuan(hasil);

        // Jika daftar.length tidak ada atau tidak terpenuhi.
        if (!daftar.length) {
            // Membuat error agar ditangani oleh blok catch.
            throw new Error("Kecamatan tidak ditemukan.");
        }

        // Mengisi elemen dengan HTML baru.
        pilihan.innerHTML = '<option value="">Pilih kecamatan</option>';

        // Mengganti teks pada elemen.
        daftar.forEach(item => {
            // Menyiapkan variabel option.
            const option = document.createElement("option");
            // Mengisi nilai input.
            option.value = item.id;
            // Mengganti teks pada elemen.
            option.textContent = item.name;
            pilihan.appendChild(option);
        });

        // Mengaktifkan atau menonaktifkan elemen.
        pilihan.disabled = false;

    } catch (error) {
        // Mencatat ke console browser untuk pemeriksaan.
        console.error("Gagal memuat kecamatan:", error);

        // Memanggil resetPilihanWilayah(): mengosongkan pilihan wilayah di bawahnya.
        resetPilihanWilayah(
            "kecamatan",
            "Gagal memuat kecamatan"
        );

        // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
        pesanPengajuan(
            "Kecamatan gagal dimuat. Silakan coba kembali.",
            "error"
        );
    }
}

// Mengambil desa/kelurahan berdasarkan kecamatan.
// Fungsi muatDesa: mengambil desa sesuai kecamatan.
async function muatDesa(kecamatanId) {
    // Ambil elemen HTML "desa" ke variabel pilihan.
    const pilihan = elemenPengajuan("desa");

    // Memanggil resetPilihanWilayah(): mengosongkan pilihan wilayah di bawahnya.
    resetPilihanWilayah("desa", "Memuat desa/kelurahan...");

    // Jika kecamatanId tidak ada atau tidak terpenuhi.
    if (!kecamatanId) {
        // Memanggil resetPilihanWilayah(): mengosongkan pilihan wilayah di bawahnya.
        resetPilihanWilayah(
            "desa",
            "Pilih kecamatan terlebih dahulu"
        );
        // Berhenti di sini.
        return;
    }

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {
        // Kirim GET ke server, endpoint /api/wilayah/desa/.
        const hasil = await apiGet(
            `/api/wilayah/desa/${encodeURIComponent(kecamatanId)}`
        );

        // Menyiapkan variabel daftar.
        const daftar = arrayPengajuan(hasil);

        // Jika daftar.length tidak ada atau tidak terpenuhi.
        if (!daftar.length) {
            // Membuat error agar ditangani oleh blok catch.
            throw new Error("Desa/kelurahan tidak ditemukan.");
        }

        // Mengisi elemen dengan HTML baru.
        pilihan.innerHTML = '<option value="">Pilih desa/kelurahan</option>';

        // Mengganti teks pada elemen.
        daftar.forEach(item => {
            // Menyiapkan variabel option.
            const option = document.createElement("option");
            // Mengisi nilai input.
            option.value = item.id;
            // Mengganti teks pada elemen.
            option.textContent = item.name;
            pilihan.appendChild(option);
        });

        // Mengaktifkan atau menonaktifkan elemen.
        pilihan.disabled = false;

    } catch (error) {
        // Mencatat ke console browser untuk pemeriksaan.
        console.error("Gagal memuat desa/kelurahan:", error);

        // Memanggil resetPilihanWilayah(): mengosongkan pilihan wilayah di bawahnya.
        resetPilihanWilayah(
            "desa",
            "Gagal memuat desa/kelurahan"
        );

        // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
        pesanPengajuan(
            "Desa/kelurahan gagal dimuat. Silakan coba kembali.",
            "error"
        );
    }
}


/* =========================================================
   9. EVENT PILIHAN EMPAT TINGKAT WILAYAH
========================================================= */

// Fungsi aturPilihanWilayah: menghubungkan antar pilihan wilayah.
function aturPilihanWilayah() {
    // Ambil elemen HTML "provinsi" ke variabel provinsi.
    const provinsi = elemenPengajuan("provinsi");
    // Ambil elemen HTML "kabupaten" ke variabel kabupaten.
    const kabupaten = elemenPengajuan("kabupaten");
    // Ambil elemen HTML "kecamatan" ke variabel kecamatan.
    const kecamatan = elemenPengajuan("kecamatan");

    // Menjalankan fungsi saat terjadi event "change".
    provinsi.addEventListener("change", async function () {
        // Memanggil muatKabupaten(): mengambil kabupaten sesuai provinsi.
        await muatKabupaten(provinsi.value);
    });

    // Menjalankan fungsi saat terjadi event "change".
    kabupaten.addEventListener("change", async function () {
        // Memanggil muatKecamatan(): mengambil kecamatan sesuai kabupaten.
        await muatKecamatan(kabupaten.value);
    });

    // Menjalankan fungsi saat terjadi event "change".
    kecamatan.addEventListener("change", async function () {
        // Memanggil muatDesa(): mengambil desa sesuai kecamatan.
        await muatDesa(kecamatan.value);
    });
}

/* =========================================================
   10. VALIDASI FORMULIR
========================================================= */

// Memastikan seluruh informasi yang diperlukan telah diisi.
// Fungsi validasiPengajuan: memeriksa isian form sebelum dikirim.
function validasiPengajuan() {

    // Ambil elemen HTML "provinsi" ke variabel provinsi.
    const provinsi = elemenPengajuan("provinsi");
    // Ambil elemen HTML "kabupaten" ke variabel kabupaten.
    const kabupaten = elemenPengajuan("kabupaten");

    // Ambil elemen HTML "alamat-detail" ke variabel alamat.
    const alamat = elemenPengajuan("alamat-detail").value.trim();
    // Ambil elemen HTML "alasan" ke variabel alasan.
    const alasan = elemenPengajuan("alasan").value.trim();

    // Jika dataHewanPengajuan tidak ada atau tidak terpenuhi.
    if (!dataHewanPengajuan) {
        // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
        pesanPengajuan("Informasi hewan belum tersedia.", "error");
        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Jika wilayahManual tidak ada atau tidak terpenuhi.
    if (!wilayahManual) {
    // Jika provinsi.value tidak ada atau tidak terpenuhi.
    if (!provinsi.value) {
        // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
        pesanPengajuan("Silakan pilih provinsi terlebih dahulu.", "warning");
        provinsi.focus();
        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Jika kabupaten.value tidak ada atau tidak terpenuhi.
    if (!kabupaten.value) {
        // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
        pesanPengajuan("Silakan pilih kabupaten/kota.", "warning");
        kabupaten.focus();
        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Ambil elemen HTML "kecamatan" ke variabel kecamatan.
    const kecamatan = elemenPengajuan("kecamatan");
    // Ambil elemen HTML "desa" ke variabel desa.
    const desa = elemenPengajuan("desa");

    // Jika kecamatan.value tidak ada atau tidak terpenuhi.
    if (!kecamatan.value) {
        // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
        pesanPengajuan("Silakan pilih kecamatan.", "warning");
        kecamatan.focus();
        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Jika desa.value tidak ada atau tidak terpenuhi.
    if (!desa.value) {
        // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
        pesanPengajuan("Silakan pilih desa/kelurahan.", "warning");
        desa.focus();
        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    }

    // Jika kondisi ini benar: alamat.length < 5
    if (alamat.length < 5) {
        // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
        pesanPengajuan("Alamat lengkap minimal 5 karakter.", "warning");
        // Memanggil elemenPengajuan(): mengambil elemen HTML berdasarkan id.
        elemenPengajuan("alamat-detail").focus();
        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Jika kondisi ini benar: alasan.length < 10
    if (alasan.length < 10) {
        // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
        pesanPengajuan("Alasan adopsi minimal 10 karakter.", "warning");
        // Memanggil elemenPengajuan(): mengambil elemen HTML berdasarkan id.
        elemenPengajuan("alasan").focus();
        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Mengembalikan hasil ke pemanggil fungsi.
    return true;
}


/* =========================================================
   11. MENGIRIM PENGAJUAN ADOPSI
========================================================= */

// Mengirim pengajuan ke endpoint POST /pengajuan-adopsi.
// Fungsi kirimPengajuan: mengirim pengajuan ke server.
async function kirimPengajuan(event) {

    // Mencegah browser memuat ulang halaman ketika form dikirim.
    // Mencegah halaman dimuat ulang saat form dikirim.
    event.preventDefault();

    // Mencegah pengiriman berulang.
    // Jika kondisi ini benar: pengajuanSedangDikirim
    if (pengajuanSedangDikirim) return;

    // Memastikan seluruh isian telah benar.
    // Jika validasiPengajuan() tidak ada atau tidak terpenuhi.
    if (!validasiPengajuan()) return;

    // Ambil elemen HTML "tombol-pengajuan" ke variabel tombol.
    const tombol = elemenPengajuan("tombol-pengajuan");

    // Ambil elemen HTML "provinsi" ke variabel provinsi.
    const provinsi = elemenPengajuan("provinsi");
    // Ambil elemen HTML "kabupaten" ke variabel kabupaten.
    const kabupaten = elemenPengajuan("kabupaten");

    // Ambil elemen HTML "alamat-detail" ke variabel alamatDetail.
    const alamatDetail = elemenPengajuan("alamat-detail").value.trim();
    // Ambil elemen HTML "alasan" ke variabel alasan.
    const alasan = elemenPengajuan("alasan").value.trim();

    // Mengambil nama wilayah yang dipilih, bukan hanya ID-nya.
    // Menyiapkan variabel namaProvinsi.
    const namaProvinsi =
        provinsi.options[provinsi.selectedIndex].text;

    // Ambil elemen HTML "kecamatan" ke variabel kecamatan.
    const kecamatan = elemenPengajuan("kecamatan");
    // Ambil elemen HTML "desa" ke variabel desa.
    const desa = elemenPengajuan("desa");

    // Menyiapkan variabel namaKabupaten.
    const namaKabupaten =
        kabupaten.options[kabupaten.selectedIndex].text;

    // Menyiapkan variabel namaKecamatan.
    const namaKecamatan =
        kecamatan.options[kecamatan.selectedIndex].text;

    // Menyiapkan variabel namaDesa.
    const namaDesa =
        desa.options[desa.selectedIndex].text;

    // Menggabungkan seluruh wilayah dan alamat rinci.
    // Menyiapkan variabel alamatLengkap.
    const alamatLengkap = [
        alamatDetail,
        namaDesa,
        namaKecamatan,
        namaKabupaten,
        namaProvinsi
    ].join(", ");

    // Menyiapkan payload sesuai endpoint backend.
    // Menyiapkan variabel dataPengajuan.
    const dataPengajuan = {
        hewan_id: Number(hewanId),
        alamat: wilayahManual ? alamatDetail : alamatLengkap,
        alasan: alasan
    };

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {

        pengajuanSedangDikirim = true;

        // Menonaktifkan tombol selama permintaan berlangsung.
        // Mengaktifkan atau menonaktifkan elemen.
        tombol.disabled = true;
        // Mengganti teks pada elemen.
        tombol.textContent = "Mengirim Pengajuan...";

        // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
        pesanPengajuan(
            "Pengajuan sedang dikirim. Mohon tunggu.",
            "info"
        );

        // Mengirim data ke REST API PetCare Adopt.
        // Kirim POST ke server, endpoint /pengajuan-adopsi.
        await apiPost("/pengajuan-adopsi", dataPengajuan);

        // Menampilkan informasi ketika API berhasil menerima pengajuan.
        // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
        pesanPengajuan(
            "Pengajuan berhasil dikirim! Kamu dapat melihat perkembangannya melalui dashboard adopter.",
            "success"
        );

        // Mengganti teks pada elemen.
        tombol.textContent = "Pengajuan Berhasil";

        // Mengarahkan pengguna ke dashboard setelah pesan ditampilkan.
        // Pindah atau muat ulang halaman.
        window.setTimeout(() => {
            // Pindah atau muat ulang halaman.
            window.location.href = "dashboard-adopter.html";
        }, 1800);

    } catch (error) {

        // Mencatat ke console browser untuk pemeriksaan.
        console.error("Pengajuan gagal:", error);

        // Mengembalikan tombol agar pengguna dapat mencoba kembali.
        pengajuanSedangDikirim = false;

        // Mengganti teks pada elemen.
        tombol.textContent = "Kirim Pengajuan";

        // Memanggil perbaruiTombolPengajuan(): mengaktifkan tombol kirim jika semua sudah siap.
        perbaruiTombolPengajuan();

        // Memanggil pesanPengajuan(): menampilkan pesan pada form pengajuan.
        pesanPengajuan(
            error.message || "Pengajuan gagal dikirim. Silakan coba kembali.",
            "error"
        );
    }
}


/* =========================================================
   12. INISIALISASI HALAMAN
========================================================= */

// Seluruh proses dijalankan setelah struktur HTML selesai dimuat.
// Menjalankan fungsi saat terjadi event "DOMContentLoaded".
document.addEventListener("DOMContentLoaded", async function () {

    // Memeriksa login dan role sebelum mengakses data pengajuan.
    // Jika periksaAdopterPengajuan() tidak ada atau tidak terpenuhi.
    if (!periksaAdopterPengajuan()) {
        // Berhenti di sini.
        return;
    }

    // Memasang event perubahan pilihan wilayah.
    // Memanggil aturPilihanWilayah(): menghubungkan antar pilihan wilayah.
    aturPilihanWilayah();

    // Memasang event pengiriman formulir.
    // Menjalankan fungsi saat terjadi event "submit".
    elemenPengajuan("form-pengajuan")
        .addEventListener("submit", kirimPengajuan);

    // Memuat detail hewan dan provinsi secara bersamaan.
    // Menjalankan beberapa permintaan sekaligus agar lebih cepat.
    await Promise.all([
        muatDetailHewanPengajuan(),
        muatProvinsi()
    ]);

});
