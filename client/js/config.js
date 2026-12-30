
// =========================================================
// PETCARE ADOPT - KONFIGURASI UTAMA FRONTEND
// File ini mengatur komunikasi antara frontend dan backend.
// =========================================================


// =========================================================
// 1. ALAMAT REST API
// =========================================================

/*
 * API_URL merupakan alamat utama backend.
 * Semua permintaan API akan menggunakan alamat ini.
 */
// Menyiapkan variabel API_URL.
const API_URL = "../server/index.php";


// =========================================================
// 2. PENGELOLAAN TOKEN JWT
// =========================================================

/*
 * Mengambil token JWT yang tersimpan di sessionStorage.
 * Token digunakan untuk membuktikan identitas pengguna
 * ketika mengakses endpoint yang membutuhkan autentikasi.
 */
// Fungsi getToken: mengambil token login dari sessionStorage.
function getToken() {
    // Mengembalikan hasil ke pemanggil fungsi.
    return sessionStorage.getItem("token");
}

/*
 * Menyimpan token JWT setelah pengguna berhasil login.
 */
// Fungsi setToken: menyimpan token setelah login.
function setToken(token) {
    // Cek apakah pengguna sudah login.
    if (token) {
        // Menyimpan data di sessionStorage (hilang saat tab ditutup).
        sessionStorage.setItem("token", token);
    }
}

/*
 * Menghapus token JWT dari browser.
 * Fungsi ini digunakan ketika pengguna logout.
 */
// Fungsi removeToken: menghapus token.
function removeToken() {
    // Menghapus data dari sessionStorage.
    sessionStorage.removeItem("token");
}


// =========================================================
// 3. PENGELOLAAN INFORMASI PENGGUNA
// =========================================================

/*
 * Mengambil informasi pengguna dari sessionStorage.
 * Data pengguna disimpan dalam bentuk JSON.
 */
// Fungsi getUser: mengambil data user yang sedang login.
function getUser() {
    // Membaca data dari sessionStorage.
    const user = sessionStorage.getItem("user");

    // Jika user tidak ada atau tidak terpenuhi.
    if (!user) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return null;
    }

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {
        // Mengembalikan hasil ke pemanggil fungsi.
        return JSON.parse(user);
    } catch (error) {
        // Mencatat ke console browser untuk pemeriksaan.
        console.error("Data pengguna tidak valid:", error);

        // Menghapus data dari sessionStorage.
        sessionStorage.removeItem("user");

        // Mengembalikan hasil ke pemanggil fungsi.
        return null;
    }
}

/*
 * Menyimpan informasi pengguna setelah login berhasil.
 */
// Fungsi setUser: menyimpan data user yang login.
function setUser(user) {
    // Jika kondisi ini benar: user
    if (user) {
        // Menyimpan data di sessionStorage (hilang saat tab ditutup).
        sessionStorage.setItem("user", JSON.stringify(user));
    }
}

/*
 * Menghapus informasi pengguna dari browser.
 */
// Fungsi removeUser: menghapus data user.
function removeUser() {
    // Menghapus data dari sessionStorage.
    sessionStorage.removeItem("user");
}


// =========================================================
// 4. PENGELOLAAN SESI LOGIN
// =========================================================

/*
 * Memeriksa apakah pengguna sudah login.
 * Sesi dianggap tersedia jika token JWT ditemukan.
 */
// Fungsi isLoggedIn: mengecek apakah sudah login (ada token).
function isLoggedIn() {
    // Mengembalikan hasil ke pemanggil fungsi.
    return Boolean(getToken());
}

/*
 * Mengambil role pengguna yang sedang login.
 * Role digunakan untuk membedakan admin, petugas,
 * dan adopter.
 */
// Fungsi getUserRole: mengambil role user.
function getUserRole() {
    // Menyiapkan variabel user.
    const user = getUser();

    // Mengembalikan hasil ke pemanggil fungsi.
    return user ? String(user.role || "").toLowerCase() : null;
}

/*
 * Memeriksa apakah pengguna memiliki role admin.
 */
// Fungsi isAdmin: bernilai benar jika role admin.
function isAdmin() {
    // Mengembalikan hasil ke pemanggil fungsi.
    return getUserRole() === "admin";
}

/*
 * Memeriksa apakah pengguna memiliki role petugas.
 */
