const { body } = require("express-validator");

const incomeValidation = [
    body("sumber")
        .trim()
        .notEmpty().withMessage("Sumber pemasukan wajib diisi").bail()
        .isLength({ max: 100 }).withMessage("Sumber pemasukan maksimal 100 karakter"),
    body("jumlah")
        .notEmpty().withMessage("Nominal pemasukan wajib diisi").bail()
        .isFloat({ gt: 0 }).withMessage("Nominal pemasukan harus berupa angka lebih dari 0")
        .toFloat(),
    body("tanggal")
        .notEmpty().withMessage("Tanggal wajib diisi").bail()
        .isDate({ format: "YYYY-MM-DD", strictMode: true })
        .withMessage("Tanggal harus berformat YYYY-MM-DD"),
    body("metode_pembayaran").optional({ values: "falsy" }).trim().isLength({ max: 50 })
        .withMessage("Metode penerimaan maksimal 50 karakter"),
    body("catatan").optional({ values: "falsy" }).trim()
];

module.exports = { incomeValidation };
