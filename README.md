[README-PANDUAN.md](https://github.com/user-attachments/files/35930250/README-PANDUAN.md)
# Galeri Kenangan Haiqal & Farhanah — Versi tanpa Firebase

## Teknologi
- Google Apps Script: backend dan laman web
- Google Drive: simpanan gambar
- Google Sheets: rekod nama, ucapan, pautan gambar dan tarikh
- Tiada Firebase diperlukan

## Kandungan
- `Code.gs` — backend
- `Index.html` — laman web, reka bentuk dan JavaScript
- `appsscript.json` — tetapan projek

## Persediaan sekali sahaja

1. Log masuk ke akaun Google pemilik.
2. Buka https://script.google.com/
3. Klik **New project**.
4. Namakan projek, contohnya `Galeri Haiqal Farhanah`.
5. Buka fail `Code.gs`, padam kandungan asal dan tampal kod daripada `Code.gs` dalam folder ini.
6. Klik tanda **+** di sebelah Files → **HTML**. Namakan fail itu tepat `Index` (tanpa `.html`), kemudian tampal kandungan `Index.html`.
7. Dalam tetapan projek, aktifkan **Show "appsscript.json" manifest file in editor** jika mahu menggantikan manifest. Tetapan zon masa: Asia/Kuching.
8. Pilih fungsi `setupGallery` pada dropdown fungsi dan tekan **Run**. Berikan kebenaran Google untuk mengurus fail Drive dan Google Sheets. Jalankan sekali sahaja.
9. Pilih **Deploy → New deployment**.
10. Klik ikon gear / Select type → **Web app**.
11. Tetapkan:
    - Execute as: **Me**
    - Who has access: **Anyone**
12. Klik **Deploy**, benarkan akses jika diminta, kemudian salin URL Web App yang berakhir dengan `/exec`.
13. Kongsikan URL `/exec` itu kepada semua tetamu. Semua tetamu menggunakan pautan yang sama.

## Kata laluan pemilik
Kata laluan awal dalam kod ialah `As01df34`. Ia disimpan sebagai hash dalam Script Properties selepas `setupGallery()` dijalankan; kata laluan tidak dihantar ke halaman tetamu.

Untuk menukar kata laluan:
1. Dalam `Code.gs`, ubah nilai `INITIAL_OWNER_PASSWORD`.
2. Tambahkan fungsi berikut sementara di bahagian bawah Code.gs:
   `function resetOwnerPassword(){ PropertiesService.getScriptProperties().setProperty('OWNER_PASSWORD_HASH', hashPassword_(INITIAL_OWNER_PASSWORD)); }`
3. Simpan, pilih `resetOwnerPassword`, tekan Run sekali, kemudian padam fungsi sementara itu dan simpan semula.
4. Jika aplikasi telah diterbitkan, biasanya perubahan kod pelayan perlu diterbitkan melalui **Deploy → Manage deployments → Edit → New version → Deploy**.

**Keselamatan:** Kata laluan awal pernah dikongsi dalam perbualan. Tukarkannya kepada kata laluan baharu sebelum menghebahkan pautan. Jangan berikan akses Editor kepada tetamu.

## Ciri
- Tetamu tidak perlu log masuk.
- Tetamu boleh menghantar gambar, nama dan ucapan melalui telefon atau komputer.
- Gambar dikecilkan pada pelayar untuk mempercepat muat naik.
- Kiriman direkodkan ke Google Sheets dan fail gambar disimpan di Google Drive.
- Pemilik membuka pautan sama, memilih “Akses pemilik majlis” dan memasukkan kata laluan.
- Pemilik boleh melihat gambar dan ucapan, memuat turun semua gambar sebagai ZIP, memuat turun ucapan sebagai CSV, dan memadam kiriman.
- Akses galeri pemilik menggunakan sesi token sementara selama maksimum 6 jam.

## Had dan perkara yang perlu diketahui
- Muat naik bergantung pada sambungan internet tetamu.
- Had gambar asal selepas pemprosesan ialah 8 MB; pelayar mengecilkan gambar kepada JPEG sebelum dihantar.
- Google Apps Script, Drive dan Sheets mempunyai kuota penggunaan Google. Untuk majlis yang sangat besar atau muat naik yang sangat tinggi, kuota akaun boleh menjadi faktor.
- Gambar disimpan dengan tetapan “Anyone with the link can view” supaya imej boleh dipaparkan pada galeri. Oleh itu, sesiapa yang memperoleh pautan fail gambar berpotensi melihatnya. Jangan gunakan untuk gambar yang memerlukan privasi tinggi.
- Laman web tidak memaparkan kemas kini automatik masa nyata pada skrin pemilik; tekan **Segar semula** untuk melihat kiriman baharu.
- Jangan padam folder Drive atau Google Sheet yang dicipta oleh `setupGallery()`.
- Untuk mengemas kini laman selepas perubahan kod, gunakan Deploy → Manage deployments → Edit → New version → Deploy.