// Fungsi isPetugas: bernilai benar jika role petugas.
function isPetugas() {
    // Mengembalikan hasil ke pemanggil fungsi.
    return getUserRole() === "petugas";
}

/*
 * Memeriksa apakah pengguna memiliki role adopter.
 */
// Fungsi isAdopter: bernilai benar jika role adopter.
function isAdopter() {
    // Mengembalikan hasil ke pemanggil fungsi.
    return getUserRole() === "adopter";
}


// =========================================================
// 5. FUNGSI UTAMA PERMINTAAN API
// =========================================================

/*
 * apiRequest merupakan fungsi utama komunikasi frontend
 * dengan REST API.
 *
 * Parameter:
 * endpoint = alamat endpoint, misalnya /hewan.
 * options  = konfigurasi fetch seperti method, headers, body.
 *
 * Fungsi ini mendukung:
 * - GET
 * - POST
 * - PUT
 * - PATCH
 * - DELETE
 * - Pengiriman JSON
 * - Upload file menggunakan FormData
 */
// Fungsi apiRequest: fungsi pusat untuk semua permintaan ke server. Token ditempel di header Authorization.
async function apiRequest(endpoint, options = {}) {

    // Mengambil token pengguna.
    // Menyiapkan variabel token.
    const token = getToken();

    // Menyalin header tambahan jika tersedia.
    // Menyiapkan variabel headers.
    const headers = {
        ...(options.headers || {})
    };

    // Memeriksa apakah body menggunakan FormData.
    // Menyiapkan variabel menggunakanFormData.
    const menggunakanFormData =
        options.body instanceof FormData;

    /*
     * Jika bukan FormData dan body tersedia,
     * gunakan format JSON.
     *
     * Content-Type tidak perlu ditambahkan untuk GET
     * yang tidak memiliki body.
     */
    // Jika menggunakanFormData && options.body !== undefined tidak ada atau tidak terpenuhi.
    if (!menggunakanFormData && options.body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    /*
     * Menambahkan token JWT pada header Authorization.
     * Endpoint publik tetap dapat digunakan tanpa token.
     */
    // Cek apakah pengguna sudah login.
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    // Mengirim permintaan menuju backend.
    // Menyiapkan variabel response.
    let response;

    // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
    try {

        // Mengirim permintaan HTTP ke server.
        response = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers
        });

    } catch (error) {

        /*
         * Error ini muncul ketika backend tidak dapat dihubungi,
         * misalnya Apache mati atau alamat API salah.
         */
        // Mencatat ke console browser untuk pemeriksaan.
        console.error("Koneksi API gagal:", error);

        // Membuat error agar ditangani oleh blok catch.
        throw new Error(
            "Tidak dapat terhubung ke server. Pastikan Apache dan backend aktif."
        );

    }

    // Membaca respons backend sebagai teks terlebih dahulu.
    // Menyiapkan variabel responseText.
    const responseText = await response.text();

    // Menyiapkan variabel hasil respons.
    // Menyiapkan variabel result.
    let result = {};

    /*
     * Mengubah teks menjadi JSON jika memungkinkan.
     * Jika server mengembalikan HTML atau teks biasa,
     * frontend tidak langsung mengalami error parsing.
     */
    // Jika kondisi ini benar: responseText
    if (responseText) {

        // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
        try {

            result = JSON.parse(responseText);

        } catch (error) {

            // Mencatat ke console browser untuk pemeriksaan.
            console.error(
                "Respons server bukan JSON:",
                responseText
            );

            result = {
                message: "Server memberikan respons yang tidak sesuai format JSON."
            };

        }

    }

    /*
     * Menangani token tidak valid atau kedaluwarsa.
     *
     * Jika pengguna mendapatkan respons 401,
     * sesi lokal dibersihkan dan pengguna diarahkan
     * kembali ke halaman login.
     */

    // PEMERIKSAAN SEMENTARA: mengetahui penyebab respons 401.
