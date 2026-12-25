const { Op } = require("sequelize");
const db = require("../models");
const { AppError, sendError, toId } = require("../utils/appError");
const { optionalDate, sumOf } = require("../utils/dateHelper");

const Income = db.Income;

const TIDAK_DITEMUKAN = "Data pemasukan tidak ditemukan";

// Filter: search/sumber (nama sumber), start, end (rentang tanggal)
async function getAll(req, res) {
    try {
        const { search, sumber, start, end } = req.query;

        const conditions = [];
        const awal = optionalDate(start, "Tanggal awal");
        const akhir = optionalDate(end, "Tanggal akhir");

        if (awal && akhir && awal > akhir) {
            throw new AppError("Tanggal awal tidak boleh setelah tanggal akhir", 400);
        }
        if (awal) conditions.push({ tanggal: { [Op.gte]: awal } });
        if (akhir) conditions.push({ tanggal: { [Op.lte]: akhir } });
        if (search) conditions.push({ sumber: { [Op.iLike]: `%${search}%` } });
        if (sumber) conditions.push({ sumber: { [Op.iLike]: sumber } });

        const rows = await Income.findAll({
            where: { [Op.and]: conditions },
            order: [["tanggal", "DESC"], ["id_income", "DESC"]]
        });

        const items = rows.map((r) => r.toJSON());

        return res.status(200).json({
            success: true,
            message: "Daftar pemasukan.",
            data: { total: sumOf(items, "jumlah"), items }
        });

    } catch (error) {
        return sendError(res, error);
    }
}

async function getById(req, res) {
    try {
        const income = await Income.findByPk(toId(req.params.id, "Data pemasukan"));
        if (!income) throw new AppError(TIDAK_DITEMUKAN, 404);

        return res.status(200).json({
            success: true,
            message: "Detail pemasukan.",
            data: income.toJSON()
        });

    } catch (error) {
        return sendError(res, error);
    }
}

async function create(req, res) {
    try {
        const payload = req.body;

        const income = await Income.create({
            id_user: req.user.id_user,
            sumber: payload.sumber,
            jumlah: payload.jumlah,
            tanggal: payload.tanggal,
            metode_pembayaran: payload.metode_pembayaran || null,
            catatan: payload.catatan || null
        });

        return res.status(201).json({
            success: true,
            message: "Pemasukan berhasil ditambahkan.",
            data: income.toJSON()
        });

    } catch (error) {
        return sendError(res, error);
    }
}

async function update(req, res) {
    try {
        const payload = req.body;

        const income = await Income.findByPk(toId(req.params.id, "Data pemasukan"));
        if (!income) throw new AppError(TIDAK_DITEMUKAN, 404);

        await income.update({
            sumber: payload.sumber,
            jumlah: payload.jumlah,
            tanggal: payload.tanggal,
            metode_pembayaran: payload.metode_pembayaran || null,
            catatan: payload.catatan || null
        });

        return res.status(200).json({
            success: true,
            message: "Pemasukan berhasil diperbarui.",
            data: income.toJSON()
        });

    } catch (error) {
        return sendError(res, error);
    }
}

async function remove(req, res) {
    try {
        const income = await Income.findByPk(toId(req.params.id, "Data pemasukan"));
        if (!income) throw new AppError(TIDAK_DITEMUKAN, 404);

        await income.destroy();

        return res.status(200).json({
            success: true,
            message: "Pemasukan berhasil dihapus.",
            data: { id_income: income.id_income }
        });

    } catch (error) {
        return sendError(res, error);
    }
}

module.exports = { getAll, getById, create, update, remove };
