const { Op } = require("sequelize");
const db = require("../models");
const { AppError, sendError, toId } = require("../utils/appError");
const { todayStr, lastDayOfMonth, sumOf } = require("../utils/dateHelper");
const { hitungGaji, getGajiBerlaku } = require("../utils/salaryHelper");
const { KATEGORI_GAJI } = require("../utils/constants");

const Barber = db.Barber;
const SalaryHistory = db.SalaryHistory;
const SalaryPayment = db.SalaryPayment;
const Expense = db.Expense;

const periodeToDate = (periode) => `${periode}-01`;

const TIDAK_DITEMUKAN = "Pembayaran gaji tidak ditemukan";

// Menggabungkan nama karyawan ke dalam data pembayaran
function toResponse(row) {
    const data = row.toJSON();
    const nama = data.barber ? data.barber.nama : null;
    delete data.barber;
    return { ...data, nama };
}


// Daftar karyawan beserta gaji yang berlaku dan status pembayaran pada satu periode.
// Karyawan yang belum dibayar tampil "Belum Dibayar" tanpa membuat catatan apa pun.
async function overview(req, res) {
    try {
        const periode = req.query.periode;
        const periodeDate = periodeToDate(periode);
        const akhirPeriode = lastDayOfMonth(periodeDate);

        const barbers = await Barber.findAll({ order: [["nama", "ASC"]] });
        const histories = await SalaryHistory.findAll();
        const payments = await SalaryPayment.findAll({
            where: { periode_gaji: periodeDate }
        });

        const items = [];
        for (const barber of barbers) {
            const payment = payments.find((p) => p.id_barber === barber.id_barber);
            const layak = barber.status_aktif && barber.tanggal_bergabung <= akhirPeriode;
            if (!payment && !layak) continue;

            const own = histories.filter((h) => h.id_barber === barber.id_barber);
            items.push({
                id_barber: barber.id_barber,
                nama: barber.nama,
                foto: barber.foto,
                status_aktif: barber.status_aktif,
                periode,
                gaji: payment
                    ? Number(payment.jumlah_gaji)
                    : hitungGaji(barber, own, periodeDate),
                status: payment ? "Sudah Dibayar" : "Belum Dibayar",
                id_salary_payment: payment ? payment.id_salary_payment : null,
                tanggal_pembayaran: payment ? payment.tanggal_pembayaran : null
            });
        }

        const sudah = items.filter((i) => i.status === "Sudah Dibayar");

        return res.status(200).json({
            success: true,
            message: "Status pembayaran gaji per periode.",
            data: {
                periode,
                ringkasan: {
                    total_dibayar: sumOf(sudah, "gaji"),
                    jumlah_sudah_dibayar: sudah.length,
                    jumlah_belum_dibayar: items.length - sudah.length
                },
                items
            }
        });

    } catch (error) {
        return sendError(res, error);
    }
}

// Konfirmasi pembayaran: menyimpan catatan pembayaran dan satu pengeluaran Gaji
// dalam satu transaksi (berhasil bersamaan atau batal bersamaan).
async function create(req, res) {
    const t = await db.sequelize.transaction();

    try {
        const { id_barber, periode, tanggal_pembayaran } = req.body;

        const barber = await Barber.findByPk(id_barber, {
            transaction: t,
            lock: t.LOCK.UPDATE
        });
        if (!barber) throw new AppError("Karyawan tidak ditemukan", 404);
        if (!barber.status_aktif) {
            throw new AppError("Karyawan tidak aktif, gaji tidak dapat dibayarkan.", 400);
        }

        const periodeDate = periodeToDate(periode);
        if (barber.tanggal_bergabung > lastDayOfMonth(periodeDate)) {
            throw new AppError(
                "Periode gaji sebelum tanggal mulai bekerja karyawan.",
                400
            );
        }

        const sudahAda = await SalaryPayment.findOne({
            where: { id_barber, periode_gaji: periodeDate },
            transaction: t
        });
        if (sudahAda) {
            throw new AppError(
                "Pembayaran gaji untuk karyawan dan periode ini sudah tercatat.",
                409
            );
        }

        const jumlah = await getGajiBerlaku(barber, periodeDate, t);
        const tanggal = tanggal_pembayaran || todayStr();

        const expense = await Expense.create(
            {
                id_user: req.user.id_user,
                nama_pengeluaran: `Gaji ${barber.nama} periode ${periode}`,
                kategori: KATEGORI_GAJI,
                jumlah,
                tanggal
            },
            { transaction: t }
        );

        const payment = await SalaryPayment.create(
            {
                id_barber,
                id_expense: expense.id_expense,
                periode_gaji: periodeDate,
                jumlah_gaji: jumlah,
                status: "Sudah Dibayar",
                tanggal_pembayaran: tanggal
            },
            { transaction: t }
        );

        await t.commit();

        return res.status(201).json({
            success: true,
            message: "Pembayaran gaji berhasil dicatat.",
            data: { ...payment.toJSON(), nama: barber.nama, pengeluaran: expense.toJSON() }
        });

    } catch (error) {
        await t.rollback();
        return sendError(res, error);
    }
}

