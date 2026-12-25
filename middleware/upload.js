const multer = require("multer");
const { AppError, sendError } = require("../utils/appError");

const MAX_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

// File ditampung di memori lalu diteruskan ke penyimpanan (lokal atau cloud)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_SIZE, files: 1 },
    fileFilter: (req, file, cb) => {
        if (!ALLOWED.has(file.mimetype)) {
            return cb(new AppError("Format foto harus JPG, PNG, atau WEBP.", 400));
        }
        cb(null, true);
    }
});

// Mengubah error Multer menjadi response JSON yang rapi
const uploadFoto = (req, res, next) => {
    upload.single("foto")(req, res, (err) => {
        if (!err) return next();

        if (err instanceof multer.MulterError) {
            if (err.code === "LIMIT_FILE_SIZE") {
                return sendError(res, new AppError("Ukuran foto maksimal 2 MB.", 400));
            }
            if (err.code === "LIMIT_UNEXPECTED_FILE") {
                return sendError(res, new AppError('Kirim file pada field bernama "foto".', 400));
            }
            return sendError(res, new AppError(err.message, 400));
        }
        return sendError(res, err);
    });
};

module.exports = uploadFoto;
