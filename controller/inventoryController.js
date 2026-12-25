const { Op, fn, col, where: sqlWhere } = require("sequelize");
const db = require("../models");
const { AppError, sendError, toId } = require("../utils/appError");
const { todayStr } = require("../utils/dateHelper");
const { KATEGORI_PEMBELIAN } = require("../utils/constants");

const Inventory = db.Inventory;
const StockMovement = db.StockMovement;
const Expense = db.Expense;

const TIDAK_DITEMUKAN = "Barang tidak ditemukan";
const round2 = (n) => Math.round(n * 100) / 100;

function toResponse(item) {
    return {
        ...item.toJSON(),
        stok_rendah: item.jumlah_stok <= item.stok_minimum
    };
}

// Mencari barang aktif dengan nama yang sama (tanpa membedakan huruf besar/kecil)
async function findDuplicateName(nama, excludeId, transaction) {
    const conditions = [
        sqlWhere(fn("LOWER", col("nama_barang")), nama.trim().toLowerCase()),
        { status_aktif: true }
    ];
    if (excludeId) conditions.push({ id_item: { [Op.ne]: excludeId } });
    return Inventory.findOne({ where: { [Op.and]: conditions }, transaction });
}

async function getAll(req, res) {
    try {
        const { search, status, stok_rendah } = req.query;

        const conditions = [];
        if (search) {
            conditions.push({
                [Op.or]: [
                    { nama_barang: { [Op.iLike]: `%${search}%` } },
                    { kategori: { [Op.iLike]: `%${search}%` } }
                ]
            });
        }
        if (status === "aktif") conditions.push({ status_aktif: true });
        if (status === "nonaktif") conditions.push({ status_aktif: false });

        const items = await Inventory.findAll({
            where: { [Op.and]: conditions },
            order: [["status_aktif", "DESC"], ["nama_barang", "ASC"]]
        });

        let data = items.map(toResponse);
        if (stok_rendah === "true") data = data.filter((i) => i.stok_rendah);

        return res.status(200).json({ success: true, message: "Daftar barang.", data });

    } catch (error) {
        return sendError(res, error);
    }
}

async function getLowStock(req, res) {
    try {
        const items = await Inventory.findAll({
            where: { status_aktif: true },
            order: [["nama_barang", "ASC"]]
        });
        const data = items.map(toResponse).filter((i) => i.stok_rendah);

        return res.status(200).json({
            success: true,
            message: "Daftar barang stok rendah.",
            data
        });

    } catch (error) {
        return sendError(res, error);
    }
}

async function getById(req, res) {
    try {
        const item = await Inventory.findByPk(toId(req.params.id, "Barang"));
        if (!item) throw new AppError(TIDAK_DITEMUKAN, 404);

        return res.status(200).json({
            success: true,
            message: "Detail barang.",
            data: toResponse(item)
        });

    } catch (error) {
        return sendError(res, error);
    }
}

async function create(req, res) {
    const t = await db.sequelize.transaction();

    try {
        const payload = req.body;

        if (await findDuplicateName(payload.nama_barang, null, t)) {
            throw new AppError("Nama barang sudah digunakan.", 409);
        }

        const stokAwal = payload.jumlah_stok || 0;
        const item = await Inventory.create(
            {
                id_user: req.user.id_user,
                nama_barang: payload.nama_barang,
                kategori: payload.kategori || null,
                satuan: payload.satuan || null,
                harga_beli: payload.harga_beli || 0,
                stok_minimum: payload.stok_minimum || 0,
                jumlah_stok: stokAwal
            },
            { transaction: t }
        );

        // Setiap perubahan stok harus punya riwayat, termasuk stok awal
        if (stokAwal > 0) {
            await StockMovement.create(
                {
                    id_item: item.id_item,
                    jenis_pergerakan: "Masuk",
                    jumlah: stokAwal,
                    tanggal: todayStr(),
                    catatan: "Stok awal"
                },
                { transaction: t }
            );
        }

        await t.commit();

        return res.status(201).json({
            success: true,
            message: "Barang berhasil ditambahkan.",
            data: toResponse(item)
        });

    } catch (error) {
        await t.rollback();
        return sendError(res, error);
    }
}

// Jumlah stok tidak diubah di sini, hanya lewat stok masuk atau stok keluar
async function update(req, res) {
    const t = await db.sequelize.transaction();

    try {
        const payload = req.body;

        const item = await Inventory.findByPk(toId(req.params.id, "Barang"), {
            transaction: t,
            lock: t.LOCK.UPDATE
        });
        if (!item) throw new AppError(TIDAK_DITEMUKAN, 404);

        if (await findDuplicateName(payload.nama_barang, item.id_item, t)) {
            throw new AppError("Nama barang sudah digunakan.", 409);
        }

        const fields = {
            nama_barang: payload.nama_barang,
            kategori: payload.kategori || null,
            satuan: payload.satuan || null,
            harga_beli: payload.harga_beli || 0,
            stok_minimum: payload.stok_minimum || 0
        };
        if (typeof payload.status_aktif === "boolean") {
            fields.status_aktif = payload.status_aktif;
        }

        await item.update(fields, { transaction: t });
        await t.commit();

        return res.status(200).json({
            success: true,
            message: "Data barang berhasil diperbarui.",
            data: toResponse(item)
        });

    } catch (error) {
        await t.rollback();
        return sendError(res, error);
    }
}

