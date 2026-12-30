
/* =========================================================
   PETCARE ADOPT
   FILE: beranda.js

   Fungsi:
   1. Mengatur navigasi sesuai status login.
   2. Mengarahkan pengguna sesuai role.
   3. Menangani proses logout.
   4. Mengatur menu navigasi pada perangkat HP.
   5. Mengatur galeri jenis hewan pada halaman beranda.

   CATATAN:
   Galeri menggunakan gambar lokal dari folder img/.
   Galeri Dog CEO tidak digunakan karena index.html sudah
   memiliki galeri enam jenis hewan.
========================================================= */


/* =========================================================
   1. NAVIGASI PENGGUNA
========================================================= */

// Mengatur menu berdasarkan status login dan role pengguna.
// Fungsi aturNavigasiBeranda: mengatur menu beranda sesuai status login.
function aturNavigasiBeranda() {

    // Menyiapkan variabel pengguna.
    const pengguna = getUser();
    // Menyiapkan variabel token.
    const token = getToken();

    // Memastikan pengguna memiliki token dan data akun.
    // Menyiapkan variabel sudahLogin.
    const sudahLogin = Boolean(token && pengguna);

    // Ambil elemen HTML "nav-login" ke variabel tombolLogin.
    const tombolLogin =
        document.getElementById("nav-login");

    // Ambil elemen HTML "nav-register" ke variabel tombolDaftar.
    const tombolDaftar =
        document.getElementById("nav-register");

    // Ambil elemen HTML "nav-logout" ke variabel tombolLogout.
    const tombolLogout =
        document.getElementById("nav-logout");

    // Ambil elemen HTML "navigasi-pengguna" ke variabel navigasiPengguna.
    const navigasiPengguna =
        document.getElementById("navigasi-pengguna");

    // Mengatur tombol login, daftar, dan logout.
    // Jika kondisi ini benar: tombolLogin
    if (tombolLogin) {
        tombolLogin.hidden = sudahLogin;
    }

    // Jika kondisi ini benar: tombolDaftar
    if (tombolDaftar) {
        tombolDaftar.hidden = sudahLogin;
    }

    // Jika kondisi ini benar: tombolLogout
    if (tombolLogout) {
        tombolLogout.hidden = !sudahLogin;
    }

    // Mengosongkan menu pengguna jika belum login.
    // Jika sudahLogin tidak ada atau tidak terpenuhi.
    if (!sudahLogin) {

        // Jika kondisi ini benar: navigasiPengguna
        if (navigasiPengguna) {
            // Mengisi elemen dengan HTML baru.
            navigasiPengguna.innerHTML = "";
        }

        // Berhenti di sini.
        return;
    }

    // Menentukan dashboard berdasarkan role akun.
    // Menyiapkan variabel alamatDashboard.
    let alamatDashboard = "";
    // Menyiapkan variabel namaDashboard.
    let namaDashboard = "";

    // Menyiapkan variabel role.
    const role = String(pengguna.role || "").toLowerCase();

    // Cek role pengguna.
    if (role === "admin" || role === "petugas") {

        alamatDashboard = "dashboard-admin.html";
        namaDashboard = "Dashboard Pengelola";

    } else if (role === "adopter") {

        alamatDashboard = "dashboard-adopter.html";
        namaDashboard = "Dashboard Saya";

    }

    // Menampilkan tautan dashboard jika role dikenali.
    // Jika kondisi ini benar: navigasiPengguna
    if (navigasiPengguna) {

        // Jika kondisi ini benar: alamatDashboard
        if (alamatDashboard) {

            // Mengisi elemen dengan HTML baru.
            navigasiPengguna.innerHTML = `
                <a href="${alamatDashboard}">
                    ${namaDashboard}
                </a>
            `;

        } else {

            // Mengisi elemen dengan HTML baru.
            navigasiPengguna.innerHTML = "";

        }
    }
}


/* =========================================================
   2. LOGOUT PENGGUNA
========================================================= */

// Mengatur proses keluar dari akun.
// Fungsi aturLogoutBeranda: mengatur tombol keluar di beranda.
function aturLogoutBeranda() {

    // Ambil elemen HTML "nav-logout" ke variabel tombol.
    const tombol =
        document.getElementById("nav-logout");

    // Jika tombol tidak ada atau tidak terpenuhi.
    if (!tombol) {
        // Berhenti di sini.
        return;
    }

    // Menjalankan fungsi saat terjadi event "click".
    tombol.addEventListener("click", async function() {

        // Meminta konfirmasi sebelum mengakhiri sesi.
        // Meminta konfirmasi pengguna.
        const yakin = confirm(
            "Apakah kamu yakin ingin keluar dari akun?"
        );

        // Jika yakin tidak ada atau tidak terpenuhi.
        if (!yakin) {
            // Berhenti di sini.
            return;
        }

        // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
        try {

            // Menggunakan fungsi logout dari config.js.
            // Memanggil logout(): keluar dari akun dan menghapus data login.
            await logout();

        } catch (error) {

            // Mencatat ke console browser untuk pemeriksaan.
            console.error("Proses logout gagal:", error);

            // Membersihkan sesi lokal jika server tidak merespons.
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

            // Mengarahkan kembali ke halaman beranda.
            // Pindah atau muat ulang halaman.
            window.location.replace("index.html");

        }
    });
}


