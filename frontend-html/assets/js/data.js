/* =========================================================
   data.js — Lapisan data terpadu.
   Semua fungsi di sini bisa dipanggil dengan cara yang SAMA
   dari halaman HTML manapun, tidak peduli CONFIG.MODE = 'local'
   atau 'api'. Percabangan mode-nya disembunyikan di sini saja.
   ========================================================= */

const DB_KEYS = {
  ANGGOTA: "haji_anggota",
  JADWAL: "haji_jadwal",
  KEGIATAN: "haji_kegiatan",
  BENEFIT: "haji_benefit",
  PROFIL: "haji_profil",
  PENDAFTARAN: "haji_pendaftaran",
  GALERI: "haji_galeri",
  SESSION: "haji_session",   // { id, nama, email } - dipakai di kedua mode
  TOKEN: "haji_token",       // hanya dipakai saat MODE = 'api'
};

/* ---------- Helper localStorage ---------- */
function dbGet(key, fallback) {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try { return JSON.parse(raw); } catch (e) { return fallback; }
}
function dbSet(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function uid(prefix = "id") { return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`; }

/* ---------- Deteksi mode aktif (hybrid) ----------
   CONFIG.MODE = 'auto' -> coba hubungi backend; kalau tidak merespons
   dalam beberapa detik, otomatis pakai data lokal (localStorage).
   Hasil deteksi disimpan di sessionStorage agar konsisten per sesi. */
const MODE_KEY = "haji_mode_aktif";
let _modeAktif = null;

async function modeAktif() {
  if (_modeAktif) return _modeAktif;
  if (CONFIG.MODE !== "auto") return (_modeAktif = CONFIG.MODE);

  const cached = sessionStorage.getItem(MODE_KEY);
  if (cached) return (_modeAktif = cached);

  let hasil = "local";
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), CONFIG.API_TIMEOUT_MS || 1500);
    const res = await fetch(`${CONFIG.API_BASE_URL}/benefit`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (res.ok) hasil = "api";
  } catch (e) {
    hasil = "local"; // backend mati / tidak bisa dijangkau
  }
  sessionStorage.setItem(MODE_KEY, hasil);
  return (_modeAktif = hasil);
}
async function isApi() { return (await modeAktif()) === "api"; }

/* ---------- Helper panggil API backend (dipakai saat MODE = 'api') ---------- */
async function apiFetch(path, options = {}) {
  const token = localStorage.getItem(DB_KEYS.TOKEN);
  const res = await fetch(`${CONFIG.API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const pesan = Array.isArray(body.message) ? body.message.join(", ") : body.message;
    throw new Error(pesan || "Terjadi kesalahan saat menghubungi server.");
  }
  return body;
}

/* ---------- Helper konversi status enum backend -> teks Indonesia ---------- */
function mapStatusKeanggotaan(s) {
  const map = {
    MENUNGGU_VERIFIKASI: "Menunggu Verifikasi",
    AKTIF: "Aktif",
    DITOLAK: "Ditolak",
    NONAKTIF: "Nonaktif",
  };
  return map[s] || s;
}
function mapStatusPendaftaran(s) {
  const map = {
    PENDING: "Menunggu",
    MENUNGGU_PEMBAYARAN: "Menunggu Pembayaran",
    TERKONFIRMASI: "Terkonfirmasi",
    DIBATALKAN: "Dibatalkan",
  };
  return map[s] || s;
}

/* ---------- Adapter: samakan bentuk data dari API dengan bentuk data lokal,
   supaya semua kode render di halaman HTML tidak perlu berubah ---------- */
function adaptKegiatanFromApi(k) {
  return { id: k.id, nama: k.namaKegiatan, kategori: k.jenis, kategoriId: k.kategoriId, deskripsi: k.deskripsi };
}
function adaptJadwalFromApi(j) {
  return {
    id: j.id,
    tanggalMulai: j.tanggalMulai,
    tanggalSelesai: j.tanggalSelesai,
    lokasi: j.lokasi,
    kuota: j.kuota,
    kuotaTerisi: j.kuotaTerisi,
    kegiatanIds: (j.kegiatan || []).map((k) => k.id),
    status: j.status,
  };
}
function adaptBenefitFromApi(b) {
  return { id: b.id, judul: b.judulBenefit, deskripsi: b.deskripsi };
}
function adaptProfilFromApi(p) {
  return {
    id: p.id,
    namaBalai: p.namaBalai,
    sejarah: p.sejarah,
    visi: p.visiMisi,
    misi: [],
    alamat: p.alamat,
    kontak: p.kontak,
    jamLayanan: "",
    galeri: p.galeri || [],
  };
}
function adaptAnggotaFromApi(a) {
  return {
    id: a.id,
    nik: a.nik,
    namaLengkap: a.namaLengkap,
    email: a.email,
    noHp: a.noHp,
    status: mapStatusKeanggotaan(a.statusKeanggotaan),
    role: a.role ? a.role.nama : "ANGGOTA",
    tanggalDaftar: a.createdAt,
  };
}

/* =========================================================
   SEED DATA (hanya dipakai di MODE = 'local')
   ========================================================= */
// Detail tambahan tiap kegiatan (ditampilkan di kegiatan-detail.html)
const DETAIL_KEGIATAN = {
  "Teori Manasik Haji": {
    "deskripsiLengkap": "Sesi kelas yang membahas seluruh rangkaian ibadah haji secara runtut, mulai dari niat ihram di miqat hingga tawaf wada'. Jemaah diajak memahami perbedaan rukun, wajib, dan sunnah haji agar dapat beribadah dengan tenang dan sesuai tuntunan.",
    "tujuan": [
      "Memahami rukun, wajib, dan sunnah haji",
      "Mengetahui urutan ibadah haji dari awal hingga akhir",
      "Mengenali hal-hal yang membatalkan dan mewajibkan dam"
    ],
    "materi": [
      "Pengertian dan dasar hukum haji",
      "Jenis haji: tamattu', ifrad, qiran",
      "Rukun & wajib haji",
      "Larangan ihram dan dam"
    ],
    "durasi": "2 × 90 menit",
    "pemateri": "Ustadz pembimbing bersertifikat Kemenag",
    "tempat": "Ruang kelas manasik",
    "perlengkapan": [
      "Buku manasik",
      "Alat tulis"
    ]
  },
  "Praktik Tawaf & Sa'i": {
    "deskripsiLengkap": "Peserta mempraktikkan langsung tawaf tujuh putaran mengelilingi miniatur Ka'bah dan sa'i tujuh kali antara replika bukit Shafa dan Marwah, dipandu pembimbing yang mengoreksi posisi, arah, dan bacaan doa.",
    "tujuan": [
      "Mampu melakukan tawaf dengan arah dan hitungan yang benar",
      "Mampu melaksanakan sa'i dari Shafa ke Marwah",
      "Hafal doa-doa pokok saat tawaf dan sa'i"
    ],
    "materi": [
      "Posisi memulai tawaf (Hajar Aswad)",
      "Idhtiba' dan raml",
      "Sa'i: urutan & hitungan",
      "Doa-doa tawaf dan sa'i"
    ],
    "durasi": "3 jam",
    "pemateri": "Tim pembimbing praktik",
    "tempat": "Miniatur Ka'bah & area sa'i",
    "perlengkapan": [
      "Pakaian ihram / mukena putih",
      "Sandal",
      "Botol minum"
    ]
  },
  "Praktik Lempar Jumrah": {
    "deskripsiLengkap": "Simulasi lempar jumrah Ula, Wustha, dan Aqabah lengkap dengan penjelasan waktu afdhal, jumlah kerikil, dan tata tertib keselamatan di area jamarat.",
    "tujuan": [
      "Memahami waktu dan urutan lempar jumrah",
      "Mampu melempar dengan benar dan aman",
      "Mengetahui ketentuan nafar awal dan nafar tsani"
    ],
    "materi": [
      "Mengumpulkan kerikil di Muzdalifah",
      "Urutan jumrah Ula–Wustha–Aqabah",
      "Keselamatan di area jamarat"
    ],
    "durasi": "2 jam",
    "pemateri": "Tim pembimbing praktik",
    "tempat": "Area simulasi jamarat",
    "perlengkapan": [
      "Pakaian olahraga",
      "Topi",
      "Botol minum"
    ]
  },
  "Ceramah Kesehatan Jemaah": {
    "deskripsiLengkap": "Tenaga medis memberikan materi menjaga stamina, pola makan, dan pencegahan heatstroke, serta pengelolaan obat bagi jemaah lansia dan dengan penyakit bawaan.",
    "tujuan": [
      "Mengenali risiko kesehatan selama ibadah haji",
      "Mampu menjaga hidrasi dan stamina",
      "Mengetahui pertolongan pertama heatstroke"
    ],
    "materi": [
      "Persiapan fisik",
      "Pola makan & hidrasi",
      "Heatstroke",
      "Obat pribadi & kartu kesehatan"
    ],
    "durasi": "90 menit",
    "pemateri": "dr. Rina Kusumawati (Puskesmas Haji)",
    "tempat": "Aula",
    "perlengkapan": [
      "Kartu kesehatan jemaah",
      "Daftar obat rutin"
    ]
  },
  "Simulasi Keberangkatan": {
    "deskripsiLengkap": "Gladi resik seluruh alur keberangkatan: pemeriksaan dokumen di asrama haji, penimbangan bagasi, boarding, hingga proses imigrasi saat tiba di Jeddah atau Madinah.",
    "tujuan": [
      "Memahami alur embarkasi hingga kedatangan",
      "Menyiapkan dokumen dan bagasi sesuai ketentuan",
      "Mengurangi kebingungan saat di bandara"
    ],
    "materi": [
      "Dokumen wajib: paspor, visa, gelang identitas",
      "Aturan bagasi & barang terlarang",
      "Alur imigrasi di Arab Saudi"
    ],
    "durasi": "Setengah hari",
    "pemateri": "Petugas KBIHU & mitra embarkasi",
    "tempat": "Aula & halaman KBIHU",
    "perlengkapan": [
      "Fotokopi paspor",
      "Tas paspor",
      "Koper kabin"
    ]
  }
};

// Naikkan versi ini bila data contoh berubah agar browser memuat ulang data
const DATA_VERSION = "contoh-v2";

function seedIfEmpty() {
  // Data lokal selalu disiapkan sebagai cadangan bila backend tidak aktif.
  if (localStorage.getItem("haji_data_version") !== DATA_VERSION) {
    Object.values(DB_KEYS).forEach((k) => { if (k !== DB_KEYS.TOKEN) localStorage.removeItem(k); });
    localStorage.setItem("haji_data_version", DATA_VERSION);
  }

  if (!localStorage.getItem(DB_KEYS.PROFIL)) {
    dbSet(DB_KEYS.PROFIL, {
      // CONTOH: ganti nama, sejarah, alamat & kontak sesuai data asli KBIHU
      namaBalai: "KBIHU Aisyiyah",
      sejarah:
        "KBIHU Aisyiyah (Kelompok Bimbingan Ibadah Haji dan Umrah) berdiri sejak tahun 2005 dengan tujuan mempersiapkan calon jemaah haji secara fisik, mental, dan spiritual sebelum keberangkatan. Selama lebih dari dua dekade, KBIHU Aisyiyah telah membina ribuan alumni yang tersebar di berbagai daerah.",
      visi: "Menjadi pusat pelatihan manasik haji terdepan yang menghasilkan jemaah yang mandiri, tertib, dan mabrur.",
      misi: [
        "Menyelenggarakan pelatihan manasik haji yang komprehensif dan berkualitas.",
        "Membina jemaah agar memahami rukun, wajib, dan sunnah haji secara benar.",
        "Menyediakan pendampingan sebelum, selama, dan sesudah pelaksanaan ibadah haji.",
        "Membangun jejaring alumni untuk saling berbagi pengalaman dan dukungan.",
      ],
      alamat: "Jl. Contoh No. 45 (alamat contoh)",
      kontak: "WhatsApp: 0819-1501-7687",
      jamLayanan: "Senin–Jumat, 08.00–16.00 WIB",
    });
  }

  if (!localStorage.getItem(DB_KEYS.KEGIATAN)) {
    dbSet(DB_KEYS.KEGIATAN, [
      { id: uid("keg"), nama: "Teori Manasik Haji", kategori: "Teori", deskripsi: "Pemaparan rukun, wajib, dan sunnah haji secara sistematis oleh pembina bersertifikat." },
      { id: uid("keg"), nama: "Praktik Tawaf & Sa'i", kategori: "Praktik", deskripsi: "Simulasi praktik tawaf dan sa'i di area miniatur Ka'bah dan bukit Shafa-Marwah." },
      { id: uid("keg"), nama: "Praktik Lempar Jumrah", kategori: "Praktik", deskripsi: "Simulasi lempar jumrah lengkap dengan penjelasan waktu dan tata cara yang benar." },
      { id: uid("keg"), nama: "Ceramah Kesehatan Jemaah", kategori: "Ceramah", deskripsi: "Materi menjaga stamina dan kesehatan selama menjalani ibadah haji dari tenaga medis." },
      { id: uid("keg"), nama: "Simulasi Keberangkatan", kategori: "Praktik", deskripsi: "Gladi resik alur keberangkatan dari embarkasi hingga kedatangan di Tanah Suci." },
    ].map((k) => ({ ...k, ...(DETAIL_KEGIATAN[k.nama] || {}) })));
  }

  if (!localStorage.getItem(DB_KEYS.JADWAL)) {
    const kegiatan = dbGet(DB_KEYS.KEGIATAN, []);
    const idKeg = (i) => (kegiatan[i] ? kegiatan[i].id : null);
    dbSet(DB_KEYS.JADWAL, [
      { id: uid("jdw"), tanggalMulai: "2027-02-10", tanggalSelesai: "2027-02-13", lokasi: "Aula Utama KBIHU Aisyiyah", kuota: 40, kuotaTerisi: 28, kegiatanIds: [idKeg(0), idKeg(1), idKeg(3)], status: "Dijadwalkan" },
      { id: uid("jdw"), tanggalMulai: "2027-03-01", tanggalSelesai: "2027-03-04", lokasi: "Gedung Serbaguna KBIHU Aisyiyah", kuota: 30, kuotaTerisi: 30, kegiatanIds: [idKeg(0), idKeg(2), idKeg(4)], status: "Dijadwalkan" },
      { id: uid("jdw"), tanggalMulai: "2027-04-15", tanggalSelesai: "2027-04-18", lokasi: "Aula Utama KBIHU Aisyiyah", kuota: 50, kuotaTerisi: 5, kegiatanIds: [idKeg(0), idKeg(1), idKeg(2), idKeg(3), idKeg(4)], status: "Dijadwalkan" },
    ]);
  }

  if (!localStorage.getItem(DB_KEYS.BENEFIT)) {
    dbSet(DB_KEYS.BENEFIT, [
      { id: uid("ben"), judul: "Sertifikat Resmi", deskripsi: "Setiap peserta yang lulus pelatihan mendapatkan sertifikat resmi dari KBIHU Aisyiyah." },
      { id: uid("ben"), judul: "Pendampingan Pembina Berpengalaman", deskripsi: "Dibimbing langsung oleh pembina yang telah berpengalaman membina ribuan jemaah." },
      { id: uid("ben"), judul: "Fasilitas Praktik Lengkap", deskripsi: "Tersedia miniatur Ka'bah, area sa'i, dan lokasi simulasi lempar jumrah." },
      { id: uid("ben"), judul: "Jejaring Alumni", deskripsi: "Bergabung dengan komunitas alumni untuk berbagi pengalaman sebelum dan sesudah haji." },
      { id: uid("ben"), judul: "Konsultasi Kesehatan", deskripsi: "Sesi konsultasi kesehatan dengan tenaga medis sebelum keberangkatan." },
    ]);
  }

  if (!localStorage.getItem(DB_KEYS.ANGGOTA)) {
    // Akun demo — sama dengan akun pada seed backend (backend/prisma/seed.ts)
    dbSet(DB_KEYS.ANGGOTA, [
      { id: "ang-admin", nik: "0000000000", namaLengkap: "Administrator Balai", email: "admin@balaihaji.go.id",
        noHp: "081200000000", password: "Admin123!", role: "ADMIN", status: "Aktif", tanggalDaftar: "2026-01-01T00:00:00.000Z" },
      { id: "ang-demo", nik: "1111111111", namaLengkap: "Anggota Demo", email: "anggota@balaihaji.go.id",
        noHp: "081211111111", password: "Anggota123!", role: "ANGGOTA", status: "Aktif", tanggalDaftar: "2026-01-01T00:00:00.000Z" },
    ]);
  }
  if (!localStorage.getItem(DB_KEYS.PENDAFTARAN)) dbSet(DB_KEYS.PENDAFTARAN, []);

  if (!localStorage.getItem(DB_KEYS.GALERI)) {
    const img = "frontend-html/assets/img/";
    dbSet(DB_KEYS.GALERI, [
      { id: "gal-1", urlGambar: img + "galeri-1.svg", keterangan: "Praktik tawaf di miniatur Ka'bah" },
      { id: "gal-2", urlGambar: img + "galeri-2.svg", keterangan: "Kelas teori manasik haji" },
      { id: "gal-3", urlGambar: img + "galeri-3.svg", keterangan: "Simulasi lempar jumrah" },
      { id: "gal-4", urlGambar: img + "galeri-4.svg", keterangan: "Simulasi keberangkatan jemaah" },
    ]);
  }
}

/* =========================================================
   MODUL 1: KEANGGOTAAN (register, login, session)
   ========================================================= */
async function daftarAnggota({ nik, namaLengkap, email, noHp, password }) {
  if (await isApi()) {
    return apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify({ nik, namaLengkap, email, noHp, password }),
    });
  }

  // ---- mode local ----
  const anggotaList = dbGet(DB_KEYS.ANGGOTA, []);
  if (anggotaList.some((a) => a.email === email)) {
    throw new Error("Email sudah terdaftar. Silakan gunakan email lain atau masuk.");
  }
  if (anggotaList.some((a) => a.nik === nik)) {
    throw new Error("Nomor porsi sudah terdaftar sebelumnya.");
  }
  const anggotaBaru = {
    id: uid("ang"), nik, namaLengkap, email, noHp, password,
    status: "Menunggu Verifikasi", tanggalDaftar: new Date().toISOString(),
  };
  anggotaList.push(anggotaBaru);
  dbSet(DB_KEYS.ANGGOTA, anggotaList);
  return anggotaBaru;
}

