# KBIHU Aisyiyah — Sistem Informasi Pelatihan Manasik Haji

Website untuk KBIHU Aisyiyah (Kelompok Bimbingan Ibadah Haji dan Umrah) yang membantu calon jemaah
melihat jadwal & materi manasik haji, mendaftar ke jadwal pelatihan, dan membantu admin mengelola data.

**🌐 Demo langsung:** https://muhammadtsaqifulmumtaz25103-cmd.github.io/Project-KBIH/

> Demo berjalan **tanpa server**: bila backend tidak aktif, website otomatis memakai data contoh
> yang tersimpan di browser (`localStorage`). Lihat [Mode data](#mode-data).

---

## Akun demo

| Peran | Email | Password |
|---|---|---|
| Admin | `admin@balaihaji.go.id` | `Admin123!` |
| Anggota | `anggota@balaihaji.go.id` | `Anggota123!` |

Akun yang sama tersedia di mode lokal (browser) maupun di backend (setelah `npm run prisma:seed`).

---

## Fitur

**Pengunjung (tanpa login)**
- Beranda, profil KBIHU (sejarah, visi-misi, kontak) dan **galeri foto** kegiatan
- Daftar **jadwal pelatihan** lengkap dengan sisa kuota
- Katalog **materi kegiatan** dengan filter kategori (Teori / Praktik / Ceramah)
- **Halaman detail kegiatan**: penjelasan lengkap, tujuan pembelajaran, pokok materi, info pelaksanaan
  (durasi, pemateri, tempat, perlengkapan), jadwal yang memuat kegiatan tersebut + tombol daftar,
  dan rekomendasi kegiatan sejenis
- Daftar **benefit** program
- **Pendaftaran keanggotaan** — formulir tervalidasi (Nomor Porsi 10 digit, email, nomor HP)
  yang dikirim ke WhatsApp admin

**Anggota (login)**
- Mendaftar ke jadwal pelatihan (cek kuota penuh, jadwal yang sudah lewat, dan pendaftaran ganda)
- Halaman **Akun Saya**: data diri, status keanggotaan, riwayat pendaftaran jadwal

**Admin (login sebagai admin → menu *Admin*)**
- **Kegiatan:** tambah, ubah, hapus materi
- **Jadwal:** tambah, ubah, hapus jadwal (validasi tanggal; kuota tidak boleh di bawah jumlah peserta;
  jadwal yang sudah punya peserta tidak bisa dihapus)
- **Anggota:** lihat semua anggota dan ubah status (Menunggu Verifikasi / Aktif / Ditolak / Nonaktif)
- **Galeri:** tambah foto lewat URL dan hapus foto

---

## Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend | HTML5, CSS3, JavaScript (tanpa framework), responsif (mobile-friendly) |
| Backend | NestJS 10, TypeScript, Prisma ORM, PostgreSQL |
| Keamanan | JWT (access + refresh token), bcrypt untuk password, role guard (ADMIN / ANGGOTA), validasi DTO |
| Dokumentasi API | Swagger (`/api/docs`) |
| Testing | Jest (unit test service backend) |
| Hosting | GitHub Pages (frontend) |

---

## Struktur folder

```
Project-KBIH/
├── index.html, tentang.html, jadwal.html, kegiatan.html,
│   benefit.html, daftar.html, login.html, akun.html, admin.html,
│   kegiatan-detail.html                                       ← halaman website
├── style.css                     ← seluruh tampilan
├── frontend-html/assets/
│   ├── js/config.js              ← pengaturan mode data & alamat API
│   ├── js/data.js                ← lapisan data (localStorage atau API)
│   ├── js/ui.js                  ← navbar, alert, helper tampilan
│   └── img/                      ← gambar galeri contoh
└── backend/                      ← REST API NestJS
    ├── prisma/schema.prisma      ← skema database
    ├── prisma/seed.ts            ← data awal (role, akun demo, profil, galeri)
    └── src/                      ← modul: auth, anggota, jadwal, kegiatan,
                                     pendaftaran, pembayaran, benefit, profil
```

---

## Cara menjalankan

### 1. Frontend saja (paling cepat)

Buka `index.html` langsung di browser, atau jalankan server statis:

```bash
python3 -m http.server 5500
# buka http://localhost:5500
```

### 2. Frontend + backend (database sungguhan)

Prasyarat: Node.js 18+, PostgreSQL.

```bash
cd backend
cp .env.example .env          # isi DATABASE_URL dan JWT secret
npm install
npx prisma migrate dev        # buat tabel
npm run prisma:seed           # isi data awal & akun demo
npm run start:dev             # API di http://localhost:4000/api/v1
```

Lalu buka frontend seperti langkah 1. Website otomatis mendeteksi backend yang aktif.
Dokumentasi API interaktif: http://localhost:4000/api/docs

---

## Mode data

Diatur di `frontend-html/assets/js/config.js`:

| `MODE` | Perilaku |
|---|---|
| `"auto"` (default) | Coba hubungi backend; bila tidak merespons dalam 1,5 detik, pakai data lokal |
| `"local"` | Selalu pakai data di `localStorage` browser (tanpa server) |
| `"api"` | Selalu pakai backend |

Semua halaman memanggil fungsi yang sama dari `data.js` (`getJadwalList()`, `daftarKeJadwal()`, dll.),
sehingga halaman tidak perlu tahu data berasal dari mana.

Untuk mengulang data contoh di mode lokal: buka DevTools → Application → Local Storage → hapus kunci `haji_*`.

---

## Endpoint API utama

Prefix: `/api/v1` · 🔒 = butuh login (JWT) · 👑 = khusus admin

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/auth/register` | Registrasi anggota |
| POST | `/auth/login` | Login, mendapat JWT |
| GET | `/anggota/me` 🔒 | Profil anggota yang login |
| GET | `/anggota` 👑 | Daftar semua anggota |
| PATCH | `/anggota/:id/status` 👑 | Ubah status keanggotaan |
| GET | `/jadwal` · `/jadwal/:id` | Daftar / detail jadwal |
| POST · PATCH · DELETE | `/jadwal` · `/jadwal/:id` 👑 | Kelola jadwal |
| GET | `/kegiatan` · `/kegiatan/kategori` | Daftar kegiatan & kategori |
| POST · PATCH · DELETE | `/kegiatan` · `/kegiatan/:id` 👑 | Kelola kegiatan |
| POST | `/pendaftaran` 🔒 | Daftar ke jadwal (cek kuota & status aktif) |
| GET | `/pendaftaran/saya` 🔒 | Riwayat pendaftaran sendiri |
| GET | `/benefit` | Daftar benefit |
| GET | `/profil-balai` | Profil + galeri |
| POST | `/profil-balai/:id/galeri` 👑 | Tambah foto galeri |
| DELETE | `/profil-balai/galeri/:galeriId` 👑 | Hapus foto galeri |
| POST | `/pembayaran/callback` | Callback payment gateway |

---

## Testing

```bash
cd backend
npm test
```

19 unit test meliputi:
- **AuthService** — tolak email/NIK ganda, password disimpan sebagai hash bcrypt, login gagal/berhasil, isi token JWT
- **JadwalService** — validasi tanggal, kuota penuh, kuota tidak boleh di bawah peserta, larangan hapus jadwal berpeserta
- **PendaftaranService** — anggota harus aktif, tolak pendaftaran ganda, pembuatan tagihan, penambahan kuota setelah bayar

---

## Catatan

- File `.env` **tidak** disimpan di repository; gunakan `backend/.env.example` sebagai template.
- Alamat pada data contoh masih **alamat contoh** — ubah di `frontend-html/assets/js/data.js`
  (fungsi `seedIfEmpty`) dan `backend/prisma/seed.ts`.
- Foto galeri bawaan adalah ilustrasi; admin dapat menambah foto asli lewat Panel Admin → Galeri.
- Gambar beranda masih **ilustrasi sementara** di `frontend-html/assets/img/landing/`
  (`hero`, `keunggulan-1/2`, `fasilitas`, `langkah-1..4`). Ganti dengan foto asli bernama sama
  (mis. `hero.jpg`), lalu sesuaikan ekstensi di `index.html`.
