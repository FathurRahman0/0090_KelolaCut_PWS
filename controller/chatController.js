const { GoogleGenAI } = require('@google/genai');
const db = require('../models');

const sequelize = db.sequelize || db;
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const PROJECT_KNOWLEDGE = `
Tentang KelolaCut:
- KelolaCut adalah aplikasi manajemen keuangan dan operasional yang dirancang khusus untuk membantu pemilik (Owner) barbershop mengelola usahanya dengan lebih rapi, praktis, dan terukur.
- Pengguna utama: Pemilik usaha barbershop (Owner).
- Fitur dan layanan utama KelolaCut:
  1. Akses Akun Owner: Pendaftaran akun pemilik usaha, masuk ke aplikasi dengan aman, serta keluar akun untuk menjaga kerahasiaan data bisnis.
  2. Manajemen Karyawan (Barber): Mencatat data profil kapster atau barber, memantau status aktif, dan merapikan informasi tim operasional.
  3. Pencatatan Pemasukan: Mencatat seluruh pendapatan dari layanan potong rambut dan jasa barbershop secara teratur.
  4. Pencatatan Pengeluaran: Memantau dan mencatat berbagai biaya operasional harian maupun bulanan barbershop.
  5. Manajemen Stok dan Perlengkapan: Mengelola daftar produk serta perlengkapan barbershop, lengkap dengan catatan barang masuk dan keluar agar stok selalu terkontrol.
  6. Pengelolaan Gaji Karyawan: Mencatat riwayat pengaturan gaji serta pembayaran gaji barber dengan transparan dan rapi.
`;

async function getLiveSummary() {
    try {
        const [[barbers], [inventory], [incomes], [expenses], [salaryPayments]] = await Promise.all([
            sequelize.query('SELECT COUNT(*)::int AS total FROM barbers'),
            sequelize.query('SELECT COUNT(*)::int AS total FROM inventory'),
            sequelize.query('SELECT COUNT(*)::int AS total FROM incomes'),
            sequelize.query('SELECT COUNT(*)::int AS total FROM expenses'),
            sequelize.query('SELECT COUNT(*)::int AS total FROM salary_payments')
        ]);

        return (
            `Ringkasan kondisi operasional barbershop yang tercatat saat ini:\n` +
            `- Jumlah karyawan barber terdaftar: ${barbers[0]?.total ?? 0} orang\n` +
            `- Jumlah item stok dan perlengkapan: ${inventory[0]?.total ?? 0} item\n` +
            `- Jumlah catatan transaksi pemasukan: ${incomes[0]?.total ?? 0} transaksi\n` +
            `- Jumlah catatan transaksi pengeluaran: ${expenses[0]?.total ?? 0} transaksi\n` +
            `- Jumlah catatan pembayaran gaji: ${salaryPayments[0]?.total ?? 0} kali`
        );
    } catch (err) {
        console.error('Gagal mengambil ringkasan data untuk chatbot:', err.message);
        return null;
    }
}

exports.chatStream = async (req, res) => {
    try {
        const { messages } = req.body;

        if (!Array.isArray(messages) || messages.length === 0) {
            return res.status(400).json({
                error: 'Pesan tidak boleh kosong.'
            });
        }

        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                error: 'Layanan asisten belum siap digunakan. Silakan coba beberapa saat lagi.'
            });
        }

        const liveSummary = await getLiveSummary();
        const summaryText = liveSummary ? `\n${liveSummary}\n` : '';

        const contents = messages.map((msg) => ({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: String(msg.content || '') }]
        }));

        const stream = await ai.models.generateContentStream({
            model: 'gemini-3.5-flash-lite',
            contents,
            config: {
                systemInstruction:
                    'Kamu adalah asisten virtual resmi dari KelolaCut yang melayani pemilik usaha barbershop (masyarakat umum dan non-IT).\n' +
                    'Aturan gaya bahasa dan sikap:\n' +
                    '1. Gunakan bahasa Indonesia yang halus, hangat, sopan, ramah, dan profesional layaknya customer service premium.\n' +
                    '2. Jelaskan segala sesuatu dengan bahasa sehari-hari yang mudah dipahami oleh pemilik bisnis non-IT.\n' +
                    '3. DILARANG KERAS menyebut istilah teknis IT atau pemrograman seperti REST API, Web Service, endpoint, URL rute (/api/...), JWT, autentikasi token, database, tabel, CRUD, Sequelize, Node.js, Express, PostgreSQL, Supabase, Swagger, server, atau coding.\n' +
                    '4. DILARANG KERAS menggunakan format Markdown seperti tanda bintang (* atau **), tanda pagar (#), garis bawah (_), atau backtick (`). Tulis dalam teks biasa yang rapi, gunakan paragraf singkat, dan pakai penomoran angka (1., 2., 3.) jika merinci daftar.\n' +
                    '5. Jangan pernah mengarang fitur, angka, atau informasi di luar data yang diberikan. Jika ditanya data pribadi pemilik usaha, jelaskan dengan sopan bahwa informasi pribadi dilindungi demi keamanan dan privasi akun.\n' +
                    '6. Jika pengguna bertanya di luar topik KelolaCut atau pengelolaan barbershop, tolak dengan sangat sopan dan arahkan kembali ke hal yang bisa kamu bantu di KelolaCut.\n\n' +
                    PROJECT_KNOWLEDGE +
                    summaryText
            }
        });

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        if (res.flushHeaders) res.flushHeaders();

        for await (const chunk of stream) {
            if (chunk.text) {
                const cleanText = chunk.text.replace(/[*`#]/g, '');
                if (cleanText) {
                    res.write(`data: ${JSON.stringify(cleanText)}\n\n`);
                }
            }
        }

        res.write('data: [DONE]\n\n');
        res.end();
    } catch (err) {
        console.error('Chat AI Error:', err);
        if (!res.headersSent) {
            return res.status(500).json({
                error: 'Maaf, asisten sedang mengalami kendala. Silakan coba beberapa saat lagi.'
            });
        }
        res.write(`data: ${JSON.stringify('\nMaaf, terjadi gangguan sementara saat memproses jawaban Anda.')}\n\n`);
        res.write('data: [DONE]\n\n');
        res.end();
    }
};