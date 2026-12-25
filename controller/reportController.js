const { Op } = require("sequelize");
const db = require("../models");
const { sendError } = require("../utils/appError");
const { resolvePeriod, sumOf } = require("../utils/dateHelper");

const Income = db.Income;
const Expense = db.Expense;
const SalaryPayment = db.SalaryPayment;
const Barber = db.Barber;

// Laporan per periode: pemasukan, pengeluaran aktual, pembayaran gaji, dan ringkasan.
// Gaji yang belum dibayar tidak punya catatan, sehingga tidak ikut terhitung.
async function getReport(req, res) {
    try {
        const { start, end } = resolvePeriod(req.query);
        const rentang = { [Op.gte]: start, [Op.lte]: end };

        const incomes = (
            await Income.findAll({
                where: { tanggal: rentang },
                order: [["tanggal", "DESC"], ["id_income", "DESC"]]
            })
        ).map((r) => r.toJSON());

        const expenses = (
            await Expense.findAll({
                where: { tanggal: rentang },
                order: [["tanggal", "DESC"], ["id_expense", "DESC"]]
            })
        ).map((r) => r.toJSON());

        const payments = (
            await SalaryPayment.findAll({
                where: { tanggal_pembayaran: rentang },
                include: [{ model: Barber, as: "barber", attributes: ["nama"] }],
                order: [["tanggal_pembayaran", "DESC"], ["id_salary_payment", "DESC"]]
            })
        ).map((row) => {
            const data = row.toJSON();
            const nama = data.barber ? data.barber.nama : null;
            delete data.barber;
            return { ...data, nama };
        });

        const totalPemasukan = sumOf(incomes, "jumlah");
        const totalPengeluaran = sumOf(expenses, "jumlah");

        return res.status(200).json({
            success: true,
            message: "Laporan berdasarkan periode.",
            data: {
                periode: { start, end },
                pemasukan: { total: totalPemasukan, items: incomes },
                pengeluaran: { total: totalPengeluaran, items: expenses },
                gaji: { total: sumOf(payments, "jumlah_gaji"), items: payments },
                ringkasan: {
                    total_pemasukan: totalPemasukan,
                    total_pengeluaran: totalPengeluaran,
                    keuntungan_bersih: Math.round((totalPemasukan - totalPengeluaran) * 100) / 100
                }
            }
        });

    } catch (error) {
        return sendError(res, error);
    }
}

module.exports = { getReport };
