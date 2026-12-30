
/*
|--------------------------------------------------------------------------
| PETCARE ADOPT
| FILE: auth.js
|--------------------------------------------------------------------------
| Fungsi:
| 1. Menangani login pengguna.
| 2. Menangani registrasi akun adopter.
| 3. Memvalidasi data formulir.
| 4. Menyimpan token JWT dan informasi pengguna.
| 5. Mengarahkan pengguna berdasarkan role.
|
| Ketergantungan:
| File ini menggunakan fungsi dari config.js:
| - apiRequest()
| - setToken()
| - setUser()
| - getToken()
| - getUser()
| - removeToken()
| - removeUser()
| - escapeHTML()
|--------------------------------------------------------------------------
*/


/* =========================================================
   1. FUNGSI MENAMPILKAN PESAN
========================================================= */

// Menampilkan pesan keberhasilan atau kesalahan pada formulir.
// Fungsi tampilkanPesan: menampilkan pesan sukses atau gagal di layar.
function tampilkanPesan(elementId, pesan, tipe = "error") {

    // Menyiapkan variabel element.
    const element = document.getElementById(elementId);

    // Menghentikan fungsi jika elemen pesan tidak tersedia.
    // Jika element tidak ada atau tidak terpenuhi.
    if (!element) return;

    // Mengamankan teks agar tidak ditafsirkan sebagai HTML.
    // Menyiapkan variabel pesanAman.
    const pesanAman = typeof escapeHTML === "function"
        ? escapeHTML(String(pesan))
        : String(pesan);

    // Mengisi elemen dengan HTML baru.
    element.innerHTML = `
        <div class="message ${tipe}">
            ${pesanAman}
        </div>
    `;
}


/* =========================================================
   2. FUNGSI STATUS TOMBOL
========================================================= */

// Mencegah formulir dikirim berulang kali saat sedang diproses.
// Fungsi aturTombol: menonaktifkan tombol saat proses berjalan agar tidak diklik dua kali.
function aturTombol(form, sedangDiproses, teksAwal) {

    // Cari elemen HTML, simpan di tombol.
    const tombol = form.querySelector(
        'button[type="submit"]'
    );

    // Jika tombol tidak ada atau tidak terpenuhi.
    if (!tombol) return;

    // Mengaktifkan atau menonaktifkan elemen.
    tombol.disabled = sedangDiproses;

    // Mengganti teks pada elemen.
    tombol.textContent = sedangDiproses
        ? "Memproses..."
        : teksAwal;
}


/* =========================================================
   3. FUNGSI PENGALIHAN BERDASARKAN ROLE
========================================================= */

// Menentukan halaman tujuan setelah login berhasil.
// Fungsi alamatDashboardPengguna: menentukan halaman dashboard sesuai role.
function alamatDashboardPengguna(role) {

    // Menyiapkan variabel roleNormal.
    const roleNormal = String(role || "").toLowerCase();

    // Cek role pengguna.
    if (roleNormal === "admin" || roleNormal === "petugas") {
        // Mengembalikan hasil ke pemanggil fungsi.
        return "dashboard-admin.html";
    }

    // Cek role pengguna.
    if (roleNormal === "adopter") {
        // Mengembalikan hasil ke pemanggil fungsi.
        return "dashboard-adopter.html";
    }

    // Role yang tidak dikenal tidak boleh otomatis dianggap adopter.
    // Mengembalikan hasil ke pemanggil fungsi.
    return null;
}


/* =========================================================
   4. PROSES LOGIN
========================================================= */

// Mengambil formulir login.
// Ambil elemen HTML "form-login" ke variabel formLogin.
const formLogin = document.getElementById("form-login");