async function loginAnggota(email, password) {
  if (await isApi()) {
    const hasil = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem(DB_KEYS.TOKEN, hasil.accessToken);
    dbSet(DB_KEYS.SESSION, {
      id: hasil.profil.id,
      nama: hasil.profil.nama,
      email: hasil.profil.email,
      role: hasil.profil.role,
      mode: "api",
    });
    return hasil.profil;
  }

  // ---- mode local ----
  const anggotaList = dbGet(DB_KEYS.ANGGOTA, []);
  const anggota = anggotaList.find((a) => a.email === email && a.password === password);
  if (!anggota) throw new Error("Email atau password salah.");
  dbSet(DB_KEYS.SESSION, {
    id: anggota.id,
    nama: anggota.namaLengkap,
    email: anggota.email,
    role: anggota.role || "ANGGOTA",
    mode: "local",
  });
  return anggota;
}

function getSession() {
  const session = dbGet(DB_KEYS.SESSION, null);
  // Sesi dari mode lain (mis. login via API lalu backend mati) dianggap tidak berlaku
  const mode = sessionStorage.getItem(MODE_KEY);
  if (session && mode && session.mode && session.mode !== mode) return null;
  return session;
}
function logout() {
  localStorage.removeItem(DB_KEYS.SESSION);
  localStorage.removeItem(DB_KEYS.TOKEN);
}

