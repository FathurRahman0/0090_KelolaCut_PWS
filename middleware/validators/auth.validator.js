const { body } = require("express-validator");

const email = body("email")
    .trim()
    .notEmpty().withMessage("Email wajib diisi").bail()
    .isEmail().withMessage("Format email tidak valid")
    .customSanitizer((value) => value.toLowerCase());

const registerValidation = [
    body("nama")
        .trim()
        .notEmpty().withMessage("Nama lengkap wajib diisi").bail()
        .isLength({ max: 100 }).withMessage("Nama lengkap maksimal 100 karakter"),
    email,
    body("password")
        .notEmpty().withMessage("Password wajib diisi").bail()
        .isLength({ min: 6 }).withMessage("Password minimal 6 karakter"),
    body("konfirmasi_password")
        .notEmpty().withMessage("Konfirmasi password wajib diisi").bail()
        .custom((value, { req }) => value === req.body.password)
        .withMessage("Konfirmasi password tidak sama dengan password")
];

const loginValidation = [
    email,
    body("password").notEmpty().withMessage("Password wajib diisi")
];

const refreshValidation = [
    body("refreshToken").notEmpty().withMessage("Refresh token wajib diisi")
];

module.exports = { registerValidation, loginValidation, refreshValidation };
