// Membatasi akses berdasarkan role pada token. Dipakai setelah authMiddleware.
// Contoh: router.get("/barbers", authMiddleware, authorize("owner"), handler)
const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        const role = req.user && req.user.role;

        if (!role || !allowedRoles.includes(role)) {
            return res.status(403).json({
                success: false,
                message: "Akses ditolak. Anda tidak memiliki hak untuk mengakses fitur ini."
            });
        }

        next();
    };
};

module.exports = authorize;
