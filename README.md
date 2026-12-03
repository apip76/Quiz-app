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

## Jenis soal & format CSV
Header baru (12 kolom, pemisah backslash `\`):
`bab\type\difficulty\question\option_a\option_b\option_c\option_d\option_e\option_f\answer\discussion`
(CSV lama dengan header 10 kolom tetap bisa dibaca.)
- PG: 3–6 opsi, `answer` = nomor opsi benar (0 = A).
- PM (PG Majemuk): 3–6 opsi, `answer` = huruf benar dipisah koma, contoh `A,C`.
- BS: option_a=BENAR, option_b=SALAH, answer 0/1.
- MJ (Menjodohkan): `option_a` = `kiri=kanan|kiri=kanan|...` (min. 2 pasangan), kolom lain kosong.
- AN: option_a = kata jawaban huruf besar.
- UR (Uraian): `answer` = kunci/pedoman penskoran; dinilai di tab "Penilaian Uraian".
Penilaian sebagian: PM = (jawaban benar dipilih − pilihan salah) ÷ jumlah kunci, minimal 0, dan mencentang SEMUA opsi dianggap salah (skor 0); MJ = pasangan benar ÷ jumlah pasangan.
