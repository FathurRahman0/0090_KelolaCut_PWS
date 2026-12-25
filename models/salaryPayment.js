module.exports = (sequelize, DataTypes) => {
    const SalaryPayment = sequelize.define("SalaryPayment", {
        id_salary_payment: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        id_barber: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        id_expense: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        periode_gaji: {
            type: DataTypes.DATEONLY,
            allowNull: false
        },
        jumlah_gaji: {
            type: DataTypes.DECIMAL(12, 2),
            allowNull: false,
            get() {
                const v = this.getDataValue("jumlah_gaji");
                return v === null || v === undefined ? v : Number(v);
            }
        },
        status: {
            type: DataTypes.STRING(20),
            allowNull: false,
            defaultValue: "Sudah Dibayar"
        },
        tanggal_pembayaran: {
            type: DataTypes.DATEONLY
        }
    }, {
        tableName: "salary_payments",
        timestamps: false,
        // Satu karyawan hanya boleh dibayar sekali untuk satu periode
        indexes: [
            {
                unique: true,
                fields: ["id_barber", "periode_gaji"],
                name: "uq_salary_barber_periode"
            }
        ]
    });

    SalaryPayment.associate = (models) => {
        SalaryPayment.belongsTo(models.Barber, { foreignKey: "id_barber", as: "barber" });
        SalaryPayment.belongsTo(models.Expense, { foreignKey: "id_expense", as: "expense", onDelete: "RESTRICT", onUpdate: "CASCADE" });
    };

    return SalaryPayment;
};
