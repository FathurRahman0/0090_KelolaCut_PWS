const { Op } = require("sequelize");
const db = require("../models");
const { AppError, sendError, toId } = require("../utils/appError");
const { optionalDate, sumOf } = require("../utils/dateHelper");
const { KATEGORI_OPERASIONAL } = require("../utils/constants");

const Expense = db.Expense;
const SalaryPayment = db.SalaryPayment;
const StockMovement = db.StockMovement;

const TIDAK_DITEMUKAN = "Data pengeluaran tidak ditemukan";

// Relasi untuk mengetahui apakah pengeluaran berasal dari pembayaran gaji atau pembelian stok
const includeRelasi = [
    { model: SalaryPayment, as: "salaryPayment", attributes: ["id_salary_payment"], required: false },
    { model: StockMovement, as: "stockMovements", attributes: ["id_movement"], required: false }
];

// Menandai asal pengeluaran: "gaji", "stok", atau null (pengeluaran biasa)
function toResponse(expense) {
    const data = expense.toJSON();
    let terhubung = null;
    if (data.salaryPayment) terhubung = "gaji";
    else if (data.stockMovements && data.stockMovements.length > 0) terhubung = "stok";

    delete data.salaryPayment;
    delete data.stockMovements;
    return { ...data, terhubung };
}

async function findExpenseResponse(id) {
    const expense = await Expense.findByPk(toId(id, "Data pengeluaran"), {
        include: includeRelasi
    });
    if (!expense) throw new AppError(TIDAK_DITEMUKAN, 404);
    return { expense, data: toResponse(expense) };
}

async function getCategories(req, res) {
    return res.status(200).json({
        success: true,
        message: "Daftar kategori pengeluaran.",
        data: KATEGORI_OPERASIONAL
    });
}

// Filter: search (nama), kategori, start, end
async function getAll(req, res) {
    try {
        const { search, kategori, start, end } = req.query;

        const conditions = [];
        const awal = optionalDate(start, "Tanggal awal");
        const akhir = optionalDate(end, "Tanggal akhir");

        if (awal && akhir && awal > akhir) {
            throw new AppError("Tanggal awal tidak boleh setelah tanggal akhir", 400);
        }
        if (awal) conditions.push({ tanggal: { [Op.gte]: awal } });
        if (akhir) conditions.push({ tanggal: { [Op.lte]: akhir } });
        if (search) conditions.push({ nama_pengeluaran: { [Op.iLike]: `%${search}%` } });
        if (kategori) conditions.push({ kategori });

        const rows = await Expense.findAll({
            where: { [Op.and]: conditions },
            include: includeRelasi,
            order: [["tanggal", "DESC"], ["id_expense", "DESC"]]
        });

        const items = rows.map(toResponse);

        return res.status(200).json({
            success: true,
            message: "Daftar pengeluaran.",
            data: { total: sumOf(items, "jumlah"), items }
        });

    } catch (error) {
        return sendError(res, error);
    }
}

async function getById(req, res) {
    try {
        const { data } = await findExpenseResponse(req.params.id);

        return res.status(200).json({
            success: true,
            message: "Detail pengeluaran.",
            data
        });

    } catch (error) {
        return sendError(res, error);
    }
}

async function create(req, res) {
    try {
        const payload = req.body;

        const expense = await Expense.create({
            id_user: req.user.id_user,
            nama_pengeluaran: payload.nama_pengeluaran,
            kategori: payload.kategori,
            jumlah: payload.jumlah,
            tanggal: payload.tanggal,
            metode_pembayaran: payload.metode_pembayaran || null,
            catatan: payload.catatan || null
        });

        const { data } = await findExpenseResponse(expense.id_expense);

        return res.status(201).json({
            success: true,
            message: "Pengeluaran berhasil ditambahkan.",
            data
        });

    } catch (error) {
        return sendError(res, error);
    }
}

// Aturan:
// - pengeluaran dari gaji           -> tidak boleh diubah
// - pengeluaran dari pembelian stok -> hanya nominal, tanggal, metode, dan keterangan
async function update(req, res) {
    try {
        const payload = req.body;

        const { expense, data: current } = await findExpenseResponse(req.params.id);

        if (current.terhubung === "gaji") {
            throw new AppError(
                "Pengeluaran gaji tidak dapat diubah. Kelola melalui Pembayaran Gaji.",
                403
            );
        }

        const fields = {
            jumlah: payload.jumlah,
            tanggal: payload.tanggal,
            metode_pembayaran: payload.metode_pembayaran || null,
            catatan: payload.catatan || null
        };
        if (current.terhubung === null) {
            fields.nama_pengeluaran = payload.nama_pengeluaran;
            fields.kategori = payload.kategori;
        }

        await expense.update(fields);
        const { data } = await findExpenseResponse(expense.id_expense);

        return res.status(200).json({
            success: true,
            message: "Pengeluaran berhasil diperbarui.",
            data
        });

    } catch (error) {
        return sendError(res, error);
    }
}

// Pengeluaran yang terhubung ke gaji atau stok tidak boleh dihapus langsung
async function remove(req, res) {
    try {
        const { expense, data: current } = await findExpenseResponse(req.params.id);

        if (current.terhubung === "gaji") {
            throw new AppError(
                "Pengeluaran gaji tidak dapat dihapus. Kelola melalui Pembayaran Gaji.",
                403
            );
        }
        if (current.terhubung === "stok") {
            throw new AppError(
                "Pengeluaran pembelian barang terhubung dengan stok dan tidak dapat dihapus.",
                403
            );
        }

        await expense.destroy();

        return res.status(200).json({
            success: true,
            message: "Pengeluaran berhasil dihapus.",
            data: { id_expense: expense.id_expense }
        });

    } catch (error) {
        return sendError(res, error);
    }
}

module.exports = { getCategories, getAll, getById, create, update, remove };
