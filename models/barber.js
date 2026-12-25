module.exports = (sequelize, DataTypes) => {
    const Barber = sequelize.define("Barber", {
        id_barber: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        id_user: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        nama: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        no_telepon: {
            type: DataTypes.STRING(20)
        },
        alamat: {
            type: DataTypes.TEXT
        },
        foto: {
            type: DataTypes.STRING(255)
        },
        tanggal_bergabung: {
            type: DataTypes.DATEONLY,
            allowNull: false
        },
        gaji_sekarang: {
            type: DataTypes.DECIMAL(12, 2),
            allowNull: false,
            defaultValue: 3000000,
            get() {
                const v = this.getDataValue("gaji_sekarang");
                return v === null || v === undefined ? v : Number(v);
            }
        },
        status_aktif: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true
        }
    }, {
        tableName: "barbers",
        timestamps: false
    });

    Barber.associate = (models) => {
        Barber.belongsTo(models.User, { foreignKey: "id_user", onDelete: "RESTRICT", onUpdate: "CASCADE" });
        Barber.hasMany(models.SalaryHistory, { foreignKey: "id_barber", as: "salaryHistories", onDelete: "RESTRICT", onUpdate: "CASCADE" });
        Barber.hasMany(models.SalaryPayment, { foreignKey: "id_barber", as: "salaryPayments", onDelete: "RESTRICT", onUpdate: "CASCADE" });
    };

    return Barber;
};
