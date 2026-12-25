module.exports = (sequelize, DataTypes) => {
    const Income = sequelize.define("Income", {
        id_income: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        id_user: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        sumber: {
            type: DataTypes.STRING(100),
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
        tableName: "incomes",
        timestamps: false
    });

    Income.associate = (models) => {
        Income.belongsTo(models.User, { foreignKey: "id_user", onDelete: "RESTRICT", onUpdate: "CASCADE" });
    };

    return Income;
};
