# 🤖 Simi - WhatsApp Assistant & Sticker Bot

Simi adalah bot WhatsApp serbaguna yang dirancang untuk menjadi asisten virtual yang cerdas, interaktif, dan asik diajak ngobrol. Dilengkapi dengan **Google Gemini AI**, **Google Search Grounding**, dan **Pembuat Stiker Otomatis**, Simi siap melayani grup maupun obrolan pribadi Anda selama 24 jam nonstop.

## ✨ Fitur Utama

### 1. 🎭 Dual Persona AI (Cowo / Cewe)
Simi bukan sekadar bot kaku. Anda bisa memilih gaya bicara Simi sesuai selera!
* **Persona Cowo (Default):** Menggunakan bahasa gaul ala tongkrongan (lo-gue, bro), santai, dan sedikit tengil ala remaja laki-laki.
* **Persona Cewe:** Ramah, imut, dan suportif (menggunakan panggilan bestie/cantik).
* *Cara ubah:* Ketik `.persona cowo` atau `.persona cewe`.

### 2. 🔍 Real-Time Google Search (Grounding)
Simi tidak pernah ketinggalan zaman. Jika Anda menanyakan berita hari ini, skor pertandingan semalam, atau harga emas terkini, Simi akan secara otomatis **mencari jawabannya di Google Search** dan merangkumnya untuk Anda! Namun untuk pertanyaan logika/koding, Simi akan menjawab menggunakan otaknya sendiri agar lebih cepat.

### 3. 🖼️ Sticker Generator Super Cepat
Ingin buat stiker WA tanpa aplikasi tambahan? Kirim saja **Gambar** atau **Video pendek** (maksimal 10 detik) lalu berikan *caption* `.sticker` atau `.s`. Simi akan otomatis menyulapnya menjadi stiker transparan dengan Metadata kustom (*Pack Name: mufiens, Author: maliq*).

### 4. 🧠 Memori Konteks & Caching
Simi mengingat obrolan Anda! Anda bisa mengobrol panjang lebar dan Simi akan mengingat konteks dari 20 pesan terakhir Anda (reset otomatis dalam 30 menit). Selain itu, untuk pertanyaan yang persis sama, Simi akan menjawab secara instan menggunakan memori *Cache* tanpa membebani server AI.

### 5. 🛡️ Sistem Anti-Spam & Quota Limit
Anda tidak perlu khawatir bot akan error karena di-*spam*. Simi dilengkapi sistem keamanan tingkat lanjut:
* **Cooldown:** Jeda 2 detik antar pesan per pengguna.
* **Smart Quota:** Maksimal 200 percakapan AI per 3 jam per pengguna. Jika melewati batas, Simi akan dengan sopan menyuruh pengguna tersebut beristirahat.

---

## 🛠️ Tech Stack & Konfigurasi
* **Engine:** Node.js & TypeScript (Strict Mode)
* **WhatsApp Library:** Baileys (WebSockets)
* **AI Provider:** Google Gemini API (Gemini 2.5 Flash)
* **Media Processing:** FFmpeg & Sharp

## 🚀 Cara Menjalankan

1. Pastikan Anda telah meng-install Node.js dan FFmpeg.
2. Lakukan clone pada repository ini.
3. Jalankan `npm install`.
4. Buat file `.env` dan masukkan `GEMINI_API_KEY` Anda.
5. Jalankan `npm run dev` untuk development, atau `npm run build && npm start` untuk production.
6. Scan QR Code yang muncul di terminal menggunakan WhatsApp Anda. Simi siap bertugas!
