# HAIQAL & FARHANAH — Galeri Kenangan

Laman galeri statik untuk GitHub Pages. Tetamu boleh melihat gambar tanpa akaun. Pemilik log masuk menggunakan Supabase Auth untuk memuat naik dan memadam gambar. Projek ini tidak menggunakan Firebase.

## Kandungan
- `index.html`, `style.css`, `app.js`: laman web.
- `config.js`: tetapan awam Supabase dan Cloudinary.
- `supabase/schema.sql`: jadual dan polisi keselamatan RLS.
- `supabase/functions/cloudinary-sign`: tandatangan muat naik Cloudinary.
- `supabase/functions/cloudinary-delete`: pemadaman Cloudinary yang disahkan pemilik.

## 1. Sediakan Supabase
1. Cipta projek di https://supabase.com/.
2. Buka **Project Settings > API**. Salin Project URL dan anon/publishable key.
3. Buka **Authentication > Users** dan cipta akaun pemilik (Add user). Matikan pendaftaran awam jika pilihan itu tersedia.
4. Salin UUID pengguna pemilik daripada senarai Users.
5. Buka **SQL Editor**, tampal `supabase/schema.sql`.
6. Dalam SQL tersebut, gantikan `OWNER_USER_UUID` dengan UUID pemilik sebenar (kekalkan tanda petik tunggal), kemudian jalankan SQL.

## 2. Sediakan Cloudinary
1. Cipta akaun di https://cloudinary.com/.
2. Dari Dashboard, salin Cloud name, API Key dan API Secret.
3. Jangan letak API Secret dalam `config.js`, HTML, JavaScript atau GitHub.

## 3. Deploy fungsi Supabase
Pasang Supabase CLI dan log masuk:
```bash
npm install -g supabase
supabase login
supabase link --project-ref YOUR_PROJECT_REF
```
Tetapkan secrets fungsi (gantikan nilai):
```bash
supabase secrets set OWNER_USER_ID=YOUR_OWNER_USER_UUID
supabase secrets set CLOUDINARY_CLOUD_NAME=YOUR_CLOUD_NAME
supabase secrets set CLOUDINARY_API_KEY=YOUR_CLOUDINARY_API_KEY
supabase secrets set CLOUDINARY_API_SECRET=YOUR_CLOUDINARY_API_SECRET
```
Deploy kedua-dua fungsi:
```bash
supabase functions deploy cloudinary-sign
supabase functions deploy cloudinary-delete
```
Fungsi menggunakan JWT pengguna dan menyemak UUID pemilik di bahagian pelayan. Jangan deploy dengan pengesahan JWT dimatikan.

## 4. Lengkapkan config.js
Isi:
```js
window.APP_CONFIG = {
  SUPABASE_URL: "https://YOUR-PROJECT.supabase.co",
  SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY",
  CLOUDINARY_CLOUD_NAME: "YOUR_CLOUD_NAME",
  CLOUDINARY_UPLOAD_PRESET: ""
};
```
Nilai `SUPABASE_URL`, anon/publishable key dan Cloud name ialah tetapan awam. **Jangan masukkan** Supabase `service_role` key atau Cloudinary API Secret.

## 5. Terbitkan di GitHub Pages
1. Muat naik semua fail dalam folder projek ke repository GitHub (fail `index.html` mesti berada di root).
2. Pergi ke **Settings > Pages**.
3. Pilih **Deploy from a branch**, pilih `main` dan folder `/ (root)`, kemudian Save.
4. Buka URL GitHub Pages yang diberikan.

## 6. Ujian wajib sebelum majlis
- Buka laman dalam tetingkap private/incognito: gambar yang diterbitkan boleh dilihat, butang pemilik tidak membenarkan muat naik.
- Log masuk menggunakan akaun pemilik: muat naik satu gambar ujian.
- Muat semula laman dan pastikan gambar kekal.
- Cuba log masuk menggunakan akaun bukan pemilik: fungsi tandatangan/padam mesti ditolak.
- Padam gambar ujian sebagai pemilik dan pastikan ia hilang daripada galeri serta Cloudinary.
- Uji pada telefon dan komputer.

## Nota keselamatan dan batasan
- GitHub Pages hanya hosting statik. Rahsia Cloudinary disimpan dalam Supabase Edge Function, bukan browser.
- RLS membenarkan bacaan gambar terbitan kepada umum, tetapi operasi tambah/padam hanya untuk UUID pemilik.
- Akaun pemilik perlu dicipta secara manual di Supabase Auth; tiada pendaftaran pemilik awam dalam laman ini.
- Gambar yang dipadam melalui fungsi akan dipadam daripada Cloudinary. Jika panggilan Cloudinary berjaya tetapi pemadaman rekod DB gagal, semak rekod berkenaan dalam Supabase.
- Projek ini disediakan sebagai asas deploy. Ia belum boleh berfungsi sehingga tetapan akaun sebenar diisi dan fungsi Edge dideploy.