// Detail lengkap anggota yang sedang login (dipakai di akun.html)
async function getAnggotaSaya() {
  const session = getSession();
  if (!session) return null;

  if (await isApi()) {
    const data = await apiFetch("/anggota/me");
    return adaptAnggotaFromApi(data);
  }

  // ---- mode local ----
  return dbGet(DB_KEYS.ANGGOTA, []).find((a) => a.id === session.id) || null;
}

/* =========================================================
   MODUL 2, 3, 4, 5: JADWAL, KEGIATAN, BENEFIT, PROFIL
   ========================================================= */
async function getJadwalList() {
  if (await isApi()) {
    const data = await apiFetch("/jadwal");
    return data.map(adaptJadwalFromApi);
  }
  return dbGet(DB_KEYS.JADWAL, []);
}

async function getKegiatanList() {
  if (await isApi()) {
    const data = await apiFetch("/kegiatan");
    return data.map(adaptKegiatanFromApi);
  }
  return dbGet(DB_KEYS.KEGIATAN, []);
}

// Detail satu kegiatan (dipakai di kegiatan-detail.html)
async function getKegiatanById(id) {
  if (await isApi()) {
    return adaptKegiatanFromApi(await apiFetch(`/kegiatan/${encodeURIComponent(id)}`));
  }
  const k = dbGet(DB_KEYS.KEGIATAN, []).find((x) => x.id === id);
  if (!k) throw new Error("Kegiatan tidak ditemukan.");
  return k;
}

