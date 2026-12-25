module.exports = (sequelize, DataTypes) => {
    const Inventory = sequelize.define("Inventory", {
        id_item: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        id_user: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        nama_barang: {
            type: DataTypes.STRING(150),
            allowNull: false
        },
        kategori: {
            type: DataTypes.STRING(50)
        },
        jumlah_stok: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        satuan: {
            type: DataTypes.STRING(30)
        },
        harga_beli: {
            type: DataTypes.DECIMAL(12, 2),
            defaultValue: 0,
            get() {
                const v = this.getDataValue("harga_beli");
                return v === null || v === undefined ? v : Number(v);
            }
        },
        stok_minimum: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        status_aktif: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true
        }
    }, {
        tableName: "inventory",
        timestamps: false
    });

    Inventory.associate = (models) => {
        Inventory.belongsTo(models.User, { foreignKey: "id_user", onDelete: "RESTRICT", onUpdate: "CASCADE" });
        Inventory.hasMany(models.StockMovement, { foreignKey: "id_item", as: "stockMovements", onDelete: "RESTRICT", onUpdate: "CASCADE" });
    };

    return Inventory;
};
