const { Op } = require("sequelize");
const db = require("../models");
const { AppError, sendError, toId } = require("../utils/appError");
const { todayStr, firstDayOfNextMonth } = require("../utils/dateHelper");
const { hitungGaji } = require("../utils/salaryHelper");
const storage = require("../utils/storage");

const Barber = db.Barber;
const SalaryHistory = db.SalaryHistory;
const SalaryPayment = db.SalaryPayment;

const TIDAK_DITEMUKAN = "Karyawan tidak ditemukan";

// Bentuk response: gaji_sekarang selalu berisi gaji yang berlaku hari ini
async function toResponse(barber, histories, transaction = null) {
    const gajiHariIni = hitungGaji(barber, histories, todayStr());

    if (Number(barber.gaji_sekarang) !== gajiHariIni) {
        await barber.update({ gaji_sekarang: gajiHariIni }, { transaction });
    }
    return barber.toJSON();
}

// Mengambil satu karyawan beserta gaji berlaku hari ini
async function findBarberResponse(id) {
    const barber = await Barber.findByPk(toId(id, "Karyawan"));
    if (!barber) throw new AppError(TIDAK_DITEMUKAN, 404);

    const histories = await SalaryHistory.findAll({
        where: { id_barber: barber.id_barber }
    });
    return toResponse(barber, histories);
}

async function getAll(req, res) {
    try {
        const { search, status } = req.query;

        const where = {};
        if (search) where.nama = { [Op.iLike]: `%${search}%` };
        if (status === "aktif") where.status_aktif = true;
        if (status === "nonaktif") where.status_aktif = false;

        const barbers = await Barber.findAll({
            where,
            order: [["status_aktif", "DESC"], ["nama", "ASC"]]
        });

        const ids = barbers.map((b) => b.id_barber);
        const histories = ids.length
            ? await SalaryHistory.findAll({ where: { id_barber: ids } })
            : [];

        const data = [];
        for (const barber of barbers) {
            const own = histories.filter((h) => h.id_barber === barber.id_barber);
            data.push(await toResponse(barber, own));
        }

        return res.status(200).json({ success: true, message: "Daftar karyawan.", data });

    } catch (error) {
        return sendError(res, error);
    }
}

async function getById(req, res) {
    try {
        const data = await findBarberResponse(req.params.id);
        return res.status(200).json({ success: true, message: "Detail karyawan.", data });

    } catch (error) {
        return sendError(res, error);
    }
}

async function create(req, res) {
    try {
        const payload = req.body;

        // Gaji awal selalu Rp3.000.000 (nilai bawaan model)
        const barber = await Barber.create({
            id_user: req.user.id_user,
            nama: payload.nama,
            no_telepon: payload.no_telepon || null,
            alamat: payload.alamat || null,
            tanggal_bergabung: payload.tanggal_bergabung
        });

        return res.status(201).json({
            success: true,
            message: "Karyawan berhasil ditambahkan.",
            data: barber.toJSON()
        });

    } catch (error) {
        return sendError(res, error);
    }
}

async function update(req, res) {
    try {
        const payload = req.body;

        const barber = await Barber.findByPk(toId(req.params.id, "Karyawan"));
        if (!barber) throw new AppError(TIDAK_DITEMUKAN, 404);

        const fields = {
            nama: payload.nama,
            no_telepon: payload.no_telepon || null,
            alamat: payload.alamat || null,
            tanggal_bergabung: payload.tanggal_bergabung
        };
        if (typeof payload.status_aktif === "boolean") {
            fields.status_aktif = payload.status_aktif;
        }

        await barber.update(fields);
        const data = await findBarberResponse(barber.id_barber);

        return res.status(200).json({
            success: true,
            message: "Data karyawan berhasil diperbarui.",
            data
        });

    } catch (error) {
        return sendError(res, error);
    }
}

async function updateStatus(req, res) {
    try {
        const barber = await Barber.findByPk(toId(req.params.id, "Karyawan"));
        if (!barber) throw new AppError(TIDAK_DITEMUKAN, 404);

        await barber.update({ status_aktif: req.body.status_aktif });
        const data = await findBarberResponse(barber.id_barber);

        return res.status(200).json({
            success: true,
            message: "Status karyawan berhasil diperbarui.",
            data
        });

    } catch (error) {
        return sendError(res, error);
    }
}

// Hapus: jika punya riwayat gaji atau pembayaran -> nonaktif, jika tidak -> hapus permanen
async function remove(req, res) {
    const t = await db.sequelize.transaction();

    try {
        const barber = await Barber.findByPk(toId(req.params.id, "Karyawan"), {
            transaction: t,
            lock: t.LOCK.UPDATE
        });
        if (!barber) throw new AppError(TIDAK_DITEMUKAN, 404);

        const totalRiwayat = await SalaryHistory.count({
            where: { id_barber: barber.id_barber },
            transaction: t
        });
        const totalPembayaran = await SalaryPayment.count({
            where: { id_barber: barber.id_barber },
            transaction: t
        });

        let dinonaktifkan = false;
        if (totalRiwayat + totalPembayaran > 0) {
            await barber.update({ status_aktif: false }, { transaction: t });
            dinonaktifkan = true;
        } else {
            await barber.destroy({ transaction: t });
        }

        await t.commit();

        // Karyawan yang dihapus permanen tidak membutuhkan fotonya lagi
        if (!dinonaktifkan) await storage.removeFile(barber.foto);

        const message = dinonaktifkan
            ? "Karyawan memiliki riwayat sehingga dinonaktifkan."
            : "Karyawan berhasil dihapus.";

        return res.status(200).json({
            success: true,
            message,
            data: { id_barber: barber.id_barber, dinonaktifkan }
        });

    } catch (error) {
        await t.rollback();
        return sendError(res, error);
    }
}