async function getKategoriList() {
  if (await isApi()) return apiFetch("/kegiatan/kategori");
  const unik = [...new Set(["Teori", "Praktik", "Ceramah", ...dbGet(DB_KEYS.KEGIATAN, []).map((k) => k.kategori)])];
  return unik.map((nama) => ({ id: nama, namaKategori: nama }));
}

async function tambahKegiatan(data) {
  if (await isApi()) {
    return apiFetch("/kegiatan", { method: "POST", body: JSON.stringify(data) });
  }
  const kegiatan = { id: uid("keg"), nama: data.namaKegiatan, kategori: data.jenis, deskripsi: data.deskripsi };
  const semua = dbGet(DB_KEYS.KEGIATAN, []);
  semua.push(kegiatan);
  dbSet(DB_KEYS.KEGIATAN, semua);
  return kegiatan;
}

function validasiJadwal(data) {
  if (data.tanggalMulai && data.tanggalSelesai && new Date(data.tanggalSelesai) < new Date(data.tanggalMulai)) {
    throw new Error("Tanggal selesai tidak boleh sebelum tanggal mulai.");
  }
  if (data.kuota !== undefined && (!Number.isInteger(data.kuota) || data.kuota < 1)) {
    throw new Error("Kuota minimal 1 peserta.");
  }
}

