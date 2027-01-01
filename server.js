require("dotenv").config();
const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "studyflow-db.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_DB = {
  tasks: [
    {
      id: "task-1",
      title: "Laporan Praktikum Basis Data (MK SBD)",
      description: "Susun ERD, normalisasi 3NF, dan query SQL untuk Sistem Informasi Toko Kelontong.",
      deadlineDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      deadlineTime: "21:00",
      priority: "HIGH",
      completed: false,
      createdAt: Date.now() - 86400000 * 2,
      completedAt: null
    },
    {
      id: "task-2",
      title: "Latihan Subnetting & NAT",
      description: "Kerjakan 10 soal CIDR dan konfigurasi NAT pada Cisco Packet Tracer.",
      deadlineDate: new Date(Date.now() + 6 * 86400000).toISOString().slice(0, 10),
      deadlineTime: "17:00",
      priority: "MEDIUM",
      completed: false,
      createdAt: Date.now() - 86400000,
      completedAt: null
    },
    {
      id: "task-3",
      title: "Riset Referensi Visual DreadOut 5",
      description: "Kumpulkan moodboard pencahayaan & atmosfer arsitektur klasik.",
      deadlineDate: new Date(Date.now() + 12 * 86400000).toISOString().slice(0, 10),
      deadlineTime: "20:00",
      priority: "LOW",
      completed: false,
      createdAt: Date.now(),
      completedAt: null
    }
  ],
  focusHistory: [],
  chatHistory: [
    {
      id: "welcome-1",
      role: "assistant",
      text: "Halo! Saya RUSDI AI Assistant Studyflow. Tanyakan jadwal belajar, urutan prioritas tugas, analisis deadline, atau minta saya memecah tugas besar menjadi langkah kecil.",
      timestamp: Date.now()
    }
  ]
};

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2), "utf-8");
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
}

function getApiKey() {
  return (process.env.GEMINI_API_KEY || "").trim();
}

function isApiKeyConfigured() {
  const key = getApiKey();
  return key.length > 0 && !key.includes("masukkan_api_key");
}

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (req, res) => {
  res.json({
    ok: true,
    apiKeyConfigured: isApiKeyConfigured(),
    model: "gemini-2.5-flash"
  });
});

app.get("/api/data", (req, res) => {
  res.json(readDB());
});

app.put("/api/data", (req, res) => {
  const current = readDB();
  const next = {
    tasks: Array.isArray(req.body.tasks) ? req.body.tasks : current.tasks,
    focusHistory: Array.isArray(req.body.focusHistory) ? req.body.focusHistory : current.focusHistory,
    chatHistory: Array.isArray(req.body.chatHistory) ? req.body.chatHistory : current.chatHistory
  };
  writeDB(next);
  res.json({ ok: true, data: next });
});

app.post("/api/chat", async (req, res) => {
  if (!isApiKeyConfigured()) {
    return res.status(400).json({
      error: "GEMINI_API_KEY belum diisi di file .env. Silakan isi API Key dari Google AI Studio lalu restart server."
    });
  }

  try {
    const { message, tasksContext = [], history = [] } = req.body;
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Pesan tidak boleh kosong." });
    }

    const ai = new GoogleGenAI({ apiKey: getApiKey() });

    const systemPrompt = `Kamu adalah AI Assistant resmi di aplikasi produktivitas belajar Studyflow.
Bantu pengguna dalam:
1. Membuat jadwal belajar berdasarkan daftar tugas.
2. Merekomendasikan tugas yang harus dikerjakan lebih dulu.
3. Menganalisis deadline dan memberi peringatan jika ada beberapa tugas berdekatan.
4. Menyusun rencana belajar harian/mingguan.
5. Memberi tips fokus, menjelaskan materi pelajaran, dan motivasi belajar.
6. Membagi tugas besar menjadi langkah kecil yang konkret.
Jawab dengan Bahasa Indonesia yang jelas, ramah, terstruktur, dan ringkas.`;

    const recentHistory = Array.isArray(history)
      ? history
          .slice(-8)
          .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text}`)
          .join("\n")
      : "";

    const prompt = `${systemPrompt}

Waktu sekarang (ISO): ${new Date().toISOString()}
Daftar tugas pengguna:
${JSON.stringify(tasksContext, null, 2)}

${recentHistory ? `Riwayat chat:\n${recentHistory}\n` : ""}
Pertanyaan pengguna:
${message.trim()}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt
    });

    res.json({ reply: response.text || "Tidak ada respons teks dari Gemini." });
  } catch (error) {
    console.error("Gemini API error:", error);
    res.status(500).json({
      error: "Gagal terhubung ke Google Gemini API. Periksa GEMINI_API_KEY di .env, kuota, dan koneksi internet."
    });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log("==================================================");
  console.log(`Studyflow berjalan di http://localhost:${PORT}`);
  console.log(`Status GEMINI_API_KEY: ${isApiKeyConfigured() ? "TERPASANG" : "BELUM DIISI (.env)"}`);
  console.log("==================================================");
});