/* =========================================================
   3. MENU NAVIGASI MOBILE
========================================================= */

// Mengatur tombol menu pada perangkat berukuran kecil.
// Fungsi aturMenuMobile: membuka dan menutup menu di layar ponsel.
function aturMenuMobile() {

    // Ambil elemen HTML "tombol-menu" ke variabel tombol.
    const tombol =
        document.getElementById("tombol-menu");

    // Ambil elemen HTML "menu-navigasi" ke variabel navigasi.
    const navigasi =
        document.getElementById("menu-navigasi");

    // Jika tombol || !navigasi tidak ada atau tidak terpenuhi.
    if (!tombol || !navigasi) {
        // Berhenti di sini.
        return;
    }

    // Membuka atau menutup menu ketika tombol ditekan.
    // Menjalankan fungsi saat terjadi event "click".
    tombol.addEventListener("click", function() {

        // Menyiapkan variabel terbuka.
        const terbuka =
            navigasi.classList.toggle("menu-terbuka");

        tombol.setAttribute(
            "aria-expanded",
            String(terbuka)
        );

    });

    // Menutup menu setelah pengguna memilih tautan.
    // Menjalankan fungsi saat terjadi event "click".
    navigasi.querySelectorAll("a").forEach(link => {

        // Menjalankan fungsi saat terjadi event "click".
        link.addEventListener("click", function() {

            // Mengubah class CSS elemen.
            navigasi.classList.remove("menu-terbuka");

            tombol.setAttribute(
                "aria-expanded",
                "false"
            );

        });

    });

    // Menutup menu jika pengguna menekan tombol Escape.
    // Menjalankan fungsi saat terjadi event "keydown".
    document.addEventListener("keydown", function(event) {

        // Jika kondisi ini benar: event.key === "Escape"
        if (event.key === "Escape") {

            // Mengubah class CSS elemen.
            navigasi.classList.remove("menu-terbuka");

            tombol.setAttribute(
                "aria-expanded",
                "false"
            );

        }

    });
}


/* =========================================================
   4. GALERI JENIS HEWAN
========================================================= */

// Galeri menggunakan gambar lokal yang sudah dipanggil
// langsung melalui elemen img di index.html.
// Fungsi aturGaleriHewan: mengatur galeri foto hewan di beranda.
function aturGaleriHewan() {

    // Ambil elemen HTML "galeri-dog-ceo" ke variabel galeri.
    const galeri =
        document.getElementById("galeri-dog-ceo");

    // Jika galeri tidak ada atau tidak terpenuhi.
    if (!galeri) {
        // Berhenti di sini.
        return;
    }

    // Memberikan penanganan jika gambar lokal tidak ditemukan.
    // Cari elemen HTML, simpan di gambarGaleri.
    const gambarGaleri =
        galeri.querySelectorAll("img");

    // Menjalankan fungsi saat terjadi event "error".
    gambarGaleri.forEach(gambar => {

        // Menjalankan fungsi saat terjadi event "error".
        gambar.addEventListener("error", function() {

            // Menampilkan tampilan pengganti jika gambar gagal.
            // Menampilkan atau menyembunyikan elemen.
            gambar.style.display = "none";

            // Menyiapkan variabel kartu.
            const kartu = gambar.closest(".galeri-card");

            // Jika kondisi ini benar: kartu && !kartu.querySelector(".galeri-placeholder")
            if (kartu && !kartu.querySelector(".galeri-placeholder")) {

                // Menyiapkan variabel pengganti.
                const pengganti = document.createElement("div");

                pengganti.className = "galeri-placeholder";

                // Mengganti teks pada elemen.
                pengganti.textContent = "🐾";

                gambar.parentNode.insertBefore(
                    pengganti,
                    gambar.nextSibling
                );

            }

        });

    });
}


/* =========================================================
   5. MENJALANKAN SELURUH FUNGSI BERANDA
========================================================= */

// Menjalankan fungsi setelah struktur HTML selesai dimuat.
// Menjalankan fungsi saat terjadi event "DOMContentLoaded".
document.addEventListener("DOMContentLoaded", function() {

    // Mengatur navigasi berdasarkan akun.
    // Memanggil aturNavigasiBeranda(): mengatur menu beranda sesuai status login.
    aturNavigasiBeranda();

    // Mengaktifkan tombol logout.
    // Memanggil aturLogoutBeranda(): mengatur tombol keluar di beranda.
    aturLogoutBeranda();

    // Mengaktifkan menu navigasi mobile.
    // Memanggil aturMenuMobile(): membuka dan menutup menu di layar ponsel.
    aturMenuMobile();

    // Mengatur gambar galeri lokal.
    // Memanggil aturGaleriHewan(): mengatur galeri foto hewan di beranda.
    aturGaleriHewan();

});