async function tambahJadwal(data) {
  validasiJadwal(data);
  if (await isApi()) {
    return apiFetch("/jadwal", { method: "POST", body: JSON.stringify(data) });
  }
  const jadwal = { id: uid("jdw"), ...data, kuotaTerisi: 0, kegiatanIds: data.kegiatanIds || [], status: "Dijadwalkan" };
  const semua = dbGet(DB_KEYS.JADWAL, []);
  semua.push(jadwal);
  dbSet(DB_KEYS.JADWAL, semua);
  return jadwal;
}

/* ---------- Admin: ubah & hapus kegiatan ---------- */
async function ubahKegiatan(id, data) {
  if (await isApi()) {
    return apiFetch(`/kegiatan/${id}`, { method: "PATCH", body: JSON.stringify(data) });
  }
  const semua = dbGet(DB_KEYS.KEGIATAN, []);
  const k = semua.find((x) => x.id === id);
  if (!k) throw new Error("Kegiatan tidak ditemukan.");
  Object.assign(k, { nama: data.namaKegiatan, kategori: data.jenis, deskripsi: data.deskripsi });
  dbSet(DB_KEYS.KEGIATAN, semua);
  return k;
}

async function hapusKegiatan(id) {
  if (await isApi()) return apiFetch(`/kegiatan/${id}`, { method: "DELETE" });
  dbSet(DB_KEYS.KEGIATAN, dbGet(DB_KEYS.KEGIATAN, []).filter((k) => k.id !== id));
  // lepaskan kegiatan dari jadwal yang memakainya
  const jadwal = dbGet(DB_KEYS.JADWAL, []);
  jadwal.forEach((j) => { j.kegiatanIds = (j.kegiatanIds || []).filter((kid) => kid !== id); });
  dbSet(DB_KEYS.JADWAL, jadwal);
}

