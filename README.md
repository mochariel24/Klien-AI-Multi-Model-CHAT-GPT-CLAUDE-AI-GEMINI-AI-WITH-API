# Ruang AI — Klien AI Multi-Model USING API

Aplikasi React Native dengan Expo dan TypeScript untuk memakai API OpenAI, Anthropic Claude, dan Google Gemini dengan kunci milik pengguna (BYOK). Riwayat percakapan disimpan secara lokal memakai SQLite.

## Fitur

- Pilih provider dan model untuk setiap percakapan.
- Simpan kunci masing-masing provider memakai Expo SecureStore (iOS Keychain / Android Keystore).
- Simpan percakapan dan pesan pada SQLite lokal; hapus percakapan sekaligus seluruh pesannya.
- Render jawaban Markdown dan salin blok kode ke papan klip.
- Adaptor API terpisah untuk OpenAI, Anthropic, dan Google.
- Tampilkan error yang disamarkan; aplikasi tidak mencatat kunci API ke log.

## Menjalankan di Windows

1. Pasang Node.js 22.13 atau lebih baru jika Node.js belum tersedia. Skrip juga mencari Node.js portable dari folder Tugas 9 pada komputer ini.
2. Jalankan Install-Dependencies.cmd untuk memasang paket.
3. Jalankan Start-App.cmd.
4. Pasang/buka Expo Go pada iPhone atau Android, lalu pindai QR code. Ponsel dan komputer sebaiknya berada pada jaringan Wi-Fi yang sama.
5. Jika koneksi lokal tidak berhasil, tutup server lalu jalankan Start-App.cmd dengan opsi -Tunnel.
6. Buka menu pengaturan di aplikasi, pilih provider, buat kunci pada portal resminya, lalu tempel kunci ke kolom dan simpan.

Pemeriksaan lengkap tersedia dengan Start-App.cmd dengan opsi -Check. Jika Expo CLI secara khusus meminta autentikasi, jalankan Start-App.cmd dengan opsi -Login; untuk membuka Expo Go biasanya cukup memindai QR code di jaringan yang sama.

## Keamanan dan biaya

Kunci API tidak disimpan di SQLite, tidak diletakkan dalam file konfigurasi proyek, dan tidak ditampilkan kembali sesudah disimpan. Kunci dibaca dari SecureStore tepat sebelum permintaan provider dan tidak dicetak ke log. Pesan yang dikirim tetap dikirim ke provider yang dipilih; tagihan dan batas pemakaian mengikuti akun provider milik pengguna. Jangan unggah kunci sungguhan atau berkas database lokal ke GitHub.

## Struktur

- app/index.tsx: daftar riwayat percakapan dan pembuatan percakapan.
- app/chat/[threadId].tsx: pilihan provider/model, chat, dan penyimpanan pesan.
- app/settings.tsx: pengelolaan status dan kunci API.
- src/services/database.ts: skema SQLite dan operasi percakapan.
- src/services/secureKeyStore.ts: akses SecureStore.
- src/services/ai/providers/: adaptor terpisah untuk tiga provider.
- src/services/ai/generateReply.ts: konteks percakapan, pemanggilan AI SDK, dan sanitasi error.
- AUDIT.md: pemetaan ketentuan PDF dan implementasi.

## iMAGE RESULT
<img width="739" height="1600" alt="image" src="https://github.com/user-attachments/assets/b4d73c57-ac16-43b6-ba8a-630e986a751f" />
<img width="739" height="1600" alt="image" src="https://github.com/user-attachments/assets/152a6daf-3b81-40fc-b749-496257014779" />
<img width="739" height="1600" alt="image" src="https://github.com/user-attachments/assets/6950a128-c978-46c6-b19c-cdc5ef782a66" />
<img width="739" height="1600" alt="image" src="https://github.com/user-attachments/assets/b9f1c1fc-1867-485e-8df2-dc3ce9d51c0a" />
<img width="739" height="1600" alt="image" src="https://github.com/user-attachments/assets/05bb9e25-db33-40e1-9e72-3dc22633a989" />
