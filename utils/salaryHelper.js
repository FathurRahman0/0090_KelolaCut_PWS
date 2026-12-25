const db = require("../models");

// Gaji yang berlaku pada suatu tanggal, dihitung dari riwayat gaji:
// - ada perubahan yang sudah berlaku  -> gaji baru terakhir yang berlaku
// - belum ada yang berlaku            -> gaji sebelumnya dari perubahan pertama
// - tidak ada riwayat sama sekali     -> gaji awal pada data karyawan
function hitungGaji(barber, histories, tanggal) {
    const urut = [...histories].sort(
        (a, b) =>
            a.tanggal_berlaku.localeCompare(b.tanggal_berlaku) ||
            a.id_salary_history - b.id_salary_history
    );
    const berlaku = urut.filter((h) => h.tanggal_berlaku <= tanggal);

    if (berlaku.length > 0) return Number(berlaku[berlaku.length - 1].gaji_baru);
    if (urut.length > 0) return Number(urut[0].gaji_sebelumnya);
    return Number(barber.gaji_sekarang);
}

async function getGajiBerlaku(barber, tanggal, transaction = null) {
    const histories = await db.SalaryHistory.findAll({
        where: { id_barber: barber.id_barber },
        transaction
    });
    return hitungGaji(barber, histories, tanggal);
}

module.exports = { hitungGaji, getGajiBerlaku };