/* ---------- Admin: ubah & hapus jadwal ---------- */
async function ubahJadwal(id, data) {
  validasiJadwal(data);
  if (await isApi()) {
    return apiFetch(`/jadwal/${id}`, { method: "PATCH", body: JSON.stringify(data) });
  }
  const semua = dbGet(DB_KEYS.JADWAL, []);
  const j = semua.find((x) => x.id === id);
  if (!j) throw new Error("Jadwal tidak ditemukan.");
  if (data.kuota < j.kuotaTerisi) {
    throw new Error(`Kuota tidak boleh kurang dari peserta terdaftar (${j.kuotaTerisi}).`);
  }
  Object.assign(j, data);
  dbSet(DB_KEYS.JADWAL, semua);
  return j;
}

async function hapusJadwal(id) {
  if (await isApi()) return apiFetch(`/jadwal/${id}`, { method: "DELETE" });
  const adaPeserta = dbGet(DB_KEYS.PENDAFTARAN, []).some((p) => p.jadwalId === id);
  if (adaPeserta) throw new Error("Jadwal tidak bisa dihapus karena sudah ada peserta terdaftar.");
  dbSet(DB_KEYS.JADWAL, dbGet(DB_KEYS.JADWAL, []).filter((j) => j.id !== id));
}

/* ---------- Admin: daftar anggota & verifikasi status ---------- */
const STATUS_ANGGOTA = ["MENUNGGU_VERIFIKASI", "AKTIF", "DITOLAK", "NONAKTIF"];

