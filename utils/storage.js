const fs = require("fs");
const path = require("path");
const { AppError } = require("./appError");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
const FOLDER = "barbers";

// Konfigurasi dibaca saat dipakai (bukan saat file dimuat) agar mudah diuji.
const supabaseConfig = () => {
    const url = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
    const key = process.env.SUPABASE_KEY || "";
    const bucket = process.env.SUPABASE_BUCKET || "";
    if (!url || !key || !bucket) return null;
    return { url, key, bucket };
};

// Header untuk Supabase Storage. Key lama (service_role) berbentuk JWT dan boleh
// dikirim sebagai Bearer; key baru (sb_secret_...) cukup lewat header apikey.
const supabaseHeaders = (cfg, extra = {}) => {
    const headers = { apikey: cfg.key, ...extra };
    if (cfg.key.startsWith("eyJ")) headers.Authorization = `Bearer ${cfg.key}`;
    return headers;
};

const publicPrefix = (cfg) => `${cfg.url}/storage/v1/object/public/${cfg.bucket}/`;

// Mengenali jenis gambar dari isi file (bukan dari nama atau Content-Type kiriman klien)
function detectImageType(buffer) {
    if (!buffer || buffer.length < 12) return null;

    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return { ext: "jpg", mime: "image/jpeg" };
    }
    const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (png.every((byte, i) => buffer[i] === byte)) {
        return { ext: "png", mime: "image/png" };
    }
    if (
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP"
    ) {
        return { ext: "webp", mime: "image/webp" };
    }
    return null;
}

// Di Vercel disk bersifat sementara, jadi penyimpanan cloud (Supabase) wajib dikonfigurasi.
function isConfigured() {
    return Boolean(supabaseConfig()) || !process.env.VERCEL;
}

// Menyimpan file dan mengembalikan alamat yang disimpan di kolom foto
async function saveFile(buffer, filename, mime) {
    const cfg = supabaseConfig();
    const objectPath = `${FOLDER}/${filename}`;

    if (cfg) {
        const response = await fetch(
            `${cfg.url}/storage/v1/object/${cfg.bucket}/${objectPath}`,
            {
                method: "POST",
                headers: supabaseHeaders(cfg, {
                    "Content-Type": mime,
                    "x-upsert": "false"
                }),
                body: buffer
            }
        );

        if (!response.ok) {
            console.error("Upload Supabase gagal:", response.status, await response.text());
            throw new AppError("Gagal menyimpan foto ke penyimpanan cloud.", 502);
        }
        return `${publicPrefix(cfg)}${objectPath}`;
    }

    // Mode lokal (pengembangan)
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer);
    return `/uploads/${filename}`;
}

// Menghapus file lama. Kegagalan tidak boleh menggagalkan permintaan utama.
async function removeFile(url) {
    if (!url) return;

    try {
        const cfg = supabaseConfig();

        if (cfg && url.startsWith(publicPrefix(cfg))) {
            const objectPath = url.slice(publicPrefix(cfg).length);
            const response = await fetch(
                `${cfg.url}/storage/v1/object/${cfg.bucket}/${objectPath}`,
                { method: "DELETE", headers: supabaseHeaders(cfg) }
            );
            if (!response.ok) {
                console.error("Hapus file Supabase gagal:", response.status);
            }
            return;
        }

        if (url.startsWith("/uploads/")) {
            const target = path.join(UPLOAD_DIR, path.basename(url));
            if (fs.existsSync(target)) fs.unlinkSync(target);
        }
    } catch (error) {
        console.error("Gagal menghapus file foto:", error.message);
    }
}

module.exports = { UPLOAD_DIR, detectImageType, isConfigured, saveFile, removeFile };
