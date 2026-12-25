require("dotenv").config();

const development = {
    username: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_DATABASE,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: process.env.DB_DIALECT || "postgres",
    logging: false,
    dialectOptions:
        process.env.DB_SSL === "true"
            ? { ssl: { require: true, rejectUnauthorized: false } }
            : {}
};

const production = {
    use_env_variable: "POSTGRES_URL",
    dialect: "postgres",
    logging: false,
    // Vercel membuat banyak instance kecil, jadi koneksi per instance dibatasi
    pool: { max: 3, min: 0, idle: 10000, acquire: 30000 },
    dialectOptions: {
        ssl: {
            rejectUnauthorized: false
        }
    }
};

module.exports = {
    development,
    production
};