async function getAnggotaList() {
  if (await isApi()) {
    const data = await apiFetch("/anggota");
    return data.map(adaptAnggotaFromApi);
  }
  return dbGet(DB_KEYS.ANGGOTA, []).map(({ password, ...aman }) => ({ role: "ANGGOTA", ...aman }));
}

async function ubahStatusAnggota(id, statusEnum) {
  if (!STATUS_ANGGOTA.includes(statusEnum)) throw new Error("Status tidak valid.");
  if (await isApi()) {
    return apiFetch(`/anggota/${id}/status`, { method: "PATCH", body: JSON.stringify({ status: statusEnum }) });
  }
  const semua = dbGet(DB_KEYS.ANGGOTA, []);
  const a = semua.find((x) => x.id === id);
  if (!a) throw new Error("Anggota tidak ditemukan.");
  a.status = mapStatusKeanggotaan(statusEnum);
  dbSet(DB_KEYS.ANGGOTA, semua);
  return a;
}

/* ---------- Galeri foto balai ---------- */
async function getGaleri() {
  if (await isApi()) {
    const profil = await apiFetch("/profil-balai");
    return profil.galeri || [];
  }
  return dbGet(DB_KEYS.GALERI, []);
}

async function tambahGaleri({ urlGambar, keterangan }) {
  if (!/^(https?:\/\/|frontend-html\/)/.test(urlGambar)) {
    throw new Error("URL gambar harus diawali http:// atau https://");
  }
  if (await isApi()) {
    const profil = await apiFetch("/profil-balai");
    return apiFetch(`/profil-balai/${profil.id}/galeri`, {
      method: "POST",
      body: JSON.stringify({ urlGambar, keterangan }),
    });
  }
  const semua = dbGet(DB_KEYS.GALERI, []);
  const foto = { id: uid("gal"), urlGambar, keterangan };
  semua.push(foto);
  dbSet(DB_KEYS.GALERI, semua);
  return foto;
}