// Jika kondisi ini benar: formLogin
if (formLogin) {

    // Cari elemen HTML, simpan di tombolLogin.
    const tombolLogin = formLogin.querySelector(
        'button[type="submit"]'
    );

    // Menyiapkan variabel teksTombolLogin.
    const teksTombolLogin = tombolLogin
        ? tombolLogin.textContent
        : "Masuk Sekarang";

    // Menangani pengiriman formulir login.
    // Menjalankan fungsi saat terjadi event "submit".
    formLogin.addEventListener("submit", async function(event) {

        // Mencegah halaman dimuat ulang saat form dikirim.
        event.preventDefault();

        // Menghapus pesan sebelumnya.
        // Ambil elemen HTML "pesan-login" ke variabel pesanLogin.
        const pesanLogin = document.getElementById("pesan-login");

        // Jika kondisi ini benar: pesanLogin
        if (pesanLogin) {
            // Mengisi elemen dengan HTML baru.
            pesanLogin.innerHTML = "";
        }

        // Mengambil elemen input.
        // Ambil elemen HTML "username" ke variabel inputUsername.
        const inputUsername =
            document.getElementById("username");

        // Ambil elemen HTML "password" ke variabel inputPassword.
        const inputPassword =
            document.getElementById("password");

        // Jika inputUsername || !inputPassword tidak ada atau tidak terpenuhi.
        if (!inputUsername || !inputPassword) {

            // Memanggil tampilkanPesan(): menampilkan pesan sukses atau gagal di layar.
            tampilkanPesan(
                "pesan-login",
                "Kolom username atau password tidak ditemukan."
            );

            // Berhenti di sini.
            return;
        }

        // Mengambil nilai input.
        // Menyiapkan variabel username.
        const username = inputUsername.value.trim();
        // Menyiapkan variabel password.
        const password = inputPassword.value;

        // Memeriksa kelengkapan input.
        // Jika username || !password tidak ada atau tidak terpenuhi.
        if (!username || !password) {

            // Memanggil tampilkanPesan(): menampilkan pesan sukses atau gagal di layar.
            tampilkanPesan(
                "pesan-login",
                "Username dan password wajib diisi."
            );

            // Berhenti di sini.
            return;
        }

        // Menonaktifkan tombol selama proses login.
        // Memanggil aturTombol(): menonaktifkan tombol saat proses berjalan agar tidak diklik dua kali.
        aturTombol(
            formLogin,
            true,
            teksTombolLogin
        );

        // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
        try {

            // Mengirim username dan password ke REST API.
            // Menyiapkan variabel hasil.
            const hasil = await apiRequest("/auth/login", {
                method: "POST",

                body: JSON.stringify({
                    username: username,
                    password: password
                })
            });

            // Memastikan server mengembalikan token dan pengguna.
            // Cek apakah pengguna sudah login.
            if (!hasil || !hasil.token || !hasil.user) {

                // Membuat error agar ditangani oleh blok catch.
                throw new Error(
                    "Respons login dari server tidak lengkap."
                );
            }

            // Menentukan halaman berdasarkan role akun.
            // Menyiapkan variabel halamanTujuan.
            const halamanTujuan =
                alamatDashboardPengguna(hasil.user.role);

            // Menghentikan proses jika role tidak dikenali.
            // Jika halamanTujuan tidak ada atau tidak terpenuhi.
            if (!halamanTujuan) {

                // Membuat error agar ditangani oleh blok catch.
                throw new Error(
                    "Role akun tidak dikenali. Hubungi administrator."
                );
            }

            // Menyimpan token JWT ke penyimpanan lokal.
            // Memanggil setToken(): menyimpan token setelah login.
            setToken(hasil.token);

            // Menyimpan informasi pengguna yang login.
            // Memanggil setUser(): menyimpan data user yang login.
            setUser(hasil.user);

            // Menampilkan pesan keberhasilan.
            // Memanggil tampilkanPesan(): menampilkan pesan sukses atau gagal di layar.
            tampilkanPesan(
                "pesan-login",
                "Login berhasil! Mengalihkan ke halaman akun...",
                "success"
            );

            // Mengunci formulir setelah login berhasil.
            // Memanggil aturTombol(): menonaktifkan tombol saat proses berjalan agar tidak diklik dua kali.
            aturTombol(
                formLogin,
                true,
                teksTombolLogin
            );

            // Mengalihkan pengguna ke dashboard sesuai role.
            // Pindah atau muat ulang halaman.
            window.setTimeout(function() {

                // Pindah atau muat ulang halaman.
                window.location.replace(halamanTujuan);

            }, 800);

        } catch (error) {

            // Mencatat ke console browser untuk pemeriksaan.
            console.error("Login gagal:", error);

            // Menampilkan pesan kesalahan dari server.
            // Memanggil tampilkanPesan(): menampilkan pesan sukses atau gagal di layar.
            tampilkanPesan(
                "pesan-login",
                error.message || "Login gagal. Silakan coba kembali.",
                "error"
            );

            // Mengaktifkan kembali tombol login.
            // Memanggil aturTombol(): menonaktifkan tombol saat proses berjalan agar tidak diklik dua kali.
            aturTombol(
                formLogin,
                false,
                teksTombolLogin
            );
        }
    });
}


