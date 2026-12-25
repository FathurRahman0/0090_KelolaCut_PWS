const { AppError } = require("./appError");

// Semua tanggal diperlakukan sebagai teks "YYYY-MM-DD" (sesuai kolom DATEONLY),
// sehingga tidak terpengaruh zona waktu server.

const pad = (n) => String(n).padStart(2, "0");

// Tanggal hari ini menurut WIB
const todayStr = () =>
    new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());

const isValidDateStr = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

// "2027-02-15" -> "2027-02-01"
const firstDayOfMonth = (dateStr) => `${dateStr.slice(0, 7)}-01`;

// "2027-02-15" -> "2027-02-28"
const lastDayOfMonth = (dateStr) => {
    const [y, m] = dateStr.split("-").map(Number);
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return `${y}-${pad(m)}-${pad(lastDay)}`;
};

// "2027-02-15" -> "2027-03-01" (dipakai untuk tanggal berlaku gaji baru)
const firstDayOfNextMonth = (dateStr) => {
    let [y, m] = dateStr.split("-").map(Number);
    m += 1;
    if (m > 12) {
        m = 1;
        y += 1;
    }
    return `${y}-${pad(m)}-01`;
};

// Selisih hari antara dua tanggal (end - start)
const diffInDays = (start, end) =>
    Math.round(
        (new Date(`${end}T00:00:00Z`) - new Date(`${start}T00:00:00Z`)) / 86400000
    );

// Mengambil tanggal opsional dari query. Jika diisi tetapi formatnya salah -> error 400.
const optionalDate = (value, label) => {
    if (value === undefined || value === null || value === "") return undefined;
    if (!isValidDateStr(value)) {
        throw new AppError(`${label} harus berformat YYYY-MM-DD`, 400);
    }
    return value;
};

// Menentukan rentang periode untuk Dashboard dan Laporan.
// Prioritas: start dan end -> preset (bulan_ini / tahun_ini) -> bulan ini.
const resolvePeriod = ({ start, end, preset } = {}) => {
    const today = todayStr();

    if (start || end) {
        if (!start || !end) {
            throw new AppError("Tanggal awal dan tanggal akhir harus diisi bersamaan", 400);
        }
        const s = optionalDate(start, "Tanggal awal");
        const e = optionalDate(end, "Tanggal akhir");
        if (s > e) {
            throw new AppError("Tanggal awal tidak boleh setelah tanggal akhir", 400);
        }
        return { start: s, end: e };
    }

    if (preset === "tahun_ini") {
        const year = today.slice(0, 4);
        return { start: `${year}-01-01`, end: `${year}-12-31` };
    }

    if (preset === undefined || preset === "" || preset === "bulan_ini") {
        return { start: firstDayOfMonth(today), end: lastDayOfMonth(today) };
    }

    throw new AppError("Preset periode harus bulan_ini atau tahun_ini", 400);
};

// Menjumlahkan field angka dari sekumpulan baris (dibulatkan 2 desimal)
const sumOf = (rows, field) =>
    Math.round(rows.reduce((total, row) => total + Number(row[field] || 0), 0) * 100) / 100;

module.exports = {
    todayStr,
    isValidDateStr,
    firstDayOfMonth,
    lastDayOfMonth,
    firstDayOfNextMonth,
    diffInDays,
    optionalDate,
    resolvePeriod,
    sumOf
};
