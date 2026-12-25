const db = require('../models');

let isInitialized = false;
let initPromise = null;

async function connectDatabase() {
    if (isInitialized) return;

    if (!initPromise) {
        initPromise = (async () => {
            try {
                await db.sequelize.authenticate();
                console.log('Database connected successfully');

                // Cukup sync() biasa (CREATE TABLE IF NOT EXISTS).
                // Jangan pakai { alter: true } di Supabase/Vercel karena lambat & rawan error di Postgres.
                if (process.env.DB_SYNC !== 'false') {
                    await db.sequelize.sync();
                    console.log('Database synchronized');
                }

                isInitialized = true;
            } catch (err) {
                // Reset promise agar request berikutnya bisa mencoba konek ulang
                initPromise = null;
                console.error('Database connection failed:', err.original?.message || err.message);
                throw err;
            }
        })();
    }

    return initPromise;
}

module.exports = connectDatabase;