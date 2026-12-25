require("dotenv").config();

const path = require("path");
const express = require("express");
const connectDatabase = require("./config/db");
const chatRoutes = require("./routes/chatRoutes");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Tampilan UI Chatbot di halaman utama "/" (langsung tampil tanpa menunggu DB)
app.use(express.static(path.join(__dirname, "public")));
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Dokumentasi Swagger dapat diakses tanpa login dan tanpa koneksi database.
app.use(require("./docs/swagger"));

// Foto yang disimpan lokal (mode pengembangan). Di production foto ada di Supabase Storage.
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Endpoint AI Chatbot (tetap responsif walau koneksi DB sedang lambat)
app.use("/api/chat", chatRoutes);

let databaseReady = false;
let databasePromise = null;

app.use(async (req, res, next) => {
    try {
        if (!databaseReady) {
            if (!databasePromise) {
                databasePromise = connectDatabase();
            }

            await databasePromise;
            databaseReady = true;
        }

        next();
    } catch (error) {
        console.error("Database initialization failed:", error.message);

        databasePromise = null;

        return res.status(500).json({
            success: false,
            message: "Database initialization failed."
        });
    }
});

// Cek server dan koneksi database
app.get("/health", (req, res) => {
    return res.status(200).json({
        success: true,
        message: "KelolaCut API berjalan",
        database: "connected",
        waktu: new Date().toISOString()
    });
});

app.use("/api", require("./routes/api"));

// Endpoint tidak ditemukan
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Endpoint tidak ditemukan"
    });
});

// Penanganan error umum
app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Format JSON tidak valid"
        });
    }

    console.error(err);

    return res.status(500).json({
        success: false,
        message: "Terjadi kesalahan pada server. Silakan coba lagi."
    });
});

// Jalankan server ketika index.js dieksekusi langsung di komputer lokal.
// Vercel tetap dapat mengimpor app tanpa membuka port tambahan.
if (require.main === module && !process.env.VERCEL) {
    const port = process.env.PORT || 3000;
    app.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);
        console.log(`Chatbot UI: http://localhost:${port}/`);
        console.log(`Swagger UI: http://localhost:${port}/api-docs`);
    });
}

module.exports = app;