// Riwayat pembayaran. Filter: periode (YYYY-MM), barberId, search (nama karyawan)
async function getAll(req, res) {
    try {
        const { periode, barberId, search } = req.query;

        const where = {};
        if (periode) where.periode_gaji = periodeToDate(periode);
        if (barberId) where.id_barber = Number(barberId);

        const barberInclude = { model: Barber, as: "barber", attributes: ["id_barber", "nama"] };
        if (search) barberInclude.where = { nama: { [Op.iLike]: `%${search}%` } };

        const rows = await SalaryPayment.findAll({
            where,
            include: [barberInclude],
            order: [["periode_gaji", "DESC"], ["id_salary_payment", "DESC"]]
        });

        const items = rows.map(toResponse);

        return res.status(200).json({
            success: true,
            message: "Riwayat pembayaran gaji.",
            data: { total: sumOf(items, "jumlah_gaji"), items }
        });

    } catch (error) {
        return sendError(res, error);
    }
}

async function getById(req, res) {
    try {
        const payment = await SalaryPayment.findByPk(
            toId(req.params.id, "Pembayaran gaji"),
            { include: [{ model: Barber, as: "barber", attributes: ["id_barber", "nama"] }] }
        );
        if (!payment) throw new AppError(TIDAK_DITEMUKAN, 404);

        return res.status(200).json({
            success: true,
            message: "Detail pembayaran gaji.",
            data: toResponse(payment)
        });

    } catch (error) {
        return sendError(res, error);
    }
}

// Mengubah tanggal pembayaran. Nominal dan periode tidak diubah agar riwayat gaji tetap benar.
// Tanggal pada pengeluaran Gaji ikut diperbarui dalam satu transaksi.
async function update(req, res) {
    const t = await db.sequelize.transaction();

    try {
        const payment = await SalaryPayment.findByPk(
            toId(req.params.id, "Pembayaran gaji"),
            { transaction: t, lock: t.LOCK.UPDATE }
        );
        if (!payment) throw new AppError(TIDAK_DITEMUKAN, 404);

        const tanggal = req.body.tanggal_pembayaran;
        await payment.update({ tanggal_pembayaran: tanggal }, { transaction: t });

        if (payment.id_expense) {
            await Expense.update(
                { tanggal },
                { where: { id_expense: payment.id_expense }, transaction: t }
            );
        }

        await t.commit();

        const data = await SalaryPayment.findByPk(payment.id_salary_payment, {
            include: [{ model: Barber, as: "barber", attributes: ["id_barber", "nama"] }]
        });

        return res.status(200).json({
            success: true,
            message: "Tanggal pembayaran gaji berhasil diperbarui.",
            data: toResponse(data)
        });

    } catch (error) {
        await t.rollback();
        return sendError(res, error);
    }
}

// Membatalkan pembayaran: catatan pembayaran dan pengeluaran Gaji-nya dihapus bersamaan,
// sehingga karyawan kembali berstatus "Belum Dibayar" untuk periode tersebut.
async function remove(req, res) {
    const t = await db.sequelize.transaction();

    try {
        const payment = await SalaryPayment.findByPk(
            toId(req.params.id, "Pembayaran gaji"),
            { transaction: t, lock: t.LOCK.UPDATE }
        );
        if (!payment) throw new AppError(TIDAK_DITEMUKAN, 404);

        const idExpense = payment.id_expense;

        await payment.destroy({ transaction: t });
        if (idExpense) {
            await Expense.destroy({ where: { id_expense: idExpense }, transaction: t });
        }

        await t.commit();

        return res.status(200).json({
            success: true,
            message: "Pembayaran gaji dibatalkan dan pengeluaran gaji ikut dihapus.",
            data: { id_salary_payment: payment.id_salary_payment }
        });

    } catch (error) {
        await t.rollback();
        return sendError(res, error);
    }
}

module.exports = { overview, create, getAll, getById, update, remove };
