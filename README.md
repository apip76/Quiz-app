# Platform Kuis Interaktif

Aplikasi statis (HTML + JS, Firebase). Berkas utama: `index.html` + `js/report.js`.
(`guru.html`, `quiz.html`, `hasil.html`, `js/index.html` dan lainnya adalah versi lama, tidak dipakai.)

## Deploy: GitHub -> Cloudflare Pages
1. Buat repo GitHub, unggah isi folder ini (index.html di root repo).
2. Cloudflare Dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git -> pilih repo.
3. Framework preset: None. Build command: kosongkan. Output directory: `/`.
4. Setelah terbit, tambahkan domain `*.pages.dev` Anda di
   Firebase Console -> Authentication -> Settings -> Authorized domains (wajib agar login Google berfungsi).
5. Pastikan aturan Firestore mengizinkan siswa membaca `quizzes/{kode}` dan menulis `results`.
