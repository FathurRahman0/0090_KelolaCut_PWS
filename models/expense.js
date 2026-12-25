module.exports = (sequelize, DataTypes) => {
    const Expense = sequelize.define("Expense", {
        id_expense: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        id_user: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        nama_pengeluaran: {
            type: DataTypes.STRING(150),
            allowNull: false
        },
        kategori: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        jumlah: {
            type: DataTypes.DECIMAL(12, 2),
            allowNull: false,
            get() {
                const v = this.getDataValue("jumlah");
                return v === null || v === undefined ? v : Number(v);
            }
        },
        tanggal: {
            type: DataTypes.DATEONLY,
            allowNull: false
        },
        metode_pembayaran: {
            type: DataTypes.STRING(50)
        },
        catatan: {
            type: DataTypes.TEXT
        }
    }, {
        tableName: "expenses",
        timestamps: false
    });

    Expense.associate = (models) => {
        Expense.belongsTo(models.User, { foreignKey: "id_user", onDelete: "RESTRICT", onUpdate: "CASCADE" });
        Expense.hasOne(models.SalaryPayment, { foreignKey: "id_expense", as: "salaryPayment", onDelete: "RESTRICT", onUpdate: "CASCADE" });
        Expense.hasMany(models.StockMovement, { foreignKey: "id_expense", as: "stockMovements", onDelete: "RESTRICT", onUpdate: "CASCADE" });
    };

    return Expense;
};