async function hapusGaleri(id) {
  if (await isApi()) return apiFetch(`/profil-balai/galeri/${id}`, { method: "DELETE" });
  dbSet(DB_KEYS.GALERI, dbGet(DB_KEYS.GALERI, []).filter((g) => g.id !== id));
}

function getKegiatanByIds(semuaKegiatan, ids) {
  return semuaKegiatan.filter((k) => (ids || []).includes(k.id));
}

async function getBenefitList() {
  if (await isApi()) {
    const data = await apiFetch("/benefit");
    return data.map(adaptBenefitFromApi);
  }
  return dbGet(DB_KEYS.BENEFIT, []);
}

async function getProfil() {
  if (await isApi()) {
    const data = await apiFetch("/profil-balai");
    return adaptProfilFromApi(data);
  }
  return dbGet(DB_KEYS.PROFIL, {});
}

/* =========================================================
   PENDAFTARAN KE JADWAL (mengikuti Sequence Diagram 6.3 pada blueprint)
   ========================================================= */
async function daftarKeJadwal(jadwalId) {
  const session = getSession();
  if (!session) throw new Error("Silakan masuk (login) terlebih dahulu sebelum mendaftar kegiatan.");

  if (await isApi()) {
    return apiFetch("/pendaftaran", { method: "POST", body: JSON.stringify({ jadwalId }) });
  }

  // ---- mode local: validasi manual (di mode api, ini sudah divalidasi backend) ----
  const jadwalList = dbGet(DB_KEYS.JADWAL, []);
  const jadwal = jadwalList.find((j) => j.id === jadwalId);
  if (!jadwal) throw new Error("Jadwal tidak ditemukan.");
  if (jadwal.kuotaTerisi >= jadwal.kuota) throw new Error("Mohon maaf, kuota jadwal ini sudah penuh.");

  const pendaftaranList = dbGet(DB_KEYS.PENDAFTARAN, []);
  const sudahDaftar = pendaftaranList.some((p) => p.anggotaId === session.id && p.jadwalId === jadwalId);
  if (sudahDaftar) throw new Error("Anda sudah terdaftar pada jadwal ini.");

  const pendaftaranBaru = {
    id: uid("daf"), anggotaId: session.id, jadwalId,
    status: "Terkonfirmasi", tanggalDaftar: new Date().toISOString(),
  };
  pendaftaranList.push(pendaftaranBaru);
  dbSet(DB_KEYS.PENDAFTARAN, pendaftaranList);

  jadwal.kuotaTerisi += 1;
  dbSet(DB_KEYS.JADWAL, jadwalList);
  return pendaftaranBaru;
}

async function getPendaftaranSaya() {
  const session = getSession();
  if (!session) return [];

  if (await isApi()) {
    const data = await apiFetch("/pendaftaran/saya");
    return data.map((p) => ({
      id: p.id,
      jadwalId: p.jadwalId,
      status: mapStatusPendaftaran(p.status),
      tanggalDaftar: p.tanggalDaftar,
      jadwal: adaptJadwalFromApi(p.jadwal),
    }));
  }

  // ---- mode local ----
  const semua = dbGet(DB_KEYS.PENDAFTARAN, []);
  const jadwalList = dbGet(DB_KEYS.JADWAL, []);
  return semua
    .filter((p) => p.anggotaId === session.id)
    .map((p) => ({ ...p, jadwal: jadwalList.find((j) => j.id === p.jadwalId) }));
}

/* Siapkan data lokal (cadangan saat backend tidak aktif) */
seedIfEmpty();
