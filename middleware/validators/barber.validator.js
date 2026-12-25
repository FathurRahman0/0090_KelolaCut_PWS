const { body } = require("express-validator");

const DATE = { format: "YYYY-MM-DD", strictMode: true };

const barberFields = [
    body("nama")
        .trim()
        .notEmpty().withMessage("Nama karyawan wajib diisi").bail()
        .isLength({ max: 100 }).withMessage("Nama karyawan maksimal 100 karakter"),
    body("no_telepon")
        .optional({ values: "falsy" })
        .trim()
        .matches(/^\+?[0-9]{8,15}$/)
        .withMessage("Nomor telepon tidak valid (hanya angka, 8 sampai 15 digit)"),
    body("alamat").optional({ values: "falsy" }).trim(),
    body("tanggal_bergabung")
        .notEmpty().withMessage("Tanggal mulai bekerja wajib diisi").bail()
        .isDate(DATE).withMessage("Tanggal mulai bekerja harus berformat YYYY-MM-DD")
];

const createBarberValidation = [...barberFields];

const updateBarberValidation = [
    ...barberFields,
    body("status_aktif")
        .optional()
        .isBoolean().withMessage("Status aktif harus true atau false")
        .toBoolean()
];

const updateStatusValidation = [
    body("status_aktif")
        .exists().withMessage("Status aktif wajib diisi").bail()
        .isBoolean().withMessage("Status aktif harus true atau false")
        .toBoolean()
];

const changeSalaryValidation = [
    body("gaji_baru")
        .notEmpty().withMessage("Nominal gaji baru wajib diisi").bail()
        .isFloat({ gt: 0 }).withMessage("Nominal gaji harus berupa angka lebih dari 0")
        .toFloat(),
    body("tanggal_perubahan")
        .optional({ values: "falsy" })
        .isDate(DATE).withMessage("Tanggal perubahan harus berformat YYYY-MM-DD")
];

module.exports = {
    createBarberValidation,
    updateBarberValidation,
    updateStatusValidation,
    changeSalaryValidation
};