// Ubah gaji: berlaku mulai tanggal 1 bulan berikutnya
async function changeSalary(req, res) {
    const t = await db.sequelize.transaction();

    try {
        const { gaji_baru, tanggal_perubahan } = req.body;

        const barber = await Barber.findByPk(toId(req.params.id, "Karyawan"), {
            transaction: t,
            lock: t.LOCK.UPDATE
        });
        if (!barber) throw new AppError(TIDAK_DITEMUKAN, 404);

        const tanggal = tanggal_perubahan || todayStr();
        const tanggalBerlaku = firstDayOfNextMonth(tanggal);

        const histories = await SalaryHistory.findAll({
            where: { id_barber: barber.id_barber },
            transaction: t
        });

        const gajiSebelumnya = hitungGaji(barber, histories, tanggal);
        const gajiPadaBerlaku = hitungGaji(barber, histories, tanggalBerlaku);

        if (Number(gaji_baru) === gajiPadaBerlaku) {
            throw new AppError("Nominal gaji baru sama dengan gaji yang berlaku.", 400);
        }

        const riwayat = await SalaryHistory.create(
            {
                id_barber: barber.id_barber,
                gaji_sebelumnya: gajiSebelumnya,
                gaji_baru,
                tanggal_perubahan: tanggal,
                tanggal_berlaku: tanggalBerlaku
            },
            { transaction: t }
        );

        await t.commit();

        return res.status(201).json({
            success: true,
            message: "Gaji berhasil diubah dan berlaku mulai bulan berikutnya.",
            data: riwayat.toJSON()
        });

    } catch (error) {
        await t.rollback();
        return sendError(res, error);
    }
}

async function getSalaryHistory(req, res) {
    try {
        const barber = await Barber.findByPk(toId(req.params.id, "Karyawan"));
        if (!barber) throw new AppError(TIDAK_DITEMUKAN, 404);

        const histories = await SalaryHistory.findAll({
            where: { id_barber: barber.id_barber },
            order: [["tanggal_berlaku", "DESC"], ["id_salary_history", "DESC"]]
        });

        const gajiBerlaku = hitungGaji(barber, histories, todayStr());

        return res.status(200).json({
            success: true,
            message: "Riwayat gaji karyawan.",
            data: {
                id_barber: barber.id_barber,
                nama: barber.nama,
                gaji_berlaku: gajiBerlaku,
                riwayat: histories.map((h) => h.toJSON())
            }
        });

    } catch (error) {
        return sendError(res, error);
    }
}

// Upload atau ganti foto karyawan (multipart/form-data, field "foto")
async function uploadFoto(req, res) {
    let urlBaru = null;

    try {
        const barber = await Barber.findByPk(toId(req.params.id, "Karyawan"));
        if (!barber) throw new AppError(TIDAK_DITEMUKAN, 404);

        if (!req.file) {
            throw new AppError('Foto wajib dikirim pada field "foto".', 400);
        }

        const jenis = storage.detectImageType(req.file.buffer);
        if (!jenis) {
            throw new AppError("File bukan gambar JPG, PNG, atau WEBP yang valid.", 400);
        }

        if (!storage.isConfigured()) {
            throw new AppError("Penyimpanan foto belum dikonfigurasi di server.", 503);
        }

        const namaFile = `barber-${barber.id_barber}-${Date.now()}.${jenis.ext}`;
        urlBaru = await storage.saveFile(req.file.buffer, namaFile, jenis.mime);

        const fotoLama = barber.foto;
        await barber.update({ foto: urlBaru });
        await storage.removeFile(fotoLama);

        const data = await findBarberResponse(barber.id_barber);

        return res.status(200).json({
            success: true,
            message: "Foto karyawan berhasil diunggah.",
            data
        });

    } catch (error) {
        // Jika file sudah tersimpan tetapi database gagal, bersihkan file yang baru
        if (urlBaru) await storage.removeFile(urlBaru);
        return sendError(res, error);
    }
}

async function deleteFoto(req, res) {
    try {
        const barber = await Barber.findByPk(toId(req.params.id, "Karyawan"));
        if (!barber) throw new AppError(TIDAK_DITEMUKAN, 404);

        if (!barber.foto) {
            throw new AppError("Karyawan belum memiliki foto.", 404);
        }

        const fotoLama = barber.foto;
        await barber.update({ foto: null });
        await storage.removeFile(fotoLama);

        const data = await findBarberResponse(barber.id_barber);

        return res.status(200).json({
            success: true,
            message: "Foto karyawan berhasil dihapus.",
            data
        });

    } catch (error) {
        return sendError(res, error);
    }
}

module.exports = {
    getAll,
    getById,
    create,
    update,
    updateStatus,
    remove,
    changeSalary,
    getSalaryHistory,
    uploadFoto,
    deleteFoto
};