// Tidak menampilkan token atau informasi autentikasi rahasia.
// Jika kondisi ini benar: response.status === 401
if (response.status === 401) {
    // Mencatat ke console browser untuk pemeriksaan.
    console.error("DETAIL ERROR AUTENTIKASI:", {
        endpoint: endpoint,
        method: options.method || "GET",
        status: response.status,
        response: result
    });
}
    // Cek apakah pengguna sudah login.
    if (response.status === 401 && token) {

        // Memanggil removeToken(): menghapus token.
        removeToken();
        // Memanggil removeUser(): menghapus data user.
        removeUser();

        // Menampilkan pesan ke pengguna.
        alert(
            "Sesi login tidak valid atau telah kedaluwarsa. Silakan login kembali."
        );

        /*
         * Jangan melakukan pengalihan ketika sedang
         * berada di halaman login atau registrasi.
         */
        // Menyiapkan variabel halamanSaatIni.
        const halamanSaatIni =
            window.location.pathname.toLowerCase();

        // Jika halamanSaatIni.endsWith("/login.html") && !halama tidak ada atau tidak terpenuhi.
        if (
            !halamanSaatIni.endsWith("/login.html") &&
            !halamanSaatIni.endsWith("/register.html")
        ) {

            // Pindah atau muat ulang halaman.
            window.location.href = "login.html";

        }

        // Membuat error agar ditangani oleh blok catch.
        throw new Error(
            result.message || "Sesi login telah berakhir."
        );

    }

    /*
     * Menangani semua respons HTTP yang tidak berhasil.
     * Pesan kesalahan diambil dari backend jika tersedia.
     */
    // Jika response.ok tidak ada atau tidak terpenuhi.
    if (!response.ok) {

        // Membuat error agar ditangani oleh blok catch.
        throw new Error(
            result.message ||
            result.error ||
            `Permintaan gagal dengan kode HTTP ${response.status}.`
        );

    }

    // Mengembalikan data hasil respons kepada pemanggil.
    // Mengembalikan hasil ke pemanggil fungsi.
    return result;

}


// =========================================================
// 6. FUNGSI KHUSUS PENGIRIMAN DATA JSON
// =========================================================

/*
 * Membuat permintaan GET untuk mengambil data.
 */
// Fungsi apiGet: permintaan GET (mengambil data).
async function apiGet(endpoint) {

    // Mengembalikan hasil ke pemanggil fungsi.
    return await apiRequest(endpoint, {
        method: "GET"
    });

}

/*
 * Membuat permintaan POST untuk menyimpan data baru.
 *
 * Parameter data akan diubah menjadi JSON.
 */
// Fungsi apiPost: permintaan POST (menambah data).
async function apiPost(endpoint, data) {

    // Mengembalikan hasil ke pemanggil fungsi.
    return await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(data)
    });

}

/*
 * Membuat permintaan PUT untuk memperbarui seluruh data.
 */
// Fungsi apiPut: permintaan PUT (mengubah data).
async function apiPut(endpoint, data) {

    // Mengembalikan hasil ke pemanggil fungsi.
    return await apiRequest(endpoint, {
        method: "PUT",
        body: JSON.stringify(data)
    });

}

/*
 * Membuat permintaan PATCH untuk memperbarui sebagian data.
 */
// Fungsi apiPatch: permintaan PATCH (mengubah sebagian data).
async function apiPatch(endpoint, data) {

    // Mengembalikan hasil ke pemanggil fungsi.
    return await apiRequest(endpoint, {
        method: "PATCH",
        body: JSON.stringify(data)
    });

}

/*
 * Membuat permintaan DELETE untuk menghapus data.
 */
// Fungsi apiDelete: permintaan DELETE (menghapus data).
async function apiDelete(endpoint) {

    // Mengembalikan hasil ke pemanggil fungsi.
    return await apiRequest(endpoint, {
        method: "DELETE"
    });

}


// =========================================================
// 7. FUNGSI UPLOAD FILE
// =========================================================

/*
 * Mengirim file melalui FormData.
 *
 * Contoh penggunaan:
 * const formData = new FormData();
 * formData.append("foto", fileInput.files[0]);
 * await apiUpload("/hewan/1/foto", formData);
 *
 * Browser akan mengatur Content-Type multipart/form-data
 * secara otomatis, termasuk boundary-nya.
 */
// Fungsi apiUpload: mengirim file, misalnya foto hewan.
async function apiUpload(endpoint, formData, method = "POST") {

    // Mengembalikan hasil ke pemanggil fungsi.
    return await apiRequest(endpoint, {
        method: method,
        body: formData
    });

}


// =========================================================
// 8. FUNGSI KELUAR DARI AKUN
// =========================================================

/*
 * Mengakhiri sesi pengguna.
 *
 * Token dan informasi pengguna dihapus dari browser.
 * Selanjutnya pengguna diarahkan menuju halaman login.
 */
