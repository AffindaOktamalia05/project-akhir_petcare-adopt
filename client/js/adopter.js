
/* =========================================================
   PETCARE ADOPT
   FILE: adopter.js

   Fungsi utama:
   1. Memeriksa login dan role adopter.
   2. Menampilkan informasi profil pengguna.
   3. Mengambil riwayat pengajuan dari REST API.
   4. Menghitung jumlah pengajuan berdasarkan status.
   5. Menampilkan kartu riwayat pengajuan.
   6. Mengatur proses logout.
========================================================= */


/* =========================================================
   1. VARIABEL UTAMA
========================================================= */

// Menyimpan seluruh riwayat pengajuan adopter.
// Menyiapkan variabel riwayatAdopsi.
let riwayatAdopsi = [];


/* =========================================================
   2. FUNGSI BANTU
========================================================= */

// Mengambil elemen HTML berdasarkan ID.
// Fungsi elemenAdopter: mengambil elemen HTML berdasarkan id.
function elemenAdopter(id) {
    // Mengembalikan hasil ke pemanggil fungsi.
    return document.getElementById(id);
}

// Mengubah respons API menjadi array.
// Fungsi arrayAdopter: memastikan data berbentuk array.
function arrayAdopter(hasil) {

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

// Mengamankan teks sebelum dimasukkan ke dalam HTML.
// Fungsi amanAdopter: mengamankan teks sebelum ditampilkan.
function amanAdopter(teks) {

    // Mengembalikan hasil ke pemanggil fungsi.
    return String(teks ?? "-").replace(/[&<>"']/g, karakter => {
        // Menyiapkan variabel karakterAman.
        const karakterAman = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        // Mengembalikan hasil ke pemanggil fungsi.
        return karakterAman[karakter];
    });
}

// Mengubah status database menjadi tulisan yang mudah dipahami.
// Fungsi labelStatusAdopter: mengubah kode status menjadi teks.
function labelStatusAdopter(status) {

    // Menyiapkan variabel statusNormal.
    const statusNormal = String(status ?? "")
        .trim()
        .toLowerCase();

    // Menyiapkan variabel daftarStatus.
    const daftarStatus = {
        menunggu: "Menunggu",
        diproses: "Sedang Diproses",
        diterima: "Diterima",
        ditolak: "Ditolak"
    };

    // Mengembalikan hasil ke pemanggil fungsi.
    return daftarStatus[statusNormal] || "Belum Diketahui";
}

// Mengubah status menjadi kelas CSS.
// Fungsi kelasStatusAdopter: menentukan warna label status.
function kelasStatusAdopter(status) {

    // Menyiapkan variabel statusNormal.
    const statusNormal = String(status ?? "")
        .trim()
        .toLowerCase();

    // Menyiapkan variabel daftarKelas.
    const daftarKelas = {
        menunggu: "status-menunggu",
        diproses: "status-diproses",
        diterima: "status-diterima",
        ditolak: "status-ditolak"
    };

    // Mengembalikan hasil ke pemanggil fungsi.
    return daftarKelas[statusNormal] || "status-default";
}

// Mengubah tanggal dari database menjadi format Indonesia.
// Fungsi formatTanggalAdopter: mengubah format tanggal.
function formatTanggalAdopter(tanggal) {

    // Jika tanggal tidak ada atau tidak terpenuhi.
    if (!tanggal) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return "-";
    }

    // Menyiapkan variabel nilaiTanggal.
    const nilaiTanggal = new Date(
        String(tanggal).replace(" ", "T")
    );

    // Jika kondisi ini benar: Number.isNaN(nilaiTanggal.getTime())
    if (Number.isNaN(nilaiTanggal.getTime())) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return amanAdopter(tanggal);
    }

    // Mengembalikan hasil ke pemanggil fungsi.
    return nilaiTanggal.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}


/* =========================================================
   3. PEMERIKSAAN LOGIN DAN ROLE
========================================================= */

