const bcrypt = require("bcrypt");
const db = require("../models");
const { AppError, sendError } = require("../utils/appError");
const { ROLE_OWNER } = require("../utils/constants");
const {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken
} = require("../utils/jwt");

const User = db.User;

function toSafeUser(user) {
    return {
        id_user: user.id_user,
        nama: user.nama,
        email: user.email,
        role: user.role
    };
}

// Register Owner: hanya satu akun Owner yang diperbolehkan
async function register(req, res) {
    const t = await db.sequelize.transaction();

    try {
        const { nama, email, password } = req.body;

        const totalUsers = await User.count({ transaction: t });
        if (totalUsers > 0) {
            throw new AppError("Akun Owner sudah terdaftar.", 409);
        }

        const existing = await User.findOne({ where: { email }, transaction: t });
        if (existing) {
            throw new AppError("Email sudah terdaftar.", 409);
        }

        const password_hash = await bcrypt.hash(password, 10);
        const user = await User.create(
            { nama, email, password_hash, role: ROLE_OWNER },
            { transaction: t }
        );

        await t.commit();

        return res.status(201).json({
            success: true,
            message: "Registrasi berhasil.",
            data: toSafeUser(user)
        });

    } catch (error) {
        await t.rollback();
        return sendError(res, error);
    }
}

async function login(req, res) {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ where: { email } });
        const invalid = new AppError("Email atau password salah.", 401);

        if (!user) throw invalid;

        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordValid) throw invalid;

        return res.status(200).json({
            success: true,
            message: "Login berhasil.",
            data: {
                user: toSafeUser(user),
                accessToken: generateAccessToken(user),
                refreshToken: generateRefreshToken(user)
            }
        });

    } catch (error) {
        return sendError(res, error);
    }
}

// Menukar Refresh Token dengan Access Token baru (dan Refresh Token baru)
async function refresh(req, res) {
    try {
        const invalid = new AppError(
            "Sesi sudah berakhir. Silakan login kembali.",
            401
        );

        let payload;
        try {
            payload = verifyRefreshToken(req.body.refreshToken);
        } catch (error) {
            throw invalid;
        }

        const user = await User.findByPk(payload.id_user);
        if (!user) throw invalid;

        return res.status(200).json({
            success: true,
            message: "Sesi diperbarui.",
            data: {
                accessToken: generateAccessToken(user),
                refreshToken: generateRefreshToken(user)
            }
        });

    } catch (error) {
        return sendError(res, error);
    }
}

// Token disimpan di perangkat, jadi server hanya mengonfirmasi logout.
async function logout(req, res) {
    return res.status(200).json({
        success: true,
        message: "Logout berhasil."
    });
}

async function me(req, res) {
    try {
        const user = await User.findByPk(req.user.id_user);
        if (!user) {
            throw new AppError("Akun tidak ditemukan.", 404);
        }

        return res.status(200).json({
            success: true,
            message: "Data akun Owner.",
            data: toSafeUser(user)
        });

    } catch (error) {
        return sendError(res, error);
    }
}

module.exports = { register, login, refresh, logout, me };
