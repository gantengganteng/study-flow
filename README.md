# Studyflow – AI Student Productivity App

Aplikasi manajemen tugas dan produktivitas belajar dengan desain **Apple Liquid Glass UI/UX**, penyimpanan data lokal (`data/studyflow-db.json` + sinkronisasi browser), Focus Timer Pomodoro berbasis timestamp, Study Calendar, Progress Tracking, dan AI Assistant menggunakan **Google Gemini API** melalui backend Node.js.

## Cara Pakai (Satu Folder)

1. Buka terminal di dalam folder `studyflow`.
2. Install dependensi:
   ```bash
   npm install
   ```
3. Buka file `.env` lalu masukkan API Key dari Google AI Studio:
   ```env
   GEMINI_API_KEY=AIzaSy_api_key_kamu
   PORT=3000
   ```
4. Jalankan aplikasi:
   ```bash
   npm start
   ```
5. Buka browser ke `http://localhost:3000`.
