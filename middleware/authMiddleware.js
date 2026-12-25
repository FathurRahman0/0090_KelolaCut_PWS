const { verifyAccessToken } = require("../utils/jwt");

const authMiddleware = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: "Authorization token tidak ditemukan."
            });
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Format token tidak valid."
            });
        }

        req.user = verifyAccessToken(token);

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Token tidak valid atau telah kedaluwarsa."
        });
    }
};

module.exports = authMiddleware;
