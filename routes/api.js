const express = require("express");
const router = express.Router();

const authController = require("../controller/authController");
const barberController = require("../controller/barberController");
const inventoryController = require("../controller/inventoryController");
const incomeController = require("../controller/incomeController");
const expenseController = require("../controller/expenseController");
const salaryPaymentController = require("../controller/salaryPaymentController");
const dashboardController = require("../controller/dashboardController");
const reportController = require("../controller/reportController");

const authMiddleware = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const validate = require("../middleware/validate");
const uploadFoto = require("../middleware/upload");

const {
    registerValidation,
    loginValidation,
    refreshValidation
} = require("../middleware/validators/auth.validator");
const {
    createBarberValidation,
    updateBarberValidation,
    updateStatusValidation,
    changeSalaryValidation
} = require("../middleware/validators/barber.validator");
const {
    createItemValidation,
    updateItemValidation,
    stockInValidation,
    stockOutValidation
} = require("../middleware/validators/inventory.validator");
const { incomeValidation } = require("../middleware/validators/income.validator");
const { expenseValidation } = require("../middleware/validators/expense.validator");
const {
    createPaymentValidation,
    updatePaymentValidation,
    overviewValidation,
    listPaymentValidation
} = require("../middleware/validators/salaryPayment.validator");

// Seluruh endpoint bisnis hanya boleh diakses role Owner
const ownerOnly = [authMiddleware, authorize("owner")];

// Autentikasi
router.post("/auth/register", registerValidation, validate, authController.register);
router.post("/auth/login", loginValidation, validate, authController.login);
router.post("/auth/refresh", refreshValidation, validate, authController.refresh);
router.post("/auth/logout", authMiddleware, authController.logout);
router.get("/auth/me", authMiddleware, authController.me);

// Karyawan (barber) dan riwayat gaji
router.get("/barbers", ownerOnly, barberController.getAll);
router.post("/barbers", ownerOnly, createBarberValidation, validate, barberController.create);
router.get("/barbers/:id", ownerOnly, barberController.getById);
router.put("/barbers/:id", ownerOnly, updateBarberValidation, validate, barberController.update);
router.patch("/barbers/:id/status", ownerOnly, updateStatusValidation, validate, barberController.updateStatus);
router.delete("/barbers/:id", ownerOnly, barberController.remove);
router.post("/barbers/:id/foto", ownerOnly, uploadFoto, barberController.uploadFoto);
router.delete("/barbers/:id/foto", ownerOnly, barberController.deleteFoto);
router.put("/barbers/:id/salary", ownerOnly, changeSalaryValidation, validate, barberController.changeSalary);
router.get("/barbers/:id/salary-history", ownerOnly, barberController.getSalaryHistory);

// Inventaris dan pergerakan stok
router.get("/inventory", ownerOnly, inventoryController.getAll);
router.post("/inventory", ownerOnly, createItemValidation, validate, inventoryController.create);
router.get("/inventory/low-stock", ownerOnly, inventoryController.getLowStock);
router.get("/inventory/:id", ownerOnly, inventoryController.getById);
router.put("/inventory/:id", ownerOnly, updateItemValidation, validate, inventoryController.update);
router.delete("/inventory/:id", ownerOnly, inventoryController.remove);
router.post("/inventory/:id/stock-in", ownerOnly, stockInValidation, validate, inventoryController.stockIn);
router.post("/inventory/:id/stock-out", ownerOnly, stockOutValidation, validate, inventoryController.stockOut);
router.get("/inventory/:id/movements", ownerOnly, inventoryController.getMovements);

// Pemasukan
router.get("/incomes", ownerOnly, incomeController.getAll);
router.post("/incomes", ownerOnly, incomeValidation, validate, incomeController.create);
router.get("/incomes/:id", ownerOnly, incomeController.getById);
router.put("/incomes/:id", ownerOnly, incomeValidation, validate, incomeController.update);
router.delete("/incomes/:id", ownerOnly, incomeController.remove);

// Pengeluaran
router.get("/expenses/categories", ownerOnly, expenseController.getCategories);
router.get("/expenses", ownerOnly, expenseController.getAll);
router.post("/expenses", ownerOnly, expenseValidation, validate, expenseController.create);
router.get("/expenses/:id", ownerOnly, expenseController.getById);
router.put("/expenses/:id", ownerOnly, expenseValidation, validate, expenseController.update);
router.delete("/expenses/:id", ownerOnly, expenseController.remove);

// Pembayaran gaji
router.get("/salary-payments/overview", ownerOnly, overviewValidation, validate, salaryPaymentController.overview);
router.post("/salary-payments", ownerOnly, createPaymentValidation, validate, salaryPaymentController.create);
router.get("/salary-payments", ownerOnly, listPaymentValidation, validate, salaryPaymentController.getAll);
router.get("/salary-payments/:id", ownerOnly, salaryPaymentController.getById);
router.put("/salary-payments/:id", ownerOnly, updatePaymentValidation, validate, salaryPaymentController.update);
router.delete("/salary-payments/:id", ownerOnly, salaryPaymentController.remove);

// Dashboard dan laporan
router.get("/dashboard", ownerOnly, dashboardController.getSummary);
router.get("/reports", ownerOnly, reportController.getReport);

module.exports = router;