// Dashboard hanya dapat digunakan oleh adopter yang sudah login.
// Fungsi periksaAksesAdopter: memastikan hanya adopter yang membuka halaman ini.
function periksaAksesAdopter() {

    // Menyiapkan variabel pengguna.
    const pengguna = getUser();
    // Menyiapkan variabel token.
    const token = getToken();

    // Jika belum login, arahkan ke halaman login.
    // Cek apakah pengguna sudah login.
    if (!token || !pengguna) {

        // Menampilkan pesan ke pengguna.
        alert("Silakan login terlebih dahulu.");

        // Pindah atau muat ulang halaman.
        window.location.href = "login.html";

        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Mencegah admin atau petugas masuk ke dashboard adopter.
    // Cek role pengguna.
    if (pengguna.role !== "adopter") {

        // Menampilkan pesan ke pengguna.
        alert("Halaman ini hanya dapat diakses oleh adopter.");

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

    // Mengembalikan hasil ke pemanggil fungsi.
    return true;
}


/* =========================================================
   4. MENAMPILKAN PROFIL ADOPTER
========================================================= */

// Mengisi informasi profil berdasarkan data login.
// Fungsi tampilkanProfilAdopter: menampilkan profil pengguna.
function tampilkanProfilAdopter() {

    // Menyiapkan variabel pengguna.
    const pengguna = getUser();

    // Jika pengguna tidak ada atau tidak terpenuhi.
    if (!pengguna) {
        // Berhenti di sini.
        return;
    }

    // Menampilkan nama pengguna pada bagian identitas profil.
// Ambil elemen HTML "profil-nama-utama" ke variabel namaProfilUtama.
const namaProfilUtama = document.getElementById("profil-nama-utama");

// Jika kondisi ini benar: namaProfilUtama
if (namaProfilUtama) {
    // Mengganti teks pada elemen.
    namaProfilUtama.textContent = pengguna.nama || "Pengguna";
}

    // Menyesuaikan beberapa kemungkinan nama properti dari data pengguna.
    // Menyiapkan variabel nama.
    const nama =
        pengguna.nama ||
        pengguna.name ||
        pengguna.nama_lengkap ||
        pengguna.username ||
        "Pengguna";

    // Menyiapkan variabel username.
    const username = pengguna.username || "-";
    // Menyiapkan variabel email.
    const email = pengguna.email || "-";
    // Menyiapkan variabel role.
    const role = pengguna.role || "adopter";

    // Menampilkan nama pada bagian sambutan dashboard.
    // Mengganti teks pada elemen.
    elemenAdopter("nama-adopter").textContent = nama;

    // Mengisi setiap informasi profil.
    // Mengganti teks pada elemen.
    elemenAdopter("info-nama").textContent = nama;
    // Mengganti teks pada elemen.
    elemenAdopter("info-username").textContent = username;
    // Mengganti teks pada elemen.
    elemenAdopter("info-email").textContent = email;

    // Mengubah role menjadi tulisan yang lebih rapi.
    // Mengganti teks pada elemen.
    elemenAdopter("info-role").textContent =
        role.charAt(0).toUpperCase() + role.slice(1);
}


/* =========================================================
   5. MENGAMBIL RIWAYAT PENGAJUAN
========================================================= */

// Mengambil data pengajuan melalui endpoint REST API.
// Fungsi muatRiwayatAdopter: mengambil pengajuan milik sendiri dari server.
async function muatRiwayatAdopter() {

    // Ambil elemen HTML "pesan-riwayat" ke variabel pesan.
    const pesan = elemenAdopter("pesan-riwayat");
    // Ambil elemen HTML "riwayat-pengajuan" ke variabel tempatRiwayat.
    const tempatRiwayat = elemenAdopter("riwayat-pengajuan");

    // Mengganti teks pada elemen.
    pesan.textContent = "Memuat riwayat pengajuan...";
    // Mengisi elemen dengan HTML baru.
    tempatRiwayat.innerHTML = "";

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {

        // Token login dikirim melalui apiGet dari config.js.
        // Kirim GET ke server, endpoint /pengajuan-adopsi.
        const hasil = await apiGet("/pengajuan-adopsi");

        // Mengambil array pengajuan dari respons API.
        riwayatAdopsi = arrayAdopter(hasil);

        // Jika tidak ada pengajuan, tampilkan keadaan kosong.
        // Jika kondisi ini benar: riwayatAdopsi.length === 0
        if (riwayatAdopsi.length === 0) {

            // Mengganti teks pada elemen.
            pesan.textContent = "Kamu belum memiliki pengajuan adopsi.";

            // Mengisi elemen dengan HTML baru.
            tempatRiwayat.innerHTML = `
                <div class="adopter-empty-state">
                    <div class="empty-state-icon">🐾</div>

                    <h3>Belum Ada Pengajuan</h3>

                    <p>
                        Kamu belum mengajukan adopsi hewan.
                        Yuk, temukan sahabat baru yang cocok untukmu.
                    </p>

                    <a
                        href="daftar-hewan-adopter.html"
                        class="btn-primary"
                    >
                        Pilih Hewan
                    </a>
                </div>
            `;

            // Statistik tetap diperbarui menjadi nol.
            // Memanggil hitungStatistikAdopter(): menghitung jumlah pengajuan per status.
            hitungStatistikAdopter();

            // Berhenti di sini.
            return;
        }

        // Jika ada data, hilangkan pesan pemuatan.
        // Mengganti teks pada elemen.
        pesan.textContent =
            `Menampilkan ${riwayatAdopsi.length} pengajuan adopsi.`;

        // Memperbarui statistik berdasarkan data yang diterima.
        // Memanggil hitungStatistikAdopter(): menghitung jumlah pengajuan per status.
        hitungStatistikAdopter();

        // Menampilkan seluruh kartu riwayat.
        // Memanggil tampilkanRiwayatAdopter(): menampilkan daftar riwayat.
        tampilkanRiwayatAdopter();

    } catch (error) {

        // Mencatat ke console browser untuk pemeriksaan.
        console.error("Gagal mengambil riwayat adopter:", error);

        riwayatAdopsi = [];

        // Mengganti teks pada elemen.
        pesan.textContent =
            error.message || "Riwayat pengajuan gagal dimuat.";

        // Mengisi elemen dengan HTML baru.
        tempatRiwayat.innerHTML = `
            <div class="adopter-empty-state">
                <h3>Riwayat Belum Dapat Ditampilkan</h3>

                <p>
                    Terjadi kendala ketika mengambil data pengajuan.
                    Silakan muat ulang halaman.
                </p>

                <button
                    type="button"
                    class="btn-secondary"
                    onclick="muatRiwayatAdopter()"
                >
                    Muat Ulang
                </button>
            </div>
        `;

        // Mengatur statistik menjadi nol ketika data gagal dimuat.
        // Memanggil hitungStatistikAdopter(): menghitung jumlah pengajuan per status.
        hitungStatistikAdopter();
    }
}


/* =========================================================
   6. MENGHITUNG STATISTIK PENGAJUAN
========================================================= */

// Menghitung jumlah pengajuan berdasarkan status.
// Fungsi hitungStatistikAdopter: menghitung jumlah pengajuan per status.
function hitungStatistikAdopter() {

    // Menyiapkan variabel total.
    const total = riwayatAdopsi.length;

    // Menghitung pengajuan yang masih menunggu.
    // Menyaring data, hasilnya di menunggu.
    const menunggu = riwayatAdopsi.filter(item =>
        String(item.status).toLowerCase() === "menunggu"
    ).length;

    // Menghitung pengajuan yang sedang diproses.
    // Menyaring data, hasilnya di diproses.
    const diproses = riwayatAdopsi.filter(item =>
        String(item.status).toLowerCase() === "diproses"
    ).length;

    // Menghitung pengajuan yang diterima.
    // Menyaring data, hasilnya di diterima.
    const diterima = riwayatAdopsi.filter(item =>
        String(item.status).toLowerCase() === "diterima"
    ).length;

    // Memasukkan hasil perhitungan ke kartu statistik.
    // Mengganti teks pada elemen.
    elemenAdopter("jumlah-pengajuan").textContent = total;
    // Mengganti teks pada elemen.
    elemenAdopter("jumlah-menunggu").textContent = menunggu;
    // Mengganti teks pada elemen.
    elemenAdopter("jumlah-diproses").textContent = diproses;
    // Mengganti teks pada elemen.
    elemenAdopter("jumlah-diterima").textContent = diterima;
}


/* =========================================================
   7. MEMBUAT KARTU RIWAYAT PENGAJUAN
========================================================= */

// Membuat tampilan satu kartu untuk setiap pengajuan.
// Fungsi kartuRiwayatAdopter: membuat HTML satu kartu pengajuan.
function kartuRiwayatAdopter(item) {

    // Menyiapkan variabel namaHewan.
    const namaHewan = item.nama_hewan || "Hewan";
    // Menyiapkan variabel jenisHewan.
    const jenisHewan = item.jenis_hewan || "-";
    // Menyiapkan variabel rasHewan.
    const rasHewan = item.ras_hewan || "-";

    // Menyiapkan variabel status.
    const status = item.status || "belum diketahui";

    // Menyiapkan variabel tanggal.
    const tanggal =
        item.created_at ||
        item.tanggal_pengajuan ||
        item.createdAt ||
        null;

    // Menyiapkan variabel alamat.
    const alamat = item.alamat || "-";
    // Menyiapkan variabel alasan.
    const alasan = item.alasan || "-";

    // Menyiapkan variabel catatan.
    const catatan = item.catatan_petugas || "";

    // Menampilkan catatan petugas hanya jika tersedia.
    // Menyiapkan variabel tampilanCatatan.
    const tampilanCatatan = catatan
        ? `
            <div class="history-note">
                <strong>Catatan Petugas:</strong>
                <p>${amanAdopter(catatan)}</p>
            </div>
        `
        : "";

    // Mengembalikan potongan HTML.
    return `
        <article class="history-card">

            <div class="history-card-header">

                <div>
                    <h3>${amanAdopter(namaHewan)}</h3>

                    <p>
                        ${amanAdopter(jenisHewan)}
                        ${rasHewan !== "-" ? " • " + amanAdopter(rasHewan) : ""}
                    </p>
                </div>

                <span class="status-badge ${kelasStatusAdopter(status)}">
                    ${labelStatusAdopter(status)}
                </span>

            </div>

            <div class="history-card-content">

                <p>
                    <strong>Tanggal Pengajuan:</strong>
                    ${formatTanggalAdopter(tanggal)}
                </p>

                <p>
                    <strong>Alamat:</strong>
                    ${amanAdopter(alamat)}
                </p>

                <p>
                    <strong>Alasan Adopsi:</strong>
                    ${amanAdopter(alasan)}
                </p>

                ${tampilanCatatan}

                ${status === "menunggu" ? `
                <div class="history-actions">
                    <button type="button" class="btn-secondary"
                        onclick="ubahPengajuan(${Number(item.id)})">Ubah</button>
                    <button type="button" class="btn-secondary"
                        onclick="batalkanPengajuan(${Number(item.id)})">Batalkan</button>
                </div>` : ""}

            </div>

        </article>
    `;
}


/* =========================================================
   8. MENAMPILKAN SELURUH RIWAYAT
========================================================= */

// Menggabungkan kartu riwayat ke dalam halaman dashboard.
// Fungsi tampilkanRiwayatAdopter: menampilkan daftar riwayat.
function tampilkanRiwayatAdopter() {

    // Ambil elemen HTML "riwayat-pengajuan" ke variabel tempatRiwayat.
    const tempatRiwayat = elemenAdopter("riwayat-pengajuan");

    // Jika tempatRiwayat tidak ada atau tidak terpenuhi.
    if (!tempatRiwayat) {
        // Berhenti di sini.
        return;
    }

    // Menampilkan pengajuan terbaru terlebih dahulu.
    // Menyiapkan variabel dataTerurut.
    const dataTerurut = [...riwayatAdopsi].sort((a, b) => {

        // Menyiapkan variabel tanggalA.
        const tanggalA = new Date(
            a.created_at || a.tanggal_pengajuan || 0
        ).getTime();

        // Menyiapkan variabel tanggalB.
        const tanggalB = new Date(
            b.created_at || b.tanggal_pengajuan || 0
        ).getTime();

        // Mengembalikan hasil ke pemanggil fungsi.
        return tanggalB - tanggalA;
    });

    // Membuat HTML kartu untuk setiap data pengajuan.
    // Mengisi elemen dengan HTML baru.
    tempatRiwayat.innerHTML = dataTerurut
        .map(item => kartuRiwayatAdopter(item))
        .join("");
}


/* =========================================================
   9. LOGOUT ADOPTER
========================================================= */

// Mengakhiri sesi login dan mengarahkan pengguna ke halaman login.
// Fungsi keluarDariDashboardAdopter: keluar dari akun.
function keluarDariDashboardAdopter() {

    // Meminta konfirmasi pengguna.
    const konfirmasi = confirm(
        "Apakah kamu yakin ingin keluar dari akun?"
    );

    // Jika konfirmasi tidak ada atau tidak terpenuhi.
    if (!konfirmasi) {
        // Berhenti di sini.
        return;
    }

    // Menggunakan fungsi logout dari config.js jika tersedia.
    // Jika kondisi ini benar: typeof logout === "function"
    if (typeof logout === "function") {
        // Memanggil logout(): keluar dari akun dan menghapus data login.
        logout();
        // Berhenti di sini.
        return;
    }

    // Pengamanan tambahan jika fungsi logout tidak tersedia.
    // Cek apakah pengguna sudah login.
    if (typeof removeToken === "function") {
        // Memanggil removeToken(): menghapus token.
        removeToken();
    }

    // Jika kondisi ini benar: typeof removeUser === "function"
    if (typeof removeUser === "function") {
        // Memanggil removeUser(): menghapus data user.
        removeUser();
    }

    // Mengarahkan pengguna setelah sesi dihapus.
    // Pindah atau muat ulang halaman.
    window.location.href = "login.html";
}


/* =========================================================
   10. INISIALISASI DASHBOARD
========================================================= */

// Menjalankan dashboard setelah seluruh elemen HTML selesai dimuat.
// Menjalankan fungsi saat terjadi event "DOMContentLoaded".
document.addEventListener("DOMContentLoaded", async function () {

    // Memastikan pengguna sudah login sebagai adopter.
    // Jika periksaAksesAdopter() tidak ada atau tidak terpenuhi.
    if (!periksaAksesAdopter()) {
        // Berhenti di sini.
        return;
    }

    // Menampilkan informasi akun.
    // Memanggil tampilkanProfilAdopter(): menampilkan profil pengguna.
    tampilkanProfilAdopter();

    // Menghubungkan tombol keluar dengan fungsi logout.
    // Ambil elemen HTML "tombol-logout" ke variabel tombolLogout.
    const tombolLogout = elemenAdopter("tombol-logout");

    // Jika kondisi ini benar: tombolLogout
    if (tombolLogout) {
        // Menjalankan fungsi saat terjadi event "click".
        tombolLogout.addEventListener(
            "click",
            keluarDariDashboardAdopter
        );
    }

    // Mengambil riwayat pengajuan dari backend.
    // Memanggil muatRiwayatAdopter(): mengambil pengajuan milik sendiri dari server.
    await muatRiwayatAdopter();

});


/* =========================================================
   UBAH DAN BATALKAN PENGAJUAN (hanya status menunggu)
========================================================= */
// Fungsi ubahPengajuan: mengubah alamat dan alasan pengajuan yang masih menunggu.
async function ubahPengajuan(id) {
    // Mencari satu data yang cocok, disimpan di item.
    const item = riwayatAdopsi.find(data => Number(data.id) === id);
    // Jika item tidak ada atau tidak terpenuhi.
    if (!item) return;

    // Meminta isian dari pengguna.
    const alamat = prompt("Alamat:", item.alamat);
    // Jika kondisi ini benar: alamat === null
    if (alamat === null) return;

    // Meminta isian dari pengguna.
    const alasan = prompt("Alasan adopsi:", item.alasan);
    // Jika kondisi ini benar: alasan === null
    if (alasan === null) return;

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {
        // Kirim PUT ke server, endpoint /pengajuan-adopsi/.
        await apiPut(`/pengajuan-adopsi/${id}`, { alamat, alasan });
        // Pindah atau muat ulang halaman.
        location.reload();
    } catch (error) {
        // Menampilkan pesan ke pengguna.
        alert(error.message);
    }
}

// Fungsi batalkanPengajuan: menghapus pengajuan yang masih menunggu.
async function batalkanPengajuan(id) {
    // Jika confirm("Batalkan pengajuan ini?") tidak ada atau tidak terpenuhi.
    if (!confirm("Batalkan pengajuan ini?")) return;

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {
        // Kirim DELETE ke server, endpoint /pengajuan-adopsi/.
        await apiDelete(`/pengajuan-adopsi/${id}`);
        // Pindah atau muat ulang halaman.
        location.reload();
    } catch (error) {
        // Menampilkan pesan ke pengguna.
        alert(error.message);
    }
}
