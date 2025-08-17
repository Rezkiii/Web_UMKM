# UMKM Platform - Marketplace untuk UMKM Indonesia

Platform digital yang dirancang khusus untuk mendukung UMKM (Usaha Mikro, Kecil, dan Menengah) di Indonesia untuk memperluas jangkauan pasar mereka secara online.

## 🌟 Fitur Utama

### 🏪 Untuk UMKM
- **Registrasi dengan Verifikasi**: Pendaftaran dengan upload SK dan NIB
- **Dashboard Lengkap**: Kelola profil dan produk dengan mudah
- **Manajemen Produk**: Tambah, edit, dan kelola stok produk
- **Toko Online**: Halaman toko khusus untuk setiap UMKM
- **Integrasi WhatsApp**: Komunikasi langsung dengan pembeli

### 👨‍💼 Untuk Admin
- **Verifikasi UMKM**: Approve/deny pendaftaran UMKM baru
- **Dashboard Monitoring**: Pantau aktivitas platform
- **Manajemen Konten**: Kelola semua produk dan UMKM
- **Laporan Aktivitas**: Statistik lengkap platform

### 🛒 Untuk Pengunjung
- **Jelajahi Produk**: Temukan produk dari berbagai UMKM
- **Detail Produk**: Informasi lengkap dengan foto dan spesifikasi
- **Kontak Langsung**: Hubungi penjual via WhatsApp atau telepon
- **Rekomendasi**: Produk serupa dari UMKM lain

## 🎨 Desain

- **Tema Hijau Hutan**: Warna yang mencerminkan alam Indonesia
- **Responsif**: Optimized untuk desktop dan mobile
- **User-Friendly**: Interface yang mudah digunakan
- **Modern**: Menggunakan Tailwind CSS dan Font Awesome icons

## 🛠️ Teknologi

- **Backend**: Node.js dengan Express.js
- **Database**: MySQL
- **Template Engine**: EJS
- **Styling**: Tailwind CSS
- **File Upload**: Multer
- **Authentication**: Session-based dengan bcrypt
- **Icons**: Font Awesome

## 📋 Persyaratan Sistem

- Node.js (v14 atau lebih baru)
- MySQL (v5.7 atau lebih baru)
- NPM atau Yarn

## 🚀 Instalasi

1. **Clone Repository**
   ```bash
   git clone <repository-url>
   cd umkm-platform
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Setup Database**
   ```bash
   # Buat database
   mysql -u your_username -p -e "CREATE DATABASE umkm_platform;"
   
   # Import schema
   mysql -u your_username -p umkm_platform < database/schema.sql
   ```

4. **Konfigurasi Database**
   
   Sesuaikan pengaturan database di `app.js`:
   ```javascript
   const db = mysql.createConnection({
       host: 'localhost',
       user: 'your_username',      // Ganti dengan username MySQL Anda
       password: 'your_password',  // Ganti dengan password MySQL Anda
       database: 'umkm_platform'
   });
   ```

5. **Buat Folder Upload**
   ```bash
   mkdir -p uploads/documents uploads/products public/images
   ```

6. **Jalankan Aplikasi**
   ```bash
   npm start
   ```

7. **Akses Aplikasi**
   
   Buka browser dan kunjungi: `http://localhost:3000`

## 👤 Akun Default

### Admin
- **Username**: `admin`
- **Password**: `admin123`

### UMKM
Daftar akun baru melalui halaman registrasi, kemudian tunggu persetujuan admin.

## 📁 Struktur Project

```
umkm-platform/
├── app.js                 # Main application file
├── package.json          # Dependencies dan scripts
├── database/
│   └── schema.sql       # Database schema
├── routes/
│   ├── auth.js          # Authentication routes
│   ├── admin.js         # Admin routes
│   ├── umkm.js          # UMKM routes
│   └── products.js      # Product routes
├── views/
│   ├── layout.ejs       # Main layout template
│   ├── home.ejs         # Landing page
│   ├── auth/            # Authentication views
│   ├── admin/           # Admin panel views
│   ├── umkm/            # UMKM dashboard views
│   └── products/        # Product views
├── uploads/
│   ├── documents/       # SK dan NIB files
│   └── products/        # Product images
└── public/
    └── images/          # Static images
```

## 🔐 Keamanan

- Password di-hash menggunakan bcrypt
- Session-based authentication
- File upload validation
- SQL injection protection dengan prepared statements
- XSS protection dengan EJS auto-escaping

## 📱 Fitur Mobile-Friendly

- Responsive design untuk semua ukuran layar
- Touch-friendly navigation
- Optimized untuk mobile browsing
- WhatsApp integration untuk komunikasi mudah

## 🤝 Kontribusi

Jika Anda ingin berkontribusi pada project ini:

1. Fork repository
2. Buat branch baru (`git checkout -b feature/AmazingFeature`)
3. Commit perubahan (`git commit -m 'Add some AmazingFeature'`)
4. Push ke branch (`git push origin feature/AmazingFeature`)
5. Buat Pull Request

## 📄 Lisensi

Project ini menggunakan lisensi MIT. Lihat file `LICENSE` untuk detail.

## 📞 Support

Jika mengalami masalah atau memiliki pertanyaan:
- Email: support@umkmplatform.com
- WhatsApp: +62 812-3456-7890

## 🎯 Roadmap

- [ ] Sistem rating dan review
- [ ] Notifikasi email
- [ ] Payment gateway integration
- [ ] Mobile app (React Native)
- [ ] Analytics dashboard
- [ ] Multi-language support

---

**Dibuat dengan ❤️ untuk mendukung UMKM Indonesia**