const { body, query } = require("express-validator");

const PERIODE = /^\d{4}-(0[1-9]|1[0-2])$/;

const createPaymentValidation = [
    body("id_barber")
        .notEmpty().withMessage("Karyawan wajib dipilih").bail()
        .isInt({ min: 1 }).withMessage("Karyawan tidak valid")
        .toInt(),
    body("periode")
        .notEmpty().withMessage("Periode gaji wajib dipilih").bail()
        .matches(PERIODE).withMessage("Periode harus berformat YYYY-MM"),
    body("tanggal_pembayaran")
        .optional({ values: "falsy" })
        .isDate({ format: "YYYY-MM-DD", strictMode: true })
        .withMessage("Tanggal pembayaran harus berformat YYYY-MM-DD")
];

const updatePaymentValidation = [
    body("tanggal_pembayaran")
        .notEmpty().withMessage("Tanggal pembayaran wajib diisi").bail()
        .isDate({ format: "YYYY-MM-DD", strictMode: true })
        .withMessage("Tanggal pembayaran harus berformat YYYY-MM-DD")
];

const overviewValidation = [
    query("periode")
        .notEmpty().withMessage("Periode gaji wajib diisi").bail()
        .matches(PERIODE).withMessage("Periode harus berformat YYYY-MM")
];

const listPaymentValidation = [
    query("periode")
        .optional({ values: "falsy" })
        .matches(PERIODE).withMessage("Periode harus berformat YYYY-MM"),
    query("barberId")
        .optional({ values: "falsy" })
        .isInt({ min: 1 }).withMessage("Karyawan tidak valid")
];

module.exports = {
    createPaymentValidation,
    updatePaymentValidation,
    overviewValidation,
    listPaymentValidation
};