// Fungsi logout: keluar dari akun dan menghapus data login.
function logout() {

    // Memanggil removeToken(): menghapus token.
    removeToken();
    // Memanggil removeUser(): menghapus data user.
    removeUser();

    // Pindah atau muat ulang halaman.
    window.location.href = "login.html";

}


// =========================================================
// 9. FUNGSI PEMERIKSAAN AKSES HALAMAN
// =========================================================

/*
 * Memastikan pengguna sudah login.
 * Jika belum, pengguna diarahkan menuju login.
 */
// Fungsi requireLogin: memaksa ke halaman login jika belum login.
function requireLogin() {

    // Cek apakah pengguna sudah login.
    if (!isLoggedIn()) {

        // Menampilkan pesan ke pengguna.
        alert("Silakan login terlebih dahulu.");

        // Pindah atau muat ulang halaman.
        window.location.href = "login.html";

        // Mengembalikan hasil ke pemanggil fungsi.
        return false;

    }

    // Mengembalikan hasil ke pemanggil fungsi.
    return true;

}

/*
 * Memastikan pengguna memiliki role yang sesuai.
 *
 * Contoh:
 * requireRole("admin");
 * requireRole("adopter");
 *
 * Catatan:
 * Pemeriksaan ini membantu navigasi frontend.
 * Backend tetap harus menjadi pengaman utama endpoint.
 */
// Fungsi requireRole: membatasi halaman untuk role tertentu. Server tetap memeriksa ulang.
function requireRole(role) {

    // Jika requireLogin() tidak ada atau tidak terpenuhi.
    if (!requireLogin()) {
        // Mengembalikan hasil ke pemanggil fungsi.
        return false;
    }

    // Menyiapkan variabel rolePengguna.
    const rolePengguna = getUserRole();

    // Cek role pengguna.
    if (rolePengguna !== String(role).toLowerCase()) {

        // Menampilkan pesan ke pengguna.
        alert("Kamu tidak memiliki akses ke halaman ini.");

        // Pindah atau muat ulang halaman.
        window.location.href = "index.html";

        // Mengembalikan hasil ke pemanggil fungsi.
        return false;

    }

    // Mengembalikan hasil ke pemanggil fungsi.
    return true;

}


// =========================================================
// 10. FUNGSI BANTU FORMAT TEKS
// =========================================================

/*
 * Mengubah teks menjadi format HTML aman.
 * Fungsi ini dapat digunakan saat menampilkan data
 * dari database ke dalam elemen HTML.
 */
// Fungsi escapeHTML: mengubah karakter khusus agar input pengguna tidak dijalankan sebagai HTML (mencegah XSS).
function escapeHTML(value) {

    // Mengembalikan hasil ke pemanggil fungsi.
    return String(value ?? "").replace(/[&<>"']/g, function (karakter) {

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

/*
 * Mengubah nama file atau teks menjadi format URL yang aman.
 */
// Fungsi encodePath: mengamankan teks yang dimasukkan ke alamat URL.
function encodePath(value) {

    // Mengembalikan hasil ke pemanggil fungsi.
    return encodeURIComponent(String(value ?? ""));

}


// =========================================================
// 11. INFORMASI KONFIGURASI
// =========================================================

/*
 * Menampilkan informasi konfigurasi pada console browser.
 * Berguna ketika developer memeriksa aplikasi.
 */
console.info("PetCare Adopt frontend berhasil dimuat.");
console.info("Alamat REST API:", API_URL);


// =========================================================
// 12. IDENTITAS MAHASISWA (GANTI DENGAN DATA KAMU)
// =========================================================
// Menyiapkan variabel IDENTITAS.
const IDENTITAS = { nama: "AFFINDA OKTAMALIA", nim: "23670018" };

// Menampilkan nama dan NIM di bagian bawah setiap halaman.
// Menjalankan fungsi saat terjadi event "DOMContentLoaded".
document.addEventListener("DOMContentLoaded", function () {
    // Menyiapkan variabel info.
    const info = document.createElement("div");
    info.className = "identitas-mahasiswa";
    // Mengganti teks pada elemen.
    info.textContent = `Dikembangkan oleh ${IDENTITAS.nama} (NIM ${IDENTITAS.nim})`;
    document.body.appendChild(info);
});
