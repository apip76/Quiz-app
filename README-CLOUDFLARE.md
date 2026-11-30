# Quiz-app: Cloudflare Pages melalui GitHub

## Deploy
1. Upload/commit seluruh isi folder ini ke repository GitHub (folder root repo sebaiknya berisi `index.html`, `guru.html`, `quiz.html`, `hasil.html`, `css/`, `js/`).
2. Cloudflare Dashboard > Workers & Pages > Create > Pages > Connect to Git.
3. Pilih repository GitHub.
4. Framework preset: None; Build command: kosong; Build output directory: `/` (atau `.`).
5. Deploy.

## Analisis tambahan
Ekspor Excel kini menambahkan sheet:
- Analisis Butir Detail: proporsi benar (TK), daya pembeda kelompok atas/bawah, korelasi item-total indikatif, kategori/rekomendasi.
- Reliabilitas: KR-20 indikatif dari matriks benar/salah.
- Daftar Remedial: peserta di bawah KKM dan nomor item salah.
- Tuntas Pengayaan: peserta mencapai KKM.

Analisis memerlukan data per-item (`perQuestion`) yang tersimpan pada hasil peserta. Analisis item/reliabilitas tidak tersedia secara akurat bila data respons per-item tidak ada. Daya pembeda dan korelasi bersifat indikatif untuk kuis dengan data cukup.

Aplikasi ini masih memakai Firebase konfigurasi yang sudah disediakan dalam file proyek. Firebase Auth/Firestore harus dikonfigurasi dan aturan akses database diperiksa sebelum dipakai secara publik.