// Hapus: jika punya riwayat pergerakan stok -> nonaktif, jika tidak -> hapus permanen
async function remove(req, res) {
    const t = await db.sequelize.transaction();

    try {
        const item = await Inventory.findByPk(toId(req.params.id, "Barang"), {
            transaction: t,
            lock: t.LOCK.UPDATE
        });
        if (!item) throw new AppError(TIDAK_DITEMUKAN, 404);

        const totalRiwayat = await StockMovement.count({
            where: { id_item: item.id_item },
            transaction: t
        });

        let dinonaktifkan = false;
        if (totalRiwayat > 0) {
            await item.update({ status_aktif: false }, { transaction: t });
            dinonaktifkan = true;
        } else {
            await item.destroy({ transaction: t });
        }

        await t.commit();

        const message = dinonaktifkan
            ? "Barang memiliki riwayat stok sehingga dinonaktifkan."
            : "Barang berhasil dihapus.";

        return res.status(200).json({
            success: true,
            message,
            data: { id_item: item.id_item, dinonaktifkan }
        });

    } catch (error) {
        await t.rollback();
        return sendError(res, error);
    }
}

// Stok masuk. Jika dari pembelian: otomatis membuat tepat satu pengeluaran.
async function stockIn(req, res) {
    const t = await db.sequelize.transaction();

    try {
        const payload = req.body;

        const item = await Inventory.findByPk(toId(req.params.id, "Barang"), {
            transaction: t,
            lock: t.LOCK.UPDATE
        });
        if (!item) throw new AppError(TIDAK_DITEMUKAN, 404);
        if (!item.status_aktif) {
            throw new AppError("Barang tidak aktif, stok tidak dapat diubah.", 400);
        }

        const jumlah = payload.jumlah;
        const tanggal = payload.tanggal || todayStr();

        let expense = null;
        if (payload.dari_pembelian === true) {
            const hargaSatuan = payload.harga_beli_satuan || Number(item.harga_beli);
            if (!(hargaSatuan > 0)) {
                throw new AppError(
                    "Harga beli per satuan wajib diisi untuk stok masuk dari pembelian.",
                    400
                );
            }

            expense = await Expense.create(
                {
                    id_user: req.user.id_user,
                    nama_pengeluaran: `Pembelian ${item.nama_barang}`,
                    kategori: KATEGORI_PEMBELIAN,
                    jumlah: round2(hargaSatuan * jumlah),
                    tanggal,
                    metode_pembayaran: payload.metode_pembayaran || null,
                    catatan: payload.catatan || null
                },
                { transaction: t }
            );
        }

        const movement = await StockMovement.create(
            {
                id_item: item.id_item,
                id_expense: expense ? expense.id_expense : null,
                jenis_pergerakan: "Masuk",
                jumlah,
                tanggal,
                catatan: payload.catatan || null
            },
            { transaction: t }
        );

        await item.update({ jumlah_stok: item.jumlah_stok + jumlah }, { transaction: t });
        await t.commit();

        return res.status(201).json({
            success: true,
            message: "Stok masuk berhasil dicatat.",
            data: {
                barang: toResponse(item),
                pergerakan: movement.toJSON(),
                pengeluaran: expense ? expense.toJSON() : null
            }
        });

    } catch (error) {
        await t.rollback();
        return sendError(res, error);
    }
}

// Stok keluar. Ditolak jika melebihi stok tersedia (stok tidak boleh negatif).
async function stockOut(req, res) {
    const t = await db.sequelize.transaction();

    try {
        const payload = req.body;

        const item = await Inventory.findByPk(toId(req.params.id, "Barang"), {
            transaction: t,
            lock: t.LOCK.UPDATE
        });
        if (!item) throw new AppError(TIDAK_DITEMUKAN, 404);
        if (!item.status_aktif) {
            throw new AppError("Barang tidak aktif, stok tidak dapat diubah.", 400);
        }

        const jumlah = payload.jumlah;
        if (jumlah > item.jumlah_stok) {
            throw new AppError(
                `Stok tidak mencukupi. Stok tersedia: ${item.jumlah_stok}.`,
                400
            );
        }

        const movement = await StockMovement.create(
            {
                id_item: item.id_item,
                jenis_pergerakan: "Keluar",
                jumlah,
                tanggal: payload.tanggal || todayStr(),
                catatan: payload.catatan || null
            },
            { transaction: t }
        );

        await item.update({ jumlah_stok: item.jumlah_stok - jumlah }, { transaction: t });
        await t.commit();

        return res.status(201).json({
            success: true,
            message: "Stok keluar berhasil dicatat.",
            data: { barang: toResponse(item), pergerakan: movement.toJSON() }
        });

    } catch (error) {
        await t.rollback();
        return sendError(res, error);
    }
}

async function getMovements(req, res) {
    try {
        const item = await Inventory.findByPk(toId(req.params.id, "Barang"));
        if (!item) throw new AppError(TIDAK_DITEMUKAN, 404);

        const movements = await StockMovement.findAll({
            where: { id_item: item.id_item },
            order: [["tanggal", "DESC"], ["id_movement", "DESC"]]
        });

        return res.status(200).json({
            success: true,
            message: "Riwayat pergerakan stok.",
            data: { barang: toResponse(item), riwayat: movements.map((m) => m.toJSON()) }
        });

    } catch (error) {
        return sendError(res, error);
    }
}

module.exports = {
    getAll,
    getLowStock,
    getById,
    create,
    update,
    remove,
    stockIn,
    stockOut,
    getMovements
};
