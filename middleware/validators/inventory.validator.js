const { body } = require("express-validator");

const DATE = { format: "YYYY-MM-DD", strictMode: true };

const itemFields = [
    body("nama_barang")
        .trim()
        .notEmpty().withMessage("Nama barang wajib diisi").bail()
        .isLength({ max: 150 }).withMessage("Nama barang maksimal 150 karakter"),
    body("kategori").optional({ values: "falsy" }).trim().isLength({ max: 50 })
        .withMessage("Kategori maksimal 50 karakter"),
    body("satuan").optional({ values: "falsy" }).trim().isLength({ max: 30 })
        .withMessage("Satuan maksimal 30 karakter"),
    body("harga_beli")
        .optional({ values: "falsy" })
        .isFloat({ min: 0 }).withMessage("Harga beli harus berupa angka dan tidak negatif")
        .toFloat(),
    body("stok_minimum")
        .optional({ values: "falsy" })
        .isInt({ min: 0 }).withMessage("Stok minimum harus berupa bilangan bulat dan tidak negatif")
        .toInt()
];

const createItemValidation = [
    ...itemFields,
    body("jumlah_stok")
        .optional({ values: "falsy" })
        .isInt({ min: 0 }).withMessage("Jumlah stok harus berupa bilangan bulat dan tidak negatif")
        .toInt()
];

const updateItemValidation = [
    ...itemFields,
    body("status_aktif")
        .optional()
        .isBoolean().withMessage("Status aktif harus true atau false")
        .toBoolean()
];

const stockInValidation = [
    body("jumlah")
        .notEmpty().withMessage("Jumlah stok masuk wajib diisi").bail()
        .isInt({ min: 1 }).withMessage("Jumlah harus berupa bilangan bulat lebih dari 0")
        .toInt(),
    body("tanggal").optional({ values: "falsy" })
        .isDate(DATE).withMessage("Tanggal harus berformat YYYY-MM-DD"),
    body("catatan").optional({ values: "falsy" }).trim(),
    body("dari_pembelian")
        .optional()
        .isBoolean().withMessage("Dari pembelian harus true atau false")
        .toBoolean(),
    body("harga_beli_satuan")
        .optional({ values: "falsy" })
        .isFloat({ gt: 0 }).withMessage("Harga beli per satuan harus lebih dari 0")
        .toFloat(),
    body("metode_pembayaran").optional({ values: "falsy" }).trim().isLength({ max: 50 })
        .withMessage("Metode pembayaran maksimal 50 karakter")
];

const stockOutValidation = [
    body("jumlah")
        .notEmpty().withMessage("Jumlah stok keluar wajib diisi").bail()
        .isInt({ min: 1 }).withMessage("Jumlah harus berupa bilangan bulat lebih dari 0")
        .toInt(),
    body("tanggal").optional({ values: "falsy" })
        .isDate(DATE).withMessage("Tanggal harus berformat YYYY-MM-DD"),
    body("catatan").optional({ values: "falsy" }).trim()
];

module.exports = {
    createItemValidation,
    updateItemValidation,
    stockInValidation,
    stockOutValidation
};