/* =========================================================
   5. PROSES REGISTRASI
========================================================= */

// Mengambil formulir registrasi.
// Ambil elemen HTML "form-register" ke variabel formRegister.
const formRegister = document.getElementById("form-register");

// Jika kondisi ini benar: formRegister
if (formRegister) {

    // Cari elemen HTML, simpan di tombolRegister.
    const tombolRegister = formRegister.querySelector(
        'button[type="submit"]'
    );

    // Menyiapkan variabel teksTombolRegister.
    const teksTombolRegister = tombolRegister
        ? tombolRegister.textContent
        : "Daftar";

    // Menangani pengiriman formulir registrasi.
    // Menjalankan fungsi saat terjadi event "submit".
    formRegister.addEventListener("submit", async function(event) {

        // Mencegah halaman dimuat ulang saat form dikirim.
        event.preventDefault();

        // Menghapus pesan sebelumnya.
        // Ambil elemen HTML "pesan-register" ke variabel pesanRegister.
        const pesanRegister =
            document.getElementById("pesan-register");

        // Jika kondisi ini benar: pesanRegister
        if (pesanRegister) {
            // Mengisi elemen dengan HTML baru.
            pesanRegister.innerHTML = "";
        }

        // Mengambil seluruh elemen input registrasi.
        // Ambil elemen HTML "nama" ke variabel inputNama.
        const inputNama =
            document.getElementById("nama");

        // Ambil elemen HTML "username" ke variabel inputUsername.
        const inputUsername =
            document.getElementById("username");

        // Ambil elemen HTML "email" ke variabel inputEmail.
        const inputEmail =
            document.getElementById("email");

        // Ambil elemen HTML "password" ke variabel inputPassword.
        const inputPassword =
            document.getElementById("password");

        // Memastikan seluruh elemen formulir tersedia.
        // Jika inputNama || !inputUsername || !inputEmail || !in tidak ada atau tidak terpenuhi.
        if (
            !inputNama ||
            !inputUsername ||
            !inputEmail ||
            !inputPassword
        ) {

            // Memanggil tampilkanPesan(): menampilkan pesan sukses atau gagal di layar.
            tampilkanPesan(
                "pesan-register",
                "Formulir registrasi tidak lengkap."
            );

            // Berhenti di sini.
            return;
        }

        // Mengambil nilai dari formulir.
        // Menyiapkan variabel nama.
        const nama = inputNama.value.trim();
        // Menyiapkan variabel username.
        const username = inputUsername.value.trim();
        // Menyiapkan variabel email.
        const email = inputEmail.value.trim();
        // Menyiapkan variabel password.
        const password = inputPassword.value;

        /* -----------------------------------------------
           A. VALIDASI NAMA
        ------------------------------------------------ */

        // Jika nama || nama.length < 2 tidak ada atau tidak terpenuhi.
        if (!nama || nama.length < 2) {

            // Memanggil tampilkanPesan(): menampilkan pesan sukses atau gagal di layar.
            tampilkanPesan(
                "pesan-register",
                "Nama lengkap minimal 2 karakter."
            );

            inputNama.focus();
            // Berhenti di sini.
            return;
        }

        /* -----------------------------------------------
           B. VALIDASI USERNAME
        ------------------------------------------------ */

        // Jika kondisi ini benar: username.length < 3
        if (username.length < 3) {

            // Memanggil tampilkanPesan(): menampilkan pesan sukses atau gagal di layar.
            tampilkanPesan(
                "pesan-register",
                "Username minimal 3 karakter."
            );

            inputUsername.focus();
            // Berhenti di sini.
            return;
        }

        // Backend proyek menggunakan username alfanumerik.
        // Artinya hanya huruf dan angka tanpa spasi atau simbol.
        // Menyiapkan variabel polaUsername.
        const polaUsername = /^[a-zA-Z0-9]+$/;

        // Jika polaUsername.test(username) tidak ada atau tidak terpenuhi.
        if (!polaUsername.test(username)) {

            // Memanggil tampilkanPesan(): menampilkan pesan sukses atau gagal di layar.
            tampilkanPesan(
                "pesan-register",
                "Username hanya boleh menggunakan huruf dan angka."
            );

            inputUsername.focus();
            // Berhenti di sini.
            return;
        }

        /* -----------------------------------------------
           C. VALIDASI EMAIL
        ------------------------------------------------ */

        // Menyiapkan variabel polaEmail.
        const polaEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        // Jika polaEmail.test(email) tidak ada atau tidak terpenuhi.
        if (!polaEmail.test(email)) {

            // Memanggil tampilkanPesan(): menampilkan pesan sukses atau gagal di layar.
            tampilkanPesan(
                "pesan-register",
                "Format alamat email tidak valid."
            );

            inputEmail.focus();
            // Berhenti di sini.
            return;
        }

        /* -----------------------------------------------
           D. VALIDASI PASSWORD
        ------------------------------------------------ */

        // Jika kondisi ini benar: password.length < 8
        if (password.length < 8) {

            // Memanggil tampilkanPesan(): menampilkan pesan sukses atau gagal di layar.
            tampilkanPesan(
                "pesan-register",
                "Password minimal 8 karakter."
            );

            inputPassword.focus();
            // Berhenti di sini.
            return;
        }

        // Menonaktifkan tombol saat registrasi berlangsung.
        // Memanggil aturTombol(): menonaktifkan tombol saat proses berjalan agar tidak diklik dua kali.
        aturTombol(
            formRegister,
            true,
            teksTombolRegister
        );

        // Coba jalankan. Jika gagal, pindah ke blok catch agar halaman tidak rusak.
        try {

            // Mengirim data registrasi ke REST API.
            // Menyiapkan variabel hasil.
            const hasil = await apiRequest("/auth/register", {
                method: "POST",

                body: JSON.stringify({
                    nama: nama,
                    username: username,
                    email: email,
                    password: password
                })
            });

            // Menampilkan pesan bahwa akun berhasil dibuat.
            // Memanggil tampilkanPesan(): menampilkan pesan sukses atau gagal di layar.
            tampilkanPesan(
                "pesan-register",
                hasil.message ||
                "Registrasi berhasil. Silakan login menggunakan akun baru.",
                "success"
            );

            // Mengosongkan formulir setelah registrasi berhasil.
            formRegister.reset();

            // Mengunci tombol agar tidak dikirim ulang.
            // Memanggil aturTombol(): menonaktifkan tombol saat proses berjalan agar tidak diklik dua kali.
            aturTombol(
                formRegister,
                true,
                teksTombolRegister
            );

            // Mengarahkan pengguna ke halaman login.
            // Pindah atau muat ulang halaman.
            window.setTimeout(function() {

                // Pindah atau muat ulang halaman.
                window.location.replace("login.html");

            }, 1200);

        } catch (error) {

            // Mencatat ke console browser untuk pemeriksaan.
            console.error("Registrasi gagal:", error);

            // Menampilkan kesalahan dari backend.
            // Memanggil tampilkanPesan(): menampilkan pesan sukses atau gagal di layar.
            tampilkanPesan(
                "pesan-register",
                error.message ||
                "Registrasi gagal. Silakan coba kembali."
            );

            // Mengaktifkan kembali tombol registrasi.
            // Memanggil aturTombol(): menonaktifkan tombol saat proses berjalan agar tidak diklik dua kali.
            aturTombol(
                formRegister,
                false,
                teksTombolRegister
            );
        }
    });
}
