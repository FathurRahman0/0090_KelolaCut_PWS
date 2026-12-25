module.exports = (sequelize, DataTypes) => {
    const SalaryHistory = sequelize.define("SalaryHistory", {
        id_salary_history: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        id_barber: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        gaji_sebelumnya: {
            type: DataTypes.DECIMAL(12, 2),
            allowNull: false,
            get() {
                const v = this.getDataValue("gaji_sebelumnya");
                return v === null || v === undefined ? v : Number(v);
            }
        },
        gaji_baru: {
            type: DataTypes.DECIMAL(12, 2),
            allowNull: false,
            get() {
                const v = this.getDataValue("gaji_baru");
                return v === null || v === undefined ? v : Number(v);
            }
        },
        tanggal_perubahan: {
            type: DataTypes.DATEONLY,
            allowNull: false
        },
        tanggal_berlaku: {
            type: DataTypes.DATEONLY,
            allowNull: false
        }
    }, {
        tableName: "salary_histories",
        timestamps: false
    });

    SalaryHistory.associate = (models) => {
        SalaryHistory.belongsTo(models.Barber, { foreignKey: "id_barber", as: "barber" });
    };

    return SalaryHistory;
};
