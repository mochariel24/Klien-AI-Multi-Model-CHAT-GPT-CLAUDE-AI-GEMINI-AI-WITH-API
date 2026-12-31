# Audit PDF dan implementasi

Dokumen sumber: AplikasiKlienAI (1).pdf (19 halaman).

## Ketentuan yang diambil dari dokumen

- Aplikasi React Native / Expo dengan TypeScript.
- Pilihan model dari OpenAI (ChatGPT), Anthropic Claude, dan Google Gemini.
- BYOK: pengguna memasukkan kunci provider sendiri.
- Pemisahan penyimpanan kunci aman, riwayat SQLite, dan adaptor provider.
- SQLite menyimpan daftar percakapan dan pesan beserta role, model, waktu, dan relasi ke percakapan.
- Kirim pesan, tampilkan jawaban dan status proses, muat riwayat, serta tangani kegagalan API tanpa membocorkan kunci.
- Jawaban assistant dirender sebagai Markdown; blok kode dapat disalin.

## Catatan audit terhadap contoh PDF

1. Potongan kode pada beberapa halaman dipisah dan terbungkus di dalam PDF, sehingga nama fungsi, impor, serta batas antarberkas perlu dirangkai ulang sebelum dapat dipakai sebagai proyek.
2. Contoh berfokus pada skema database, SecureStore, adaptor generateText, dan layar chat. Navigasi daftar percakapan serta UI pengelolaan kunci perlu dilengkapi agar aplikasi dapat digunakan end-to-end.
3. Contoh model dan versi paket di dokumen dapat berubah atau tidak tersedia untuk setiap akun. Implementasi memakai pilihan model dari katalog AI SDK saat proyek disusun; akses tetap bergantung pada provider, wilayah, akun, dan model yang masih aktif.
4. Pesan kesalahan SDK dapat memuat detail HTTP atau credential. Implementasi tidak mencetak objek error dan menyamarkan pola credential serta kunci aktif sebelum teks error ditampilkan.

## Pemetaan implementasi

| Ketentuan | Implementasi |
| --- | --- |
| Expo + TypeScript | Expo SDK 58, Expo Router, TypeScript strict |
| Kunci terpisah dari data chat | src/services/secureKeyStore.ts memakai SecureStore |
| SQLite lokal | src/services/database.ts; tabel threads dan messages; foreign key cascade |
| Adapter API terpisah | src/services/ai/providers/openai.ts, anthropic.ts, google.ts |
| Pemanggilan model | src/services/ai/generateReply.ts melalui AI SDK generateText |
| UI multi-model | app/chat/[threadId].tsx |
| Pengelolaan kunci | app/settings.tsx; state hanya menyimpan status ada/tidak, bukan isi kunci |
| Markdown dan clipboard | src/components/MarkdownMessage.tsx memakai react-native-markdown-display dan expo-clipboard |
| Skrip Windows | Start-App.cmd, start.ps1, Install-Dependencies.cmd |

## Batas yang perlu diketahui

Kunci API dan koneksi jaringan belum dapat diuji tanpa kunci milik pengguna. Model yang tercantum adalah preset; provider dapat mengganti nama, menonaktifkan, atau membatasi model pada akun tertentu. Pengguna dapat mengganti model pada src/constants/providers.ts jika perlu.
