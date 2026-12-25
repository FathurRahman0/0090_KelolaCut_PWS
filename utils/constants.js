// Kategori yang boleh dipilih Owner. Kategori "Gaji" hanya dibuat oleh sistem.
const KATEGORI_OPERASIONAL = [
    "Sewa",
    "Listrik dan Air",
    "Peralatan",
    "Perlengkapan",
    "Pembelian Barang",
    "Lainnya"
];
const KATEGORI_GAJI = "Gaji";
const KATEGORI_PEMBELIAN = "Pembelian Barang";

// Role pengguna. Saat ini hanya ada satu: Owner (pemilik barbershop).
const ROLE_OWNER = "owner";

module.exports = { KATEGORI_OPERASIONAL, KATEGORI_GAJI, KATEGORI_PEMBELIAN, ROLE_OWNER };
