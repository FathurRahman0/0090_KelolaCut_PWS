const { body } = require("express-validator");
const { KATEGORI_OPERASIONAL, KATEGORI_GAJI } = require("../../utils/constants");

const expenseValidation = [
    body("nama_pengeluaran")
        .trim()
        .notEmpty().withMessage("Nama pengeluaran wajib diisi").bail()
        .isLength({ max: 150 }).withMessage("Nama pengeluaran maksimal 150 karakter"),
    body("kategori")
        .trim()
        .notEmpty().withMessage("Kategori wajib dipilih").bail()
        .custom((value) => value !== KATEGORI_GAJI)
        .withMessage("Kategori Gaji hanya dibuat oleh sistem melalui Pembayaran Gaji").bail()
        .isIn(KATEGORI_OPERASIONAL)
        .withMessage(`Kategori harus salah satu dari: ${KATEGORI_OPERASIONAL.join(", ")}`),
    body("jumlah")
        .notEmpty().withMessage("Nominal pengeluaran wajib diisi").bail()
        .isFloat({ gt: 0 }).withMessage("Nominal pengeluaran harus berupa angka lebih dari 0")
        .toFloat(),
    body("tanggal")
        .notEmpty().withMessage("Tanggal wajib diisi").bail()
        .isDate({ format: "YYYY-MM-DD", strictMode: true })
        .withMessage("Tanggal harus berformat YYYY-MM-DD"),
    body("metode_pembayaran").optional({ values: "falsy" }).trim().isLength({ max: 50 })
        .withMessage("Metode pembayaran maksimal 50 karakter"),
    body("catatan").optional({ values: "falsy" }).trim()
];

module.exports = { expenseValidation };
