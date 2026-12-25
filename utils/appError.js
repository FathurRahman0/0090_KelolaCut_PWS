// Error dengan kode status HTTP, dilempar dari service dan ditangkap di controller.
class AppError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
    }
}

// Dipakai di blok catch pada controller
const sendError = (res, err) => {
    if (err.name === "SequelizeUniqueConstraintError") {
        return res.status(409).json({ success: false, message: "Data sudah ada." });
    }
    if (err.name === "SequelizeForeignKeyConstraintError") {
        return res.status(409).json({
            success: false,
            message: "Data masih digunakan oleh data lain."
        });
    }

    const statusCode = err.statusCode || 500;

    // Error 5xx yang sengaja dibuat (AppError, misalnya penyimpanan cloud gagal)
    // tetap menampilkan pesannya. Error tak terduga disamarkan agar tidak membocorkan detail.
    if (err.name === "AppError" && statusCode >= 500) {
        console.error(err.message);
        return res.status(statusCode).json({ success: false, message: err.message });
    }

    if (statusCode >= 500) {
        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server. Silakan coba lagi."
        });
    }
    return res.status(statusCode).json({ success: false, message: err.message });
};

// Mengubah parameter :id menjadi angka. Jika bukan angka, dianggap data tidak ditemukan.
const toId = (value, label = "Data") => {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) {
        throw new AppError(`${label} tidak ditemukan`, 404);
    }
    return id;
};

module.exports = { AppError, sendError, toId };
